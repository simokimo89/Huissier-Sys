/**
 * Initial database schema for Huissier Judicial Bailiff Office
 * 
 * Tables:
 * - users: System users with role-based access
 * - files: Legal case files
 * - reports: Judicial minutes and field reports
 * - media: Photo/video attachments
 * - documents: Generated PDF legal documents
 * - accounting: Financial ledger entries
 * - sync_queue: Offline synchronization log
 * - refresh_tokens: JWT refresh token storage
 *
 * SQLite-compatible version.
 */

export function up(knex) {
  return knex.schema
    // 1. Users table
    .createTable('users', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw("(lower(hex(randomblob(16))))"));
      table.string('full_name', 150).notNullable();
      table.string('email', 100).unique().notNullable();
      table.string('password_hash', 255).notNullable();
      table.string('role', 50).notNullable().defaultTo('assistant');
      table.string('phone', 20);
      table.string('badge_number', 50).unique();
      table.string('avatar_url', 500);
      table.boolean('is_active').notNullable().defaultTo(true);
      table.timestamp('last_login_at');
      table.timestamps(true, true);
    })

    // 2. Files (case tracking)
    .createTable('files', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw("(lower(hex(randomblob(16))))"));
      table.string('file_number', 50).unique().notNullable();
      table.string('type', 50).notNullable();
      table.string('plaintiff_name', 200).notNullable();
      table.string('defendant_name', 200).notNullable();
      table.string('subject', 500);
      table.text('description');
      table.string('status', 50).notNullable().defaultTo('draft');
      table.string('court_name', 200);
      table.string('decision_number', 100);
      table.date('decision_date');
      table.string('address', 500);
      table.decimal('amount', 12, 2);
      table.text('encrypted_data');
      table.uuid('assigned_to').references('id').inTable('users').onDelete('SET NULL');
      table.uuid('created_by').notNullable().references('id').inTable('users').onDelete('RESTRICT');
      table.timestamps(true, true);
      table.timestamp('deleted_at');

      table.index('file_number');
      table.index('status');
      table.index('assigned_to');
      table.index('created_by');
    })

    // 3. Reports (judicial minutes / field reports)
    .createTable('reports', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw("(lower(hex(randomblob(16))))"));
      table.uuid('file_id').notNullable().references('id').inTable('files').onDelete('CASCADE');
      table.string('type', 50).notNullable();
      table.text('content').notNullable();
      table.text('metadata');
      table.string('status', 50).notNullable().defaultTo('draft');
      table.uuid('signed_by').references('id').inTable('users').onDelete('SET NULL');
      table.timestamp('signed_at');
      table.string('signature_hash', 255);
      table.uuid('created_by').notNullable().references('id').inTable('users').onDelete('RESTRICT');
      table.timestamps(true, true);
      table.timestamp('deleted_at');

      table.index('file_id');
      table.index('status');
      table.index('created_by');
    })

    // 4. Media attachments (field photos)
    .createTable('media', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw("(lower(hex(randomblob(16))))"));
      table.uuid('file_id').references('id').inTable('files').onDelete('CASCADE');
      table.uuid('report_id').references('id').inTable('reports').onDelete('SET NULL');
      table.string('filename', 255).notNullable();
      table.string('mime_type', 50).notNullable();
      table.integer('size_bytes').notNullable();
      table.string('storage_url', 1000);
      table.text('data_base64');
      table.text('metadata');
      table.uuid('created_by').notNullable().references('id').inTable('users').onDelete('RESTRICT');
      table.timestamp('created_at').defaultTo(knex.fn.now());

      table.index('file_id');
      table.index('report_id');
    })

    // 5. Documents (generated PDFs)
    .createTable('documents', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw("(lower(hex(randomblob(16))))"));
      table.uuid('file_id').notNullable().references('id').inTable('files').onDelete('CASCADE');
      table.uuid('report_id').references('id').inTable('reports').onDelete('SET NULL');
      table.string('type', 50).notNullable();
      table.string('title', 300).notNullable();
      table.text('content_html');
      table.string('pdf_url', 1000);
      table.integer('page_count');
      table.text('metadata');
      table.uuid('created_by').notNullable().references('id').inTable('users').onDelete('RESTRICT');
      table.timestamp('created_at').defaultTo(knex.fn.now());

      table.index('file_id');
      table.index('type');
    })

    // 6. Accounting / Financial ledger
    .createTable('accounting', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw("(lower(hex(randomblob(16))))"));
      table.uuid('file_id').references('id').inTable('files').onDelete('SET NULL');
      table.string('invoice_number', 50).unique();
      table.string('type', 50).notNullable();
      table.decimal('amount', 12, 2).notNullable();
      table.text('description').notNullable();
      table.string('status', 50).notNullable().defaultTo('pending');
      table.date('due_date');
      table.date('paid_at');
      table.text('metadata');
      table.uuid('created_by').notNullable().references('id').inTable('users').onDelete('RESTRICT');
      table.timestamps(true, true);

      table.index('file_id');
      table.index('status');
      table.index('type');
    })

    // 7. Sync queue for offline synchronization
    .createTable('sync_queue', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw("(lower(hex(randomblob(16))))"));
      table.string('client_id', 100).notNullable();
      table.string('action', 50).notNullable();
      table.string('table_name', 50).notNullable();
      table.uuid('record_id').notNullable();
      table.text('data').notNullable();
      table.string('status', 50).notNullable().defaultTo('pending');
      table.text('error_message');
      table.integer('retry_count').notNullable().defaultTo(0);
      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.timestamp('processed_at');

      table.index('client_id');
      table.index('status');
      table.index('created_at');
    })

    // 8. Refresh tokens for JWT
    .createTable('refresh_tokens', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw("(lower(hex(randomblob(16))))"));
      table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
      table.string('token', 500).unique().notNullable();
      table.timestamp('expires_at').notNullable();
      table.boolean('is_revoked').notNullable().defaultTo(false);
      table.timestamp('created_at').defaultTo(knex.fn.now());

      table.index('user_id');
      table.index('token');
    });
}

export function down(knex) {
  return knex.schema
    .dropTableIfExists('refresh_tokens')
    .dropTableIfExists('sync_queue')
    .dropTableIfExists('accounting')
    .dropTableIfExists('documents')
    .dropTableIfExists('media')
    .dropTableIfExists('reports')
    .dropTableIfExists('files')
    .dropTableIfExists('users');
}
