/**
 * Mobile Analytics Backend Server
 * Receives analytics events, stores in database, provides dashboard API
 */

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

// Routes
import analyticsRoutes from './routes/analytics';
import dashboardRoutes from './routes/dashboard';
import configRoutes from './routes/config';
import aiQueryRoutes from './routes/aiQuery';

// Middleware
import { apiKeyAuth } from './middleware/auth';
import { errorHandler } from './middleware/errorHandler';
import { logger } from './utils/logger';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: process.env.DASHBOARD_URL || 'http://localhost:3001',
    methods: ['GET', 'POST']
  }
});

// Middleware
app.use(helmet());
app.use(cors());
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: Date.now(),
    uptime: process.uptime()
  });
});

// Routes
app.use('/api/analytics', apiKeyAuth, analyticsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/config', apiKeyAuth, configRoutes);
app.use('/api/query', aiQueryRoutes);

// Error handling
app.use(errorHandler);

// Socket.IO for real-time updates
io.on('connection', (socket) => {
  logger.info('Dashboard connected');

  socket.on('disconnect', () => {
    logger.info('Dashboard disconnected');
  });
});

// Make io available globally
export { io };

// Database connection
const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/mobile-analytics';
    await mongoose.connect(mongoUri);
    logger.info('MongoDB connected');
  } catch (error) {
    logger.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

// Start server
const PORT = process.env.PORT || 3000;

const startServer = async () => {
  await connectDB();

  httpServer.listen(PORT, () => {
    logger.info(`🚀 Server running on port ${PORT}`);
    logger.info(`📊 Dashboard API: http://localhost:${PORT}/api/dashboard`);
    logger.info(`📡 Analytics API: http://localhost:${PORT}/api/analytics`);
    logger.info(`🤖 AI Query API: http://localhost:${PORT}/api/query`);
  });
};

startServer();

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  httpServer.close(() => {
    mongoose.connection.close(false);
    process.exit(0);
  });
});
