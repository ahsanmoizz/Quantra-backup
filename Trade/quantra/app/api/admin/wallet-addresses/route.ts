import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";

const NETWORKS = ["TRC20", "ERC20", "BEP20"] as const;

type Network = (typeof NETWORKS)[number];

function keyForNetwork(network: Network) {
  return `DEPOSIT_${network}_ADDRESS` as const;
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

// GET /api/admin/wallet-addresses
export async function GET() {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;

  try {
    const keys = [
      ...NETWORKS.map(keyForNetwork),
      "TRADE_SETTLEMENT_NETWORK",
    ];

    const rows = await prisma.platformSetting.findMany({
      where: { key: { in: keys } },
      orderBy: { key: "asc" },
    });

    const byKey = new Map(rows.map((r) => [r.key, r.value]));

    const addresses = NETWORKS.reduce<Record<Network, string | null>>((acc, network) => {
      const value = byKey.get(keyForNetwork(network));
      acc[network] = value?.trim() ? value.trim() : null;
      return acc;
    }, { TRC20: null, ERC20: null, BEP20: null });

    const settlementNetworkRaw = (byKey.get("TRADE_SETTLEMENT_NETWORK") || "TRC20").trim().toUpperCase();
    const settlementNetwork: Network = NETWORKS.includes(settlementNetworkRaw as Network)
      ? (settlementNetworkRaw as Network)
      : "TRC20";

    return NextResponse.json({
      success: true,
      networks: NETWORKS,
      addresses,
      settlementNetwork,
    });
  } catch (error) {
    console.error("Admin get wallet addresses error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch wallet addresses" },
      { status: 500 }
    );
  }
}

// PUT /api/admin/wallet-addresses
export async function PUT(request: NextRequest) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;

  try {
    const body = await request.json();
    const { addresses, settlementNetwork } = body as {
      addresses?: Partial<Record<Network, string | null>>;
      settlementNetwork?: string;
    };

    const updates: Array<{ key: string; value: string; description?: string }> = [];

    if (addresses) {
      for (const network of NETWORKS) {
        if (Object.prototype.hasOwnProperty.call(addresses, network)) {
          const value = (addresses[network] ?? "").toString().trim();
          updates.push({
            key: keyForNetwork(network),
            value,
            description: `${network} USDT deposit address`,
          });
        }
      }
    }

    if (typeof settlementNetwork === "string") {
      const normalized = settlementNetwork.trim().toUpperCase();
      if (!NETWORKS.includes(normalized as Network)) {
        return NextResponse.json(
          { success: false, error: "Invalid settlementNetwork (TRC20, ERC20, BEP20)" },
          { status: 400 }
        );
      }
      updates.push({
        key: "TRADE_SETTLEMENT_NETWORK",
        value: normalized,
        description: "Default network used for trade settlement/admin wallet attribution",
      });
    }

    if (updates.length === 0) {
      return NextResponse.json(
        { success: false, error: "No changes provided" },
        { status: 400 }
      );
    }

    await prisma.$transaction(
      updates.map((u) =>
        prisma.platformSetting.upsert({
          where: { key: u.key },
          update: { value: u.value, description: u.description },
          create: { key: u.key, value: u.value, description: u.description },
        })
      )
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin update wallet addresses error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update wallet addresses" },
      { status: 500 }
    );
  }
}
