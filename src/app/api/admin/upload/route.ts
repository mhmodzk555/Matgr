import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { handleApiError, requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ALLOWED: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "application/zip": ".zip",
  "application/vnd.android.package-archive": ".apk",
  "application/octet-stream": ".bin",
  "application/pdf": ".pdf",
};
const MAX_BYTES = 80 * 1024 * 1024;

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) throw Object.assign(new Error("لم يتم إرسال ملف"), { status: 400 });
    if (file.size > MAX_BYTES) throw Object.assign(new Error("حجم الملف يتجاوز 80MB"), { status: 413 });

    const ext = ALLOWED[file.type] ?? path.extname(file.name).slice(0, 6) ?? ".bin";
    const safeBase = file.name
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-zA-Z0-9\u0600-\u06FF-_]+/g, "-")
      .slice(0, 40)
      .toLowerCase();
    const name = `${Date.now()}-${safeBase}-${randomBytes(4).toString("hex")}${ext}`;
    const dir = path.join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });
    const buf = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(dir, name), buf);

    return Response.json({
      ok: true,
      url: `/uploads/${name}`,
      size: file.size,
      type: file.type,
      name,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
