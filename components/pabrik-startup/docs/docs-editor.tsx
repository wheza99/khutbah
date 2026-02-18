"use client";

import { useState, useCallback, useMemo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragStartEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import DocsSelectionToolbar from "./docs-selection-toolbar";
import DocsQuranLink from "./docs-quran-link";
import { Document, Paragraph } from "@/type/interface/document";
import { Button } from "@/components/ui/button";
import { GripVertical, Plus, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface DocsEditorProps {
  document: Document | null;
  onSave: (paragraphs: Paragraph[]) => void;
  onSelectionToChat: (selectedText: string, paragraphId?: string) => void;
  onInsertParagraph: (afterId: string | null, beforeId: string | null) => void;
  onDeleteParagraph: (paragraphId: string) => void;
}

// Sortable Paragraph Item Component
interface SortableParagraphProps {
  paragraph: Paragraph;
  index: number;
  isSelected: boolean;
  isDragging: boolean;
  onClick: () => void;
  onMouseUp: () => void;
  onDelete: () => void;
  onInsertBefore: () => void;
  onInsertAfter: () => void;
}

function SortableParagraph({
  paragraph,
  index,
  isSelected,
  isDragging,
  onClick,
  onMouseUp,
  onDelete,
  onInsertBefore,
  onInsertAfter,
}: SortableParagraphProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: isSortableDragging,
  } = useSortable({ id: paragraph.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isSortableDragging ? 50 : 'auto' as const,
  };

  const badge = getTypeBadge(paragraph.type);

  return (
    <div ref={setNodeRef} style={style}>
      {/* Insert button above - only shown when this paragraph is selected */}
      {isSelected && (
        <div className="flex justify-center py-2">
          <Button
            variant="outline"
            size="sm"
            className="h-7 gap-1 text-xs bg-primary/5 border-primary/20 hover:bg-primary hover:text-primary-foreground"
            onClick={(e) => {
              e.stopPropagation();
              onInsertBefore();
            }}
          >
            <Plus className="h-3 w-3" />
            Sisipkan Paragraf di Atas
          </Button>
        </div>
      )}

      {/* Main paragraph row */}
      <div
        className={`group flex gap-3 p-3 rounded-lg transition-colors cursor-pointer border-2 ${
          isSelected
            ? "bg-primary/10 border-primary/30"
            : "hover:bg-muted/50 border-transparent"
        }`}
        onClick={onClick}
        onMouseUp={onMouseUp}
      >
        {/* Drag Handle */}
        <div
          {...attributes}
          {...listeners}
          className="flex items-center justify-center cursor-grab active:cursor-grabbing shrink-0"
        >
          <GripVertical className="h-4 w-4 text-muted-foreground opacity-30 group-hover:opacity-100 transition-opacity" />
        </div>

        {/* Paragraph number and type badge */}
        <div className="flex flex-col items-center gap-1 pt-1 shrink-0 w-10">
          <span className="text-xs text-muted-foreground font-mono">
            {index + 1}
          </span>
          <span
            className={`text-xs px-1.5 py-0.5 rounded font-medium ${badge.color}`}
          >
            {badge.label}
          </span>
        </div>

        {/* Paragraph content */}
        <div className="flex-1 min-w-0 prose prose-sm max-w-none dark:prose-invert">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={getMarkdownComponents()}
          >
            {paragraph.content}
          </ReactMarkdown>
        </div>

        {/* Actions */}
        <div className="flex items-start gap-1 shrink-0">
          <Button
            variant="ghost"
            size="sm"
            className={`h-7 w-7 p-0 text-destructive/50 hover:text-destructive hover:bg-destructive/10 transition-opacity ${
              isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
            }`}
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Insert button below - only shown when this paragraph is selected */}
      {isSelected && (
        <div className="flex justify-center py-2">
          <Button
            variant="outline"
            size="sm"
            className="h-7 gap-1 text-xs bg-primary/5 border-primary/20 hover:bg-primary hover:text-primary-foreground"
            onClick={(e) => {
              e.stopPropagation();
              onInsertAfter();
            }}
          >
            <Plus className="h-3 w-3" />
            Sisipkan Paragraf di Bawah
          </Button>
        </div>
      )}
    </div>
  );
}

// Helper functions
function getTypeBadge(type: string) {
  const badges: Record<string, { label: string; color: string }> = {
    heading: { label: "H", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
    paragraph: { label: "P", color: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400" },
    quran_verse: { label: "Q", color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
    doa: { label: "D", color: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400" },
  };
  return badges[type] || badges.paragraph;
}

function getMarkdownComponents() {
  return {
    a: ({ href, children }: { href?: string; children?: React.ReactNode }) => {
      if (href?.startsWith("quran://")) {
        const [surah, ayat] = href.replace("quran://", "").split("/");
        return (
          <DocsQuranLink surah={surah} ayat={ayat}>
            {children}
          </DocsQuranLink>
        );
      }
      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary hover:underline"
        >
          {children}
        </a>
      );
    },
  };
}

export default function DocsEditor({
  document,
  onSave,
  onSelectionToChat,
  onInsertParagraph,
  onDeleteParagraph,
}: DocsEditorProps) {
  const [selectedText, setSelectedText] = useState<string>("");
  const [selectionPosition, setSelectionPosition] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [selectedParagraphId, setSelectedParagraphId] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [paragraphToDelete, setParagraphToDelete] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  const paragraphs: Paragraph[] = useMemo(() => {
    if (document?.content && Array.isArray(document.content)) {
      return document.content.sort((a, b) => a.order - b.order);
    }
    return [];
  }, [document?.content]);

  // DnD sensors
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveId(String(event.active.id));
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;

      if (over && active.id !== over.id) {
        const oldIndex = paragraphs.findIndex((p) => p.id === active.id);
        const newIndex = paragraphs.findIndex((p) => p.id === over.id);

        const newParagraphs = arrayMove(paragraphs, oldIndex, newIndex).map(
          (p, index) => ({ ...p, order: index })
        );

        onSave(newParagraphs);
      }

      setActiveId(null);
    },
    [paragraphs, onSave]
  );

  const handleMouseUp = useCallback(() => {
    const selection = window.getSelection();
    const text = selection?.toString().trim() || "";

    if (text.length > 0) {
      setSelectedText(text);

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

  const handleParagraphClick = useCallback((paragraphId: string) => {
    setSelectedParagraphId(paragraphId);
  }, []);

  const handleSendToChat = useCallback(() => {
    onSelectionToChat(selectedText, selectedParagraphId || undefined);
    setSelectedText("");
    setSelectionPosition(null);
    window.getSelection()?.removeAllRanges();
  }, [selectedText, selectedParagraphId, onSelectionToChat]);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(selectedText);
    setSelectedText("");
    setSelectionPosition(null);
    window.getSelection()?.removeAllRanges();
  }, [selectedText]);

  const handleClose = useCallback(() => {
    setSelectedText("");
    setSelectionPosition(null);
  }, []);

  const handleDeleteClick = useCallback((paragraphId: string) => {
    setParagraphToDelete(paragraphId);
    setDeleteDialogOpen(true);
  }, []);

  const handleDeleteConfirm = useCallback(() => {
    if (paragraphToDelete) {
      onDeleteParagraph(paragraphToDelete);
    }
    setDeleteDialogOpen(false);
    setParagraphToDelete(null);
  }, [paragraphToDelete, onDeleteParagraph]);

  const handleInsertBefore = useCallback(
    (paragraphId: string) => {
      const index = paragraphs.findIndex((p) => p.id === paragraphId);
      const beforeId = index > 0 ? paragraphs[index - 1].id : null;
      onInsertParagraph(beforeId, paragraphId);
    },
    [paragraphs, onInsertParagraph]
  );

  const handleInsertAfter = useCallback(
    (paragraphId: string) => {
      const index = paragraphs.findIndex((p) => p.id === paragraphId);
      const afterId = index < paragraphs.length - 1 ? paragraphs[index + 1].id : null;
      onInsertParagraph(paragraphId, afterId);
    },
    [paragraphs, onInsertParagraph]
  );

  if (!document || paragraphs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center py-12 text-muted-foreground">
        <div className="max-w-sm">
          <svg
            className="mx-auto h-12 w-12 mb-4 opacity-50"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <p className="text-sm">
            Belum ada dokumen. Generate khutbah dari chat untuk memulai.
          </p>
          <p className="text-xs mt-2 opacity-70">
            Contoh: "Buat khutbah tentang sabar"
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full relative group">
      {/* Document title */}
      {document.title && (
        <h1 className="text-2xl font-bold mb-6">{document.title}</h1>
      )}

      {/* Add paragraph at the beginning */}
      <div className="flex justify-center pb-2">
        <Button
          variant="outline"
          size="sm"
          className="h-7 gap-1 text-xs opacity-50 hover:opacity-100 transition-opacity"
          onClick={() => onInsertParagraph(null, paragraphs[0]?.id || null)}
        >
          <Plus className="h-3 w-3" />
          Tambah Paragraf di Awal
        </Button>
      </div>

      {/* Paragraphs list with drag & drop */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={paragraphs.map((p) => p.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-0">
            {paragraphs.map((paragraph, index) => (
              <SortableParagraph
                key={paragraph.id}
                paragraph={paragraph}
                index={index}
                isSelected={selectedParagraphId === paragraph.id}
                isDragging={activeId === paragraph.id}
                onClick={() => handleParagraphClick(paragraph.id)}
                onMouseUp={handleMouseUp}
                onDelete={() => handleDeleteClick(paragraph.id)}
                onInsertBefore={() => handleInsertBefore(paragraph.id)}
                onInsertAfter={() => handleInsertAfter(paragraph.id)}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {/* Add paragraph at the end */}
      <div className="flex justify-center pt-4">
        <Button
          variant="outline"
          size="sm"
          className="h-7 gap-1 text-xs opacity-50 hover:opacity-100 transition-opacity"
          onClick={() => onInsertParagraph(paragraphs[paragraphs.length - 1]?.id || null, null)}
        >
          <Plus className="h-3 w-3" />
          Tambah Paragraf di Akhir
        </Button>
      </div>

      {/* Floating Selection Toolbar */}
      {selectedText && selectionPosition && (
        <DocsSelectionToolbar
          position={selectionPosition}
          onSendToChat={handleSendToChat}
          onCopy={handleCopy}
          onClose={handleClose}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Paragraf?</AlertDialogTitle>
            <AlertDialogDescription>
              Paragraf akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
