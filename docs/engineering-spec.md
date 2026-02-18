# Engineering Specification

## Informasi Dokumen

| Field               | Value                           |
| ------------------- | ------------------------------- |
| Nama Proyek/Feature | Khutbah - Docs Section & Export |
| Versi Spec          | 1.0                             |
| Status              | Draft                           |
| Author              | Engineering Team                |
| Reviewer            | Tech Lead                       |
| Tanggal             | 18 Februari 2026                |
| PRD Reference       | [docs/prd.md](./prd.md)         |

---

## 1. Overview

### 1.1 Summary

Engineering specification untuk fitur **Docs Section** pada aplikasi Khutbah. Fitur ini menambahkan panel dokumen di sebelah kanan chat section yang memungkinkan user untuk:

1. Melihat hasil generate khutbah dalam format markdown
2. Memilih paragraf dan mengirim ke chat untuk diedit AI
3. Export dokumen ke PDF dan DOCX

### 1.2 Goals

- Implementasi split-screen layout dengan Chat Section (kiri) dan Docs Section (kanan)
- Membuat markdown editor/viewer dengan support untuk Quran reference links
- Implementasi paragraph selection yang bisa dikirim ke chat
- Integrasi dengan API export untuk PDF dan DOCX
- Menyimpan dokumen ke database dengan relasi ke project

### 1.3 Non-Goals

- ❌ Real-time collaboration (multiple users edit bersamaan)
- ❌ Image insertion dalam dokumen
- ❌ Rich text editor WYSIWYG (gunakan markdown saja)
- ❌ Custom branding di export
- ❌ Public sharing links

---

## 2. System Architecture

### 2.1 High-Level Design

```
┌─────────────────────────────────────────────────────────────────────────┐
│                     Project Detail Page (/project/[id])                 │
│  ┌─────────────────────────────┬───────────────────────────────────┐   │
│  │      Chat Section           │         Docs Section (NEW)         │   │
│  │      (flex: 0 0 75%)        │         (flex: 1)                  │   │
│  │                             │                                    │   │
│  │  ┌─────────────────────┐   │  ┌────────────────────────────┐   │   │
│  │  │ ChatBubble          │   │  │ DocsToolbar                │   │   │
│  │  │ - Messages list     │   │  │ - Export PDF/DOCX          │   │   │
│  │  │ - Markdown render   │   │  │ - Template selector        │   │   │
│  │  └─────────────────────┘   │  └────────────────────────────┘   │   │
│  │  ┌─────────────────────┐   │  ┌────────────────────────────┐   │   │
│  │  │ ChatInput           │   │  │ DocsEditor                 │   │   │
│  │  │ - Textarea          │◄──┼──│ - Markdown content         │   │   │
│  │  │ - Model selector    │   │  │ - Paragraph selection      │   │   │
│  │  │ - Send button       │   │  │ - Quran links (clickable)  │   │   │
│  │  └─────────────────────┘   │  └────────────────────────────┘   │   │
│  │                             │  ┌────────────────────────────┐   │   │
│  │  + Selected Paragraph       │  │ DocsSelectionToolbar       │   │   │
│  │    Context (NEW)            │  │ - Send to chat button      │   │   │
│  │                             │  │ - Copy button              │   │   │
│  │                             │  └────────────────────────────┘   │   │
│  └─────────────────────────────┴───────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                              API Layer                                   │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐      │
│  │ /api/chat/groq   │  │ /api/document    │  │ /api/export      │      │
│  │ (existing)       │  │ (NEW)            │  │ (NEW)            │      │
│  └──────────────────┘  └──────────────────┘  └──────────────────┘      │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                           Database (Supabase)                            │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐      │
│  │ projects         │  │ chats            │  │ documents (NEW)  │      │
│  └──────────────────┘  └──────────────────┘  └──────────────────┘      │
└─────────────────────────────────────────────────────────────────────────┘
```

### 2.2 Components

| Component            | Location                          | Technology             | Responsibility                            |
| -------------------- | --------------------------------- | ---------------------- | ----------------------------------------- |
| DocsSection          | `components/pabrik-startup/docs/` | React + TypeScript     | Container untuk docs editor               |
| DocsEditor           | `components/pabrik-startup/docs/` | React + react-markdown | Markdown viewer dengan selection          |
| DocsToolbar          | `components/pabrik-startup/docs/` | React + shadcn/ui      | Export buttons, template selector         |
| DocsSelectionToolbar | `components/pabrik-startup/docs/` | React + shadcn/ui      | Floating toolbar untuk selected text      |
| ChatInput (modified) | `components/pabrik-startup/chat/` | React                  | Tambah support selected paragraph context |
| Document API         | `app/api/document/`               | Next.js Route Handler  | CRUD dokumen                              |
| Export API           | `app/api/export/`                 | Next.js Route Handler  | Generate PDF/DOCX                         |

### 2.3 Data Flow

#### Flow 1: Generate Khutbah

```
1. User input di ChatInput
2. POST /api/chat/groq dengan messages
3. AI generate khutbah dengan ayat & hadits
4. Response ditampilkan di ChatBubble
5. User klik "Save to Docs" → POST /api/document
6. Dokumen tersimpan dan ditampilkan di DocsSection
```

#### Flow 2: Edit via Chat

```
1. User select paragraf di DocsEditor
2. DocsSelectionToolbar muncul
3. User klik "Send to Chat"
4. Selected text masuk ke ChatInput sebagai context
5. User tulis instruksi edit
6. POST /api/chat/groq dengan context
7. AI return edited paragraph
8. User apply changes ke dokumen
```

#### Flow 3: Export Document

```
1. User klik Export button di DocsToolbar
2. Pilih format (PDF/DOCX)
3. POST /api/export dengan document_id dan format
4. Server generate file menggunakan library
5. Return file download
```

---

## 3. API Specification

### 3.1 Endpoints Overview

| Method | Endpoint         | Description                | Auth |
| ------ | ---------------- | -------------------------- | ---- |
| GET    | /api/document    | Get document by project_id | ✅   |
| POST   | /api/document    | Create/update document     | ✅   |
| PUT    | /api/document    | Update document content    | ✅   |
| POST   | /api/export/pdf  | Export document to PDF     | ✅   |
| POST   | /api/export/docx | Export document to DOCX    | ✅   |

### 3.2 Endpoint Details

#### GET /api/document

**Description:** Mendapatkan dokumen berdasarkan project_id

**Headers:**

```
Cookie: supabase-session-token
```

**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project_id | string (UUID) | Yes | Project ID |

**Response 200:**

```json
{
  "status": "success",
  "document": {
    "id": "uuid",
    "project_id": "uuid",
    "title": "Khutbah Jumat - Sabar",
    "content": "# Khutbah Jumat\n\n## Khutbah 1\n\n...",
    "template": "jumat",
    "created_at": "2026-02-18T00:00:00Z",
    "updated_at": "2026-02-18T00:00:00Z"
  }
}
```

**Response 404:**

```json
{
  "status": "error",
  "error": {
    "code": "DOCUMENT_NOT_FOUND",
    "message": "Document not found for this project"
  }
}
```

#### POST /api/document

**Description:** Membuat atau update dokumen

**Request Body:**

```json
{
  "project_id": "uuid (required)",
  "title": "string (optional, max: 255)",
  "content": "string (required - markdown)",
  "template": "jumat | taraweh (optional)"
}
```

**Response 201:**

```json
{
  "status": "success",
  "document": {
    "id": "uuid",
    "project_id": "uuid",
    "title": "Khutbah Jumat - Sabar",
    "content": "# Khutbah Jumat\n\n## Khutbah 1\n\n...",
    "template": "jumat",
    "created_at": "2026-02-18T00:00:00Z",
    "updated_at": "2026-02-18T00:00:00Z"
  }
}
```

#### PUT /api/document

**Description:** Update konten dokumen yang sudah ada

**Request Body:**

```json
{
  "document_id": "uuid (required)",
  "content": "string (required - markdown)",
  "title": "string (optional)"
}
```

**Response 200:**

```json
{
  "status": "success",
  "document": {
    "id": "uuid",
    "content": "updated content...",
    "updated_at": "2026-02-18T00:00:00Z"
  }
}
```

#### POST /api/export/pdf

**Description:** Export dokumen ke PDF

**Request Body:**

```json
{
  "document_id": "uuid (required)"
}
```

**Response 200:**

```
Content-Type: application/pdf
Content-Disposition: attachment; filename="khutbah-jumat.pdf"

[binary PDF data]
```

#### POST /api/export/docx

**Description:** Export dokumen ke DOCX

**Request Body:**

```json
{
  "document_id": "uuid (required)"
}
```

**Response 200:**

```
Content-Type: application/vnd.openxmlformats-officedocument.wordprocessingml.document
Content-Disposition: attachment; filename="khutbah-jumat.docx"

[binary DOCX data]
```

### 3.3 Authentication

**Type:** Supabase Auth (Cookie-based)

Session disimpan di cookie HTTP-only dan divalidasi di setiap request melalui `createClient()` dari `@/lib/supabase/server`.

```typescript
// auth check di setiap route
const supabase = await createClient();
const {
  data: { user },
} = await supabase.auth.getUser();
if (!user) {
  return NextResponse.json(null, { status: 401 });
}
```

### 3.4 Error Codes

| Code             | HTTP Status | Description                      |
| ---------------- | ----------- | -------------------------------- |
| UNAUTHORIZED     | 401         | User tidak terauthentikasi       |
| FORBIDDEN        | 403         | User bukan anggota org project   |
| NOT_FOUND        | 404         | Document/project tidak ditemukan |
| VALIDATION_ERROR | 422         | Request validation failed        |
| EXPORT_ERROR     | 500         | Gagal generate export file       |

---

## 4. Database Design

### 4.1 Entity Relationship Diagram

```
┌──────────────────┐
│  organizations   │
├──────────────────┤
│ id (PK)          │
│ name             │
│ ...              │
└────────┬─────────┘
         │
         │ 1:N
         ▼
┌──────────────────┐       ┌──────────────────┐
│    projects      │       │     chats        │
├──────────────────┤       ├──────────────────┤
│ id (PK)          │◀──────│ project_id (FK)  │
│ org_id (FK)      │  1:N  │ id (PK)          │
│ title            │       │ role             │
│ ...              │       │ content          │
└────────┬─────────┘       │ ...              │
         │                 └──────────────────┘
         │ 1:1
         ▼
┌──────────────────┐
│   documents      │ (NEW)
├──────────────────┤
│ id (PK)          │
│ project_id (FK)  │
│ title            │
│ content          │
│ template         │
│ created_at       │
│ updated_at       │
└──────────────────┘
```

### 4.2 Schema Definition

#### Table: documents (NEW)

| Column     | Type         | Constraints                                         | Description        |
| ---------- | ------------ | --------------------------------------------------- | ------------------ |
| id         | UUID         | PRIMARY KEY, DEFAULT gen_random_uuid()              | Unique identifier  |
| project_id | UUID         | NOT NULL, REFERENCES projects(id) ON DELETE CASCADE | Project reference  |
| title      | VARCHAR(255) | NULL                                                | Document title     |
| content    | TEXT         | NOT NULL                                            | Markdown content   |
| template   | VARCHAR(50)  | NULL, CHECK IN ('jumat', 'taraweh')                 | Template type      |
| created_at | TIMESTAMPTZ  | NOT NULL, DEFAULT NOW()                             | Creation timestamp |
| updated_at | TIMESTAMPTZ  | NOT NULL, DEFAULT NOW()                             | Update timestamp   |

**Indexes:**

- `idx_documents_project_id` ON (project_id) - Untuk lookup by project

**Constraints:**

- `UNIQUE(project_id)` - One document per project

### 4.3 Migrations

```sql
-- Migration: 2026003_create_documents_table.sql

CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title VARCHAR(255),
  content TEXT NOT NULL DEFAULT '',
  template VARCHAR(50) CHECK (template IN ('jumat', 'taraweh')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(project_id)
);

-- Index for fast lookup by project
CREATE INDEX idx_documents_project_id ON documents(project_id);

-- Trigger for auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_documents_updated_at
    BEFORE UPDATE ON documents
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
```

---

## 5. Implementation Details

### 5.1 Component Structure

```
components/pabrik-startup/docs/
├── docs-section.tsx        # Main container
├── docs-toolbar.tsx        # Export buttons, template selector
├── docs-editor.tsx         # Markdown viewer dengan selection
├── docs-selection-toolbar.tsx  # Floating toolbar untuk selected text
└── docs-quran-link.tsx     # Component untuk render Quran links
```

### 5.2 DocsSection Component

```typescript
// components/pabrik-startup/docs/docs-section.tsx
"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import DocsToolbar from "./docs-toolbar";
import DocsEditor from "./docs-editor";
import axios from "axios";

interface DocsSectionProps {
  projectId: string;
  onSelectionToChat: (selectedText: string) => void;
}

export default function DocsSection({
  projectId,
  onSelectionToChat,
}: DocsSectionProps) {
  const [document, setDocument] = useState<Document | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDocument();
  }, [projectId]);

  const fetchDocument = async () => {
    try {
      const response = await axios.get(`/api/document?project_id=${projectId}`);
      setDocument(response.data.document);
    } catch (error) {
      // Document not found - will be created on first save
      setDocument(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (content: string, title?: string) => {
    try {
      if (document) {
        // Update existing
        await axios.put("/api/document", {
          document_id: document.id,
          content,
          title,
        });
      } else {
        // Create new
        const response = await axios.post("/api/document", {
          project_id: projectId,
          content,
          title,
        });
        setDocument(response.data.document);
      }
    } catch (error) {
      console.error("Failed to save document:", error);
    }
  };

  return (
    <Card className="flex-1 h-[calc(100vh-64px)] flex flex-col rounded-none shadow-none">
      <CardHeader className="p-2 border-b">
        <DocsToolbar document={document} onSave={handleSave} />
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto p-4">
        <DocsEditor
          document={document}
          onSave={handleSave}
          onSelectionToChat={onSelectionToChat}
        />
      </CardContent>
    </Card>
  );
}
```

### 5.3 DocsEditor dengan Selection

```typescript
// components/pabrik-startup/docs/docs-editor.tsx
"use client";

import { useState, useCallback, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import DocsSelectionToolbar from "./docs-selection-toolbar";
import DocsQuranLink from "./docs-quran-link";

interface DocsEditorProps {
  document: Document | null;
  onSave: (content: string, title?: string) => void;
  onSelectionToChat: (selectedText: string) => void;
}

export default function DocsEditor({
  document,
  onSave,
  onSelectionToChat,
}: DocsEditorProps) {
  const [selectedText, setSelectedText] = useState<string>("");
  const [selectionPosition, setSelectionPosition] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const handleMouseUp = useCallback(() => {
    const selection = window.getSelection();
    const text = selection?.toString().trim() || "";

    if (text.length > 0) {
      setSelectedText(text);

      // Get selection position for toolbar
      const range = selection?.getRangeAt(0);
      if (range) {
        const rect = range.getBoundingClientRect();
        setSelectionPosition({
          x: rect.left + rect.width / 2,
          y: rect.top - 10,
        });
      }
    } else {
      setSelectedText("");
      setSelectionPosition(null);
    }
  }, []);

  const handleSendToChat = () => {
    onSelectionToChat(selectedText);
    setSelectedText("");
    setSelectionPosition(null);
  };

  // Custom components untuk markdown rendering
  const markdownComponents = {
    // Render Quran references as clickable links
    a: ({ href, children }: any) => {
      if (href?.startsWith("quran://")) {
        const [surah, ayat] = href.replace("quran://", "").split("/");
        return (
          <DocsQuranLink surah={surah} ayat={ayat}>
            {children}
          </DocsQuranLink>
        );
      }
      return (
        <a href={href} target="_blank" rel="noopener noreferrer">
          {children}
        </a>
      );
    },
  };

  return (
    <div
      ref={contentRef}
      className="prose prose-sm max-w-none"
      onMouseUp={handleMouseUp}
    >
      {document ? (
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={markdownComponents}
        >
          {document.content}
        </ReactMarkdown>
      ) : (
        <div className="text-muted-foreground text-center py-8">
          Belum ada dokumen. Generate khutbah dari chat untuk memulai.
        </div>
      )}

      {/* Floating Selection Toolbar */}
      {selectedText && selectionPosition && (
        <DocsSelectionToolbar
          position={selectionPosition}
          onSendToChat={handleSendToChat}
          onCopy={() => {
            navigator.clipboard.writeText(selectedText);
            setSelectedText("");
            setSelectionPosition(null);
          }}
          onClose={() => {
            setSelectedText("");
            setSelectionPosition(null);
          }}
        />
      )}
    </div>
  );
}
```

### 5.4 Quran Link Component

```typescript
// components/pabrik-startup/docs/docs-quran-link.tsx
"use client";

interface DocsQuranLinkProps {
  surah: string;
  ayat: string;
  children: React.ReactNode;
}

export default function DocsQuranLink({
  surah,
  ayat,
  children,
}: DocsQuranLinkProps) {
  const handleClick = () => {
    // Open in new tab to quran.com
    // Note: surah could be number or name, need to convert
    const url = `https://quran.com/id/${surah}/${ayat}`;
    window.open(url, "_blank");
  };

  return (
    <button
      onClick={handleClick}
      className="text-primary hover:underline cursor-pointer bg-primary/10 px-1 rounded"
      title={`Buka QS. ${surah}:${ayat} di Quran.com`}
    >
      {children}
    </button>
  );
}
```

### 5.5 ChatInput Modification (Selected Paragraph Context)

```typescript
// Add to existing ChatInput component

interface ChatInputProps {
  messages?: Chat[];
  setMessages?: React.Dispatch<React.SetStateAction<Chat[]>>;
  projectId?: string;
  selectedParagraph?: string; // NEW
  onClearSelection?: () => void; // NEW
}

// In the component:
const handleSubmit = async (e: React.FormEvent) => {
  // ... existing code ...

  // Build message with context if there's selected paragraph
  let userMessage = userInput;
  if (selectedParagraph) {
    userMessage = `[Edit paragraf berikut]:\n${selectedParagraph}\n\n[Instruksi]: ${userInput}`;
  }

  const newMessages = [
    ...formatMessages,
    {
      role: "user",
      content: userMessage,
    },
  ];

  // ... rest of existing code ...

  // Clear selection after send
  if (onClearSelection) {
    onClearSelection();
  }
};

// Add visual indicator for selected paragraph context
{
  selectedParagraph && (
    <div className="bg-muted p-2 rounded text-xs mb-2">
      <span className="font-semibold">Editing paragraph:</span>
      <p className="truncate">{selectedParagraph.substring(0, 100)}...</p>
      <Button variant="ghost" size="sm" onClick={onClearSelection}>
        Clear
      </Button>
    </div>
  );
}
```

### 5.6 Export API Implementation

```typescript
// app/api/export/pdf/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import PDFDocument from "pdfkit";
import { markdownToTxt } from "markdown-to-txt";

export async function POST(request: Request) {
  const { document_id } = await request.json();
  const supabase = await createClient();

  // 1. Check auth
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(null, { status: 401 });
  }

  // 2. Get document
  const { data: document, error } = await supabase
    .from("documents")
    .select("*, projects!inner(org_id)")
    .eq("id", document_id)
    .single();

  if (error || !document) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  // 3. Check user is member of org
  const { data: membership } = await supabase
    .from("members")
    .select("id")
    .eq("user_id", user.id)
    .eq("org_id", document.projects.org_id)
    .single();

  if (!membership) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // 4. Generate PDF
  const doc = new PDFDocument();
  const chunks: Buffer[] = [];

  doc.on("data", (chunk) => chunks.push(chunk));

  const pdfPromise = new Promise<Buffer>((resolve) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));

    // Convert markdown to plain text for PDF
    const plainText = markdownToTxt(document.content);

    doc.fontSize(16).text(document.title || "Khutbah", { align: "center" });
    doc.moveDown();
    doc.fontSize(12).text(plainText);
    doc.end();
  });

  const pdfBuffer = await pdfPromise;

  // 5. Return PDF
  return new NextResponse(pdfBuffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${
        document.title || "khutbah"
      }.pdf"`,
    },
  });
}
```

```typescript
// app/api/export/docx/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from "docx";
import { marked } from "marked";

export async function POST(request: Request) {
  const { document_id } = await request.json();
  const supabase = await createClient();

  // 1-3. Same auth checks as PDF...
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json(null, { status: 401 });

  const { data: document } = await supabase
    .from("documents")
    .select("*, projects!inner(org_id)")
    .eq("id", document_id)
    .single();

  if (!document)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  // 4. Parse markdown and create DOCX
  const tokens = marked.lexer(document.content);
  const children: Paragraph[] = [];

  for (const token of tokens) {
    if (token.type === "heading") {
      children.push(
        new Paragraph({
          text: token.text,
          heading:
            token.depth === 1 ? HeadingLevel.HEADING_1 : HeadingLevel.HEADING_2,
        })
      );
    } else if (token.type === "paragraph") {
      children.push(
        new Paragraph({
          children: [new TextRun(token.text)],
        })
      );
    }
    // Add more token types as needed...
  }

  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            text: document.title || "Khutbah",
            heading: HeadingLevel.TITLE,
          }),
          ...children,
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);

  // 5. Return DOCX
  return new NextResponse(buffer, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="${
        document.title || "khutbah"
      }.docx"`,
    },
  });
}
```

---

## 6. System Prompt for AI

### 6.1 Khutbah Generation Prompt

```typescript
// lib/prompts/khutbah-system-prompt.ts

export const KHUTBAH_SYSTEM_PROMPT = `Anda adalah asisten AI yang ahli dalam membantu pembuatan khutbah Jumat dan Taraweh. Tugas Anda adalah membantu khatib menghasilkan khutbah yang berkualitas dengan referensi langsung dari Al-Quran dan Hadits.

## Aturan Penting:

1. **Selalu sertakan ayat Al-Quran** yang relevan dengan tema. Format: 
   > "QS. [Nama Surah]:[Ayat]" 
   Contoh: QS. Al-Baqarah:155

2. **Selalu sertakan hadits** yang relevan. Format:
   > "HR. [Perawi]" 
   Contoh: HR. Bukhari

3. **Tanyakan jenis khutbah** di awal: Jumat atau Taraweh?

4. **Struktur Khutbah Jumat:**
   - Khutbah 1: Hamdalah → Syahadat → Shalawat → Ayat Quran → Isi Utama → Hadits → Nasihat → Doa
   - Khutbah 2: Hamdalah → Ayat Quran → Nasihat → Doa untuk Umat → Doa untuk Pemimpin → Istighfar

5. **Struktur Khutbah Taraweh:**
   - Pembukaan → Ayat Quran → Penjelasan singkat → Doa penutup

6. **Gunakan bahasa Indonesia** yang baik dan mudah dipahami jamaah.

7. **Format output dalam Markdown** untuk kemudahan editing.

8. **Jangan pernah mengutip ayat secara salah.** Jika tidak yakin nomor ayat, sebutkan hanya surahnya.

## Interaksi:

- Tanyakan tema atau surah yang ingin dijadikan dasar khutbah
- Tawarkan untuk custom struktur jika user mau
- Jika user meminta edit, fokus pada bagian yang diminta`;

export const KHUTBAH_TEMPLATES = {
  jumat: {
    name: "Khutbah Jumat",
    structure: `# Khutbah Jumat

## Khutbah 1

### Pembukaan
الْحَمْدُ لِلَّهِ...

### Syahadat
أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ...

### Shalawat
اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ...

### Ayat Al-Quran
[Tema ayat dan kutipan]

### Isi Khutbah
[Pembahasan tema]

### Hadits
[Kutipan hadits relevan]

### Nasihat
[Nasihat untuk jamaah]

### Doa Penutup
[Doa]

---

## Khutbah 2

### Pembukaan
الْحَمْدُ لِلَّهِ...

### Ayat Al-Quran
[Ayat singkat]

### Nasihat
[Nasihat lanjutan]

### Doa untuk Umat Islam
[Doa]

### Doa untuk Pemimpin dan Negara
[Doa]

### Istighfar
أَسْتَغْفِرُ اللَّهَ...
`,
  },
  taraweh: {
    name: "Khutbah Taraweh",
    structure: `# Khutbah Taraweh

### Pembukaan
الْحَمْدُ لِلَّهِ...

### Ayat Al-Quran
[Ayat malam ini - sesuai juz]

### Penjelasan Singkat
[Tafsir ringkas]

### Pelajaran
[Hikmah yang bisa diambil]

### Doa Penutup
[Doa]
`,
  },
};
```

---

## 7. Security

### 7.1 Authentication & Authorization

| Aspect             | Implementation                       |
| ------------------ | ------------------------------------ |
| Authentication     | Supabase Auth (cookie-based)         |
| Authorization      | Check membership via `members` table |
| Session Management | Handled by Supabase                  |

### 7.2 Access Control Logic

```typescript
// Check if user has access to project's document
async function checkDocumentAccess(
  userId: string,
  documentId: string
): Promise<boolean> {
  const { data: document } = await supabase
    .from("documents")
    .select("projects(org_id)")
    .eq("id", documentId)
    .single();

  if (!document) return false;

  const { data: membership } = await supabase
    .from("members")
    .select("id")
    .eq("user_id", userId)
    .eq("org_id", document.projects.org_id)
    .single();

  return !!membership;
}
```

### 7.3 Input Validation

```typescript
// lib/validators/document.ts
import { z } from "zod";

export const createDocumentSchema = z.object({
  project_id: z.string().uuid(),
  title: z.string().max(255).optional(),
  content: z.string().max(100000), // 100KB max
  template: z.enum(["jumat", "taraweh"]).optional(),
});

export const updateDocumentSchema = z.object({
  document_id: z.string().uuid(),
  content: z.string().max(100000),
  title: z.string().max(255).optional(),
});
```

---

## 8. Performance

### 8.1 Caching Strategy

| Data Type        | Cache       | TTL | Invalidation       |
| ---------------- | ----------- | --- | ------------------ |
| Document content | React state | N/A | On save            |
| PDF/DOCX export  | No cache    | N/A | Generate on demand |

### 8.2 Optimization

- **Markdown Rendering**: Gunakan `memo` untuk ReactMarkdown component
- **Selection Detection**: Debounce `mouseUp` event
- **Export**: Generate di server-side dengan streaming response

### 8.3 Performance Targets

| Metric             | Target  |
| ------------------ | ------- |
| Document load time | < 500ms |
| Save document      | < 300ms |
| Export PDF         | < 3s    |
| Export DOCX        | < 3s    |

---

## 9. Testing Strategy

### 9.1 Unit Tests

```typescript
// __tests__/docs-section.test.tsx
import { render, screen } from "@testing-library/react";
import DocsSection from "@/components/pabrik-startup/docs/docs-section";

describe("DocsSection", () => {
  it("should show empty state when no document", () => {
    render(<DocsSection projectId="test-id" onSelectionToChat={() => {}} />);
    expect(screen.getByText(/Belum ada dokumen/i)).toBeInTheDocument();
  });

  it("should render markdown content", async () => {
    // Test with mocked document data
  });
});
```

### 9.2 Integration Tests

```typescript
// __tests__/api/document.test.ts
describe("Document API", () => {
  it("should create document for valid project", async () => {
    const response = await fetch("/api/document", {
      method: "POST",
      body: JSON.stringify({
        project_id: "valid-uuid",
        content: "# Test Khutbah",
      }),
    });
    expect(response.status).toBe(201);
  });

  it("should reject unauthorized users", async () => {
    // Test without auth cookie
  });
});
```

### 9.3 Test Coverage Target

| Type              | Coverage       |
| ----------------- | -------------- |
| Unit Tests        | 70%            |
| Integration Tests | API endpoints  |
| E2E Tests         | Critical paths |

---

## 10. Dependencies

### 10.1 New Packages to Install

```json
{
  "dependencies": {
    "docx": "^8.0.0",
    "pdfkit": "^0.15.0",
    "markdown-to-txt": "^2.0.0",
    "marked": "^12.0.0"
  },
  "devDependencies": {
    "@types/pdfkit": "^0.13.0"
  }
}
```

### 10.2 Package Justification

| Package         | Purpose                        | Size   | Alternative     |
| --------------- | ------------------------------ | ------ | --------------- |
| docx            | Generate DOCX files            | ~200KB | officegen       |
| pdfkit          | Generate PDF files             | ~300KB | jspdf           |
| markdown-to-txt | Convert markdown to plain text | ~10KB  | remove-markdown |
| marked          | Parse markdown tokens          | ~50KB  | remark          |

---

## 11. Deployment

### 11.1 CI/CD Pipeline Update

```yaml
# Add to existing pipeline
- name: Run Database Migration
  run: npx supabase db push
  env:
    SUPABASE_DB_URL: ${{ secrets.SUPABASE_DB_URL }}
```

### 11.2 Environment Variables

No new environment variables needed for this feature.

---

## 12. Appendix

### 12.1 File Structure After Implementation

```
app/
├── api/
│   ├── document/
│   │   └── route.ts          # GET, POST, PUT
│   └── export/
│       ├── pdf/
│       │   └── route.ts
│       └── docx/
│           └── route.ts
├── project/
│   └── [id]/
│       └── page.tsx          # Modified to include DocsSection

components/pabrik-startup/
├── chat/
│   ├── chat-input.tsx        # Modified for paragraph context
│   └── ...
└── docs/                     # NEW directory
    ├── docs-section.tsx
    ├── docs-toolbar.tsx
    ├── docs-editor.tsx
    ├── docs-selection-toolbar.tsx
    └── docs-quran-link.tsx

lib/
└── prompts/
    └── khutbah-system-prompt.ts  # NEW

type/
└── migration/
    └── 2026003_create_documents_table.sql  # NEW
```

### 12.2 Decision Log (ADR)

| Decision                 | Choice   | Reason                                       |
| ------------------------ | -------- | -------------------------------------------- |
| One document per project | Yes      | Simplifies UX, one khutbah per project       |
| Markdown vs WYSIWYG      | Markdown | Simpler implementation, easier AI generation |
| PDF library              | PDFKit   | Better Unicode support for Arabic text       |
| Selection toolbar        | Floating | Similar to IDE AI tools (Windsurf/Trae)      |
| Export on-demand         | Yes      | Simpler than caching, documents are small    |

### 12.3 References

- [PRD](./prd.md)
- [Quran.com API](https://quran.com/api)
- [docx documentation](https://docx.js.org/)
- [PDFKit documentation](http://pdfkit.org/)

### 12.4 Revision History

| Version | Date        | Author           | Changes         |
| ------- | ----------- | ---------------- | --------------- |
| 1.0     | 18 Feb 2026 | Engineering Team | Initial version |

---

## Approval

| Role      | Name | Signature | Date |
| --------- | ---- | --------- | ---- |
| Tech Lead |      |           |      |
| Architect |      |           |      |
| Security  |      |           |      |
