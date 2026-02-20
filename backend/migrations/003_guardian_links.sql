-- ============================================================================
-- Phase 2: Parent-Student Linking & Invite System
-- StudentStay - Hostel Management System
-- ============================================================================

-- Create enum types
-- ============================================================================

-- Guardian link status enumeration
CREATE TYPE guardian_link_status AS ENUM (
  'pending',
  'active',
  'revoked'
);

-- Create guardian_links table
-- ============================================================================

CREATE TABLE guardian_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  parent_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status guardian_link_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  
  -- Prevent duplicate active links for same student-parent pair
  CONSTRAINT unique_active_guardian_link 
    UNIQUE (student_id, parent_id, status) 
    DEFERRABLE INITIALLY DEFERRED,
  
  -- Prevent self-linking (student cannot be their own parent)
  CONSTRAINT no_self_linking 
    CHECK (student_id != parent_id)
);

-- Create indexes for performance
-- ============================================================================

CREATE INDEX idx_guardian_links_student_id ON guardian_links(student_id);
CREATE INDEX idx_guardian_links_parent_id ON guardian_links(parent_id);
CREATE INDEX idx_guardian_links_status ON guardian_links(status);
CREATE INDEX idx_guardian_links_student_status ON guardian_links(student_id, status);

-- Create guardian_invites table
-- ============================================================================

CREATE TABLE guardian_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  parent_email TEXT NOT NULL,
  token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  
  -- Ensure email is stored in lowercase
  CONSTRAINT email_lowercase 
    CHECK (parent_email = LOWER(parent_email))
);

-- Create indexes for guardian_invites
-- ============================================================================

CREATE INDEX idx_guardian_invites_student_id ON guardian_invites(student_id);
CREATE INDEX idx_guardian_invites_parent_email ON guardian_invites(parent_email);
CREATE INDEX idx_guardian_invites_token ON guardian_invites(token);
CREATE INDEX idx_guardian_invites_expires_at ON guardian_invites(expires_at);

-- Partial unique index: prevent duplicate pending invites for same student+email
CREATE UNIQUE INDEX idx_guardian_invites_unique_pending
  ON guardian_invites(student_id, parent_email)
  WHERE used_at IS NULL;

-- Trigger to ensure email is lowercase before insert/update
-- ============================================================================

CREATE OR REPLACE FUNCTION normalize_parent_email()
RETURNS TRIGGER AS $$
BEGIN
  NEW.parent_email = LOWER(TRIM(NEW.parent_email));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER normalize_parent_email_trigger
  BEFORE INSERT OR UPDATE ON guardian_invites
  FOR EACH ROW
  EXECUTE FUNCTION normalize_parent_email();

-- Enable Row Level Security (RLS)
-- ============================================================================

ALTER TABLE guardian_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE guardian_invites ENABLE ROW LEVEL SECURITY;

-- RLS Policies for guardian_invites
-- ============================================================================

-- Students can view their own invites
CREATE POLICY "students_select_own_invites"
ON guardian_invites
FOR SELECT
TO authenticated
USING (student_id = auth.uid());

-- Parents can view invites sent to their email (unused and not expired)
CREATE POLICY "parents_select_their_invites"
ON guardian_invites
FOR SELECT
TO authenticated
USING (
  parent_email = normalize_email((SELECT email FROM auth.users WHERE id = auth.uid()))
  AND used_at IS NULL
  AND expires_at > now()
);

-- Admins can view all invites
CREATE POLICY "admins_select_all_invites"
ON guardian_invites
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- Students can create invites for themselves only (via RPC)
CREATE POLICY "students_insert_own_invites"
ON guardian_invites
FOR INSERT
TO authenticated
WITH CHECK (student_id = auth.uid());

-- No direct UPDATE allowed (RPC handles used_at)
-- No direct DELETE allowed

-- RLS Policies for guardian_links
-- ============================================================================

-- Parents can view their active guardian links
CREATE POLICY "parents_select_own_links"
ON guardian_links
FOR SELECT
TO authenticated
USING (
  parent_id = auth.uid()
  AND status = 'active'
);

-- Students can view their guardian links
CREATE POLICY "students_select_own_links"
ON guardian_links
FOR SELECT
TO authenticated
USING (student_id = auth.uid());

-- Admins can view all guardian links
CREATE POLICY "admins_select_all_links"
ON guardian_links
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- No direct INSERT/UPDATE/DELETE for normal users (RPC handles operations)

-- Parent-scoped views for accessing linked student data
-- ============================================================================

-- View: Basic student info for parent's linked students
CREATE OR REPLACE VIEW parent_linked_students AS
SELECT
  gl.student_id,
  sp.full_name,
  sp.phone
FROM guardian_links gl
JOIN student_profiles sp ON sp.user_id = gl.student_id
WHERE gl.parent_id = auth.uid()
  AND gl.status = 'active';

-- View: Full profile info for parent's linked students
CREATE OR REPLACE VIEW parent_linked_student_profiles AS
SELECT
  p.id,
  p.email,
  p.role,
  p.status,
  p.created_at,
  p.updated_at,
  sp.full_name,
  sp.date_of_birth,
  sp.gender,
  sp.phone,
  sp.emergency_contact,
  sp.address,
  sp.city,
  sp.state,
  sp.pincode,
  sp.aadhar_number,
  sp.profile_photo_url,
  sp.document_urls
FROM guardian_links gl
JOIN profiles p ON p.id = gl.student_id
JOIN student_profiles sp ON sp.user_id = gl.student_id
WHERE gl.parent_id = auth.uid()
  AND gl.status = 'active';

COMMENT ON VIEW parent_linked_students IS 'Returns basic student info for active guardian links of the current parent';
COMMENT ON VIEW parent_linked_student_profiles IS 'Returns full student profile info for active guardian links of the current parent';

-- Helper functions
-- ============================================================================

-- Normalize email address (trim and lowercase)
CREATE OR REPLACE FUNCTION normalize_email(email TEXT)
RETURNS TEXT AS $$
BEGIN
  RETURN LOWER(TRIM(email));
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Generate secure invite token (URL-safe, 43 characters)
CREATE OR REPLACE FUNCTION generate_invite_token()
RETURNS TEXT AS $$
BEGIN
  -- gen_random_bytes(32) produces 32 random bytes
  -- encode as base64 produces 43 characters (URL-safe variant without padding)
  -- Replace URL-unsafe characters: + → -, / → _, remove = padding
  RETURN REPLACE(REPLACE(TRIM(TRAILING '=' FROM encode(gen_random_bytes(32), 'base64')), '+', '-'), '/', '_');
END;
$$ LANGUAGE plpgsql VOLATILE;

-- RPC function to create guardian invite
-- ============================================================================

CREATE OR REPLACE FUNCTION create_guardian_invite(
  parent_email TEXT,
  expires_in_hours INT DEFAULT 72
)
RETURNS JSON AS $$
DECLARE
  current_user_id UUID;
  current_user_role TEXT;
  normalized_email TEXT;
  new_token TEXT;
  new_expires_at TIMESTAMPTZ;
  existing_invite guardian_invites;
  new_invite guardian_invites;
BEGIN
  -- Set search_path for security
  SET search_path = public, pg_temp;
  
  -- Validate authentication
  current_user_id := auth.uid();
  IF current_user_id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Authentication required'
    );
  END IF;
  
  -- Verify user is a student
  SELECT role INTO current_user_role
  FROM profiles
  WHERE id = current_user_id;
  
  IF current_user_role IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'User profile not found'
    );
  END IF;
  
  IF current_user_role != 'student' THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Only students can create guardian invites'
    );
  END IF;
  
  -- Validate expires_in_hours
  IF expires_in_hours < 1 OR expires_in_hours > 720 THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Expiration time must be between 1 and 720 hours (30 days)'
    );
  END IF;
  
  -- Normalize email
  normalized_email := normalize_email(parent_email);
  
  IF normalized_email IS NULL OR normalized_email = '' THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Valid parent email is required'
    );
  END IF;
  
  -- Prevent self-invite (check if parent_email matches current user's email)
  IF EXISTS (
    SELECT 1 FROM auth.users
    WHERE id = current_user_id AND email = normalized_email
  ) THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Cannot invite yourself as a guardian'
    );
  END IF;
  
  -- Check for existing unused, non-expired invite
  SELECT * INTO existing_invite
  FROM guardian_invites
  WHERE student_id = current_user_id
    AND parent_email = normalized_email
    AND used_at IS NULL
    AND expires_at > now()
  ORDER BY created_at DESC
  LIMIT 1;
  
  -- If valid existing invite found, return it (idempotent)
  IF FOUND THEN
    RETURN json_build_object(
      'success', true,
      'invite_id', existing_invite.id,
      'token', existing_invite.token,
      'expires_at', existing_invite.expires_at,
      'parent_email', existing_invite.parent_email,
      'message', 'Existing valid invite returned'
    );
  END IF;
  
  -- Generate new token and expiration
  new_token := generate_invite_token();
  new_expires_at := now() + (expires_in_hours || ' hours')::INTERVAL;
  
  -- Create new invite
  INSERT INTO guardian_invites (
    student_id,
    parent_email,
    token,
    expires_at
  )
  VALUES (
    current_user_id,
    normalized_email,
    new_token,
    new_expires_at
  )
  RETURNING * INTO new_invite;
  
  -- Return success with invite details
  RETURN json_build_object(
    'success', true,
    'invite_id', new_invite.id,
    'token', new_invite.token,
    'expires_at', new_invite.expires_at,
    'parent_email', new_invite.parent_email,
    'message', 'Guardian invite created successfully'
  );
  
EXCEPTION
  WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'error', SQLERRM
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function to accept guardian invite
-- ============================================================================

CREATE OR REPLACE FUNCTION accept_guardian_invite(invite_token TEXT)
RETURNS JSON AS $$
DECLARE
  current_user_id UUID;
  current_user_email TEXT;
  current_user_role TEXT;
  normalized_user_email TEXT;
  invite_record guardian_invites;
  existing_link guardian_links;
  new_link guardian_links;
BEGIN
  -- Set search_path for security
  SET search_path = public, pg_temp;
  
  -- Validate authentication
  current_user_id := auth.uid();
  IF current_user_id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Authentication required'
    );
  END IF;
  
  -- Get current user's email and role
  SELECT email INTO current_user_email
  FROM auth.users
  WHERE id = current_user_id;
  
  SELECT role INTO current_user_role
  FROM profiles
  WHERE id = current_user_id;
  
  IF current_user_role IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'User profile not found'
    );
  END IF;
  
  -- Verify user is a parent
  IF current_user_role != 'parent' THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Only parents can accept guardian invites'
    );
  END IF;
  
  -- Normalize current user's email
  normalized_user_email := normalize_email(current_user_email);
  
  -- Validate and retrieve invite
  SELECT * INTO invite_record
  FROM guardian_invites
  WHERE token = invite_token
    AND used_at IS NULL
    AND expires_at > now();
  
  IF NOT FOUND THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Invalid, expired, or already used invite'
    );
  END IF;
  
  -- Verify invite is for this parent's email
  IF normalized_user_email != invite_record.parent_email THEN
    RETURN json_build_object(
      'success', false,
      'error', 'This invite was not sent to your email address'
    );
  END IF;
  
  -- Check if an active guardian link already exists
  SELECT * INTO existing_link
  FROM guardian_links
  WHERE student_id = invite_record.student_id
    AND parent_id = current_user_id
    AND status = 'active';
  
  IF FOUND THEN
    -- Mark invite as used and return existing link (idempotent)
    UPDATE guardian_invites
    SET used_at = now()
    WHERE id = invite_record.id;
    
    RETURN json_build_object(
      'success', true,
      'link_id', existing_link.id,
      'student_id', existing_link.student_id,
      'parent_id', existing_link.parent_id,
      'status', existing_link.status,
      'message', 'Guardian link already exists'
    );
  END IF;
  
  -- Create new guardian link
  INSERT INTO guardian_links (
    student_id,
    parent_id,
    status
  )
  VALUES (
    invite_record.student_id,
    current_user_id,
    'active'
  )
  RETURNING * INTO new_link;
  
  -- Mark invite as used
  UPDATE guardian_invites
  SET used_at = now()
  WHERE id = invite_record.id;
  
  -- Return success with link details
  RETURN json_build_object(
    'success', true,
    'link_id', new_link.id,
    'student_id', new_link.student_id,
    'parent_id', new_link.parent_id,
    'status', new_link.status,
    'message', 'Guardian link created successfully'
  );
  
EXCEPTION
  WHEN unique_violation THEN
    -- Race condition: link was created between our check and insert
    -- Retrieve the existing link and mark invite as used
    SELECT * INTO existing_link
    FROM guardian_links
    WHERE student_id = invite_record.student_id
      AND parent_id = current_user_id
      AND status = 'active';
    
    UPDATE guardian_invites
    SET used_at = now()
    WHERE id = invite_record.id;
    
    RETURN json_build_object(
      'success', true,
      'link_id', existing_link.id,
      'student_id', existing_link.student_id,
      'parent_id', existing_link.parent_id,
      'status', existing_link.status,
      'message', 'Guardian link already exists'
    );
  WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'error', SQLERRM
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Comments for documentation
-- ============================================================================

COMMENT ON TABLE guardian_links IS 'Links between students and their parent/guardian accounts';
COMMENT ON COLUMN guardian_links.student_id IS 'References the student profile';
COMMENT ON COLUMN guardian_links.parent_id IS 'References the parent/guardian profile';
COMMENT ON COLUMN guardian_links.status IS 'Link status: pending, active, or revoked';

COMMENT ON TABLE guardian_invites IS 'Invitation tokens for parents to link with student accounts';
COMMENT ON COLUMN guardian_invites.student_id IS 'Student who sent the invite';
COMMENT ON COLUMN guardian_invites.parent_email IS 'Email of the invited parent (stored lowercase)';
COMMENT ON COLUMN guardian_invites.token IS 'Unique secure token for the invite';
COMMENT ON COLUMN guardian_invites.expires_at IS 'When the invite expires';
COMMENT ON COLUMN guardian_invites.used_at IS 'When the invite was accepted (NULL if pending)';

COMMENT ON FUNCTION normalize_email(TEXT) IS 'Normalizes email by trimming whitespace and converting to lowercase';
COMMENT ON FUNCTION generate_invite_token() IS 'Generates a secure URL-safe random token for guardian invites (43 chars)';
COMMENT ON FUNCTION create_guardian_invite(TEXT, INT) IS 'Creates a guardian invite for a parent (student only, idempotent)';
COMMENT ON FUNCTION accept_guardian_invite(TEXT) IS 'Accepts a guardian invite and creates the link';
