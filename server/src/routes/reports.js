import { Router } from 'express';
import { body, param, validationResult } from 'express-validator';
import db from '../config/database.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { ApiError } from '../middleware/errorHandler.js';
import { paginate, paginatedResponse } from '../utils/helpers.js';
import { logActivity, ACTIONS, ENTITIES } from '../utils/activityLogger.js';

const router = Router();

router.use(authenticate);

/**
 * GET /api/reports
 * List reports with filtering
 */
router.get('/', async (req, res, next) => {
  try {
    const { page, limit, offset } = paginate(req.query.page, req.query.limit);
    const { status, type, file_id } = req.query;

    let query = db('reports')
      .select(
        'reports.*',
        'files.file_number',
        db.raw("creator.full_name as created_by_name"),
        db.raw("signer.full_name as signed_by_name")
      )
      .join('files', 'reports.file_id', 'files.id')
      .leftJoin('users as creator', 'reports.created_by', 'creator.id')
      .leftJoin('users as signer', 'reports.signed_by', 'signer.id')
      .whereNull('reports.deleted_at');

    if (status) query = query.where('reports.status', status);
    if (type) query = query.where('reports.type', type);
    if (file_id) query = query.where('reports.file_id', file_id);

    // Role-based filtering
    if (req.user.role === 'assistant') {
      query = query.where('reports.created_by', req.user.id);
    }

    const [{ count }] = await query.clone().count();
    const reports = await query.clone()
      .orderBy('reports.created_at', 'desc')
      .limit(limit)
      .offset(offset);

    res.json(paginatedResponse(reports, parseInt(count), page, limit));
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/reports/:id
 * Get a single report
 */
router.get('/:id', [
  param('id').isUUID(),
], async (req, res, next) => {
  try {
    const report = await db('reports')
      .select(
        'reports.*',
        'files.file_number',
        'files.plaintiff_name',
        'files.defendant_name',
        db.raw("creator.full_name as created_by_name"),
        db.raw("signer.full_name as signed_by_name")
      )
      .join('files', 'reports.file_id', 'files.id')
      .leftJoin('users as creator', 'reports.created_by', 'creator.id')
      .leftJoin('users as signer', 'reports.signed_by', 'signer.id')
      .where('reports.id', req.params.id)
      .whereNull('reports.deleted_at')
      .first();

    if (!report) {
      throw new ApiError(404, 'التقرير غير موجود');
    }

    // Get attached media
    const media = await db('media')
      .where({ report_id: report.id })
      .select('id', 'filename', 'mime_type', 'size_bytes', 'created_at');

    res.json({ success: true, data: { ...report, media } });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/reports
 * Create a new report
 */
router.post('/', authorize('officer', 'assistant'), [
  body('file_id').isUUID().withMessage('معرف الملف مطلوب'),
  body('type').isIn(['محضر تبليغ', 'تقرير ميداني', 'محضر حجز', 'إشعار']).withMessage('نوع التقرير غير صالح'),
  body('content').notEmpty().withMessage('محتوى التقرير مطلوب'),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ApiError(400, 'خطأ في التحقق من صحة البيانات', errors.array());
    }

    // Verify file exists
    const file = await db('files').where({ id: req.body.file_id, deleted_at: null }).first();
    if (!file) {
      throw new ApiError(404, 'الملف غير موجود');
    }

    const [report] = await db('reports').insert({
      file_id: req.body.file_id,
      type: req.body.type,
      content: req.body.content,
      metadata: req.body.metadata || null,
      created_by: req.user.id,
      status: 'draft',
    }).returning('*');

    res.status(201).json({ success: true, data: report });

    // Get file number for description
    const reportFile = await db('files').where({ id: req.body.file_id }).select('file_number').first();
    logActivity(db, {
      userId: req.user.id,
      action: ACTIONS.CREATE_REPORT,
      entityType: ENTITIES.REPORT,
      entityId: report.id,
      description: `إنشاء تقرير: ${report.type} للملف ${reportFile?.file_number || ''}`,
      metadata: { type: report.type, file_id: req.body.file_id },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/reports/:id
 * Update a report (only if draft)
 */
router.put('/:id', authorize('officer', 'assistant'), [
  param('id').isUUID(),
], async (req, res, next) => {
  try {
    const existing = await db('reports')
      .where({ id: req.params.id, deleted_at: null })
      .first();

    if (!existing) {
      throw new ApiError(404, 'التقرير غير موجود');
    }
    if (existing.status !== 'draft') {
      throw new ApiError(400, 'لا يمكن تعديل تقرير تم توقيعه');
    }
    if (req.user.role === 'assistant' && existing.created_by !== req.user.id) {
      throw new ApiError(403, 'لا يمكنك تعديل تقارير المستخدمين الآخرين');
    }

    const allowedFields = ['type', 'content', 'metadata'];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const [updated] = await db('reports')
      .where({ id: req.params.id })
      .update(updates)
      .returning('*');

    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/reports/:id/sign
 * Digitally sign a report (officer only)
 */
router.post('/:id/sign', authorize('officer'), [
  param('id').isUUID(),
], async (req, res, next) => {
  try {
    const report = await db('reports')
      .where({ id: req.params.id, deleted_at: null })
      .first();

    if (!report) {
      throw new ApiError(404, 'التقرير غير موجود');
    }
    if (report.status === 'signed') {
      throw new ApiError(400, 'التقرير موقع بالفعل');
    }

    // Generate signature hash (simplified - in production, use proper digital signatures)
    const signatureContent = `${report.id}-${report.content}-${req.user.id}-${Date.now()}`;
    const crypto = await import('crypto');
    const signatureHash = crypto.createHash('sha256').update(signatureContent).digest('hex');

    const [signed] = await db('reports')
      .where({ id: req.params.id })
      .update({
        status: 'signed',
        signed_by: req.user.id,
        signed_at: db.fn.now(),
        signature_hash: signatureHash,
      })
      .returning('*');

    res.json({ success: true, data: signed });

    // Get file number for description
    const signedFile = await db('files').where({ id: report.file_id }).select('file_number').first();
    logActivity(db, {
      userId: req.user.id,
      action: ACTIONS.SIGN_REPORT,
      entityType: ENTITIES.REPORT,
      entityId: req.params.id,
      description: `توقيع تقرير: ${report.type} للملف ${signedFile?.file_number || ''}`,
      metadata: { type: report.type, file_id: report.file_id },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/reports/:id
 * Delete a report
 */
router.delete('/:id', authorize('officer'), [
  param('id').isUUID(),
], async (req, res, next) => {
  try {
    const existing = await db('reports').where({ id: req.params.id, deleted_at: null }).first();
    if (!existing) {
      throw new ApiError(404, 'التقرير غير موجود');
    }

    await db('reports').where({ id: req.params.id }).update({ deleted_at: db.fn.now() });
    res.json({ success: true, message: 'تم حذف التقرير بنجاح' });

    logActivity(db, {
      userId: req.user.id,
      action: ACTIONS.DELETE_REPORT,
      entityType: ENTITIES.REPORT,
      entityId: req.params.id,
      description: `حذف تقرير: ${existing.type}`,
      metadata: { type: existing.type, file_id: existing.file_id },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
