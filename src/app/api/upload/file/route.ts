import { NextResponse } from "next/server";
import { saveUpload } from "@/server/chat";

export const runtime = "nodejs";

// Max inline size: Gemini recommends Files API for requests > 100 MB total,
// and PDFs specifically > 50 MB. For now we accept all sizes and send inline;
// the Files API path can be wired up here later if needed.
const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB safety guard

export async function POST(request: Request) {
    try {
        const formData = await request.formData();
        const file = formData.get("file");

        if (!(file instanceof File)) {
            return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
        }

        if (file.size > MAX_FILE_SIZE_BYTES) {
            return NextResponse.json(
                {
                    error: `File too large. Maximum size is ${MAX_FILE_SIZE_BYTES / 1024 / 1024} MB. Use the Gemini Files API for larger uploads.`
                },
                { status: 413 }
            );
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
