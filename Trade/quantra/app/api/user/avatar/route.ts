import { NextResponse } from "next/server";
import { auth } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";
import fs from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";

const MAX_BYTES = 3 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/png", "image/jpeg", "image/webp"]);

function extFromMime(mime: string) {
  if (mime === "image/png") return "png";
  if (mime === "image/jpeg") return "jpg";
  if (mime === "image/webp") return "webp";
  return null;
}

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const form = await request.formData();
    const file = form.get("avatar");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, error: "avatar file is required" },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME.has(file.type)) {
      return NextResponse.json(
        { success: false, error: "Only PNG/JPG/WEBP images are allowed" },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { success: false, error: "Avatar must be 3MB or smaller" },
        { status: 400 }
      );
    }

    const ext = extFromMime(file.type);
    if (!ext) {
      return NextResponse.json(
        { success: false, error: "Unsupported image type" },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const uploadsDir = path.join(process.cwd(), "public", "uploads", "avatars");
    await fs.mkdir(uploadsDir, { recursive: true });

    const filename = `${session.user.id}-${Date.now()}.${ext}`;
    const absolutePath = path.join(uploadsDir, filename);
    await fs.writeFile(absolutePath, buffer);

    const publicUrl = `/uploads/avatars/${filename}`;

    const existing = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { image: true },
    });

    await prisma.user.update({
      where: { id: session.user.id },
      data: { image: publicUrl },
    });

    // Best-effort cleanup of previous avatar stored on disk
    if (existing?.image?.startsWith("/uploads/avatars/")) {
      const oldName = existing.image.replace("/uploads/avatars/", "");
      const oldAbsolute = path.join(uploadsDir, oldName);
      fs.unlink(oldAbsolute).catch(() => undefined);
    }

    return NextResponse.json({ success: true, image: publicUrl });
  } catch (error) {
    console.error("Avatar upload error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to upload avatar" },
      { status: 500 }
    );
  }
}
