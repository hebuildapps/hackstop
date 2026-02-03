-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Companies table
CREATE TABLE companies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  tier TEXT NOT NULL CHECK (tier IN ('high', 'medium', 'low')) DEFAULT 'medium',
  logo_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_hunted TIMESTAMPTZ
);

-- Challenges table
CREATE TABLE challenges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  challenge_name TEXT NOT NULL,
  link TEXT NOT NULL,
  deadline TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('open', 'closed')) DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_checked TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(company_id, challenge_name)
);

-- Scrape targets table
CREATE TABLE scrape_targets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(company_id, url)
);

-- Indexes for performance
CREATE INDEX idx_challenges_company_id ON challenges(company_id);
CREATE INDEX idx_challenges_status ON challenges(status);
CREATE INDEX idx_challenges_deadline ON challenges(deadline);
CREATE INDEX idx_scrape_targets_company_id ON scrape_targets(company_id);
CREATE INDEX idx_scrape_targets_is_active ON scrape_targets(is_active);

-- Updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at trigger to tables
CREATE TRIGGER update_companies_updated_at BEFORE UPDATE ON companies
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_challenges_updated_at BEFORE UPDATE ON challenges
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Enable Realtime for challenges table
ALTER PUBLICATION supabase_realtime ADD TABLE challenges;

-- Row Level Security (RLS) - Enable for all tables
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE scrape_targets ENABLE ROW LEVEL SECURITY;

-- Public read access for companies and challenges
CREATE POLICY "Public read access for companies"
  ON companies FOR SELECT
  USING (true);

CREATE POLICY "Public read access for challenges"
  ON challenges FOR SELECT
  USING (true);

-- Service role full access
CREATE POLICY "Service role full access to companies"
  ON companies FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Service role full access to challenges"
  ON challenges FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Service role full access to scrape_targets"
  ON scrape_targets FOR ALL
  USING (auth.role() = 'service_role');

-- Insert some sample data
INSERT INTO companies (name, tier) VALUES
  ('Google', 'high'),
  ('Microsoft', 'high'),
  ('JPMorgan Chase', 'high'),
  ('Flipkart', 'high'),
  ('Amazon', 'medium'),
  ('Meta', 'medium');
