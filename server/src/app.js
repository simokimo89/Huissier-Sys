import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';
import apiRoutes from './routes/index.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();

// --- Security Middleware ---

// Helmet for security headers
app.use(helmet({
  contentSecurityPolicy: false, // Disabled for API - enable in production with proper config
  crossOriginEmbedderPolicy: false,
}));

// CORS configuration
const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';
app.use(cors({
  origin: corsOrigin.split(',').map(o => o.trim()),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'طلبات كثيرة جداً، الرجاء المحاولة لاحقاً',
  },
});

app.use('/api/', limiter);

// Auth endpoints get stricter rate limit
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: {
    success: false,
    message: 'محاولات تسجيل دخول كثيرة جداً، الرجاء المحاولة لاحقاً',
  },
});

app.use('/api/auth/login', authLimiter);

// --- Parse Middleware ---
app.use(express.json({ limit: '50mb' })); // Large limit for base64 media uploads
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// --- Logging ---
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// --- Static Files (uploaded media & generated PDFs) ---
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// --- API Routes ---
app.use('/api', apiRoutes);

// --- Error Handling ---
app.use(notFound);
app.use(errorHandler);

export default app;
