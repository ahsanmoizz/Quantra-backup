import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";
import fs from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";

const NETWORKS = ["TRC20", "ERC20", "BEP20"] as const;

type Network = (typeof NETWORKS)[number];

const MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/png", "image/jpeg", "image/webp"]);

function extFromMime(mime: string) {
  if (mime === "image/png") return "png";
  if (mime === "image/jpeg") return "jpg";
  if (mime === "image/webp") return "webp";
  return null;
}

function keyForNetwork(network: Network) {
  return `DEPOSIT_${network}_QR` as const;
}

async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id) {
    return { ok: false as const, response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { isAdmin: true },
  });

  const adminSecretVerified = (session.user as any)?.adminSecretVerified === true;
  if (!user?.isAdmin || !adminSecretVerified) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: !user?.isAdmin ? "Admin access required" : "Admin secret verification required" },
        { status: 403 }
      ),
    };
  }

  return { ok: true as const, session };
}

// POST /api/admin/wallet-addresses/qr (multipart/form-data)
// Fields: network=TRC20|ERC20|BEP20, qr=<file>
export async function POST(request: Request) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;

  try {
    const form = await request.formData();
    const networkRaw = form.get("network");
    const file = form.get("qr");

    const network = typeof networkRaw === "string" ? networkRaw.trim().toUpperCase() : "";
    if (!NETWORKS.includes(network as Network)) {
      return NextResponse.json({ success: false, error: "Invalid network" }, { status: 400 });
    }

    if (!(file instanceof File)) {
      return NextResponse.json({ success: false, error: "qr file is required" }, { status: 400 });
    }

    if (!ALLOWED_MIME.has(file.type)) {
      return NextResponse.json({ success: false, error: "Only PNG/JPG/WEBP images are allowed" }, { status: 400 });
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json({ success: false, error: "QR image must be 2MB or smaller" }, { status: 400 });
    }

    const ext = extFromMime(file.type);
    if (!ext) {
      return NextResponse.json({ success: false, error: "Unsupported image type" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const uploadsDir = path.join(process.cwd(), "public", "uploads", "wallet-qr");
    await fs.mkdir(uploadsDir, { recursive: true });

    const filename = `${network.toLowerCase()}-${Date.now()}.${ext}`;
    const absolutePath = path.join(uploadsDir, filename);
    await fs.writeFile(absolutePath, buffer);

    const publicUrl = `/uploads/wallet-qr/${filename}`;

    const settingKey = keyForNetwork(network as Network);

    const existing = await prisma.platformSetting.findUnique({
      where: { key: settingKey },
      select: { value: true },
    });

    await prisma.platformSetting.upsert({
      where: { key: settingKey },
      update: { value: publicUrl, description: `${network} deposit QR image` },
      create: { key: settingKey, value: publicUrl, description: `${network} deposit QR image` },
    });

    // Best-effort cleanup of old file
    const oldValue = typeof existing?.value === "string" ? existing.value.trim() : "";
    if (oldValue) {
      const marker = "/uploads/wallet-qr/";
      const idx = oldValue.indexOf(marker);
      const oldName =
        idx !== -1
          ? oldValue.slice(idx + marker.length)
          : oldValue.startsWith("uploads/wallet-qr/")
            ? oldValue.slice("uploads/wallet-qr/".length)
            : null;

      if (oldName) {
        const oldAbsolute = path.join(uploadsDir, oldName);
        fs.unlink(oldAbsolute).catch(() => undefined);
      }
    }

    return NextResponse.json({ success: true, network, qrImage: publicUrl });
  } catch (error) {
    console.error("Upload QR error:", error);
    return NextResponse.json({ success: false, error: "Failed to upload QR" }, { status: 500 });
  }
}
