import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import db from '../config/database.js';
import { authenticate } from '../middleware/auth.js';
import { ApiError } from '../middleware/errorHandler.js';

const router = Router();

router.use(authenticate);

/**
 * POST /api/sync
 * Receive and process offline sync data from the client
 * Processes sync_queue entries sequentially and returns results
 */
router.post('/', [
  body('client_id').notEmpty().withMessage('معرف العميل مطلوب'),
  body('operations').isArray({ min: 1 }).withMessage('العمليات مطلوبة'),
  body('operations.*.action').isIn(['create', 'update', 'delete']),
  body('operations.*.table').isIn(['files', 'reports', 'media', 'accounting']),
  body('operations.*.data').isObject(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ApiError(400, 'خطأ في التحقق من صحة البيانات', errors.array());
    }

    const { client_id, operations } = req.body;
    const results = [];

    for (const op of operations) {
      const syncEntry = {
        client_id,
        action: op.action,
        table_name: op.table,
        record_id: op.record_id || null,
        data: op.data,
        status: 'processing',
      };

      let processedEntry;

      try {
        // Store in sync_queue first
        const [queueEntry] = await db('sync_queue').insert(syncEntry).returning('*');

        // Process the operation
        switch (op.table) {
          case 'files': {
            if (op.action === 'create') {
              const [record] = await db('files').insert({
                ...op.data,
                created_by: req.user.id,
              }).returning('*');
              processedEntry = { action: 'created', record };
            } else if (op.action === 'update') {
              const [record] = await db('files')
                .where({ id: op.record_id })
                .update(op.data)
                .returning('*');
              processedEntry = { action: 'updated', record };
            }
            break;
          }

          case 'reports': {
            if (op.action === 'create') {
              const [record] = await db('reports').insert({
                ...op.data,
                created_by: req.user.id,
              }).returning('*');
              processedEntry = { action: 'created', record };
            } else if (op.action === 'update') {
              const [record] = await db('reports')
                .where({ id: op.record_id })
                .update(op.data)
                .returning('*');
              processedEntry = { action: 'updated', record };
            }
            break;
          }

          case 'media': {
            if (op.action === 'create') {
              const [record] = await db('media').insert({
                ...op.data,
                created_by: req.user.id,
              }).returning('*');
              processedEntry = { action: 'created', record };
            }
            break;
          }

          case 'accounting': {
            if (op.action === 'create') {
              const [record] = await db('accounting').insert({
                ...op.data,
                created_by: req.user.id,
              }).returning('*');
              processedEntry = { action: 'created', record };
            }
            break;
          }

          default:
            throw new Error(`Unknown table: ${op.table}`);
        }

        // Mark sync queue entry as completed
        await db('sync_queue')
          .where({ id: queueEntry.id })
          .update({ status: 'completed', processed_at: db.fn.now() });

        results.push({
          operation_id: queueEntry.id,
          success: true,
          ...processedEntry,
        });
      } catch (opError) {
        // Mark as failed
        if (syncEntry.id) {
          await db('sync_queue')
            .where({ id: syncEntry.id })
            .update({
              status: 'failed',
              error_message: opError.message,
              retry_count: db.raw('retry_count + 1'),
            });
        }

        results.push({
          operation_id: syncEntry.id,
          success: false,
          error: opError.message,
        });
      }
    }

    res.json({
      success: true,
      data: {
        client_id,
        processed: results.filter(r => r.success).length,
        failed: results.filter(r => !r.success).length,
        total: operations.length,
        results,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/sync/pending/:clientId
 * Get pending sync operations for a client
 */
router.get('/pending/:clientId', async (req, res, next) => {
  try {
    const pending = await db('sync_queue')
      .where({ client_id: req.params.clientId, status: 'pending' })
      .orderBy('created_at', 'asc')
      .limit(50);

    res.json({ success: true, data: pending });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/sync/status
 * Get sync status summary for the authenticated user
 */
router.get('/status', async (req, res, next) => {
  try {
    const status = await db('sync_queue')
      .select('status')
      .count('* as count')
      .groupBy('status');

    const summary = { pending: 0, processing: 0, completed: 0, failed: 0 };
    status.forEach(s => { summary[s.status] = parseInt(s.count); });

    res.json({ success: true, data: summary });
  } catch (error) {
    next(error);
  }
});

export default router;
