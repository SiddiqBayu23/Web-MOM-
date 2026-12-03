-- ============================================================================
-- Incident Report & MOM Generator - Supabase Schema
-- Run this script in the Supabase SQL Editor
-- ============================================================================

-- Enable UUID generation (gen_random_uuid is built-in on PostgreSQL 13+)

-- 1. Create incident_reports table
CREATE TABLE IF NOT EXISTS public.incident_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number TEXT NOT NULL DEFAULT '',
  incident_description TEXT NOT NULL DEFAULT '',
  key_actions TEXT NOT NULL DEFAULT '',
  rca_owners TEXT NOT NULL DEFAULT '',
  severity TEXT NOT NULL DEFAULT 'P2 (High)',
  email_subject TEXT NOT NULL DEFAULT '',
  report_delivery_date TEXT NOT NULL DEFAULT '',
  room TEXT NOT NULL DEFAULT '',
  dox_type TEXT NOT NULL DEFAULT 'MSIT',
  start_datetime TEXT NOT NULL DEFAULT '',
  resolve_datetime TEXT NOT NULL DEFAULT '',
  business_impact TEXT NOT NULL DEFAULT '',
  operational_impact TEXT NOT NULL DEFAULT '',
  tickets_impacted JSONB NOT NULL DEFAULT '[]'::jsonb,
  symptoms_findings JSONB NOT NULL DEFAULT '[]'::jsonb,
  chronology_events JSONB NOT NULL DEFAULT '[]'::jsonb,
  actions JSONB NOT NULL DEFAULT '[]'::jsonb,
  next_actions JSONB NOT NULL DEFAULT '[]'::jsonb,
  root_cause TEXT NOT NULL DEFAULT '',
  related_incidents TEXT NOT NULL DEFAULT '—',
  status TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'In Review', 'Final')),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by_email TEXT DEFAULT '',
  updated_by_email TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast dashboard search & filtering
CREATE INDEX IF NOT EXISTS idx_incident_reports_ticket ON public.incident_reports (ticket_number);
CREATE INDEX IF NOT EXISTS idx_incident_reports_severity ON public.incident_reports (severity);
CREATE INDEX IF NOT EXISTS idx_incident_reports_status ON public.incident_reports (status);
CREATE INDEX IF NOT EXISTS idx_incident_reports_updated_at ON public.incident_reports (updated_at DESC);

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_incident_reports_updated_at ON public.incident_reports;
CREATE TRIGGER set_incident_reports_updated_at
  BEFORE UPDATE ON public.incident_reports
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 2. Enable Row Level Security (RLS)
ALTER TABLE public.incident_reports ENABLE ROW LEVEL SECURITY;

-- Policies: Authenticated team members can read, create, update, and delete reports
DROP POLICY IF EXISTS "Authenticated users can read incident_reports" ON public.incident_reports;
CREATE POLICY "Authenticated users can read incident_reports"
  ON public.incident_reports
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can insert incident_reports" ON public.incident_reports;
CREATE POLICY "Authenticated users can insert incident_reports"
  ON public.incident_reports
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by OR created_by IS NULL);

DROP POLICY IF EXISTS "Authenticated users can update incident_reports" ON public.incident_reports;
CREATE POLICY "Authenticated users can update incident_reports"
  ON public.incident_reports
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can delete incident_reports" ON public.incident_reports;
CREATE POLICY "Authenticated users can delete incident_reports"
  ON public.incident_reports
  FOR DELETE
  TO authenticated
  USING (true);

-- 3. Create Storage Bucket: incident-evidence
INSERT INTO storage.buckets (id, name, public)
VALUES ('incident-evidence', 'incident-evidence', true)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS Policies for incident-evidence
DROP POLICY IF EXISTS "Public read access for incident-evidence" ON storage.objects;
CREATE POLICY "Public read access for incident-evidence"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'incident-evidence');

DROP POLICY IF EXISTS "Authenticated users can upload incident-evidence" ON storage.objects;
CREATE POLICY "Authenticated users can upload incident-evidence"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'incident-evidence');

DROP POLICY IF EXISTS "Authenticated users can update incident-evidence" ON storage.objects;
CREATE POLICY "Authenticated users can update incident-evidence"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'incident-evidence');

DROP POLICY IF EXISTS "Authenticated users can delete incident-evidence" ON storage.objects;
CREATE POLICY "Authenticated users can delete incident-evidence"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'incident-evidence');
