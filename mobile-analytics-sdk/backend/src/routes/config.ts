/**
 * Remote Configuration API
 */

import express from 'express';
import { RemoteConfigModel } from '../models/RemoteConfig';

const router = express.Router();

/**
 * GET /api/config
 * Get remote configuration for SDK
 */
router.get('/', async (req, res) => {
  try {
    const configs = await RemoteConfigModel.find({ enabled: true });

    const response: Record<string, any> = {};
    configs.forEach(config => {
      response[config.key] = {
        value: config.value,
        type: config.type
      };
    });

    res.json(response);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch config' });
  }
});

/**
 * POST /api/config (Admin only)
 * Update remote configuration
 */
router.post('/', async (req, res) => {
  try {
    const { key, value, type } = req.body;

    const config = await RemoteConfigModel.findOneAndUpdate(
      { key },
      { key, value, type, enabled: true, lastUpdated: new Date() },
      { upsert: true, new: true }
    );

    res.json({ success: true, config });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update config' });
  }
});

export default router;
