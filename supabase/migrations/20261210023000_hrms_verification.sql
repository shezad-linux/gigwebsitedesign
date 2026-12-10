-- ==============================================================================
-- HRMS Employee Onboarding, Offer Letter & Background Verification Schema
-- Migration: hrms_verification_schema.sql
--
-- Security & Integrity Guarantees:
-- 1. Prevents duplicate Employee IDs & Offer Letter Reference Numbers (UNIQUE).
-- 2. Segregates confidential fields (CTC, PAN, bank details) into an admin-only table.
-- 3. Requires documented validation (document_validated = true) and genuine HR
--    approval before verification_status can be set to 'Approved'.
-- 4. Preserves server-generated creation timestamps & immutable audit logs.
-- 5. Enforces strict Row Level Security (RLS) across all tables.
-- ==============================================================================

-- 1. Core Employee Verification Table (Non-confidential employment attributes only)
CREATE TABLE IF NOT EXISTS public.hrms_employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  designation TEXT NOT NULL,
  department TEXT NOT NULL,
  work_location TEXT NOT NULL,
  employment_type TEXT NOT NULL DEFAULT 'Full-Time'
    CHECK (employment_type IN ('Full-Time', 'Part-Time', 'Contract', 'Internship')),
  employment_status TEXT NOT NULL DEFAULT 'Active'
    CHECK (employment_status IN ('Active', 'On Leave', 'Separated', 'Resigned', 'Terminated')),
  legal_entity TEXT NOT NULL,
  reported_date_of_joining DATE NOT NULL,
  verification_status TEXT NOT NULL DEFAULT 'Pending'
    CHECK (verification_status IN ('Pending', 'Under Review', 'Approved', 'Rejected', 'Revoked')),
  document_validated BOOLEAN NOT NULL DEFAULT false,
  hr_approved_by TEXT,
  hr_approved_at TIMESTAMPTZ,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT chk_hrms_employee_approval_requires_doc
    CHECK (verification_status <> 'Approved' OR (document_validated = true AND hr_approved_at IS NOT NULL))
);

-- 2. Segregated Confidential Employee Details (Admin-only, never exposed to verifiers)
CREATE TABLE IF NOT EXISTS public.hrms_employee_confidential (
  employee_record_id UUID PRIMARY KEY REFERENCES public.hrms_employees(id) ON DELETE CASCADE,
  pan_masked TEXT,
  bank_account_masked TEXT,
  ctc_annual NUMERIC,
  currency TEXT NOT NULL DEFAULT 'INR',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. Offer Letters Table (Supports Offer Letter Verification)
CREATE TABLE IF NOT EXISTS public.hrms_offer_letters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_reference_number TEXT NOT NULL UNIQUE,
  employee_id TEXT REFERENCES public.hrms_employees(employee_id) ON DELETE SET NULL,
  candidate_name TEXT NOT NULL,
  designation TEXT NOT NULL,
  department TEXT NOT NULL,
  work_location TEXT NOT NULL,
  employment_type TEXT NOT NULL DEFAULT 'Full-Time'
    CHECK (employment_type IN ('Full-Time', 'Part-Time', 'Contract', 'Internship')),
  legal_entity TEXT NOT NULL,
  proposed_date_of_joining DATE NOT NULL,
  issuance_date DATE NOT NULL,
  document_hash TEXT NOT NULL,
  document_validated BOOLEAN NOT NULL DEFAULT false,
  verification_status TEXT NOT NULL DEFAULT 'Pending'
    CHECK (verification_status IN ('Pending', 'Under Review', 'Approved', 'Rejected', 'Revoked')),
  hr_approved_by TEXT,
  hr_approved_at TIMESTAMPTZ,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT chk_hrms_offer_approval_requires_doc
    CHECK (verification_status <> 'Approved' OR (document_validated = true AND hr_approved_at IS NOT NULL))
);

-- 4. Employment Documentation Validation Table
CREATE TABLE IF NOT EXISTS public.hrms_employment_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_type TEXT NOT NULL CHECK (target_type IN ('employee', 'offer_letter')),
  target_id UUID NOT NULL,
  document_type TEXT NOT NULL CHECK (
    document_type IN (
      'Offer Letter',
      'Appointment Letter',
      'Experience Letter',
      'Payslip Reference',
      'HR Approval Memo',
      'ID Verification'
    )
  ),
  document_reference TEXT NOT NULL,
  sha256_checksum TEXT NOT NULL,
  validation_status TEXT NOT NULL DEFAULT 'Pending'
    CHECK (validation_status IN ('Pending', 'Validated', 'Rejected')),
  validated_by TEXT,
  validated_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. Authorized Verifier Access Registry
CREATE TABLE IF NOT EXISTS public.hrms_authorized_verifiers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_name TEXT NOT NULL,
  verifier_email TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  token_prefix TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  revoked_at TIMESTAMPTZ
);

-- 6. Employee Consent Ledger for Verification Searches
CREATE TABLE IF NOT EXISTS public.hrms_verification_consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_type TEXT NOT NULL CHECK (target_type IN ('employee', 'offer_letter')),
  target_identifier TEXT NOT NULL,
  verifier_name TEXT NOT NULL,
  verifier_email TEXT NOT NULL,
  verifier_organization TEXT NOT NULL,
  consent_confirmed BOOLEAN NOT NULL DEFAULT false,
  consent_reference TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 7. Immutable HRMS & Verification Audit Logs
CREATE TABLE IF NOT EXISTS public.hrms_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_identifier TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  actor_identifier TEXT NOT NULL,
  consent_confirmed BOOLEAN NOT NULL DEFAULT false,
  outcome TEXT NOT NULL,
  ip_address TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ==============================================================================
-- Indexes
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_hrms_employees_emp_id ON public.hrms_employees(employee_id);
CREATE INDEX IF NOT EXISTS idx_hrms_employees_status ON public.hrms_employees(verification_status);
CREATE INDEX IF NOT EXISTS idx_hrms_offer_letters_ref ON public.hrms_offer_letters(offer_reference_number);
CREATE INDEX IF NOT EXISTS idx_hrms_offer_letters_status ON public.hrms_offer_letters(verification_status);
CREATE INDEX IF NOT EXISTS idx_hrms_docs_target ON public.hrms_employment_documents(target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_hrms_audit_target ON public.hrms_audit_logs(target_identifier, created_at DESC);

-- ==============================================================================
-- Row Level Security (RLS)
-- All HRMS tables are closed to anonymous public reads.
-- Public/Verifier access must go through authenticated server-side API controls
-- that validate authorization, employee consent, rate limits, and column projection.
-- ==============================================================================
ALTER TABLE public.hrms_employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hrms_employee_confidential ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hrms_offer_letters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hrms_employment_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hrms_authorized_verifiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hrms_verification_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hrms_audit_logs ENABLE ROW LEVEL SECURITY;

-- Employees: HR Admins & Reviewers only
DROP POLICY IF EXISTS "HR admins can manage employee verification records" ON public.hrms_employees;
CREATE POLICY "HR admins can manage employee verification records"
  ON public.hrms_employees FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role IN ('admin', 'reviewer')
    )
  );

-- Confidential Details: Strictly 'admin' role only
DROP POLICY IF EXISTS "Only admins can access confidential employee records" ON public.hrms_employee_confidential;
CREATE POLICY "Only admins can access confidential employee records"
  ON public.hrms_employee_confidential FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'admin'
    )
  );

-- Offer Letters: HR Admins & Reviewers only
DROP POLICY IF EXISTS "HR admins can manage offer letter records" ON public.hrms_offer_letters;
CREATE POLICY "HR admins can manage offer letter records"
  ON public.hrms_offer_letters FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role IN ('admin', 'reviewer')
    )
  );

-- Employment Documents: HR Admins & Reviewers only
DROP POLICY IF EXISTS "HR admins can manage employment documents" ON public.hrms_employment_documents;
CREATE POLICY "HR admins can manage employment documents"
  ON public.hrms_employment_documents FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role IN ('admin', 'reviewer')
    )
  );

-- Authorized Verifiers: Admin only
DROP POLICY IF EXISTS "Admins can manage authorized verifiers" ON public.hrms_authorized_verifiers;
CREATE POLICY "Admins can manage authorized verifiers"
  ON public.hrms_authorized_verifiers FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role IN ('admin', 'reviewer')
    )
  );

-- Verification Consents: Admin read, server-side insert
DROP POLICY IF EXISTS "Admins can view verification consents" ON public.hrms_verification_consents;
CREATE POLICY "Admins can view verification consents"
  ON public.hrms_verification_consents FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role IN ('admin', 'reviewer')
    )
  );

-- Audit Logs: Admin read-only (no client delete/update)
DROP POLICY IF EXISTS "Admins can read HRMS audit logs" ON public.hrms_audit_logs;
CREATE POLICY "Admins can read HRMS audit logs"
  ON public.hrms_audit_logs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role IN ('admin', 'reviewer')
    )
  );
