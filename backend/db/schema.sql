-- Supabase / PostgreSQL Schema for Prescription DB
-- Run this in your Supabase SQL Editor

CREATE TABLE IF NOT EXISTS public.prescriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_name text NOT NULL,
  doctor_name text,
  date date,
  medicines jsonb NOT NULL DEFAULT '[]'::jsonb,
  notes text,
  confidence text DEFAULT 'low',
  raw_ocr_text text,
  image_path text,
  insights jsonb, -- Stores inferred_diagnosis, advice, warnings
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_prescriptions_patient ON public.prescriptions(patient_name);
CREATE INDEX IF NOT EXISTS idx_prescriptions_created ON public.prescriptions(created_at DESC);

-- Enable Row Level Security (RLS) but allow all operations for development
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anonymous read access"
  ON public.prescriptions
  FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Allow anonymous insert access"
  ON public.prescriptions
  FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Allow anonymous update access"
  ON public.prescriptions
  FOR UPDATE
  TO anon
  USING (true);

CREATE POLICY "Allow anonymous delete access"
  ON public.prescriptions
  FOR DELETE
  TO anon
  USING (true);
