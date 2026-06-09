/**
 * Paginate query results
 */
export function paginate(page = 1, limit = 20) {
  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
  const offset = (pageNum - 1) * limitNum;
  return { page: pageNum, limit: limitNum, offset };
}

/**
 * Build paginated response
 */
export function paginatedResponse(data, total, page, limit) {
  return {
    success: true,
    data,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

/**
 * Generate a unique file number for the bailiff case files
 * Format: YEAR/SEQUENTIAL (e.g., 2025/142)
 */
export async function generateFileNumber(knex) {
  const year = new Date().getFullYear();
  const result = await knex('files')
    .where('file_number', 'like', `${year}/%`)
    .max(knex.raw(`CAST(SPLIT_PART(file_number, '/', 2) AS INTEGER)`))
    .first();

  const maxNum = result?.max || 0;
  const nextNum = maxNum + 1;
  return `${year}/${String(nextNum).padStart(3, '0')}`;
}

/**
 * Generate invoice number
 * Format: INV-YEAR-SEQ
 */
export async function generateInvoiceNumber(knex) {
  const year = new Date().getFullYear();
  const result = await knex('accounting')
    .where('invoice_number', 'like', `INV-${year}-%`)
    .max(knex.raw(`CAST(SPLIT_PART(invoice_number, '-', 3) AS INTEGER)`))
    .first();

  const maxNum = result?.max || 0;
  const nextNum = maxNum + 1;
  return `INV-${year}-${String(nextNum).padStart(5, '0')}`;
}

/**
 * Sanitize file name for uploads
 */
export function sanitizeFilename(filename) {
  return filename
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .toLowerCase();
}

import crypto from 'crypto';

/**
 * Generate a cryptographically secure UUID v4
 */
export function generateUUID() {
  return crypto.randomUUID();
}
