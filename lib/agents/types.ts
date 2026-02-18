// Agent types for multi-agent khutbah generation

import { Document, Paragraph } from "@/type/interface/document";

// ============================================
// Orchestrator Types
// ============================================

export type UserIntent =
  | "create_khutbah" // "Buat khutbah tentang sabar"
  | "modify_khutbah" // "Edit paragraf pertama"
  | "add_verse" // "Tambahkan ayat tentang sabar"
  | "query_info" // "Apa ayat tentang sabar?"
  | "change_template" // "Ubah ke format taraweh"
  | "unknown";

export interface ConversationMessage {
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: Date;
  toolCalls?: ToolCallResult[];
}

export interface ConversationContext {
  documentId: string | null;
  currentDocument: Document | null;
  history: ConversationMessage[];
  metadata: {
    projectId: string;
    createdAt: Date;
    lastActivity: Date;
    version: number;
  };
}

// ============================================
// Tool Calling Types
// ============================================

export interface GenerateKhutbahToolParams {
  action: "create" | "modify" | "add_verse" | "change_template" | "insert_paragraph" | "delete_paragraph";
  instructions: string;
  template?: "jumat" | "taraweh";
  current_document?: {
    paragraphs: Paragraph[];
    template: string | null;
  };
  theme?: string;
  surah?: string;
  ayat?: string;
  target_paragraph_id?: string; // For modify/delete action
  insert_after_id?: string; // For insert_paragraph - insert after this paragraph
  insert_before_id?: string; // For insert_paragraph - insert before this paragraph
}

export interface ToolCallResult {
  name: string;
  success: boolean;
  result?: unknown;
  error?: string;
}

// ============================================
// Generator Types
// ============================================

export interface GeneratorInput {
  action: "create" | "modify" | "add_verse" | "change_template" | "insert_paragraph" | "delete_paragraph";
  instructions: string;
  template?: "jumat" | "taraweh";
  current_document?: {
    paragraphs: Paragraph[];
    template: string | null;
  };
  theme?: string;
  surah?: string;
  ayat?: string;
  target_paragraph_id?: string;
  insert_after_id?: string;
  insert_before_id?: string;
}

export interface GeneratorOutput {
  paragraphs: Paragraph[];
  template: "jumat" | "taraweh";
  title?: string;
  changes: string[];
  verses_used: Array<{
    surah: string;
    ayat: string;
    paragraph_id: string;
  }>;
  warnings?: string[];
}

// ============================================
// API Types
// ============================================

export interface GenerateRequest {
  project_id: string;
  document_id?: string;
  prompt: string;
  context?: {
    template?: "jumat" | "taraweh";
    conversation_history?: Array<{
      role: "user" | "assistant";
      content: string;
    }>;
  };
}

export interface GenerateResponse {
  success: boolean;
  data?: {
    document_id: string;
    is_new: boolean;
    message: string;
    document: Document;
    changes: string[];
  };
  error?: {
    code: string;
    message: string;
    retryable?: boolean;
  };
}

// ============================================
// Error Types
// ============================================

export enum AgentErrorType {
  PARSE_ERROR = "PARSE_ERROR",
  GENERATION_FAILED = "GENERATION_FAILED",
  VALIDATION_ERROR = "VALIDATION_ERROR",
  RATE_LIMITED = "RATE_LIMITED",
  TIMEOUT = "TIMEOUT",
  UNKNOWN = "UNKNOWN",
}

export interface AgentError {
  type: AgentErrorType;
  message: string;
  retryable: boolean;
  details?: unknown;
}
