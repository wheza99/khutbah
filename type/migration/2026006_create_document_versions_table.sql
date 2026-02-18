-- =====================================================
-- Migration: Create document_versions table
-- Description: Stores version history for documents
-- =====================================================

-- Create document_versions table
CREATE TABLE IF NOT EXISTS document_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL,
    version INTEGER NOT NULL,
    content JSONB NOT NULL DEFAULT '[]'::jsonb,
    title VARCHAR(255),
    template VARCHAR(50),
    change_summary TEXT NULL,
    prompt TEXT NULL,
    created_by UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    CONSTRAINT fk_document_versions_document 
        FOREIGN KEY (document_id) 
        REFERENCES documents(id) 
        ON DELETE CASCADE,
    CONSTRAINT fk_document_versions_created_by 
        FOREIGN KEY (created_by) 
        REFERENCES auth.users(id) 
        ON DELETE RESTRICT,
    CONSTRAINT uk_document_version 
        UNIQUE (document_id, version),
    CONSTRAINT chk_document_versions_version_positive 
        CHECK (version >= 1)
);

-- Indexes
CREATE INDEX idx_document_versions_document_id ON document_versions(document_id);
CREATE INDEX idx_document_versions_created_at ON document_versions(created_at DESC);

-- Enable RLS
ALTER TABLE document_versions ENABLE ROW LEVEL SECURITY;

-- Comments
COMMENT ON TABLE document_versions IS 'Stores version history for khutbah documents';
COMMENT ON COLUMN document_versions.content IS 'JSON array of paragraph objects';
COMMENT ON COLUMN document_versions.change_summary IS 'Summary of changes made in this version';
COMMENT ON COLUMN document_versions.prompt IS 'Original user prompt that triggered this version';

-- Add version column to documents table if not exists
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'documents' AND column_name = 'version'
    ) THEN
        ALTER TABLE documents ADD COLUMN version INTEGER NOT NULL DEFAULT 1;
        ALTER TABLE documents ADD CONSTRAINT chk_documents_version_positive CHECK (version >= 1);
    END IF;
END $$;

-- Trigger function to auto-create version on document update
CREATE OR REPLACE FUNCTION create_document_version()
RETURNS TRIGGER AS $$
DECLARE
    v_change_summary TEXT;
BEGIN
    -- Only create version if content actually changed
    IF OLD.content IS DISTINCT FROM NEW.content THEN
        -- Increment version
        NEW.version := OLD.version + 1;
        
        -- Build change summary based on diff
        IF jsonb_array_length(NEW.content) > jsonb_array_length(OLD.content) THEN
            v_change_summary := 'Added ' || (jsonb_array_length(NEW.content) - jsonb_array_length(OLD.content)) || ' paragraph(s)';
        ELSIF jsonb_array_length(NEW.content) < jsonb_array_length(OLD.content) THEN
            v_change_summary := 'Removed ' || (jsonb_array_length(OLD.content) - jsonb_array_length(NEW.content)) || ' paragraph(s)';
        ELSE
            v_change_summary := 'Modified content';
        END IF;
        
        -- Insert new version
        INSERT INTO document_versions (
            document_id,
            version,
            content,
            title,
            template,
            change_summary,
            prompt,
            created_by
        ) VALUES (
            NEW.id,
            NEW.version,
            NEW.content,
            NEW.title,
            NEW.template,
            v_change_summary,
            NULL, -- prompt will be set manually when coming from AI
            NEW.updated_by
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop existing trigger if exists, then create new one
DROP TRIGGER IF EXISTS create_document_version_trigger ON documents;
CREATE TRIGGER create_document_version_trigger
    BEFORE UPDATE ON documents
    FOR EACH ROW
    EXECUTE FUNCTION create_document_version();

-- Add updated_by column to documents if not exists
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'documents' AND column_name = 'updated_by'
    ) THEN
        ALTER TABLE documents ADD COLUMN updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;
    END IF;
END $$;
