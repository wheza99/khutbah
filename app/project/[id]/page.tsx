"use client";

import { useState, useCallback, use } from "react";
import ChatSection from "@/components/pabrik-startup/chat/chat-section";
import DocsSection from "@/components/pabrik-startup/docs/docs-section";

interface PageProps {
  params: Promise<{ id: string }>;
}

function ProjectDetailPage({ params }: PageProps) {
  const { id } = use(params);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedParagraph, setSelectedParagraph] = useState<string>("");
  const [selectedParagraphId, setSelectedParagraphId] = useState<string>("");
  const [pendingInsert, setPendingInsert] = useState<{
    afterId: string | null;
    beforeId: string | null;
  } | null>(null);

  const handleToolCall = useCallback(
    (toolCall: { name: string; success: boolean }[]) => {
      // Refresh docs when khutbah is generated
      if (
        toolCall?.some(
          (tc) => tc.name === "generate_khutbah" && tc.success
        )
      ) {
        setRefreshKey((prev) => prev + 1);
        setPendingInsert(null); // Clear pending insert after successful generation
      }
    },
    []
  );

  const handleSelectionToChat = useCallback(
    (text: string, paragraphId?: string) => {
      setSelectedParagraph(text);
      if (paragraphId) {
        setSelectedParagraphId(paragraphId);
      }
    },
    []
  );

  const handleClearSelection = useCallback(() => {
    setSelectedParagraph("");
    setSelectedParagraphId("");
  }, []);

  const handleInsertParagraph = useCallback(
    (afterId: string | null, beforeId: string | null) => {
      // Store the insert context and trigger chat input focus
      setPendingInsert({ afterId, beforeId });
      
      // Build context message for user
      let contextMessage = "";
      if (afterId && beforeId) {
        contextMessage = `Sisipkan paragraf baru antara paragraf ${afterId} dan ${beforeId}`;
      } else if (afterId) {
        contextMessage = `Sisipkan paragraf baru setelah paragraf ${afterId}`;
      } else if (beforeId) {
        contextMessage = `Sisipkan paragraf baru sebelum paragraf ${beforeId}`;
      }
      
      // Set as selected paragraph context so user can type instructions
      setSelectedParagraph(contextMessage);
      setSelectedParagraphId("");
    },
    []
  );

  return (
    <div className="w-full h-full flex flex-row flex-1 overflow-hidden">
      {/* Chat Section - Left side */}
      <ChatSection
        projectId={id}
        onToolCall={handleToolCall}
        selectedParagraph={selectedParagraph}
        selectedParagraphId={selectedParagraphId}
        onClearSelection={handleClearSelection}
        insertContext={pendingInsert}
      />

      {/* Docs Section - Right side */}
      <DocsSection
        key={refreshKey}
        projectId={id}
        onSelectionToChat={handleSelectionToChat}
        onInsertParagraph={handleInsertParagraph}
      />
    </div>
  );
}

export default ProjectDetailPage;
