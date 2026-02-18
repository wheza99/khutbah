"use client";

import { Button } from "@/components/ui/button";
import { Send, Copy, X } from "lucide-react";

interface DocsSelectionToolbarProps {
  position: { x: number; y: number };
  onSendToChat: () => void;
  onCopy: () => void;
  onClose: () => void;
}

export default function DocsSelectionToolbar({
  position,
  onSendToChat,
  onCopy,
  onClose,
}: DocsSelectionToolbarProps) {
  return (
    <div
      className="fixed z-50 flex items-center gap-1 bg-background border rounded-lg shadow-lg p-1"
      style={{
        left: position.x,
        top: position.y,
        transform: "translate(-50%, -100%)",
      }}
    >
      <Button
        size="sm"
        variant="ghost"
        onClick={onSendToChat}
        className="gap-1 text-xs"
        title="Kirim ke chat untuk diedit AI"
      >
        <Send size={14} />
        Edit dengan AI
      </Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={onCopy}
        className="gap-1 text-xs"
        title="Salin teks"
      >
        <Copy size={14} />
      </Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={onClose}
        className="text-xs"
        title="Tutup"
      >
        <X size={14} />
      </Button>
    </div>
  );
}
