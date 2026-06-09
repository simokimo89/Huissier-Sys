import { Router } from 'express';
import authRoutes from './auth.js';
import fileRoutes from './files.js';
import reportRoutes from './reports.js';
import mediaRoutes from './media.js';
import syncRoutes from './sync.js';
import documentRoutes from './documents.js';
import accountingRoutes from './accounting.js';
import activityRoutes from './activity.js';

const router = Router();

/**
 * API Routes
 * All routes are prefixed with /api in app.js
 */
router.use('/auth', authRoutes);
router.use('/files', fileRoutes);
router.use('/reports', reportRoutes);
router.use('/media', mediaRoutes);
router.use('/sync', syncRoutes);
router.use('/documents', documentRoutes);
router.use('/accounting', accountingRoutes);
router.use('/activity', activityRoutes);

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Huissier API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

export default router;
