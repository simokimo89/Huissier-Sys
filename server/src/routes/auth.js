import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { body, validationResult } from 'express-validator';
import db from '../config/database.js';
import { authenticate, authorize, generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../middleware/auth.js';
import { ApiError } from '../middleware/errorHandler.js';
import { logActivity, ACTIONS, ENTITIES } from '../utils/activityLogger.js';

const router = Router();

/**
 * POST /api/auth/login
 * Authenticate user and return JWT tokens
 */
router.post('/login', [
  body('email').isEmail().withMessage('البريد الإلكتروني غير صالح'),
  body('password').notEmpty().withMessage('كلمة المرور مطلوبة'),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ApiError(400, 'خطأ في التحقق من صحة البيانات', errors.array());
    }

    const { email, password } = req.body;

    const user = await db('users')
      .where({ email, is_active: true })
      .first();

    if (!user) {
      throw new ApiError(401, 'البريد الإلكتروني أو كلمة المرور غير صحيحة');
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      throw new ApiError(401, 'البريد الإلكتروني أو كلمة المرور غير صحيحة');
    }

    // Update last login
    await db('users').where({ id: user.id }).update({ last_login_at: db.fn.now() });

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    // Store refresh token
    await db('refresh_tokens').insert({
      user_id: user.id,
      token: refreshToken,
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    });

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          full_name: user.full_name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          badge_number: user.badge_number,
        },
        accessToken,
        refreshToken,
      },
    });

    // Log login activity
    logActivity(db, {
      userId: user.id,
      action: ACTIONS.LOGIN,
      entityType: ENTITIES.AUTH,
      description: `تسجيل دخول: ${user.full_name}`,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/auth/register
 * Create a new user (officer only)
 */
router.post('/register', authenticate, authorize('officer'), [
  body('full_name').notEmpty().withMessage('الاسم الكامل مطلوب'),
  body('email').isEmail().withMessage('البريد الإلكتروني غير صالح'),
  body('password').isLength({ min: 8 }).withMessage('كلمة المرور يجب أن تكون 8 أحرف على الأقل'),
  body('role').isIn(['officer', 'assistant', 'accountant']).withMessage('الدور غير صالح'),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ApiError(400, 'خطأ في التحقق من صحة البيانات', errors.array());
    }

    const { full_name, email, password, role, phone, badge_number } = req.body;

    // Check if user exists
    const existing = await db('users').where({ email }).first();
    if (existing) {
      throw new ApiError(409, 'البريد الإلكتروني موجود بالفعل');
    }

    const password_hash = await bcrypt.hash(password, 12);

    const [user] = await db('users').insert({
      full_name,
      email,
      password_hash,
      role,
      phone,
      badge_number,
    }).returning(['id', 'full_name', 'email', 'role', 'phone', 'badge_number']);

    res.status(201).json({
      success: true,
      data: user,
    });

    // Log user creation
    logActivity(db, {
      userId: req.user.id,
      action: ACTIONS.CREATE_USER,
      entityType: ENTITIES.USER,
      entityId: user.id,
      description: `إنشاء مستخدم جديد: ${user.full_name} (${user.role})`,
      metadata: { role: user.role },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/auth/me
 * Get current authenticated user profile
 */
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await db('users')
      .select('id', 'full_name', 'email', 'role', 'phone', 'badge_number', 'avatar_url', 'is_active', 'last_login_at', 'created_at')
      .where({ id: req.user.id })
      .first();

    if (!user) {
      throw new ApiError(404, 'المستخدم غير موجود');
    }

    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/auth/refresh
 * Refresh access token using refresh token
 */
router.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      throw new ApiError(400, 'Refresh token is required');
    }

    const decoded = verifyRefreshToken(refreshToken);
    if (!decoded) {
      throw new ApiError(401, 'Invalid or expired refresh token');
    }

    // Check if token exists in DB and is not revoked
    const storedToken = await db('refresh_tokens')
      .where({ token: refreshToken, is_revoked: false })
      .first();

    if (!storedToken) {
      throw new ApiError(401, 'Refresh token has been revoked');
    }

    const user = await db('users').where({ id: decoded.id, is_active: true }).first();
    if (!user) {
      throw new ApiError(401, 'User not found or inactive');
    }

    // Revoke old token
    await db('refresh_tokens').where({ id: storedToken.id }).update({ is_revoked: true });

    // Generate new tokens
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);

    await db('refresh_tokens').insert({
      user_id: user.id,
      token: newRefreshToken,
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    res.json({
      success: true,
      data: { accessToken: newAccessToken, refreshToken: newRefreshToken },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/auth/profile
 * Update current user profile
 */
router.put('/profile', authenticate, [
  body('full_name').optional().notEmpty().withMessage('الاسم الكامل مطلوب'),
  body('phone').optional(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ApiError(400, 'خطأ في التحقق من صحة البيانات', errors.array());
    }

    const allowedFields = ['full_name', 'phone'];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      throw new ApiError(400, 'لا توجد بيانات للتحديث');
    }

    const [user] = await db('users')
      .where({ id: req.user.id })
      .update(updates)
      .returning(['id', 'full_name', 'email', 'role', 'phone', 'badge_number', 'avatar_url', 'updated_at']);

    res.json({ success: true, data: user, message: 'تم تحديث الملف الشخصي بنجاح' });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/auth/password
 * Change current user password
 */
router.put('/password', authenticate, [
  body('current_password').notEmpty().withMessage('كلمة المرور الحالية مطلوبة'),
  body('new_password').isLength({ min: 8 }).withMessage('كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل'),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ApiError(400, 'خطأ في التحقق من صحة البيانات', errors.array());
    }

    const { current_password, new_password } = req.body;

    const user = await db('users').where({ id: req.user.id }).first();
    if (!user) {
      throw new ApiError(404, 'المستخدم غير موجود');
    }

    const isMatch = await bcrypt.compare(current_password, user.password_hash);
    if (!isMatch) {
      throw new ApiError(400, 'كلمة المرور الحالية غير صحيحة');
    }

    const password_hash = await bcrypt.hash(new_password, 12);
    await db('users').where({ id: req.user.id }).update({ password_hash });

    res.json({ success: true, message: 'تم تغيير كلمة المرور بنجاح' });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/auth/logout
 * Revoke refresh token
 */
router.post('/logout', authenticate, async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      await db('refresh_tokens').where({ token: refreshToken }).update({ is_revoked: true });
    }
    res.json({ success: true, message: 'تم تسجيل الخروج بنجاح' });
  } catch (error) {
    next(error);
  }
});

// ════════════════════════════════════════════════════════════════
// User Management (Officer Only)
// ════════════════════════════════════════════════════════════════

/**
 * GET /api/auth/users
 * List all users (officer only)
 */
router.get('/users', authenticate, authorize('officer'), async (req, res, next) => {
  try {
    const { search, role, status, page = 1, limit = 50 } = req.query;

    let query = db('users')
      .select('id', 'full_name', 'email', 'role', 'phone', 'badge_number', 'avatar_url', 'is_active', 'last_login_at', 'created_at')
      .orderBy('created_at', 'desc');

    if (search) {
      query = query.where(function() {
        this.where('full_name', 'ilike', `%${search}%`)
          .orWhere('email', 'ilike', `%${search}%`)
          .orWhere('phone', 'ilike', `%${search}%`);
      });
    }

    if (role) {
      query = query.where({ role });
    }

    if (status === 'active') {
      query = query.where({ is_active: true });
    } else if (status === 'inactive') {
      query = query.where({ is_active: false });
    }

    // Get total count
    const [{ count }] = await query.clone().count('* as count');
    const total = parseInt(count, 10);

    // Apply pagination
    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const users = await query.limit(parseInt(limit, 10)).offset(offset);

    res.json({
      success: true,
      data: users,
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        totalPages: Math.ceil(total / parseInt(limit, 10)),
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/auth/users/:id
 * Get a specific user (officer only)
 */
router.get('/users/:id', authenticate, authorize('officer'), async (req, res, next) => {
  try {
    const user = await db('users')
      .select('id', 'full_name', 'email', 'role', 'phone', 'badge_number', 'avatar_url', 'is_active', 'last_login_at', 'created_at', 'updated_at')
      .where({ id: req.params.id })
      .first();

    if (!user) {
      throw new ApiError(404, 'المستخدم غير موجود');
    }

    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/auth/users/:id
 * Update a user's profile, role, or status (officer only)
 */
router.put('/users/:id', authenticate, authorize('officer'), [
  body('full_name').optional().notEmpty().withMessage('الاسم الكامل مطلوب'),
  body('email').optional().isEmail().withMessage('البريد الإلكتروني غير صالح'),
  body('role').optional().isIn(['officer', 'assistant', 'accountant']).withMessage('الدور غير صالح'),
  body('phone').optional(),
  body('badge_number').optional(),
  body('is_active').optional().isBoolean().withMessage('حالة النشاط غير صالحة'),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ApiError(400, 'خطأ في التحقق من صحة البيانات', errors.array());
    }

    // Check user exists
    const existing = await db('users').where({ id: req.params.id }).first();
    if (!existing) {
      throw new ApiError(404, 'المستخدم غير موجود');
    }

    // Check email uniqueness if updating email
    if (req.body.email && req.body.email !== existing.email) {
      const emailExists = await db('users').where({ email: req.body.email }).whereNot({ id: req.params.id }).first();
      if (emailExists) {
        throw new ApiError(409, 'البريد الإلكتروني موجود بالفعل');
      }
    }

    const allowedFields = ['full_name', 'email', 'role', 'phone', 'badge_number', 'is_active'];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      throw new ApiError(400, 'لا توجد بيانات للتحديث');
    }

    const [user] = await db('users')
      .where({ id: req.params.id })
      .update(updates)
      .returning(['id', 'full_name', 'email', 'role', 'phone', 'badge_number', 'avatar_url', 'is_active', 'updated_at']);

    res.json({ success: true, data: user, message: 'تم تحديث المستخدم بنجاح' });

    // Log user update
    logActivity(db, {
      userId: req.user.id,
      action: ACTIONS.UPDATE_USER,
      entityType: ENTITIES.USER,
      entityId: req.params.id,
      description: `تحديث بيانات المستخدم: ${existing.full_name}`,
      metadata: { updated_fields: Object.keys(updates) },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/auth/users/:id
 * Soft-delete (deactivate) a user (officer only)
 */
router.delete('/users/:id', authenticate, authorize('officer'), async (req, res, next) => {
  try {
    const user = await db('users').where({ id: req.params.id }).first();
    if (!user) {
      throw new ApiError(404, 'المستخدم غير موجود');
    }

    // Cannot deactivate yourself
    if (req.params.id === req.user.id) {
      throw new ApiError(400, 'لا يمكنك إلغاء تنشيط حسابك الخاص');
    }

    await db('users').where({ id: req.params.id }).update({ is_active: !user.is_active });

    res.json({
      success: true,
      message: user.is_active
        ? 'تم إلغاء تنشيط المستخدم بنجاح'
        : 'تم إعادة تنشيط المستخدم بنجاح',
      data: { id: req.params.id, is_active: !user.is_active },
    });

    // Log user toggle
    logActivity(db, {
      userId: req.user.id,
      action: ACTIONS.TOGGLE_USER,
      entityType: ENTITIES.USER,
      entityId: req.params.id,
      description: user.is_active
        ? `إلغاء تنشيط المستخدم: ${user.full_name}`
        : `إعادة تنشيط المستخدم: ${user.full_name}`,
      metadata: { was_active: user.is_active, now_active: !user.is_active },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
