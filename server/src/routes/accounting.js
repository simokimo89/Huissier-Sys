import { Router } from 'express';
import { body, param, validationResult } from 'express-validator';
import db from '../config/database.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { ApiError } from '../middleware/errorHandler.js';
import { paginate, paginatedResponse, generateInvoiceNumber } from '../utils/helpers.js';
import { logActivity, ACTIONS, ENTITIES } from '../utils/activityLogger.js';
import { generateInvoicePDF } from '../utils/pdfGenerator.js';

const router = Router();

router.use(authenticate);

/**
 * GET /api/accounting
 * List accounting entries
 */
router.get('/', authorize('officer', 'accountant'), async (req, res, next) => {
  try {
    const { page, limit, offset } = paginate(req.query.page, req.query.limit);
    const { status, type, file_id, start_date, end_date } = req.query;

    let query = db('accounting')
      .select(
        'accounting.*',
        'files.file_number',
        db.raw("creator.full_name as created_by_name")
      )
      .leftJoin('files', 'accounting.file_id', 'files.id')
      .leftJoin('users as creator', 'accounting.created_by', 'creator.id');

    if (status) query = query.where('accounting.status', status);
    if (type) query = query.where('accounting.type', type);
    if (file_id) query = query.where('accounting.file_id', file_id);
    if (start_date) query = query.where('accounting.created_at', '>=', start_date);
    if (end_date) query = query.where('accounting.created_at', '<=', end_date);

    const [{ count }] = await query.clone().count();
    const entries = await query.clone()
      .orderBy('accounting.created_at', 'desc')
      .limit(limit)
      .offset(offset);

    res.json(paginatedResponse(entries, parseInt(count), page, limit));
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/accounting/summary
 * Get accounting summary (totals by status and type)
 */
router.get('/summary', authorize('officer', 'accountant'), async (req, res, next) => {
  try {
    const totalsByStatus = await db('accounting')
      .select('status')
      .sum('amount as total')
      .count('* as count')
      .groupBy('status');

    const totalsByType = await db('accounting')
      .select('type')
      .sum('amount as total')
      .count('* as count')
      .groupBy('type');

    const [grandTotal] = await db('accounting')
      .where('status', '!=', 'cancelled')
      .sum('amount as total')
      .count('* as count');

    res.json({
      success: true,
      data: {
        by_status: totalsByStatus,
        by_type: totalsByType,
        grand_total: grandTotal,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/accounting
 * Create a new accounting entry
 */
router.post('/', authorize('officer', 'accountant'), [
  body('type').isIn(['رسوم', 'مصاريف', 'دفعة', 'استرداد']).withMessage('النوع غير صالح'),
  body('amount').isDecimal().withMessage('المبلغ غير صالح'),
  body('description').notEmpty().withMessage('الوصف مطلوب'),
  body('file_id').optional().isUUID(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ApiError(400, 'خطأ في التحقق من صحة البيانات', errors.array());
    }

    const invoiceNumber = await generateInvoiceNumber(db);

    const [entry] = await db('accounting').insert({
      file_id: req.body.file_id || null,
      invoice_number: invoiceNumber,
      type: req.body.type,
      amount: req.body.amount,
      description: req.body.description,
      due_date: req.body.due_date || null,
      status: req.body.status || 'pending',
      metadata: req.body.metadata || null,
      created_by: req.user.id,
    }).returning('*');

    // Auto-generate invoice PDF for payment entries
    if (req.body.type === 'دفعة' || req.body.type === 'رسوم') {
      try {
        let fileData = null;
        if (req.body.file_id) {
          fileData = await db('files').where({ id: req.body.file_id }).first();
        }
        const pdfResult = await generateInvoicePDF(entry, fileData);

        await db('documents').insert({
          file_id: req.body.file_id || null,
          type: 'إعلان',
          title: `فاتورة رقم ${invoiceNumber}`,
          pdf_url: pdfResult.pdfUrl,
          page_count: pdfResult.pageCount,
          metadata: { accounting_id: entry.id },
          created_by: req.user.id,
        });
      } catch (pdfError) {
        console.error('[PDF] Invoice generation failed:', pdfError.message);
        // Don't fail the request - invoice is still created
      }
    }

    res.status(201).json({ success: true, data: entry });

    logActivity(db, {
      userId: req.user.id,
      action: ACTIONS.CREATE_ACCOUNTING,
      entityType: ENTITIES.ACCOUNTING,
      entityId: entry.id,
      description: `إضافة قيد محاسبي: ${entry.type} - ${entry.invoice_number} (${parseFloat(entry.amount).toFixed(2)} DH)`,
      metadata: { type: entry.type, amount: entry.amount, invoice_number: entry.invoice_number },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/accounting/:id
 * Update accounting entry
 */
router.put('/:id', authorize('officer', 'accountant'), [
  param('id').isUUID(),
], async (req, res, next) => {
  try {
    const existing = await db('accounting').where({ id: req.params.id }).first();
    if (!existing) {
      throw new ApiError(404, 'القيد المحاسبي غير موجود');
    }

    const allowedFields = ['status', 'amount', 'description', 'due_date', 'paid_at'];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (updates.status === 'paid' && !existing.paid_at) {
      updates.paid_at = db.fn.now();
    }

    const [updated] = await db('accounting')
      .where({ id: req.params.id })
      .update(updates)
      .returning('*');

    res.json({ success: true, data: updated });

    logActivity(db, {
      userId: req.user.id,
      action: ACTIONS.UPDATE_ACCOUNTING,
      entityType: ENTITIES.ACCOUNTING,
      entityId: req.params.id,
      description: `تحديث قيد محاسبي: ${existing.invoice_number || existing.id}`,
      metadata: { updated_fields: Object.keys(updates), invoice_number: existing.invoice_number },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/accounting/:id
 * Cancel an accounting entry (soft cancel)
 */
router.delete('/:id', authorize('officer'), [
  param('id').isUUID(),
], async (req, res, next) => {
  try {
    const entry = await db('accounting').where({ id: req.params.id }).first();
    if (!entry) {
      throw new ApiError(404, 'القيد المحاسبي غير موجود');
    }

    const [cancelled] = await db('accounting')
      .where({ id: req.params.id })
      .update({ status: 'cancelled' })
      .returning('*');

    res.json({ success: true, data: cancelled });

    logActivity(db, {
      userId: req.user.id,
      action: ACTIONS.CANCEL_ACCOUNTING,
      entityType: ENTITIES.ACCOUNTING,
      entityId: req.params.id,
      description: `إلغاء قيد محاسبي: ${entry.invoice_number || entry.id} (${entry.type})`,
      metadata: { type: entry.type, invoice_number: entry.invoice_number },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
