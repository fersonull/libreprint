import { NextResponse } from "next/server";
import { getDb, PrintFile } from "@/shared/server/db";
import { getFilePath } from "@/shared/server/storage";
import { isStaffAuthenticated } from "@/shared/server/staff-session";
import { getSafeServeMeta } from "@/shared/lib/printable-files";
import fs from "fs";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Customer documents are private: only signed-in staff may open them.
    if (!(await isStaffAuthenticated())) {
      return NextResponse.json({ error: "Unauthorized staff access." }, { status: 401 });
    }

    const { id } = await params;
    const db = getDb();

    const fileRecord = db
      .prepare("SELECT * FROM print_files WHERE id = ?")
      .get(id) as PrintFile | undefined;

    if (!fileRecord) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    const fullPath = getFilePath(fileRecord.file_path);
    if (!fullPath || !fs.existsSync(fullPath)) {
      return NextResponse.json(
        { error: "File data not found on disk" },
        { status: 404 }
      );
    }

    const fileBuffer = fs.readFileSync(fullPath);
    const { contentType, disposition } = getSafeServeMeta(fileRecord.file_name);
    const asciiName = fileRecord.file_name.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "_");

    return new Response(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": fileBuffer.length.toString(),
        "Content-Disposition": `${disposition}; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(fileRecord.file_name)}`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    console.error("File serve error:", error);
    return NextResponse.json(
      { error: "Failed to read document." },
      { status: 500 }
    );
  }
}
