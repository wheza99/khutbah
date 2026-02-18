import { GoogleGenAI } from "@google/genai";
import {
  GeneratorInput,
  GeneratorOutput,
  AgentErrorType,
  AgentError,
} from "./types";
import { Paragraph } from "@/type/interface/document";
import fs from "fs";
import path from "path";

// Initialize Gemini client
const genAI = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY!,
});

// Load generator prompt
const GENERATOR_PROMPT = fs.readFileSync(
  path.join(process.cwd(), "lib/agents/prompts/generator.md"),
  "utf-8"
);

const MAX_RETRIES = 2;

// Helper to generate paragraph ID
function generateParagraphId(): string {
  return "p-" + Math.random().toString(36).substring(2, 10);
}

/**
 * Generator Agent
 * Uses Gemini to generate khutbah content as paragraph array
 */
export class GeneratorAgent {
  /**
   * Generate or modify a khutbah document
   */
  async generate(input: GeneratorInput): Promise<GeneratorOutput> {
    const {
      action,
      instructions,
      template,
      current_document,
      theme,
      surah,
      ayat,
      target_paragraph_id,
      insert_after_id,
      insert_before_id,
    } = input;

    // Handle delete locally (no AI needed)
    if (action === "delete_paragraph" && current_document?.paragraphs && target_paragraph_id) {
      return this.handleDeleteParagraph(current_document.paragraphs, target_paragraph_id);
    }

    // Build the user prompt
    const userPrompt = this.buildUserPrompt(
      action,
      instructions,
      template,
      current_document,
      theme,
      surah,
      ayat,
      target_paragraph_id,
      insert_after_id,
      insert_before_id
    );

    // Try generation with retries
    let lastError: AgentError | null = null;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      try {
        const output = await this.callGemini(userPrompt, attempt);
        return output;
      } catch (error) {
        lastError = {
          type: this.getErrorType(error),
          message: error instanceof Error ? error.message : "Unknown error",
          retryable: this.isRetryableError(error),
        };

        if (!lastError.retryable || attempt >= MAX_RETRIES) {
          throw error;
        }

        // Wait before retry (exponential backoff)
        await this.delay(1000 * (attempt + 1));
      }
    }

    throw new Error(lastError?.message || "Generation failed after retries");
  }

  /**
   * Handle delete paragraph locally (no AI needed)
   */
  private handleDeleteParagraph(paragraphs: Paragraph[], targetId: string): GeneratorOutput {
    const filteredParagraphs = paragraphs
      .filter(p => p.id !== targetId)
      .map((p, index) => ({ ...p, order: index }));

    return {
      paragraphs: filteredParagraphs,
      template: "jumat",
      changes: [`Menghapus paragraf ${targetId}`],
      verses_used: [],
    };
  }

  /**
   * Build user prompt based on action type
   */
  private buildUserPrompt(
    action: GeneratorInput["action"],
    instructions: string,
    template?: "jumat" | "taraweh",
    currentDocument?: { paragraphs: Paragraph[]; template: string | null },
    theme?: string,
    surah?: string,
    ayat?: string,
    targetParagraphId?: string,
    insertAfterId?: string,
    insertBeforeId?: string
  ): string {
    let prompt = "";

    switch (action) {
      case "create":
        prompt = `Buat khutbah baru dengan ketentuan berikut:\n\n`;
        prompt += `**Template:** ${template || "jumat"}\n`;
        if (theme) prompt += `**Tema:** ${theme}\n`;
        if (surah) prompt += `**Surah referensi:** ${surah}${ayat ? `:${ayat}` : ""}\n`;
        prompt += `\n**Instruksi tambahan:** ${instructions}\n`;
        prompt += `\nHasilkan dalam format paragraf array JSON. Setiap paragraf harus punya ID unik (format: p-xxxxxxxx).`;
        break;

      case "modify":
        prompt = `Ubah paragraf dalam khutbah dengan instruksi berikut:\n\n`;
        prompt += `**Target Paragraf ID:** ${targetParagraphId}\n`;
        prompt += `**Instruksi:** ${instructions}\n\n`;
        if (currentDocument?.paragraphs) {
          prompt += `**Paragraf saat ini:**\n`;
          currentDocument.paragraphs.forEach((p) => {
            const marker = p.id === targetParagraphId ? " >>> " : "     ";
            prompt += `${marker}[${p.id}] (${p.type}): ${p.content.substring(0, 80)}...\n`;
          });
        }
        prompt += `\nKembalikan SELURUH array paragraf dengan paragraf yang dimodifikasi. Jangan ubah ID paragraf lainnya.`;
        break;

      case "add_verse":
        prompt = `Tambahkan ayat Al-Quran ke dalam khutbah:\n\n`;
        if (surah) prompt += `**Surah:** ${surah}${ayat ? `:${ayat}` : ""}\n`;
        prompt += `**Instruksi:** ${instructions}\n\n`;
        if (currentDocument?.paragraphs) {
          prompt += `**Paragraf saat ini (${currentDocument.paragraphs.length} paragraf):**\n`;
          currentDocument.paragraphs.forEach((p) => {
            prompt += `[${p.id}] (${p.type}, order: ${p.order})\n`;
          });
        }
        prompt += `\nTambahkan paragraf baru dengan type "quran_verse" dan ID baru (format: p-xxxxxxxx). Sesuaikan order paragraf berikutnya.`;
        break;

      case "change_template":
        prompt = `Ubah format khutbah ke template ${template || "jumat"}:\n\n`;
        prompt += `**Instruksi:** ${instructions}\n\n`;
        if (currentDocument?.paragraphs) {
          prompt += `**Paragraf saat ini (${currentDocument.paragraphs.length} paragraf):**\n`;
          currentDocument.paragraphs.forEach((p) => {
            prompt += `[${p.id}] (${p.type}): ${p.content.substring(0, 60)}...\n`;
          });
        }
        prompt += `\nGenerate ulang semua paragraf sesuai template baru dengan ID baru.`;
        break;

      case "insert_paragraph":
        prompt = `Sisipkan paragraf baru ke dalam khutbah:\n\n`;
        prompt += `**Instruksi:** ${instructions}\n\n`;
        if (insertAfterId) {
          prompt += `**Sisipkan SETELAH paragraf:** ${insertAfterId}\n`;
        }
        if (insertBeforeId) {
          prompt += `**Sisipkan SEBELUM paragraf:** ${insertBeforeId}\n`;
        }
        if (currentDocument?.paragraphs) {
          prompt += `\n**Paragraf saat ini (${currentDocument.paragraphs.length} paragraf):**\n`;
          currentDocument.paragraphs.forEach((p) => {
            let marker = "     ";
            if (p.id === insertAfterId) marker = " [A] ";
            if (p.id === insertBeforeId) marker = " [B] ";
            prompt += `${marker}[${p.id}] (order: ${p.order}) ${p.content.substring(0, 50)}...\n`;
          });
        }
        prompt += `\nBuat SATU paragraf baru dengan ID baru (p-xxxxxxxx) dan sesuaikan order semua paragraf. Kembalikan SELURUH array paragraf.`;
        break;

      case "delete_paragraph":
        prompt = `Hapus paragraf dari khutbah:\n\n`;
        prompt += `**Target Paragraf ID:** ${targetParagraphId}\n`;
        if (currentDocument?.paragraphs) {
          prompt += `\n**Paragraf saat ini:**\n`;
          currentDocument.paragraphs.forEach((p) => {
            const marker = p.id === targetParagraphId ? " [X] " : "     ";
            prompt += `${marker}[${p.id}] (${p.type})\n`;
          });
        }
        prompt += `\nHapus paragraf tersebut dan sesuaikan order. Kembalikan SELURUH array paragraf.`;
        break;
    }

    prompt += `\n\nPENTING: Hasilkan JSON valid dengan struktur yang sudah ditentukan di system prompt.`;

    return prompt;
  }

  /**
   * Call Gemini API
   */
  private async callGemini(userPrompt: string, attempt: number): Promise<GeneratorOutput> {
    const response = await genAI.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        { role: "user", parts: [{ text: userPrompt }] }
      ],
      config: {
        systemInstruction: GENERATOR_PROMPT,
        temperature: 0.5 + attempt * 0.1,
        maxOutputTokens: 8192,
        topP: 0.9,
      },
    });

    const content = response.candidates?.[0]?.content?.parts?.map(p => p.text).join("") || "";
    if (!content) {
      throw new Error("Empty response from generator");
    }

    console.log("[Generator] Raw response length:", content.length);

    // Parse the JSON output
    const parsed = this.parseGeneratorOutput(content);
    return parsed;
  }

  /**
   * Parse generator output (extract JSON from response)
   */
  private parseGeneratorOutput(content: string): GeneratorOutput {
    // Try to extract JSON from the response
    let jsonContent = content;

    // If response contains markdown code blocks, extract the JSON
    const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      jsonContent = jsonMatch[1].trim();
    }

    // Try to find JSON object directly
    const jsonObjectMatch = jsonContent.match(/\{[\s\S]*\}/);
    if (jsonObjectMatch) {
      jsonContent = jsonObjectMatch[0];
    }

    try {
      const parsed = JSON.parse(jsonContent);

      // Validate it has the required structure
      if (!parsed.paragraphs || !Array.isArray(parsed.paragraphs)) {
        throw new Error("Invalid output: missing paragraphs array");
      }

      // Ensure each paragraph has required fields
      const paragraphs: Paragraph[] = parsed.paragraphs.map(
        (p: { id?: string; content?: string; type?: string; order?: number }, index: number) => ({
          id: p.id || generateParagraphId(),
          content: p.content || "",
          type: p.type || "paragraph",
          order: p.order ?? index,
        })
      );

      return {
        paragraphs,
        template: parsed.template || "jumat",
        title: parsed.title,
        changes: parsed._changes || [],
        verses_used: parsed._verses_used || [],
        warnings: parsed._warnings,
      };
    } catch (parseError) {
      console.error("[Generator] Failed to parse output:", jsonContent.substring(0, 500));
      throw new Error(
        `Failed to parse khutbah JSON: ${parseError instanceof Error ? parseError.message : "Unknown parse error"}`
      );
    }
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

  /**
   * Delay helper
   */
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

// Export singleton instance
export const generatorAgent = new GeneratorAgent();
