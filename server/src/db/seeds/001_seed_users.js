import bcrypt from 'bcryptjs';

/**
 * Seed initial users for development/testing
 * Password for all users: Password123!
 */
export async function seed(knex) {
  const hashedPassword = await bcrypt.hash('Password123!', 12);

  // Delete existing entries
  await knex('refresh_tokens').del();
  await knex('sync_queue').del();
  await knex('accounting').del();
  await knex('documents').del();
  await knex('media').del();
  await knex('reports').del();
  await knex('files').del();
  await knex('users').del();

  // Insert seed users
  await knex('users').insert([
    {
      id: 'a0000000-0000-0000-0000-000000000001',
      full_name: 'المفوض أحمد الكبير',
      email: 'officer@huissier.ma',
      password_hash: hashedPassword,
      role: 'officer',
      phone: '+212601111111',
      badge_number: 'OFF-001',
      is_active: true,
    },
    {
      id: 'a0000000-0000-0000-0000-000000000002',
      full_name: 'المساعد كريم الفاسي',
      email: 'assistant@huissier.ma',
      password_hash: hashedPassword,
      role: 'assistant',
      phone: '+212602222222',
      badge_number: 'AST-001',
      is_active: true,
    },
    {
      id: 'a0000000-0000-0000-0000-000000000003',
      full_name: 'المحاسبة سارة المراكشية',
      email: 'accountant@huissier.ma',
      password_hash: hashedPassword,
      role: 'accountant',
      phone: '+212603333333',
      badge_number: 'ACC-001',
      is_active: true,
    },
  ]);

  // Seed sample files
  await knex('files').insert([
    {
      id: 'b0000000-0000-0000-0000-000000000001',
      file_number: '2025/001',
      type: 'تبليغ',
      plaintiff_name: 'أحمد البكري',
      defendant_name: 'محمد الفاسي',
      subject: 'تبليغ أمر بالأداء',
      description: 'تبليغ رسمي بأمر الأداء الصادر عن المحكمة الابتدائية',
      status: 'open',
      court_name: 'المحكمة الابتدائية بالدار البيضاء',
      decision_number: '2025/1234',
      decision_date: '2025-05-15',
      address: '12 زنقة مولاي يوسف، الدار البيضاء',
      assigned_to: 'a0000000-0000-0000-0000-000000000001',
      created_by: 'a0000000-0000-0000-0000-000000000001',
    },
    {
      id: 'b0000000-0000-0000-0000-000000000002',
      file_number: '2025/002',
      type: 'تنفيذ',
      plaintiff_name: 'فاطمة المراكشي',
      defendant_name: 'عمر السوسي',
      subject: 'تنفيذ حكم بفسخ عقد الكراء',
      description: 'تنفيذ قرار المحكمة بفسخ عقد الكراء وإخلاء المحل',
      status: 'open',
      court_name: 'المحكمة الابتدائية بمراكش',
      decision_number: '2025/5678',
      decision_date: '2025-05-20',
      address: '45 شارع محمد السادس، مراكش',
      assigned_to: 'a0000000-0000-0000-0000-000000000001',
      created_by: 'a0000000-0000-0000-0000-000000000001',
    },
  ]);
}
