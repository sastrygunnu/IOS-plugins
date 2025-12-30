/**
 * Dashboard API endpoints
 */

import express from 'express';
import { Event } from '../models/Event';
import { CrashReport } from '../models/CrashReport';

const router = express.Router();

/**
 * GET /api/dashboard/overview
 * Get dashboard overview statistics
 */
router.get('/overview', async (req, res) => {
  try {
    const timeRange = req.query.range || 'day';
    const now = Date.now();

    const ranges: Record<string, number> = {
      hour: 60 * 60 * 1000,
      day: 24 * 60 * 60 * 1000,
      week: 7 * 24 * 60 * 60 * 1000,
      month: 30 * 24 * 60 * 60 * 1000
    };

    const since = now - ranges[timeRange as string];

    const [
      totalEvents,
      uniqueUsers,
      totalSessions,
      crashes,
      topEvents,
      usersByLocation,
      performanceMetrics
    ] = await Promise.all([
      Event.countDocuments({ timestamp: { $gte: since } }),
      Event.distinct('userId', { timestamp: { $gte: since } }),
      Event.distinct('sessionId', { timestamp: { $gte: since } }),
      CrashReport.countDocuments({ timestamp: { $gte: since } }),
      Event.aggregate([
        { $match: { timestamp: { $gte: since } } },
        { $group: { _id: '$eventName', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ]),
      Event.aggregate([
        { $match: { timestamp: { $gte: since } } },
        {
          $group: {
            _id: {
              city: '$properties.city',
              state: '$properties.state',
              country: '$properties.country'
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ]),
      Event.aggregate([
        { $match: { eventName: 'performance_metric', timestamp: { $gte: since } } },
        {
          $group: {
            _id: '$properties.metric_name',
            avg: { $avg: '$properties.value' },
            min: { $min: '$properties.value' },
            max: { $max: '$properties.value' }
          }
        }
      ])
    ]);

    res.json({
      overview: {
        totalEvents,
        uniqueUsers: uniqueUsers.length,
        totalSessions: totalSessions.length,
        crashes,
        crashRate: totalEvents > 0 ? (crashes / totalEvents * 100).toFixed(2) : 0
      },
      topEvents,
      usersByLocation,
      performanceMetrics,
      timeRange
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch overview' });
  }
});

/**
 * GET /api/dashboard/events
 * Get recent events with pagination
 */
router.get('/events', async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const skip = (page - 1) * limit;

    const events = await Event.find()
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await Event.countDocuments();

    res.json({
      events,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch events' });
  }
});

/**
 * GET /api/dashboard/users/:userId
 * Get user profile and activity
 */
router.get('/users/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const events = await Event.find({ userId })
      .sort({ timestamp: -1 })
      .limit(100);

    const sessions = await Event.distinct('sessionId', { userId });

    const topEvents = await Event.aggregate([
      { $match: { userId } },
      { $group: { _id: '$eventName', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    res.json({
      userId,
      totalEvents: events.length,
      totalSessions: sessions.length,
      recentEvents: events.slice(0, 20),
      topEvents
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch user data' });
  }
});

/**
 * GET /api/dashboard/crashes
 * Get recent crashes
 */
router.get('/crashes', async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    const crashes = await CrashReport.find()
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit);

    const crashesByType = await CrashReport.aggregate([
      { $group: { _id: '$exception', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    const total = await CrashReport.countDocuments();

    res.json({
      crashes,
      crashesByType,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch crashes' });
  }
});

/**
 * GET /api/dashboard/charts/events-timeline
 * Get events timeline for charts
 */
router.get('/charts/events-timeline', async (req, res) => {
  try {
    const hours = parseInt(req.query.hours as string) || 24;
    const now = Date.now();
    const since = now - (hours * 60 * 60 * 1000);

    const timeline = await Event.aggregate([
      { $match: { timestamp: { $gte: since } } },
      {
        $group: {
          _id: {
            $toDate: {
              $subtract: [
                '$timestamp',
                { $mod: ['$timestamp', 3600000] } // Group by hour
              ]
            }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({ timeline });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch timeline' });
  }
});

export default router;
