/**
 * Analytics event ingestion endpoints
 */

import express from 'express';
import { Event } from '../models/Event';
import { CrashReport } from '../models/CrashReport';
import { processAIInsights } from '../services/aiInsights';
import { io } from '../server';
import { logger } from '../utils/logger';

const router = express.Router();

/**
 * POST /api/analytics/events
 * Receive batch of analytics events
 */
router.post('/events', async (req, res) => {
  try {
    const events = Array.isArray(req.body) ? req.body : [req.body];

    // Save events to database
    const savedEvents = await Event.insertMany(events.map(event => ({
      ...event,
      receivedAt: new Date()
    })));

    logger.info(`Saved ${savedEvents.length} events`);

    // Process AI insights in background
    processAIInsights(events).catch(err =>
      logger.error('AI insights processing error:', err)
    );

    // Emit to dashboard via WebSocket
    io.emit('new_events', savedEvents);

    res.status(201).json({
      success: true,
      count: savedEvents.length
    });
  } catch (error) {
    logger.error('Error saving events:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to save events'
    });
  }
});

/**
 * POST /api/analytics/crashes
 * Receive crash reports
 */
router.post('/crashes', async (req, res) => {
  try {
    const crashReport = new CrashReport({
      ...req.body,
      receivedAt: new Date()
    });

    await crashReport.save();
    logger.info(`Saved crash report: ${crashReport.crashId}`);

    // Emit to dashboard
    io.emit('new_crash', crashReport);

    res.status(201).json({
      success: true,
      crashId: crashReport.crashId
    });
  } catch (error) {
    logger.error('Error saving crash report:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to save crash report'
    });
  }
});

/**
 * POST /api/analytics/performance
 * Receive performance metrics
 */
router.post('/performance', async (req, res) => {
  try {
    const metrics = Array.isArray(req.body) ? req.body : [req.body];

    // Save as events with performance type
    const performanceEvents = metrics.map(metric => ({
      eventName: 'performance_metric',
      timestamp: Date.now(),
      properties: metric,
      receivedAt: new Date()
    }));

    await Event.insertMany(performanceEvents);

    io.emit('new_performance', metrics);

    res.status(201).json({
      success: true,
      count: metrics.length
    });
  } catch (error) {
    logger.error('Error saving performance metrics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to save performance metrics'
    });
  }
});

export default router;
