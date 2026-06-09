import knex from 'knex';
import knexConfig from '../../knexfile.js';

const environment = process.env.NODE_ENV || 'development';
const config = knexConfig[environment];

const db = knex(config);

/**
 * Test the database connection
 */
export async function testConnection() {
  try {
    await db.raw('SELECT 1 AS result');
    console.log('[DB] Database connection established successfully');
    return true;
  } catch (error) {
    console.error('[DB] Database connection failed:', error.message);
    return false;
  }
}

/**
 * Get database instance
 */
export function getDB() {
  return db;
}

/**
 * Close the database connection gracefully
 */
export async function closeConnection() {
  await db.destroy();
  console.log('[DB] Database connection closed');
}

export default db;
