/**
 * AI-Powered Query Interface
 * Ask questions about your analytics data in natural language
 */

import express from 'express';
import { OpenAI } from 'openai';
import { Event } from '../models/Event';
import { CrashReport } from '../models/CrashReport';
import { logger } from '../utils/logger';

const router = express.Router();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

/**
 * POST /api/query/ask
 * Ask questions about analytics data in natural language
 */
router.post('/ask', async (req, res) => {
  try {
    const { question } = req.body;

    if (!question) {
      return res.status(400).json({ error: 'Question is required' });
    }

    logger.info(`AI Query: ${question}`);

    // Step 1: Convert natural language to MongoDB query using AI
    const queryIntent = await analyzeQuery(question);

    // Step 2: Execute the query
    const data = await executeQuery(queryIntent);

    // Step 3: Generate natural language response
    const answer = await generateAnswer(question, data);

    res.json({
      question,
      answer,
      data,
      queryType: queryIntent.type,
      insights: data.insights
    });
  } catch (error) {
    logger.error('AI query error:', error);
    res.status(500).json({
      error: 'Failed to process query',
      message: (error as Error).message
    });
  }
});

/**
 * Analyze query intent using GPT
 */
async function analyzeQuery(question: string) {
  const completion = await openai.chat.completions.create({
    model: 'gpt-4-turbo-preview',
    messages: [
      {
        role: 'system',
        content: `You are an analytics query assistant. Convert natural language questions into structured query intents.

Available query types:
- event_count: Count of specific events
- user_count: Number of unique users
- top_events: Most popular events
- user_journey: User behavior flow
- geographic: Location-based analytics
- performance: Performance metrics
- crashes: Crash analysis
- funnel: Conversion funnel analysis
- retention: User retention metrics
- cohort: Cohort analysis

Return JSON with: { type, filters, timeRange, groupBy, metrics }`
      },
      {
        role: 'user',
        content: question
      }
    ],
    response_format: { type: 'json_object' }
  });

  return JSON.parse(completion.choices[0].message.content || '{}');
}

/**
 * Execute query based on intent
 */
async function executeQuery(intent: any) {
  const { type, filters = {}, timeRange, groupBy } = intent;

  // Build base query
  const query: any = {};

  // Apply time range
  if (timeRange) {
    const now = Date.now();
    const ranges: Record<string, number> = {
      'last_hour': 60 * 60 * 1000,
      'last_day': 24 * 60 * 60 * 1000,
      'last_week': 7 * 24 * 60 * 60 * 1000,
      'last_month': 30 * 24 * 60 * 60 * 1000
    };
    const ms = ranges[timeRange] || ranges['last_day'];
    query.timestamp = { $gte: now - ms };
  }

  // Apply filters
  if (filters.eventName) {
    query.eventName = filters.eventName;
  }
  if (filters.userId) {
    query.userId = filters.userId;
  }

  let result: any = {};
  let insights: string[] = [];

  switch (type) {
    case 'event_count':
      const count = await Event.countDocuments(query);
      result = { count };
      insights.push(`Total events: ${count}`);
      break;

    case 'user_count':
      const users = await Event.distinct('userId', query);
      result = { userCount: users.length, users };
      insights.push(`${users.length} unique users`);
      break;

    case 'top_events':
      const topEvents = await Event.aggregate([
        { $match: query },
        { $group: { _id: '$eventName', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ]);
      result = { events: topEvents };
      insights.push(`Most popular: ${topEvents[0]?._id} (${topEvents[0]?.count} times)`);
      break;

    case 'geographic':
      const locations = await Event.aggregate([
        { $match: query },
        { $group: {
          _id: {
            city: '$properties.city',
            state: '$properties.state',
            country: '$properties.country'
          },
          count: { $sum: 1 }
        }},
        { $sort: { count: -1 } },
        { $limit: 20 }
      ]);
      result = { locations };
      const topLocation = locations[0]?._id;
      insights.push(`Top location: ${topLocation?.city}, ${topLocation?.state}`);
      break;

    case 'performance':
      const perfMetrics = await Event.aggregate([
        { $match: { eventName: 'performance_metric', ...query } },
        { $group: {
          _id: '$properties.metric_name',
          avg: { $avg: '$properties.value' },
          min: { $min: '$properties.value' },
          max: { $max: '$properties.value' },
          count: { $sum: 1 }
        }}
      ]);
      result = { metrics: perfMetrics };
      insights.push(`Tracked ${perfMetrics.length} performance metrics`);
      break;

    case 'crashes':
      const crashes = await CrashReport.find(query)
        .sort({ timestamp: -1 })
        .limit(10);

      const crashesByType = await CrashReport.aggregate([
        { $match: query },
        { $group: { _id: '$exception', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]);

      result = { crashes, crashesByType };
      insights.push(`${crashes.length} crashes, most common: ${crashesByType[0]?._id}`);
      break;

    case 'user_journey':
      const journey = await Event.aggregate([
        { $match: { ...query, eventName: 'screen_view' } },
        { $sort: { timestamp: 1 } },
        { $group: {
          _id: '$userId',
          screens: { $push: '$properties.screen_name' },
          count: { $sum: 1 }
        }},
        { $limit: 100 }
      ]);
      result = { journeys: journey };
      insights.push(`Analyzed ${journey.length} user journeys`);
      break;

    case 'funnel':
      // Analyze conversion funnel
      const funnelSteps = filters.steps || ['screen_view', 'add_to_cart', 'checkout', 'purchase'];
      const funnelData = await analyzeFunnel(funnelSteps, query);
      result = { funnel: funnelData };
      insights.push(`Conversion rate: ${funnelData.conversionRate}%`);
      break;

    default:
      // Generic aggregation
      const events = await Event.find(query).limit(100).sort({ timestamp: -1 });
      result = { events, count: events.length };
      insights.push(`Found ${events.length} matching events`);
  }

  return { ...result, insights };
}

/**
 * Analyze conversion funnel
 */
async function analyzeFunnel(steps: string[], baseQuery: any) {
  const funnelData = [];
  let previousCount = 0;

  for (const step of steps) {
    const count = await Event.countDocuments({
      ...baseQuery,
      eventName: step
    });

    const dropoff = previousCount > 0
      ? ((previousCount - count) / previousCount * 100).toFixed(2)
      : '0';

    funnelData.push({
      step,
      count,
      dropoff: `${dropoff}%`
    });

    previousCount = count;
  }

  const conversionRate = funnelData.length > 0
    ? ((funnelData[funnelData.length - 1].count / funnelData[0].count) * 100).toFixed(2)
    : '0';

  return { steps: funnelData, conversionRate };
}

/**
 * Generate natural language answer using GPT
 */
async function generateAnswer(question: string, data: any) {
  const completion = await openai.chat.completions.create({
    model: 'gpt-4-turbo-preview',
    messages: [
      {
        role: 'system',
        content: 'You are a helpful analytics assistant. Provide clear, concise answers based on the data. Include specific numbers and actionable insights.'
      },
      {
        role: 'user',
        content: `Question: ${question}\n\nData: ${JSON.stringify(data, null, 2)}\n\nProvide a helpful answer with specific insights.`
      }
    ]
  });

  return completion.choices[0].message.content;
}

/**
 * GET /api/query/suggestions
 * Get suggested questions
 */
router.get('/suggestions', async (req, res) => {
  const suggestions = [
    "How many users do I have today?",
    "What are my top 5 most used features?",
    "Where are most of my users located?",
    "Show me the crash rate for the last week",
    "What's the average app start time?",
    "Which screens have the longest load times?",
    "What's my user retention rate?",
    "Show me the conversion funnel",
    "Which users are at risk of churning?",
    "What's the most common error in the app?"
  ];

  res.json({ suggestions });
});

export default router;
