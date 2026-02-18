import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// Helper: Check user access to document
async function checkDocumentAccess(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  documentId: string
): Promise<{ hasAccess: boolean; project?: { id: string; org_id: string } }> {
  const { data: document, error } = await supabase
    .from("documents")
    .select("id, project_id")
    .eq("id", documentId)
    .single();

  if (error || !document) {
    return { hasAccess: false };
  }

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id, org_id")
    .eq("id", document.project_id)
    .single();

  if (projectError || !project) {
    return { hasAccess: false };
  }

  const { data: member } = await supabase
    .from("members")
    .select("id")
    .eq("user_id", userId)
    .eq("org_id", project.org_id)
    .single();

  return { hasAccess: !!member, project };
}

// POST /api/document/[id]/rollback - Rollback to specific version
export async function POST(request: Request, { params }: RouteParams) {
  const supabase = await createClient();
  const { id } = await params;

  // Check authentication
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "UNAUTHORIZED", message: "Authentication required" } },
      { status: 401 }
    );
  }

  // Check access
  const access = await checkDocumentAccess(supabase, user.id, id);
  if (!access.hasAccess) {
    return NextResponse.json(
      { success: false, error: { code: "FORBIDDEN", message: "Access denied" } },
      { status: 403 }
    );
  }

  // Parse request body
  const body = await request.json();
  const { version } = body;

  if (!version || typeof version !== "number" || version < 1) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_VERSION", message: "Valid version number is required" } },
      { status: 400 }
    );
  }

  // Get current document
  const { data: currentDocument, error: currentError } = await supabase
    .from("documents")
    .select("id, version, title")
    .eq("id", id)
    .single();

  if (currentError || !currentDocument) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "Document not found" } },
      { status: 404 }
    );
  }

  // Can't rollback to current version
  if (version === currentDocument.version) {
    return NextResponse.json(
      { success: false, error: { code: "ROLLBACK_FAILED", message: "Cannot rollback to current version" } },
      { status: 400 }
    );
  }

  // Get target version
  const { data: targetVersion, error: targetError } = await supabase
    .from("document_versions")
    .select("id, version, content, title, template")
    .eq("document_id", id)
    .eq("version", version)
    .single();

  if (targetError || !targetVersion) {
    return NextResponse.json(
      { success: false, error: { code: "VERSION_NOT_FOUND", message: "Target version not found" } },
      { status: 404 }
    );
  }

  // Update document with target version content
  // The trigger will automatically create a new version entry
  const { data: updatedDocument, error: updateError } = await supabase
    .from("documents")
    .update({
      content: targetVersion.content,
      title: targetVersion.title,
      template: targetVersion.template,
      updated_by: user.id,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single();

  if (updateError) {
    return NextResponse.json(
      { success: false, error: { code: "UPDATE_ERROR", message: updateError.message } },
      { status: 500 }
    );
  }

  // Update the change_summary for the new version that was created by trigger
  const newVersion = updatedDocument.version;
  await supabase
    .from("document_versions")
    .update({
      change_summary: `Rollback ke versi ${version}`,
      prompt: null,
    })
    .eq("document_id", id)
    .eq("version", newVersion);

  return NextResponse.json({
    success: true,
    data: {
      id: updatedDocument.id,
      version: updatedDocument.version,
      change_summary: `Rollback ke versi ${version}`,
      rolled_back_from: currentDocument.version,
      rolled_back_to: version,
    },
  });
}
