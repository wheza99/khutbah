import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import PDFDocument from "pdfkit";
import { Paragraph } from "@/type/interface/document";

// POST /api/export/pdf - Export document to PDF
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

  // 5. Generate PDF
  try {
    const doc = new PDFDocument({
      size: "A4",
      margins: {
        top: 50,
        bottom: 50,
        left: 50,
        right: 50,
      },
      info: {
        Title: document.title || "Khutbah",
        Author: "Khutbah AI Generator",
      },
    });

    const chunks: Buffer[] = [];

    doc.on("data", (chunk) => chunks.push(chunk));

    const pdfPromise = new Promise<Buffer>((resolve, reject) => {
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      // Title
      doc.fontSize(18).font("Helvetica-Bold");
      doc.text(document.title || "Khutbah", { align: "center" });
      doc.moveDown(2);

      // Horizontal line
      doc.moveTo(50, doc.y).lineTo(doc.page.width - 50, doc.y).stroke();
      doc.moveDown(2);

      // Process paragraphs
      const paragraphs: Paragraph[] = Array.isArray(document.content)
        ? document.content
        : [];

      for (const paragraph of paragraphs) {
        // Check if we need a new page
        if (doc.y > doc.page.height - 100) {
          doc.addPage();
        }

        const type = paragraph.type || "paragraph";
        const content = paragraph.content || "";

        // Strip markdown for PDF
        const plainText = content
          .replace(/#{1,3}\s/g, "")
          .replace(/\*\*(.*?)\*\*/g, "$1")
          .replace(/\*(.*?)\*/g, "$1")
          .replace(/`(.*?)`/g, "$1")
          .replace(/\n/g, " ")
          .trim();

        if (type === "heading") {
          doc.moveDown(1);
          doc.fontSize(14).font("Helvetica-Bold");
          doc.text(plainText);
          doc.fontSize(11).font("Helvetica");
          doc.moveDown(0.5);
        } else if (type === "quran_verse") {
          doc.moveDown(0.5);
          doc.fontSize(11).font("Helvetica-Oblique");
          doc.text(plainText, { align: "justify" });
          doc.font("Helvetica");
          doc.moveDown(0.5);
        } else if (plainText.length > 0) {
          doc.fontSize(11).font("Helvetica");
          doc.text(plainText, { align: "justify" });
          doc.moveDown(0.5);
        }
      }

      // Footer with page numbers
      const pages = doc.bufferedPageRange();
      for (let i = 0; i < pages.count; i++) {
        doc.switchToPage(i);
        doc.fontSize(8).font("Helvetica");
        doc.text(
          `Halaman ${i + 1} dari ${pages.count}`,
          50,
          doc.page.height - 30,
          { align: "center" }
        );
      }

      doc.end();
    });

    const pdfBuffer = await pdfPromise;

    // 6. Return PDF
    const filename = (document.title || "khutbah")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "-")
      .replace(/-+/g, "-");

    return new NextResponse(Buffer.from(pdfBuffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}.pdf"`,
      },
    });
  } catch (error) {
    console.error("PDF generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate PDF", details: String(error) },
      { status: 500 }
    );
  }
}
