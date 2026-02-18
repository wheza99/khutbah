-- Migration: 2026005_alter_documents_content_to_jsonb.sql
-- Description: Alter documents.content from TEXT to JSONB for paragraph array structure

-- 1. Drop the existing documents table (since we're in development)
-- WARNING: This will delete existing data
DROP TABLE IF EXISTS documents;

-- 2. Recreate documents table with JSONB content
CREATE TABLE documents (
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
CREATE INDEX idx_documents_project_id ON documents(project_id);

-- 4. Create trigger for auto-update updated_at
CREATE TRIGGER update_documents_updated_at 
    BEFORE UPDATE ON documents 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- 5. Add comments
COMMENT ON TABLE documents IS 'Stores khutbah documents for each project';
COMMENT ON COLUMN documents.content IS 'JSON array of paragraph objects: {id, content, type, order}';
COMMENT ON COLUMN documents.template IS 'Type of khutbah template: jumat or taraweh';

-- Paragraph structure reference:
-- {
--   "id": "p-xxxxxxxx",
--   "content": "markdown text",
--   "type": "heading|paragraph|quran_verse|doa",
--   "order": 0
-- }
