import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { body, param, validationResult } from 'express-validator';
import db from '../config/database.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { ApiError } from '../middleware/errorHandler.js';
import { sanitizeFilename } from '../utils/helpers.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, '../../uploads');

// Ensure upload directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Multer storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const name = sanitizeFilename(path.basename(file.originalname, ext));
    cb(null, `${name}_${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760') }, // 10MB default
  fileFilter: (req, file, cb) => {
    const allowedMimes = [
      'image/jpeg', 'image/png', 'image/webp', 'image/gif',
      'application/pdf',
      'video/mp4', 'video/webm',
    ];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('نوع الملف غير مسموح به'));
    }
  },
});

const router = Router();

router.use(authenticate);

/**
 * POST /api/media/upload
 * Upload media file (photo, video, document)
 */
router.post('/upload', authorize('officer', 'assistant'), upload.single('file'), [
  body('file_id').optional().isUUID(),
  body('report_id').optional().isUUID(),
], async (req, res, next) => {
  try {
    if (!req.file) {
      throw new ApiError(400, 'الملف مطلوب');
    }

    // Verify file exists if provided
    if (req.body.file_id) {
      const file = await db('files').where({ id: req.body.file_id }).first();
      if (!file) throw new ApiError(404, 'الملف غير موجود');
    }

    const [media] = await db('media').insert({
      file_id: req.body.file_id || null,
      report_id: req.body.report_id || null,
      filename: req.file.originalname,
      mime_type: req.file.mimetype,
      size_bytes: req.file.size,
      storage_url: `/uploads/${req.file.filename}`,
      metadata: req.body.metadata ? JSON.parse(req.body.metadata) : null,
      created_by: req.user.id,
    }).returning('*');

    res.status(201).json({ success: true, data: media });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/media/upload-base64
 * Upload media as base64 string (for offline sync)
 */
router.post('/upload-base64', authorize('officer', 'assistant'), [
  body('file_id').optional().isUUID(),
  body('report_id').optional().isUUID(),
  body('filename').notEmpty(),
  body('mime_type').notEmpty(),
  body('data_base64').notEmpty(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ApiError(400, 'خطأ في التحقق من صحة البيانات', errors.array());
    }

    // Decode base64 and save to disk
    const buffer = Buffer.from(req.body.data_base64, 'base64');
    const ext = path.extname(req.body.filename);
    const name = sanitizeFilename(path.basename(req.body.filename, ext));
    const storedFilename = `${name}_${Date.now()}${ext}`;
    const filePath = path.join(UPLOAD_DIR, storedFilename);
    fs.writeFileSync(filePath, buffer);

    const [media] = await db('media').insert({
      file_id: req.body.file_id || null,
      report_id: req.body.report_id || null,
      filename: req.body.filename,
      mime_type: req.body.mime_type,
      size_bytes: buffer.length,
      storage_url: `/uploads/${storedFilename}`,
      metadata: req.body.metadata || null,
      created_by: req.user.id,
    }).returning('*');

    res.status(201).json({ success: true, data: media });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/media/:id
 * Get media metadata
 */
router.get('/:id', [
  param('id').isUUID(),
], async (req, res, next) => {
  try {
    const media = await db('media')
      .select('media.*', db.raw("creator.full_name as created_by_name"))
      .leftJoin('users as creator', 'media.created_by', 'creator.id')
      .where('media.id', req.params.id)
      .first();

    if (!media) {
      throw new ApiError(404, 'الملف غير موجود');
    }

    res.json({ success: true, data: media });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/media/:id
 * Delete media
 */
router.delete('/:id', authorize('officer'), [
  param('id').isUUID(),
], async (req, res, next) => {
  try {
    const media = await db('media').where({ id: req.params.id }).first();
    if (!media) {
      throw new ApiError(404, 'الملف غير موجود');
    }

    // Delete physical file
    const filePath = path.join(UPLOAD_DIR, path.basename(media.storage_url));
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await db('media').where({ id: req.params.id }).del();
    res.json({ success: true, message: 'تم حذف الملف بنجاح' });
  } catch (error) {
    next(error);
  }
});

export default router;
