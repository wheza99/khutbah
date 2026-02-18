import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import {
  Document as DocxDocument,
  Packer,
  Paragraph as DocxParagraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  BorderStyle,
} from "docx";
import { Paragraph } from "@/type/interface/document";

// POST /api/export/docx - Export document to DOCX
export async function POST(request: Request) {
  const body = await request.json();
  const { document_id } = body;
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

  // 3. Get document with project info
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

  // 5. Generate DOCX
  try {
    const paragraphs: Paragraph[] = Array.isArray(document.content)
      ? document.content
      : [];

    const children: DocxParagraph[] = [];

    // Title
    children.push(
      new DocxParagraph({
        children: [
          new TextRun({
            text: document.title || "Khutbah",
            bold: true,
            size: 36,
          }),
        ],
        heading: HeadingLevel.TITLE,
        alignment: AlignmentType.CENTER,
        spacing: { after: 400 },
      })
    );

    // Horizontal line
    children.push(
      new DocxParagraph({
        border: {
          bottom: {
            color: "000000",
            space: 1,
            size: 6,
            style: BorderStyle.SINGLE,
          },
        },
        spacing: { after: 400 },
      })
    );

    // Process paragraphs
    for (const paragraph of paragraphs) {
      const type = paragraph.type || "paragraph";
      const content = paragraph.content || "";

      // Strip markdown for DOCX
      const plainText = content
        .replace(/#{1,3}\s/g, "")
        .replace(/\*\*(.*?)\*\*/g, "$1")
        .replace(/\*(.*?)\*/g, "$1")
        .replace(/`(.*?)`/g, "$1")
        .trim();

      if (!plainText) continue;

      if (type === "heading") {
        children.push(
          new DocxParagraph({
            children: [
              new TextRun({
                text: plainText,
                bold: true,
                size: 24,
              }),
            ],
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 200, after: 100 },
          })
        );
      } else if (type === "quran_verse") {
        children.push(
          new DocxParagraph({
            children: [
              new TextRun({
                text: plainText,
                italics: true,
                size: 22,
              }),
            ],
            spacing: { after: 120 },
          })
        );
      } else {
        children.push(
          new DocxParagraph({
            children: [
              new TextRun({
                text: plainText,
                size: 22,
              }),
            ],
            spacing: { after: 120 },
          })
        );
      }
    }

    // Create document
    const doc = new DocxDocument({
      sections: [
        {
          properties: {
            page: {
              margin: {
                top: 1440,
                right: 1440,
                bottom: 1440,
                left: 1440,
              },
            },
          },
          children,
        },
      ],
    });

    const buffer = await Packer.toBuffer(doc);

    // 6. Return DOCX
    const filename = (document.title || "khutbah")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "-")
      .replace(/-+/g, "-");

    return new NextResponse(Buffer.from(buffer), {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${filename}.docx"`,
      },
    });
  } catch (error) {
    console.error("DOCX generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate DOCX", details: String(error) },
      { status: 500 }
    );
  }
}
