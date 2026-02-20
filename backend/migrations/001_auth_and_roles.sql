-- ============================================================================
-- Phase 1: Authentication & Role Management
-- StudentStay - Hostel Management System
-- ============================================================================

-- Create enum types
-- ============================================================================

-- User role enumeration
CREATE TYPE user_role AS ENUM (
  'student',
  'parent',
  'manager',
  'admin'
);

-- User status enumeration
CREATE TYPE user_status AS ENUM (
  'active',
  'suspended'
);

-- Create profiles table
-- ============================================================================

CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT,
  role user_role NOT NULL,
  status user_status NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create indexes for performance
-- ============================================================================

CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_status ON profiles(status);
CREATE INDEX idx_profiles_created_at ON profiles(created_at);

-- Create updated_at trigger function
-- ============================================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Attach trigger to profiles table
-- ============================================================================

CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Auto-create profile on user signup
-- ============================================================================

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (
    id,
    full_name,
    phone,
    role,
    status
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.raw_user_meta_data->>'phone',
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'student'),
    'active'
  );
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't block user creation
    RAISE WARNING 'Failed to create profile for user %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Attach trigger to auth.users table
-- ============================================================================

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- Enable Row Level Security (RLS)
-- ============================================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles table
-- ============================================================================

-- Users can view their own profile
CREATE POLICY "Users can view own profile"
  ON profiles
  FOR SELECT
  USING (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY "Users can update own profile"
  ON profiles
  FOR UPDATE
  USING (auth.uid() = id);

-- Admins can view all profiles
CREATE POLICY "Admins can view all profiles"
  ON profiles
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Admins can update all profiles
CREATE POLICY "Admins can update all profiles"
  ON profiles
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Comments for documentation
-- ============================================================================

COMMENT ON TABLE profiles IS 'User profiles linked to authentication';
COMMENT ON COLUMN profiles.id IS 'References auth.users.id';
COMMENT ON COLUMN profiles.full_name IS 'User full name';
COMMENT ON COLUMN profiles.phone IS 'Contact phone number';
COMMENT ON COLUMN profiles.role IS 'User role: student, parent, manager, or admin';
COMMENT ON COLUMN profiles.status IS 'Account status: active or suspended';
COMMENT ON COLUMN profiles.created_at IS 'Timestamp of profile creation';
COMMENT ON COLUMN profiles.updated_at IS 'Timestamp of last profile update';

-- ============================================================================
-- Role-Specific Profile Tables
-- ============================================================================

-- Student profiles (extends profiles for students)
-- ============================================================================

CREATE TABLE student_profiles (
  id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  university TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_student_profiles_university ON student_profiles(university);

COMMENT ON TABLE student_profiles IS 'Extended profile data for students';
COMMENT ON COLUMN student_profiles.id IS 'References profiles.id';
COMMENT ON COLUMN student_profiles.university IS 'University or educational institution';

-- Parent profiles (extends profiles for parents/guardians)
-- ============================================================================

CREATE TABLE parent_profiles (
  id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE parent_profiles IS 'Extended profile data for parents/guardians';
COMMENT ON COLUMN parent_profiles.id IS 'References profiles.id';

-- Manager profiles (extends profiles for hostel managers)
-- ============================================================================

CREATE TABLE manager_profiles (
  id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE manager_profiles IS 'Extended profile data for hostel managers';
COMMENT ON COLUMN manager_profiles.id IS 'References profiles.id';

-- Enable RLS on role-specific tables
-- ============================================================================

ALTER TABLE student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE parent_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE manager_profiles ENABLE ROW LEVEL SECURITY;

-- RLS Policies for student_profiles
-- ============================================================================

-- Students can view their own profile
CREATE POLICY "Users can view own student profile"
  ON student_profiles
  FOR SELECT
  USING (auth.uid() = id);

-- Students can update their own profile
CREATE POLICY "Users can update own student profile"
  ON student_profiles
  FOR UPDATE
  USING (auth.uid() = id);

-- Admins can view all student profiles
CREATE POLICY "Admins can view all student profiles"
  ON student_profiles
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- RLS Policies for parent_profiles
-- ============================================================================

-- Parents can view their own profile
CREATE POLICY "Users can view own parent profile"
  ON parent_profiles
  FOR SELECT
  USING (auth.uid() = id);

-- Parents can update their own profile
CREATE POLICY "Users can update own parent profile"
  ON parent_profiles
  FOR UPDATE
  USING (auth.uid() = id);

-- Admins can view all parent profiles
CREATE POLICY "Admins can view all parent profiles"
  ON parent_profiles
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- RLS Policies for manager_profiles
-- ============================================================================

-- Managers can view their own profile
CREATE POLICY "Users can view own manager profile"
  ON manager_profiles
  FOR SELECT
  USING (auth.uid() = id);

-- Managers can update their own profile
CREATE POLICY "Users can update own manager profile"
  ON manager_profiles
  FOR UPDATE
  USING (auth.uid() = id);

-- Admins can view all manager profiles
CREATE POLICY "Admins can view all manager profiles"
  ON manager_profiles
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Helper view for frontend role routing
-- ============================================================================

CREATE OR REPLACE VIEW current_user_profile AS
SELECT
  id,
  full_name,
  role,
  status
FROM profiles
WHERE id = auth.uid();

COMMENT ON VIEW current_user_profile IS 'Returns current logged-in user profile for frontend routing';
