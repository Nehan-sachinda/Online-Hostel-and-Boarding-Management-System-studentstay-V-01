/**
 * Create Test Users for StudentStay
 * 
 * This script creates test accounts for all user roles
 * 
 * Usage:
 * 1. Install dependencies: npm install @supabase/supabase-js dotenv
 * 2. Set environment variables in .env
 * 3. Run: node createTestUsers.js
 */

require('dotenv').config({ path: '../frontend/.env.local' });
const { createClient } = require('@supabase/supabase-js');

// Get credentials from environment
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing environment variables!');
  console.error('Make sure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set');
  console.error('\nGet your Service Role Key from:');
  console.error('Supabase Dashboard → Settings → API → service_role key (secret)');
  process.exit(1);
}

// Create admin client
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// Test users to create
const testUsers = [
  { 
    email: 'admin@studentstay.com', 
    password: 'Admin123!', 
    role: 'admin', 
    name: 'System Administrator',
    phone: '+94771234001'
  },
  { 
    email: 'manager@studentstay.com', 
    password: 'Manager123!', 
    role: 'manager', 
    name: 'Hostel Manager',
    phone: '+94771234002'
  },
  { 
    email: 'parent@studentstay.com', 
    password: 'Parent123!', 
    role: 'parent', 
    name: 'Parent Guardian',
    phone: '+94771234003'
  },
  { 
    email: 'student@studentstay.com', 
    password: 'Student123!', 
    role: 'student', 
    name: 'Test Student',
    phone: '+94771234004'
  },
];

async function createTestUsers() {
  console.log('🚀 Creating test users...\n');

  for (const user of testUsers) {
    try {
      // Check if user already exists
      const { data: existingUser } = await supabase.auth.admin.listUsers();
      const userExists = existingUser?.users?.some(u => u.email === user.email);

      if (userExists) {
        console.log(`⚠️  User ${user.email} already exists, skipping...`);
        continue;
      }

      // Create user via admin API
      const { data, error } = await supabase.auth.admin.createUser({
        email: user.email,
        password: user.password,
        email_confirm: true,
        user_metadata: {
          full_name: user.name,
          role: user.role,
          phone: user.phone,
        }
      });

      if (error) {
        console.error(`❌ Error creating ${user.email}:`, error.message);
      } else {
        console.log(`✅ Created ${user.role.toUpperCase()}: ${user.email}`);
        console.log(`   Password: ${user.password}`);
        console.log(`   Name: ${user.name}\n`);
      }
    } catch (err) {
      console.error(`❌ Unexpected error for ${user.email}:`, err.message);
    }
  }

  console.log('\n✨ Test user creation complete!\n');
  console.log('📝 Login Credentials:');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  testUsers.forEach(user => {
    console.log(`${user.role.toUpperCase().padEnd(8)} | ${user.email.padEnd(30)} | ${user.password}`);
  });
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

// Run the script
createTestUsers().catch(console.error);
