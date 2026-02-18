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
): Promise<boolean> {
  // Get document
  const { data: document, error } = await supabase
    .from("documents")
    .select("id, project_id")
    .eq("id", documentId)
    .single();

  if (error || !document) {
    return false;
  }

  // Get project
  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("org_id")
    .eq("id", document.project_id)
    .single();

  if (projectError || !project) {
    return false;
  }

  // Check membership
  const { data: member } = await supabase
    .from("members")
    .select("id")
    .eq("user_id", userId)
    .eq("org_id", project.org_id)
    .single();

  return !!member;
}

// GET /api/document/[id]/versions - List versions
export async function GET(request: Request, { params }: RouteParams) {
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
  const hasAccess = await checkDocumentAccess(supabase, user.id, id);
  if (!hasAccess) {
    return NextResponse.json(
      { success: false, error: { code: "FORBIDDEN", message: "Access denied" } },
      { status: 403 }
    );
  }

  // Get query params
  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = Math.min(parseInt(searchParams.get("limit") || "20", 10), 50);
  const offset = (page - 1) * limit;

  // Get versions
  const { data: versions, error, count } = await supabase
    .from("document_versions")
    .select("id, version, change_summary, prompt, created_by, created_at", { count: "exact" })
    .eq("document_id", id)
    .order("version", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    return NextResponse.json(
      { success: false, error: { code: "QUERY_ERROR", message: error.message } },
      { status: 500 }
    );
  }

  // Get current document version
  const { data: document } = await supabase
    .from("documents")
    .select("version")
    .eq("id", id)
    .single();

  return NextResponse.json({
    success: true,
    data: versions || [],
    current_version: document?.version || 1,
    meta: {
      total: count || 0,
      page,
      limit,
      total_pages: Math.ceil((count || 0) / limit),
    },
  });
}
