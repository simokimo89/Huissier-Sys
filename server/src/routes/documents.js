import { Router } from 'express';
import { body, param, validationResult } from 'express-validator';
import db from '../config/database.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { ApiError } from '../middleware/errorHandler.js';
import { paginate, paginatedResponse } from '../utils/helpers.js';
import { generateNotificationPDF, generateInvoicePDF } from '../utils/pdfGenerator.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const router = Router();

router.use(authenticate);

/**
 * GET /api/documents
 * List generated documents
 */
router.get('/', async (req, res, next) => {
  try {
    const { page, limit, offset } = paginate(req.query.page, req.query.limit);
    const { file_id, type } = req.query;

    let query = db('documents')
      .select(
        'documents.*',
        'files.file_number',
        db.raw("creator.full_name as created_by_name")
      )
      .join('files', 'documents.file_id', 'files.id')
      .leftJoin('users as creator', 'documents.created_by', 'creator.id');

    if (file_id) query = query.where('documents.file_id', file_id);
    if (type) query = query.where('documents.type', type);

    const [{ count }] = await query.clone().count();
    const documents = await query.clone()
      .orderBy('documents.created_at', 'desc')
      .limit(limit)
      .offset(offset);

    res.json(paginatedResponse(documents, parseInt(count), page, limit));
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/documents/generate
 * Generate a legal PDF document
 */
router.post('/generate', authorize('officer'), [
  body('file_id').isUUID().withMessage('معرف الملف مطلوب'),
  body('type').isIn(['تبليغ', 'حجز', 'إعلان', 'استدعاء']).withMessage('نوع الوثيقة غير صالح'),
  body('title').notEmpty().withMessage('عنوان الوثيقة مطلوب'),
  body('report_id').optional().isUUID(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ApiError(400, 'خطأ في التحقق من صحة البيانات', errors.array());
    }

    // Get file data
    const file = await db('files')
      .where({ id: req.body.file_id, deleted_at: null })
      .first();
    if (!file) {
      throw new ApiError(404, 'الملف غير موجود');
    }

    // Get optional report data
    let reportData = null;
    if (req.body.report_id) {
      reportData = await db('reports').where({ id: req.body.report_id }).first();
    }

    // Generate PDF based on document type
    let pdfResult;
    switch (req.body.type) {
      case 'تبليغ':
        pdfResult = await generateNotificationPDF(file, reportData);
        break;
      case 'حجز':
      case 'إعلان':
      case 'استدعاء':
        pdfResult = await generateNotificationPDF(file, reportData);
        break;
      default:
        throw new ApiError(400, 'نوع الوثيقة غير مدعوم');
    }

    // Store document record
    const [document] = await db('documents').insert({
      file_id: file.id,
      report_id: req.body.report_id || null,
      type: req.body.type,
      title: req.body.title,
      content_html: req.body.content || null,
      pdf_url: pdfResult.pdfUrl,
      page_count: pdfResult.pageCount,
      metadata: req.body.metadata || null,
      created_by: req.user.id,
    }).returning('*');

    res.status(201).json({ success: true, data: document });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/documents/:id
 * Get document metadata
 */
router.get('/:id', [
  param('id').isUUID(),
], async (req, res, next) => {
  try {
    const doc = await db('documents')
      .select(
        'documents.*',
        'files.file_number',
        'files.plaintiff_name',
        'files.defendant_name',
        db.raw("creator.full_name as created_by_name")
      )
      .join('files', 'documents.file_id', 'files.id')
      .leftJoin('users as creator', 'documents.created_by', 'creator.id')
      .where('documents.id', req.params.id)
      .first();

    if (!doc) {
      throw new ApiError(404, 'الوثيقة غير موجودة');
    }

    res.json({ success: true, data: doc });
  } catch (error) {
    next(error);
  }
});

export default router;
