import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { orchestratorAgent } from "@/lib/agents";
import { ConversationContext } from "@/lib/agents/types";
import { Document } from "@/type/interface/document";

interface InsertContext {
  after_id: string | null;
  before_id: string | null;
}

export async function POST(request: Request) {
  const body = await request.json();
  const { messages, model, org_id, project_id, insert_context } = body as {
    messages: Array<{ role: string; content: string }>;
    model: string;
    org_id?: string;
    project_id?: string;
    insert_context?: InsertContext;
  };
  
  const supabase = await createClient();
  let project = null;

  // 1. Check if user is authenticated
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(null, { status: 401 });
  }

  // 2. Get current document if exists
  let currentDocument: Document | null = null;
  let documentId: string | null = null;

  if (project_id) {
    const { data: existingDoc } = await supabase
      .from("documents")
      .select("*")
      .eq("project_id", project_id)
      .single();

    if (existingDoc) {
      currentDocument = existingDoc as Document;
      documentId = existingDoc.id;
    }
  }

  // 3. Build conversation context for orchestrator
  const conversationContext: ConversationContext = {
    documentId,
    currentDocument,
    history: messages
      .slice(0, -1)
      .map((msg: { role: string; content: string }) => ({
        role: msg.role as "user" | "assistant" | "system",
        content: msg.content,
        timestamp: new Date(),
      })),
    metadata: {
      projectId: project_id || "",
      createdAt: new Date(),
      lastActivity: new Date(),
      version: 1,
    },
  };

  // 4. Get the latest user message
  const latestMessage = messages[messages.length - 1];

  // 5. Build enhanced message if insert context is provided
  let enhancedMessage = latestMessage.content;
  if (insert_context && currentDocument?.content) {
    const paragraphs = Array.isArray(currentDocument.content) 
      ? currentDocument.content 
      : [];
    
    // Find insertion position for context
    let positionInfo = "";
    if (insert_context.after_id && insert_context.before_id) {
      positionInfo = `antara paragraf ${insert_context.after_id} dan ${insert_context.before_id}`;
    } else if (insert_context.after_id) {
      positionInfo = `setelah paragraf ${insert_context.after_id}`;
    } else if (insert_context.before_id) {
      positionInfo = `sebelum paragraf ${insert_context.before_id}`;
    }
    
    // Get surrounding context
    let contextInfo = "";
    if (insert_context.after_id) {
      const afterParagraph = paragraphs.find(p => p.id === insert_context.after_id);
      if (afterParagraph) {
        contextInfo += `\n\nParagraf sebelumnya (${insert_context.after_id}):\n${afterParagraph.content.substring(0, 200)}...`;
      }
    }
    if (insert_context.before_id) {
      const beforeParagraph = paragraphs.find(p => p.id === insert_context.before_id);
      if (beforeParagraph) {
        contextInfo += `\n\nParagraf sesudahnya (${insert_context.before_id}):\n${beforeParagraph.content.substring(0, 200)}...`;
      }
    }
    
    enhancedMessage = `[INSERT_PARAGRAPH: Sisipkan paragraf baru ${positionInfo}]${contextInfo}\n\nInstruksi: ${latestMessage.content}`;
  }

  // 6. Process with orchestrator (handles tool calling internally)
  try {
    console.log("[API] Processing message with orchestrator (Gemini)...");
    console.log("[API] Project ID:", project_id);
    console.log("[API] Current document exists:", !!currentDocument);
    console.log("[API] Insert context:", insert_context);

    const result = await orchestratorAgent.processMessage(
      enhancedMessage,
      conversationContext
    );

    console.log("[API] Orchestrator result - toolCalled:", result.toolCalled);
    console.log("[API] Orchestrator result - hasParagraphs:", !!result.paragraphs);
    console.log("[API] Orchestrator result - error:", result.error);

    // 7. If document was generated/modified, save to database
    if (result.paragraphs && project_id) {
      console.log("[API] Saving document to database...");
      console.log("[API] Paragraphs count:", result.paragraphs.length);

      if (!documentId) {
        // Create new document
        const { data: newDoc, error: createError } = await supabase
          .from("documents")
          .insert({
            project_id: project_id,
            title: result.title || "Khutbah",
            content: result.paragraphs, // JSONB array
            template: result.template || "jumat",
          })
          .select()
          .single();

        if (createError) {
          console.error("[API] Error creating document:", createError);
        } else {
          console.log("[API] Document created:", newDoc?.id);
          documentId = newDoc?.id || null;
        }
      } else {
        // Update existing document
        console.log("[API] Updating existing document:", documentId);
        const { error: updateError } = await supabase
          .from("documents")
          .update({
            content: result.paragraphs, // JSONB array
            template: result.template || currentDocument?.template,
            title: result.title || currentDocument?.title,
            updated_at: new Date().toISOString(),
          })
          .eq("id", documentId);

        if (updateError) {
          console.error("[API] Error updating document:", updateError);
        }
      }
    } else {
      console.log("[API] No paragraphs to save");
    }

    // 8. Create project if org_id is provided (for new projects)
    if (org_id) {
      const { data: newProject, error: insertError } = await supabase
        .from("projects")
        .insert({
          title: "New Project",
          org_id: org_id,
        })
        .select()
        .single();
      if (insertError) {
        return NextResponse.json(
          { error: "Failed to create project", details: insertError },
          { status: 400 }
        );
      }
      project = newProject;
    }

    // 9. Save chat messages
    await supabase.from("chats").insert([
      {
        role: "user",
        content: latestMessage.content,
        project_id: project?.id || project_id,
        created_at: new Date().toISOString(),
      },
      {
        role: "assistant",
        content: result.message,
        project_id: project?.id || project_id,
        created_at: new Date(Date.now() + 1000).toISOString(),
      },
    ]);

    // 10. Return response
    return NextResponse.json({
      status: "success",
      output: {
        role: "assistant",
        content: result.message,
      },
      project,
      document: result.paragraphs
        ? {
            id: documentId,
            paragraphs: result.paragraphs,
            template: result.template,
            title: result.title,
            changes: result.changes,
          }
        : null,
    });
  } catch (error) {
    console.error("Chat error:", error);

    // Return error response
    return NextResponse.json(
      {
        status: "error",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
