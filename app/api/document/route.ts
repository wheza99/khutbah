import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { Paragraph } from "@/type/interface/document";

// GET /api/document - Get document by project_id
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const project_id = searchParams.get("project_id");
  const supabase = await createClient();

  // 1. Check if user is authenticated
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!project_id) {
    return NextResponse.json(
      { error: "project_id is required" },
      { status: 400 }
    );
  }

  // 2. Check user has access to project
  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("org_id")
    .eq("id", project_id)
    .single();

  if (projectError || !project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  // 3. Check user is member of org
  const { data: membership } = await supabase
    .from("members")
    .select("id")
    .eq("user_id", user.id)
    .eq("org_id", project.org_id)
    .single();

  if (!membership) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // 4. Get document
  const { data: document, error } = await supabase
    .from("documents")
    .select("*")
    .eq("project_id", project_id)
    .single();

  if (error && error.code !== "PGRST116") {
    return NextResponse.json(
      { error: "Failed to get document", details: error },
      { status: 500 }
    );
  }

  // 5. Return response
  return NextResponse.json({
    status: "success",
    document: document || null,
  });
}

// POST /api/document - Create new document
export async function POST(request: Request) {
  const body = await request.json();
  const { project_id, title, content, template } = body;
  const supabase = await createClient();

  // 1. Check if user is authenticated
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 2. Validate required fields
  if (!project_id) {
    return NextResponse.json(
      { error: "project_id is required" },
      { status: 400 }
    );
  }

  // 3. Check user has access to project
  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("org_id")
    .eq("id", project_id)
    .single();

  if (projectError || !project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  // 4. Check user is member of org
  const { data: membership } = await supabase
    .from("members")
    .select("id")
    .eq("user_id", user.id)
    .eq("org_id", project.org_id)
    .single();

  if (!membership) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // 5. Check if document already exists for this project
  const { data: existingDoc } = await supabase
    .from("documents")
    .select("id")
    .eq("project_id", project_id)
    .single();

  // Ensure content is a valid array
  const documentContent: Paragraph[] = Array.isArray(content) ? content : [];

  if (existingDoc) {
    // Update existing document (trigger will handle version creation)
    const { data: document, error: updateError } = await supabase
      .from("documents")
      .update({
        title: title || null,
        content: documentContent,
        template: template || null,
        updated_by: user.id,
      })
      .eq("id", existingDoc.id)
      .select()
      .single();

    if (updateError) {
      return NextResponse.json(
        { error: "Failed to update document", details: updateError },
        { status: 500 }
      );
    }

    return NextResponse.json({
      status: "success",
      document,
    });
  }

  // 6. Create new document
  const { data: document, error: insertError } = await supabase
    .from("documents")
    .insert({
      project_id,
      title: title || null,
      content: documentContent,
      template: template || null,
      version: 1,
    })
    .select()
    .single();

  if (insertError) {
    return NextResponse.json(
      { error: "Failed to create document", details: insertError },
      { status: 500 }
    );
  }

  // 7. Create initial version entry
  await supabase.from("document_versions").insert({
    document_id: document.id,
    version: 1,
    content: documentContent,
    title: title || null,
    template: template || null,
    change_summary: "Dokumen awal dibuat",
    prompt: null,
    created_by: user.id,
  });

  // 8. Return response
  return NextResponse.json({
    status: "success",
    document,
  });
}

// PUT /api/document - Update document content
export async function PUT(request: Request) {
  const body = await request.json();
  const { document_id, content, title } = body;
  const supabase = await createClient();

  // 1. Check if user is authenticated
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 2. Validate required fields
  if (!document_id) {
    return NextResponse.json(
      { error: "document_id is required" },
      { status: 400 }
    );
  }

  // 3. Get document and check access
  const { data: document, error: docError } = await supabase
    .from("documents")
    .select("*, projects(org_id)")
    .eq("id", document_id)
    .single();

  if (docError || !document) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  // 4. Check user is member of org
  const { data: membership } = await supabase
    .from("members")
    .select("id")
    .eq("user_id", user.id)
    .eq("org_id", (document.projects as { org_id: string }).org_id)
    .single();

  if (!membership) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // 5. Update document (trigger will handle version creation)
  const updateData: { content?: Paragraph[]; title?: string | null; updated_by?: string } = {};
  if (content !== undefined) updateData.content = Array.isArray(content) ? content : [];
  if (title !== undefined) updateData.title = title;
  updateData.updated_by = user.id;

  const { data: updatedDoc, error: updateError } = await supabase
    .from("documents")
    .update(updateData)
    .eq("id", document_id)
    .select()
    .single();

  if (updateError) {
    return NextResponse.json(
      { error: "Failed to update document", details: updateError },
      { status: 500 }
    );
  }

  // 6. Return response
  return NextResponse.json({
    status: "success",
    document: updatedDoc,
  });
}
