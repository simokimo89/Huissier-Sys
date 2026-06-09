import { Router } from 'express';
import { body, param, validationResult } from 'express-validator';
import db from '../config/database.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { ApiError } from '../middleware/errorHandler.js';
import { paginate, paginatedResponse, generateFileNumber } from '../utils/helpers.js';
import { logActivity, ACTIONS, ENTITIES } from '../utils/activityLogger.js';

const router = Router();

// All file routes require authentication
router.use(authenticate);

/**
 * GET /api/files
 * List files with pagination, search, and filtering
 */
router.get('/', async (req, res, next) => {
  try {
    const { page, limit, offset } = paginate(req.query.page, req.query.limit);
    const { status, type, search, assigned_to } = req.query;

    const safeColumns = [
      'files.id', 'files.file_number', 'files.type',
      'files.plaintiff_name', 'files.defendant_name',
      'files.subject', 'files.description', 'files.status',
      'files.court_name', 'files.decision_number', 'files.decision_date',
      'files.address', 'files.amount',
      'files.assigned_to', 'files.created_by',
      'files.created_at', 'files.updated_at',
    ];

    let query = db('files')
      .select(safeColumns)
      .select(
        db.raw("assignee.full_name as assigned_to_name"),
        db.raw("creator.full_name as created_by_name")
      )
      .leftJoin('users as assignee', 'files.assigned_to', 'assignee.id')
      .leftJoin('users as creator', 'files.created_by', 'creator.id')
      .whereNull('files.deleted_at');

    // Apply filters
    if (status) query = query.where('files.status', status);
    if (type) query = query.where('files.type', type);
    if (assigned_to) query = query.where('files.assigned_to', assigned_to);

    if (search) {
      query = query.where(function() {
        this.where('files.file_number', 'ilike', `%${search}%`)
          .orWhere('files.plaintiff_name', 'ilike', `%${search}%`)
          .orWhere('files.defendant_name', 'ilike', `%${search}%`)
          .orWhere('files.subject', 'ilike', `%${search}%`);
      });
    }

    // Role-based filtering
    if (req.user.role === 'assistant') {
      query = query.where('files.assigned_to', req.user.id);
    }

    const [{ count }] = await query.clone().count();
    const files = await query.clone()
      .orderBy('files.created_at', 'desc')
      .limit(limit)
      .offset(offset);

    res.json(paginatedResponse(files, parseInt(count), page, limit));
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/files/:id
 * Get a single file with related reports and media counts
 */
router.get('/:id', [
  param('id').isUUID().withMessage('معرف الملف غير صالح'),
], async (req, res, next) => {
  try {
    const safeColumns = [
      'files.id', 'files.file_number', 'files.type',
      'files.plaintiff_name', 'files.defendant_name',
      'files.subject', 'files.description', 'files.status',
      'files.court_name', 'files.decision_number', 'files.decision_date',
      'files.address', 'files.amount',
      'files.assigned_to', 'files.created_by',
      'files.created_at', 'files.updated_at',
    ];

    const file = await db('files')
      .select(safeColumns)
      .select(
        db.raw("assignee.full_name as assigned_to_name"),
        db.raw("creator.full_name as created_by_name")
      )
      .leftJoin('users as assignee', 'files.assigned_to', 'assignee.id')
      .leftJoin('users as creator', 'files.created_by', 'creator.id')
      .where('files.id', req.params.id)
      .whereNull('files.deleted_at')
      .first();

    if (!file) {
      throw new ApiError(404, 'الملف غير موجود');
    }

    // Get related counts
    const [reportCount] = await db('reports').where({ file_id: file.id, deleted_at: null }).count();
    const [mediaCount] = await db('media').where({ file_id: file.id }).count();
    const [accountingTotal] = await db('accounting')
      .where({ file_id: file.id, status: 'paid' })
      .sum('amount as total');

    const recentReports = await db('reports')
      .select('reports.*', db.raw("creator.full_name as created_by_name"))
      .leftJoin('users as creator', 'reports.created_by', 'creator.id')
      .where({ file_id: file.id })
      .whereNull('reports.deleted_at')
      .orderBy('reports.created_at', 'desc')
      .limit(5);

    res.json({
      success: true,
      data: {
        ...file,
        stats: {
          reports_count: parseInt(reportCount.count),
          media_count: parseInt(mediaCount.count),
          paid_total: parseFloat(accountingTotal.total || 0),
        },
        recent_reports: recentReports,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/files
 * Create a new case file
 */
router.post('/', authorize('officer', 'assistant'), [
  body('type').isIn(['تبليغ', 'تنفيذ', 'حجز', 'إعلان']).withMessage('نوع الملف غير صالح'),
  body('plaintiff_name').notEmpty().withMessage('اسم الطالب مطلوب'),
  body('defendant_name').notEmpty().withMessage('اسم المطلوب مطلوب'),
  body('subject').optional(),
  body('description').optional(),
  body('court_name').optional(),
  body('decision_number').optional(),
  body('address').optional(),
  body('assigned_to').optional().isUUID(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ApiError(400, 'خطأ في التحقق من صحة البيانات', errors.array());
    }

    const fileNumber = await generateFileNumber(db);

    const [file] = await db('files').insert({
      file_number: fileNumber,
      type: req.body.type,
      plaintiff_name: req.body.plaintiff_name,
      defendant_name: req.body.defendant_name,
      subject: req.body.subject,
      description: req.body.description,
      court_name: req.body.court_name,
      decision_number: req.body.decision_number,
      decision_date: req.body.decision_date,
      address: req.body.address,
      assigned_to: req.body.assigned_to || req.user.id,
      created_by: req.user.id,
      status: 'draft',
    }).returning('*');

    res.status(201).json({ success: true, data: file });

    logActivity(db, {
      userId: req.user.id,
      action: ACTIONS.CREATE_FILE,
      entityType: ENTITIES.FILE,
      entityId: file.id,
      description: `إنشاء ملف جديد: ${file.file_number} - ${file.plaintiff_name} ضد ${file.defendant_name}`,
      metadata: { type: file.type, file_number: file.file_number },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/files/:id
 * Update an existing case file
 */
router.put('/:id', authorize('officer', 'assistant'), [
  param('id').isUUID(),
], async (req, res, next) => {
  try {
    const existing = await db('files').where({ id: req.params.id, deleted_at: null }).first();
    if (!existing) {
      throw new ApiError(404, 'الملف غير موجود');
    }

    const allowedFields = [
      'type', 'plaintiff_name', 'defendant_name', 'subject', 'description',
      'court_name', 'decision_number', 'decision_date', 'address',
      'status', 'assigned_to', 'amount',
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      throw new ApiError(400, 'لا توجد بيانات للتحديث');
    }

    const [updated] = await db('files')
      .where({ id: req.params.id })
      .update(updates)
      .returning('*');

    res.json({ success: true, data: updated });

    logActivity(db, {
      userId: req.user.id,
      action: ACTIONS.UPDATE_FILE,
      entityType: ENTITIES.FILE,
      entityId: req.params.id,
      description: `تحديث الملف: ${existing.file_number}`,
      metadata: { file_number: existing.file_number, updated_fields: Object.keys(updates) },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/files/:id
 * Soft delete a case file
 */
router.delete('/:id', authorize('officer'), [
  param('id').isUUID(),
], async (req, res, next) => {
  try {
    const existing = await db('files').where({ id: req.params.id, deleted_at: null }).first();
    if (!existing) {
      throw new ApiError(404, 'الملف غير موجود');
    }

    await db('files').where({ id: req.params.id }).update({ deleted_at: db.fn.now() });

    res.json({ success: true, message: 'تم حذف الملف بنجاح' });

    logActivity(db, {
      userId: req.user.id,
      action: ACTIONS.DELETE_FILE,
      entityType: ENTITIES.FILE,
      entityId: req.params.id,
      description: `حذف الملف: ${existing.file_number}`,
      metadata: { file_number: existing.file_number },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
