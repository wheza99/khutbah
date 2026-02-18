"use client";

import { ArrowUpIcon, X } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { useUser } from "@/context/user-context";
import { Chat } from "@/type/interface/chat";
import { Project } from "@/type/interface/project";

const MODELS = [
  {
    label: "Gemini 2.5 Flash",
    value: "gemini-2.5-flash",
    provider: "gemini",
  },
  {
    label: "Gemini 2.5 Pro",
    value: "gemini-2.5-pro",
    provider: "gemini",
  },
];

interface ChatInputProps {
  messages?: Chat[];
  setMessages?: React.Dispatch<React.SetStateAction<Chat[]>>;
  projectId?: string;
  onToolCall?: (toolCall: { name: string; success: boolean }[]) => void;
  selectedParagraph?: string;
  selectedParagraphId?: string;
  onClearSelection?: () => void;
  insertContext?: {
    afterId: string | null;
    beforeId: string | null;
  } | null;
}

export default function ChatInput({
  messages,
  setMessages,
  projectId,
  onToolCall,
  selectedParagraph,
  selectedParagraphId,
  onClearSelection,
  insertContext,
}: ChatInputProps) {
  const [userInput, setUserInput] = useState<string>("");
  const [model, setModel] = useState(MODELS[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user, activeOrg, projects, setProjects } = useUser();
  const router = useRouter();

  // Auto-focus input when insert context is set
  useEffect(() => {
    if (insertContext) {
      // Focus the textarea
      const textarea = document.querySelector('[data-chat-input="true"]') as HTMLTextAreaElement;
      if (textarea) {
        textarea.focus();
      }
    }
  }, [insertContext]);

  const handleSubmit = async (e: React.FormEvent) => {
    if (!userInput.trim() && !selectedParagraph) return;
    if (!user) {
      router.push("/auth/login");
      return;
    }

    e.preventDefault();
    setLoading(true);
    setError(null);

    // Build message with context
    let userMessage = userInput;
    let actionType = "modify";
    
    if (insertContext) {
      // Insert paragraph mode
      actionType = "insert_paragraph";
      let positionInfo = "";
      if (insertContext.afterId && insertContext.beforeId) {
        positionInfo = `sisipkan antara paragraf ${insertContext.afterId} dan ${insertContext.beforeId}`;
      } else if (insertContext.afterId) {
        positionInfo = `sisipkan setelah paragraf ${insertContext.afterId}`;
      } else if (insertContext.beforeId) {
        positionInfo = `sisipkan sebelum paragraf ${insertContext.beforeId}`;
      }
      userMessage = `[INSERT_PARAGRAPH: ${positionInfo}]\n\nInstruksi: ${userInput}`;
    } else if (selectedParagraph && !selectedParagraphId) {
      // Just text selection (no specific paragraph ID)
      userMessage = `[Paragraf yang dipilih]:\n${selectedParagraph.substring(0, 500)}${selectedParagraph.length > 500 ? "..." : ""}\n\n[Instruksi]: ${userInput}`;
    } else if (selectedParagraph && selectedParagraphId) {
      // Edit specific paragraph
      userMessage = `[Edit paragraf ID: ${selectedParagraphId}]\n\n[Paragraf]:\n${selectedParagraph.substring(0, 500)}${selectedParagraph.length > 500 ? "..." : ""}\n\n[Instruksi]: ${userInput}`;
    }

    if (setMessages) {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          project_id: activeOrg?.id || "",
          role: "user",
          content: userMessage,
          created_at: new Date().toISOString(),
        },
      ]);
    }

    try {
      const formatMessages = (messages || []).map((msg) => ({
        role: msg.role,
        content: msg.content,
      }));

      const newMessages = [
        ...formatMessages,
        {
          role: "user",
          content: userMessage,
        },
      ];

      // Build request body with insert context if available
      const requestBody: Record<string, unknown> = {
        messages: newMessages,
        model: model.value,
        org_id: !projectId ? activeOrg?.id : null,
        project_id: projectId,
      };

      if (insertContext) {
        requestBody.insert_context = {
          after_id: insertContext.afterId,
          before_id: insertContext.beforeId,
        };
      }

      const response = await axios.post("/api/chat/gemini", requestBody);

      // Check if tool was called (document generated)
      if (response.data.document && onToolCall) {
        onToolCall([
          {
            name: "generate_khutbah",
            success: true,
          },
        ]);
      }

      if (response.data.project !== null) {
        setProjects([...projects, response.data.project as Project]);
        router.push(`/project/${response.data.project.id}`);
      } else if (setMessages) {
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            project_id: activeOrg?.id || "",
            role: response.data.output.role,
            content: response.data.output.content,
            created_at: new Date().toISOString(),
          },
        ]);
      }

      // Clear input and selection after successful send
      setUserInput("");
      if (onClearSelection) {
        onClearSelection();
      }
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.error ||
            err.response?.data?.message ||
            err.message ||
            "Failed to send message"
        );
      } else {
        setError("An unexpected error occurred");
      }
    } finally {
      setLoading(false);
    }
  };

  // Determine placeholder based on context
  const getPlaceholder = () => {
    if (insertContext) {
      return "Tulis konten paragraf baru...";
    }
    if (selectedParagraph) {
      return "Tulis instruksi edit untuk paragraf terpilih...";
    }
    return "Buat khutbah tentang tema tertentu...";
  };

  // Get context label
  const getContextLabel = () => {
    if (insertContext) {
      return "Sisipkan Paragraf Baru";
    }
    if (selectedParagraph) {
      return `Edit Paragraf ${selectedParagraphId ? `(${selectedParagraphId})` : ""}`;
    }
    return null;
  };

  return (
    <>
      <InputGroup className="bg-background max-w-lg">
        {/* Context indicator */}
        {(selectedParagraph || insertContext) && (
          <div className="w-full bg-muted p-2 rounded-t-md border-b">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <span className="text-xs font-semibold text-primary">
                  {getContextLabel()}:
                </span>
                <p className="text-xs text-muted-foreground truncate">
                  {selectedParagraph?.substring(0, 100)}
                  {selectedParagraph && selectedParagraph.length > 100 ? "..." : ""}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 shrink-0"
                onClick={onClearSelection}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          </div>
        )}

        <InputGroupTextarea
          value={userInput}
          onChange={(e) => setUserInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSubmit(e)}
          placeholder={getPlaceholder()}
          data-chat-input="true"
        />
        <InputGroupAddon align="block-end">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <InputGroupButton className="ml-auto text-xs" variant="ghost">
                {model.label}
              </InputGroupButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" side="top">
              {MODELS.map((m) => (
                <DropdownMenuItem key={m.value} onSelect={() => setModel(m)}>
                  {m.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Separator className="h-4!" orientation="vertical" />
          <InputGroupButton
            className="rounded-full"
            size="icon-xs"
            variant="default"
            onClick={handleSubmit}
            disabled={loading || (!userInput.trim() && !selectedParagraph && !insertContext)}
          >
            <ArrowUpIcon />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      {error && <p className="text-red-500 text-sm">{error}</p>}
    </>
  );
}
