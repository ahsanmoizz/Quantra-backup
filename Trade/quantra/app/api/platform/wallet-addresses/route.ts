import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const NETWORKS = ["TRC20", "ERC20", "BEP20"] as const;

type Network = (typeof NETWORKS)[number];

function keyForNetwork(network: Network) {
  return `DEPOSIT_${network}_ADDRESS` as const;
}

function qrKeyForNetwork(network: Network) {
  return `DEPOSIT_${network}_QR` as const;
}

// GET /api/platform/wallet-addresses - public platform deposit addresses
export async function GET() {
  try {
    const keys = [...NETWORKS.map(keyForNetwork), ...NETWORKS.map(qrKeyForNetwork)];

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

    const qrImages = NETWORKS.reduce<Record<Network, string | null>>((acc, network) => {
      const value = byKey.get(qrKeyForNetwork(network));
      acc[network] = value?.trim() ? value.trim() : null;
      return acc;
    }, { TRC20: null, ERC20: null, BEP20: null });

    return NextResponse.json({
      success: true,
      networks: NETWORKS,
      addresses,
      qrImages,
    });
  } catch (error) {
    console.error("Get wallet addresses error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch wallet addresses" },
      { status: 500 }
    );
  }
}
