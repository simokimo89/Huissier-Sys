/**
 * Migration 002: Activity Log
 * Tracks user actions across the system for audit and monitoring
 *
 * SQLite-compatible version.
 */
export function up(knex) {
  return knex.schema
    .createTable('activity_log', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw("(lower(hex(randomblob(16))))"));
      table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
      table.string('action', 50).notNullable();
      table.string('entity_type', 50).notNullable();
      table.uuid('entity_id');
      table.string('description', 500).notNullable();
      table.text('metadata');
      table.timestamp('created_at').defaultTo(knex.fn.now());

      table.index('user_id');
      table.index('action');
      table.index('entity_type');
      table.index('entity_id');
      table.index('created_at');
    });
}

export function down(knex) {
  return knex.schema
    .dropTableIfExists('activity_log');
}
