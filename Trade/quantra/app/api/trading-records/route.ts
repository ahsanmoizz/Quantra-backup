import { NextRequest, NextResponse } from 'next/server';
import { auth } from "@/lib/auth-options";
import { prisma } from '@/lib/prisma';

function normalizeDirection(direction: string): "BUY" | "SELL" {
  const d = String(direction || "").toUpperCase();
  if (d === "SELL" || d === "SHORT") return "SELL";
  return "BUY";
}

function toNum(value: any): number {
  if (typeof value === "number") return value;
  if (value && typeof value.toNumber === "function") return value.toNumber();
  return Number(value || 0);
}

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const direction = searchParams.get('direction');
    const symbol = searchParams.get('pair');
    const exchange = searchParams.get('exchange');
    const skip = (page - 1) * limit;

    const userId = session.user.id;

    // Pull from both tables:
    // - trading_records (user-facing)
    // - trade_records (engine/admin-facing; used as fallback/backfill source)
    const [tradingRows, tradeRows] = await Promise.all([
      prisma.tradingRecord.findMany({
        where: { userId },
        include: {
          pair: {
            select: {
              id: true,
              symbol: true,
              exchange: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 5000,
      }),
      prisma.tradeRecord.findMany({
        where: { userId },
        include: {
          pair: {
            select: {
              id: true,
              symbol: true,
              exchange: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 5000,
      }),
    ]);

    const tradingSignatures = new Set(
      tradingRows.map((r) => {
        const d = normalizeDirection(r.direction);
        const price = toNum(r.price).toFixed(8);
        const qty = toNum(r.quantity).toFixed(8);
        // Rounded minute avoids tiny timestamp drift when both rows are created in the same flow.
        const minute = Math.floor(new Date(r.createdAt).getTime() / 60000);
        return `${r.pairId}|${d}|${price}|${qty}|${minute}`;
      })
    );

    const fallbackFromTradeRows = tradeRows
      .filter((r) => {
        const d = normalizeDirection(r.direction);
        const price = toNum(r.entryPrice).toFixed(8);
        const qty = toNum(r.quantity).toFixed(8);
        const minute = Math.floor(new Date(r.createdAt).getTime() / 60000);
        const sig = `${r.pairId}|${d}|${price}|${qty}|${minute}`;
        return !tradingSignatures.has(sig);
      })
      .map((r) => ({
        id: `trade-${r.id}`,
        pair: r.pair?.symbol ?? r.pairId,
        exchange: r.pair?.exchange ?? '',
        direction: normalizeDirection(r.direction),
        price: toNum(r.entryPrice),
        quantity: toNum(r.quantity),
        profit: toNum(r.profit),
        date: new Date(r.createdAt),
      }));

    const normalizedTradingRows = tradingRows.map((r) => ({
      id: r.id,
      pair: r.pair?.symbol ?? r.pairId,
      exchange: r.pair?.exchange ?? '',
      direction: normalizeDirection(r.direction),
      price: toNum(r.price),
      quantity: toNum(r.quantity),
      profit: toNum(r.profit),
      date: new Date(r.createdAt),
    }));

    let merged = [...normalizedTradingRows, ...fallbackFromTradeRows];

    if (direction && direction !== 'ALL') {
      merged = merged.filter((r) => r.direction === direction);
    }
    if (symbol && symbol !== 'ALL') {
      merged = merged.filter((r) => r.pair === symbol);
    }
    if (exchange && exchange !== 'ALL') {
      merged = merged.filter((r) => r.exchange === exchange);
    }

    const search = (searchParams.get('search') || '').trim().toLowerCase();
    if (search) {
      merged = merged.filter((r) =>
        r.id.toLowerCase().includes(search) ||
        r.pair.toLowerCase().includes(search) ||
        r.exchange.toLowerCase().includes(search)
      );
    }

    merged.sort((a, b) => b.date.getTime() - a.date.getTime());

    const total = merged.length;
    const paged = merged.slice(skip, skip + limit);

    const pairSet = new Set(merged.map((r) => r.pair));
    const availablePairs = Array.from(pairSet).sort((a, b) => a.localeCompare(b));

    const totalTrades = merged.length;
    const totalProfit = merged.reduce((sum, r) => sum + r.profit, 0);
    const winCount = merged.filter((r) => r.profit > 0).length;
    const lossCount = merged.filter((r) => r.profit < 0).length;
    const settledCount = winCount + lossCount;

    // Win rate = wins / settled trades (exclude unsettled zero-profit)
    const winRate = settledCount > 0 ? (winCount / settledCount) * 100 : 0;

    // Avg profit = total profit / settled trades (accurate per-trade avg)
    const avgProfitPerTrade = settledCount > 0 ? totalProfit / settledCount : 0;

    // Format response
    const response = {
      tradingRecords: paged.map(record => ({
        id: record.id,
        pair: record.pair,
        exchange: record.exchange,
        direction: record.direction,
        price: record.price,
        quantity: record.quantity,
        profit: record.profit,
        date: record.date.toISOString().replace('T', ' ').slice(0, 19),
      })),
      stats: {
        totalTrades,
        totalProfit,
        winRate,
        avgProfitPerTrade,
        winCount,
        lossCount,
      },
      availablePairs: ['ALL', ...availablePairs],
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Error fetching trading records:', error);
    return NextResponse.json(
      { error: 'Failed to fetch trading records' },
      { status: 500 }
    );
  }
}

