import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const supabase = await createClient();

  // 1. Check if user is authenticated
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(null, { status: 401 });
  }

  // 2. Create organization
  const { name } = await request.json();
  const { data: newOrg, error: orgError } = await supabase
    .from("organizations")
    .insert({
      name: name || "New Organization",
      slug:
        name?.toLowerCase().replace(/\s+/g, "-") ??
        "org" + "-" + Math.random().toString(36).substring(2, 7),
      created_by: user.id,
    })
    .select()
    .single();

  if (orgError) {
    return NextResponse.json(
      { error: "Failed to create organization", details: orgError },
      { status: 500 }
    );
  }

  // 3. Add creator as admin member
  const { error: memberError } = await supabase.from("members").insert({
    user_id: user.id,
    org_id: newOrg.id,
    role: "admin",
  });

  if (memberError) {
    // If member creation fails, we should probably clean up the org
    // But for now, just log the error and continue
    console.error("Failed to add member:", memberError);
  }

  // 4. Return organization data
  return NextResponse.json({ status: "success", organization: newOrg });
}
