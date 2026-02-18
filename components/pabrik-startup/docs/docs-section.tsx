"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import DocsToolbar from "./docs-toolbar";
import DocsEditor from "./docs-editor";
import axios from "axios";
import { Document, Paragraph } from "@/type/interface/document";

interface DocsSectionProps {
  projectId: string;
  onSelectionToChat: (selectedText: string, paragraphId?: string) => void;
  onInsertParagraph?: (afterId: string | null, beforeId: string | null, context?: string) => void;
}

export default function DocsSection({
  projectId,
  onSelectionToChat,
  onInsertParagraph,
}: DocsSectionProps) {
  const [document, setDocument] = useState<Document | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Keep refs for stable callback references
  const documentRef = useRef(document);
  const pendingSaveRef = useRef<NodeJS.Timeout | null>(null);

  // Keep documentRef in sync
  useEffect(() => {
    documentRef.current = document;
  }, [document]);

  const fetchDocument = useCallback(async () => {
    setLoading(true);
    try {
      const response = await axios.get(`/api/document?project_id=${projectId}`);
      setDocument(response.data.document);
    } catch {
      setDocument(null);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchDocument();
  }, [fetchDocument]);

  // Cleanup pending save on unmount
  useEffect(() => {
    return () => {
      if (pendingSaveRef.current) {
        clearTimeout(pendingSaveRef.current);
      }
    };
  }, []);

  // Optimistic save with debounce
  const debouncedSave = useCallback((paragraphs: Paragraph[]) => {
    // Optimistic update - update local state immediately
    setDocument((prev) =>
      prev ? { ...prev, content: paragraphs } : null
    );

    // Clear previous pending save
    if (pendingSaveRef.current) {
      clearTimeout(pendingSaveRef.current);
    }

    // Debounce the server save
    pendingSaveRef.current = setTimeout(async () => {
      setSaving(true);
      try {
        const currentDoc = documentRef.current;
        await axios.post("/api/document", {
          project_id: projectId,
          content: paragraphs,
          title: currentDoc?.title,
          template: currentDoc?.template,
        });
      } catch (error) {
        console.error("Failed to save document:", error);
      } finally {
        setSaving(false);
        pendingSaveRef.current = null;
      }
    }, 300); // 300ms debounce
  }, [projectId]);

  const handleInsertParagraph = useCallback(
    (afterId: string | null, beforeId: string | null) => {
      if (onInsertParagraph) {
        onInsertParagraph(afterId, beforeId);
      }
    },
    [onInsertParagraph]
  );

  const handleDeleteParagraph = useCallback(
    (paragraphId: string) => {
      const currentContent = documentRef.current?.content;
      if (!currentContent || !Array.isArray(currentContent)) return;

      const newParagraphs = currentContent
        .filter((p) => p.id !== paragraphId)
        .map((p, index) => ({ ...p, order: index }));

      debouncedSave(newParagraphs);
    },
    [debouncedSave]
  );

  return (
    <div className="flex-1 h-[calc(100vh-64px)] flex flex-col border-l bg-background overflow-hidden">
      {/* Toolbar */}
      <div className="shrink-0 px-4 py-2 border-b">
        <DocsToolbar
          document={document}
          onSave={() => {}}
          isSaving={saving}
          onRefresh={fetchDocument}
        />
      </div>

      {/* Editor */}
      <div className="flex-1 overflow-y-auto p-6">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-muted-foreground">Memuat dokumen...</div>
          </div>
        ) : (
          <DocsEditor
            document={document}
            onSave={debouncedSave}
            onSelectionToChat={onSelectionToChat}
            onInsertParagraph={handleInsertParagraph}
            onDeleteParagraph={handleDeleteParagraph}
          />
        )}
      </div>
    </div>
  );
}
