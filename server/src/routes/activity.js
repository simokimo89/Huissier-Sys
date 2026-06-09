import { Router } from 'express';
import db from '../config/database.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { logActivity, ACTIONS, ENTITIES } from '../utils/activityLogger.js';

const router = Router();

router.use(authenticate);

/**
 * GET /api/activity
 * List activity logs with filtering and pagination
 */
router.get('/', authorize('officer'), async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 50;
    const offset = (page - 1) * limit;
    const { user_id, action, entity_type, search } = req.query;

    let query = db('activity_log')
      .select(
        'activity_log.*',
        db.raw("users.full_name as user_full_name"),
        db.raw("users.email as user_email")
      )
      .join('users', 'activity_log.user_id', 'users.id');

    if (user_id) {
      query = query.where('activity_log.user_id', user_id);
    }

    if (action) {
      query = query.where('activity_log.action', action);
    }

    if (entity_type) {
      query = query.where('activity_log.entity_type', entity_type);
    }

    if (search) {
      query = query.where('activity_log.description', 'ilike', `%${search}%`);
    }

    const [{ count }] = await query.clone().count('* as count');
    const total = parseInt(count, 10);

    const logs = await query.clone()
      .orderBy('activity_log.created_at', 'desc')
      .limit(limit)
      .offset(offset);

    res.json({
      success: true,
      data: logs,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/activity/summary
 * Get activity summary counts by action type (last 30 days)
 */
router.get('/summary', authorize('officer'), async (req, res, next) => {
  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const summary = await db('activity_log')
      .select('action')
      .count('* as count')
      .where('created_at', '>=', thirtyDaysAgo)
      .groupBy('action')
      .orderBy('count', 'desc');

    const [{ total }] = await db('activity_log')
      .where('created_at', '>=', thirtyDaysAgo)
      .count('* as total');

    const userStats = await db('activity_log')
      .select('user_id')
      .select(db.raw("users.full_name as user_full_name"))
      .count('* as count')
      .join('users', 'activity_log.user_id', 'users.id')
      .where('activity_log.created_at', '>=', thirtyDaysAgo)
      .groupBy('activity_log.user_id', 'users.full_name')
      .orderBy('count', 'desc')
      .limit(10);

    res.json({
      success: true,
      data: {
        total: parseInt(total, 10),
        by_action: summary.map(s => ({ action: s.action, count: parseInt(s.count, 10) })),
        top_users: userStats.map(u => ({
          user_id: u.user_id,
          full_name: u.user_full_name,
          count: parseInt(u.count, 10),
        })),
      },
    });
  } catch (error) {
    next(error);
  }
});

// Re-export helpers so other route files can import them
export { logActivity, ACTIONS, ENTITIES };

export default router;
