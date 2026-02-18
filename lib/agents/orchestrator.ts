import { GoogleGenAI, Type } from "@google/genai";
import {
  ConversationContext,
  GenerateKhutbahToolParams,
  GeneratorInput,
  AgentErrorType,
  AgentError,
} from "./types";
import { generatorAgent } from "./generator";
import fs from "fs";
import path from "path";

// Tool call data type from Gemini
interface GeminiFunctionCall {
  name?: string;
  args?: Record<string, unknown>;
}

// Initialize Gemini client
const genAI = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY!,
});

// Load orchestrator prompt
const ORCHESTRATOR_PROMPT = fs.readFileSync(
  path.join(process.cwd(), "lib/agents/prompts/orchestrator.md"),
  "utf-8"
);

const MAX_CONTEXT_MESSAGES = 20;

// Tool definition for Gemini Function Calling
const GENERATE_KHUTBAH_TOOL = {
  name: "generate_khutbah",
  description:
    "WAJIB: Gunakan tool ini untuk setiap permintaan yang berhubungan dengan membuat, mengubah, atau menambah konten khutbah. Jika user meminta khutbah, tema, atau konten apapun, panggil tool ini.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      action: {
        type: Type.STRING,
        enum: ["create", "modify", "add_verse", "change_template", "insert_paragraph", "delete_paragraph"],
        description:
          "Jenis aksi: create (khutbah baru), modify (ubah paragraf), add_verse (tambah ayat), change_template (ubah format), insert_paragraph (sisipkan paragraf baru), delete_paragraph (hapus paragraf)",
      },
      instructions: {
        type: Type.STRING,
        description: "Instruksi detail untuk generator dalam bahasa Indonesia",
      },
      template: {
        type: Type.STRING,
        enum: ["jumat", "taraweh"],
        description: "Template khutbah",
      },
      theme: {
        type: Type.STRING,
        description: "Tema khutbah (misal: sabar, puasa, sedekah)",
      },
      surah: {
        type: Type.STRING,
        description: "Nama surah Al-Quran (opsional)",
      },
      ayat: {
        type: Type.STRING,
        description: "Nomor ayat (opsional)",
      },
      target_paragraph_id: {
        type: Type.STRING,
        description: "ID paragraf yang ingin diedit atau dihapus (untuk action modify/delete)",
      },
      insert_after_id: {
        type: Type.STRING,
        description: "ID paragraf setelah posisi insert (untuk insert_paragraph)",
      },
      insert_before_id: {
        type: Type.STRING,
        description: "ID paragraf sebelum posisi insert (untuk insert_paragraph)",
      },
    },
    required: ["action", "instructions"],
  },
};

interface OrchestratorResult {
  message: string;
  paragraphs?: Array<{
    id: string;
    content: string;
    type: string;
    order: number;
  }>;
  template?: "jumat" | "taraweh";
  title?: string;
  changes?: string[];
  toolCalled?: boolean;
  error?: AgentError;
}

/**
 * Orchestrator Agent
 * Uses Gemini to communicate with user and coordinate generation
 */
export class OrchestratorAgent {
  /**
   * Process user message and generate response
   */
  async processMessage(
    userMessage: string,
    context: ConversationContext
  ): Promise<OrchestratorResult> {
    try {
      // Build contents for Gemini
      const contents = this.buildContents(userMessage, context);
      const systemInstruction = this.buildSystemInstruction(context);

      console.log("[Orchestrator] Calling Gemini with function calling...");

      // Call Gemini with function calling support
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: contents,
        config: {
          systemInstruction: systemInstruction,
          tools: [
            {
              functionDeclarations: [GENERATE_KHUTBAH_TOOL],
            },
          ],
          temperature: 0.7,
          maxOutputTokens: 4096,
          topP: 0.95,
        },
      });

      const candidate = response.candidates?.[0];
      if (!candidate) {
        throw new Error("Empty response from orchestrator");
      }

      console.log("[Orchestrator] Response received");

      // Check for function call
      const part = candidate.content?.parts?.[0];
      
      if (part?.functionCall) {
        console.log("[Orchestrator] Function call detected:", part.functionCall.name);
        return await this.handleFunctionCall(part.functionCall, context);
      }

      console.log("[Orchestrator] No function call, returning message directly");

      // No function call, just return the text
      const textResponse = candidate.content?.parts?.map(p => p.text).join("") || "";
      
      return {
        message: textResponse || "Maaf, saya tidak dapat memproses permintaan Anda.",
        toolCalled: false,
      };
    } catch (error) {
      console.error("Orchestrator error:", error);
      return {
        message: this.getErrorMessage(error),
        error: {
          type: this.getErrorType(error),
          message: error instanceof Error ? error.message : "Unknown error",
          retryable: this.isRetryableError(error),
        },
      };
    }
  }

  /**
   * Build system instruction with context
   */
  private buildSystemInstruction(context: ConversationContext): string {
    let systemContent = ORCHESTRATOR_PROMPT;

    if (context.currentDocument?.content && Array.isArray(context.currentDocument.content)) {
      systemContent += `\n\n# Dokumen Saat Ini\n`;
      systemContent += `Template: ${context.currentDocument.template || "jumat"}\n`;
      systemContent += `Jumlah Paragraf: ${context.currentDocument.content.length}\n\n`;
      
      // Show paragraph summary
      systemContent += "### Paragraf:\n";
      context.currentDocument.content.forEach((p: { id: string; content: string; type: string; order: number }) => {
        const preview = p.content.substring(0, 100).replace(/\n/g, " ");
        systemContent += `- [${p.id}] (${p.type}): ${preview}...\n`;
      });
    }

    return systemContent;
  }

  /**
   * Build contents array for Gemini API
   */
  private buildContents(
    userMessage: string,
    context: ConversationContext
  ): Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> {
    const contents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> = [];

    // Add conversation history
    const relevantHistory = context.history.slice(-MAX_CONTEXT_MESSAGES);
    for (const msg of relevantHistory) {
      contents.push({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.content }],
      });
    }

    // Add current user message
    contents.push({
      role: "user",
      parts: [{ text: userMessage }],
    });

    return contents;
  }

  /**
   * Handle function call from Gemini
   */
  private async handleFunctionCall(
    functionCall: GeminiFunctionCall,
    context: ConversationContext
  ): Promise<OrchestratorResult> {
    if (functionCall?.name === "generate_khutbah") {
      try {
        const params: GenerateKhutbahToolParams = {
          action: functionCall.args?.action as GenerateKhutbahToolParams["action"],
          instructions: functionCall.args?.instructions as string,
          template: functionCall.args?.template as "jumat" | "taraweh" | undefined,
          theme: functionCall.args?.theme as string | undefined,
          surah: functionCall.args?.surah as string | undefined,
          ayat: functionCall.args?.ayat as string | undefined,
          target_paragraph_id: functionCall.args?.target_paragraph_id as string | undefined,
          insert_after_id: functionCall.args?.insert_after_id as string | undefined,
          insert_before_id: functionCall.args?.insert_before_id as string | undefined,
        };

        console.log("[Orchestrator] Function params:", params);

        // Call generator agent
        const generatorInput: GeneratorInput = {
          action: params.action,
          instructions: params.instructions,
          template: params.template,
          current_document: context.currentDocument
            ? {
                paragraphs: Array.isArray(context.currentDocument.content)
                  ? context.currentDocument.content
                  : [],
                template: context.currentDocument.template || null,
              }
            : undefined,
          theme: params.theme,
          surah: params.surah,
          ayat: params.ayat,
          target_paragraph_id: params.target_paragraph_id,
          insert_after_id: params.insert_after_id,
          insert_before_id: params.insert_before_id,
        };

        const generatorOutput = await generatorAgent.generate(generatorInput);

        console.log("[Orchestrator] Generator output - paragraphs:", generatorOutput.paragraphs?.length);

        // Generate response message based on action
        const message = this.generateResponseMessage(
          params.action,
          generatorOutput.changes,
          generatorOutput.verses_used
        );

        return {
          message,
          paragraphs: generatorOutput.paragraphs,
          template: generatorOutput.template,
          title: generatorOutput.title,
          changes: generatorOutput.changes,
          toolCalled: true,
        };
      } catch (error) {
        console.error("Function call error:", error);
        return {
          message: this.getErrorMessage(error),
          toolCalled: true,
          error: {
            type: AgentErrorType.GENERATION_FAILED,
            message: error instanceof Error ? error.message : "Generation failed",
            retryable: true,
          },
        };
      }
    }

    return {
      message: "Maaf, saya tidak dapat memproses permintaan Anda.",
      toolCalled: false,
    };
  }

  /**
   * Generate response message based on action and changes
   */
  private generateResponseMessage(
    action: string,
    changes: string[],
    versesUsed: Array<{ surah: string; ayat: string; paragraph_id: string }>
  ): string {
    let message = "";

    switch (action) {
      case "create":
        message = `Khutbah sudah berhasil dibuat! 📜\n\n`;
        if (versesUsed.length > 0) {
          message += `**Ayat Al-Quran yang disertakan:**\n`;
          versesUsed.forEach((v) => {
            message += `- QS. ${v.surah}:${v.ayat}\n`;
          });
        }
        message += `\nDokumen memiliki ${changes.length} bagian. Klik pada nomor paragraf untuk memilih dan edit.`;
        break;

      case "modify":
        message = `Paragraf sudah diperbarui! ✅\n\nSilakan lihat perubahan di panel dokumen.`;
        break;

      case "add_verse":
        message = `Ayat sudah ditambahkan ke khutbah. 📖\n\nSilakan lihat di panel dokumen.`;
        break;

      case "change_template":
        message = `Format khutbah sudah diubah! 🔄\n\nSilakan cek di panel dokumen.`;
        break;

      case "insert_paragraph":
        message = `Paragraf baru sudah ditambahkan! ✨\n\nSilakan lihat di panel dokumen.`;
        break;

      case "delete_paragraph":
        message = `Paragraf sudah dihapus! 🗑️\n\nSilakan lihat perubahan di panel dokumen.`;
        break;

      default:
        message = `Permintaan Anda sudah diproses.`;
    }

    return message;
  }

  /**
   * Get user-friendly error message
   */
  private getErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      if (error.message.includes("rate limit")) {
        return "Anda telah mencapai batas request. Silakan tunggu beberapa saat sebelum mencoba lagi.";
      }
      if (error.message.includes("timeout")) {
        return "Permintaan Anda membutuhkan waktu terlalu lama. Silakan coba lagi.";
      }
      if (error.message.includes("parse")) {
        return "Terjadi kesalahan dalam memproses respons. Silakan coba lagi.";
      }
    }

    return "Terjadi kesalahan saat memproses permintaan Anda. Silakan coba lagi.";
  }

  /**
   * Get error type from error object
   */
  private getErrorType(error: unknown): AgentErrorType {
    if (error instanceof Error) {
      if (error.message.includes("rate limit")) return AgentErrorType.RATE_LIMITED;
      if (error.message.includes("timeout")) return AgentErrorType.TIMEOUT;
      if (error.message.includes("parse")) return AgentErrorType.PARSE_ERROR;
      if (error.message.includes("Validation")) return AgentErrorType.VALIDATION_ERROR;
    }
    return AgentErrorType.UNKNOWN;
  }

  /**
   * Check if error is retryable
   */
  private isRetryableError(error: unknown): boolean {
    if (error instanceof Error) {
      if (error.message.includes("rate limit")) return false;
      if (error.message.includes("timeout")) return true;
      if (error.message.includes("parse")) return true;
    }
    return false;
  }
}

// Export singleton instance
export const orchestratorAgent = new OrchestratorAgent();
