import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

interface RouteParams {
  params: Promise<{ id: string; version: string }>;
}

// Helper: Check user access to document
async function checkDocumentAccess(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  documentId: string
): Promise<boolean> {
  const { data: document, error } = await supabase
    .from("documents")
    .select("id, project_id")
    .eq("id", documentId)
    .single();

  if (error || !document) {
    return false;
  }

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("org_id")
    .eq("id", document.project_id)
    .single();

  if (projectError || !project) {
    return false;
  }

  const { data: member } = await supabase
    .from("members")
    .select("id")
    .eq("user_id", userId)
    .eq("org_id", project.org_id)
    .single();

  return !!member;
}

// GET /api/document/[id]/versions/[version] - Get specific version
export async function GET(request: Request, { params }: RouteParams) {
  const supabase = await createClient();
  const { id, version: versionStr } = await params;
  const version = parseInt(versionStr, 10);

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

  // Validate version
  if (isNaN(version) || version < 1) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_VERSION", message: "Valid version number is required" } },
      { status: 400 }
    );
  }

  // Check access
  const hasAccess = await checkDocumentAccess(supabase, user.id, id);
  if (!hasAccess) {
    return NextResponse.json(
      { success: false, error: { code: "FORBIDDEN", message: "Access denied" } },
      { status: 403 }
    );
  }

  // Get specific version
  const { data: versionData, error } = await supabase
    .from("document_versions")
    .select("*")
    .eq("document_id", id)
    .eq("version", version)
    .single();

  if (error || !versionData) {
    return NextResponse.json(
      { success: false, error: { code: "VERSION_NOT_FOUND", message: "Version not found" } },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    data: versionData,
  });
}
