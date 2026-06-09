/**
 * Activity Logger
 * Centralized helper for recording user actions across the system
 */

/**
 * Log a user action to the activity_log table
 *
 * @param {object} db - Knex database instance
 * @param {object} params
 * @param {string} params.userId - UUID of the acting user
 * @param {string} params.action - Activity action enum value
 * @param {string} params.entityType - Activity entity enum value
 * @param {string} [params.entityId] - UUID of the related entity
 * @param {string} params.description - Arabic description of the action
 * @param {object} [params.metadata] - Optional JSON metadata
 * @returns {Promise<object>} The created activity log entry
 */
export async function logActivity(db, { userId, action, entityType, entityId = null, description, metadata = null }) {
  try {
    const [entry] = await db('activity_log').insert({
      user_id: userId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      description,
      metadata: metadata ? JSON.stringify(metadata) : null,
    }).returning('*');

    return entry;
  } catch (error) {
    console.error('[Activity Log] Failed to log action:', error.message);
    // Don't throw — logging should never break the main operation
    return null;
  }
}

/**
 * Action type constants for consistent usage
 */
export const ACTIONS = {
  LOGIN: 'login',
  CREATE_USER: 'create_user',
  UPDATE_USER: 'update_user',
  TOGGLE_USER: 'toggle_user',
  CREATE_FILE: 'create_file',
  UPDATE_FILE: 'update_file',
  DELETE_FILE: 'delete_file',
  CREATE_REPORT: 'create_report',
  SIGN_REPORT: 'sign_report',
  DELETE_REPORT: 'delete_report',
  CREATE_ACCOUNTING: 'create_accounting',
  UPDATE_ACCOUNTING: 'update_accounting',
  CANCEL_ACCOUNTING: 'cancel_accounting',
};

/**
 * Entity type constants
 */
export const ENTITIES = {
  AUTH: 'auth',
  USER: 'user',
  FILE: 'file',
  REPORT: 'report',
  ACCOUNTING: 'accounting',
};
