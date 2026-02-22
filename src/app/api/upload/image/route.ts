import { NextResponse } from "next/server";
import { saveUpload } from "@/server/chat";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
    }

    const saved = await saveUpload(file);

    return NextResponse.json({
      fileId: saved.fileId,
      path: saved.path,
      relativePath: saved.relativePath,
      mimeType: saved.mimeType,
      originalName: saved.originalName
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
