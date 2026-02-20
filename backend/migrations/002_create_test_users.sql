-- ============================================================================
-- Create Test Users for All Roles
-- Run this in Supabase SQL Editor after Phase 1 migration
-- ============================================================================

-- Note: You cannot directly insert into auth.users via SQL in Supabase
-- Instead, use the Supabase Dashboard or this SQL to create users via API

-- This script creates test accounts for:
-- 1. Admin (admin@studentstay.com / Admin123!)
-- 2. Manager (manager@studentstay.com / Manager123!)
-- 3. Parent (parent@studentstay.com / Parent123!)
-- 4. Student (student@studentstay.com / Student123!)

-- ============================================================================
-- INSTRUCTIONS TO CREATE TEST USERS
-- ============================================================================

/*
METHOD 1: Via Supabase Dashboard (Recommended)
-----------------------------------------------
1. Go to: Authentication → Users
2. Click "Add User" (or "Invite")
3. Enter email and password
4. After user is created, go to Table Editor → profiles
5. Update the role column for that user

CREATE THESE USERS:
- admin@studentstay.com (password: Admin123!)
- manager@studentstay.com (password: Manager123!)
- parent@studentstay.com (password: Parent123!)
- student@studentstay.com (password: Student123!)

Then run the SQL below to update their roles.
*/

-- ============================================================================
-- After creating users in Dashboard, run this to set their roles
-- ============================================================================

-- Update Admin role
UPDATE profiles 
SET role = 'admin'
WHERE id = (
  SELECT id FROM auth.users 
  WHERE email = 'admin@studentstay.com'
);

-- Update Manager role
UPDATE profiles 
SET role = 'manager'
WHERE id = (
  SELECT id FROM auth.users 
  WHERE email = 'manager@studentstay.com'
);

-- Update Parent role
UPDATE profiles 
SET role = 'parent'
WHERE id = (
  SELECT id FROM auth.users 
  WHERE email = 'parent@studentstay.com'
);

-- Student role is already default, but just to be sure:
UPDATE profiles 
SET role = 'student'
WHERE id = (
  SELECT id FROM auth.users 
  WHERE email = 'student@studentstay.com'
);

-- ============================================================================
-- Verify the users were created correctly
-- ============================================================================

SELECT 
  p.id,
  au.email,
  p.full_name,
  p.role,
  p.status,
  p.created_at
FROM profiles p
JOIN auth.users au ON au.id = p.id
WHERE au.email IN (
  'admin@studentstay.com',
  'manager@studentstay.com', 
  'parent@studentstay.com',
  'student@studentstay.com'
)
ORDER BY p.role;

-- ============================================================================
-- METHOD 2: Using Supabase Admin API (Advanced)
-- ============================================================================

/*
If you want to create users programmatically, use this Node.js script:

```javascript
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'YOUR_SUPABASE_URL',
  'YOUR_SERVICE_ROLE_KEY' // NOT the anon key!
);

async function createTestUsers() {
  const users = [
    { email: 'admin@studentstay.com', password: 'Admin123!', role: 'admin', name: 'Admin User' },
    { email: 'manager@studentstay.com', password: 'Manager123!', role: 'manager', name: 'Manager User' },
    { email: 'parent@studentstay.com', password: 'Parent123!', role: 'parent', name: 'Parent User' },
    { email: 'student@studentstay.com', password: 'Student123!', role: 'student', name: 'Student User' },
  ];

  for (const user of users) {
    const { data, error } = await supabase.auth.admin.createUser({
      email: user.email,
      password: user.password,
      email_confirm: true,
      user_metadata: {
        full_name: user.name,
        role: user.role,
      }
    });
    
    if (error) {
      console.error(`Error creating ${user.email}:`, error);
    } else {
      console.log(`Created ${user.email}`);
    }
  }
}

createTestUsers();
```
*/
