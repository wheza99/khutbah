export interface Document {
  id: string; // UUID
  project_id: string; // UUID referencing projects.id
  title: string | null;
  content: Paragraph[]; // Array of paragraphs instead of single markdown string
  template: 'jumat' | 'taraweh' | null;
  version: number; // Current version number
  created_at: string; // ISO timestamp
  updated_at: string; // ISO timestamp
  updated_by?: string | null; // UUID referencing auth.users.id
}

// Paragraph structure
export interface Paragraph {
  id: string; // UUID or index
  content: string; // Markdown content for this paragraph
  type: 'heading' | 'paragraph' | 'quran_verse' | 'doa';
  order: number; // Position in document
}

// Document version history
export interface DocumentVersion {
  id: string; // UUID
  document_id: string; // UUID referencing documents.id
  version: number;
  content: Paragraph[];
  title: string | null;
  template: 'jumat' | 'taraweh' | null;
  change_summary: string | null;
  prompt: string | null;
  created_by: string; // UUID referencing auth.users.id
  created_at: string; // ISO timestamp
}

// Template structure info
export interface TemplateStructure {
  name: string;
  khutbah_1: {
    min_paragraphs: number;
    max_paragraphs: number;
    sections: string[];
  };
  khutbah_2: {
    min_paragraphs: number;
    max_paragraphs: number;
    sections: string[];
  };
}
