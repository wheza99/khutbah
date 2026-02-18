-- Migration: 2026004_create_documents_table.sql
-- Description: Create documents table for storing khutbah documents

-- 1. Drop existing table if needed (for development)
-- DROP TABLE IF EXISTS documents;

-- 2. Create documents table
CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title VARCHAR(255),
  content JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of paragraphs
  template VARCHAR(50) CHECK (template IN ('jumat', 'taraweh')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(project_id)
);

-- 3. Create index for fast lookup by project
CREATE INDEX IF NOT EXISTS idx_documents_project_id ON documents(project_id);

-- 4. Create trigger function for auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 5. Create trigger for documents table
DROP TRIGGER IF EXISTS update_documents_updated_at ON documents;
CREATE TRIGGER update_documents_updated_at 
    BEFORE UPDATE ON documents 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- 6. Add comments
COMMENT ON TABLE documents IS 'Stores khutbah documents for each project';
COMMENT ON COLUMN documents.content IS 'JSON array of paragraph objects with id, content, type, order';
COMMENT ON COLUMN documents.template IS 'Type of khutbah template: jumat or taraweh';

-- 7. Paragraph structure reference:
-- Each paragraph in content JSONB:
-- {
--   "id": "uuid",
--   "content": "markdown text",
--   "type": "heading|paragraph|quran_verse|doa",
--   "order": 0
-- }
