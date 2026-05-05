import { NextRequest, NextResponse } from "next/server";
import { processDailyProfits } from "@/lib/profit-engine";

export const runtime = "nodejs";

// Cron endpoint — call via external scheduler (cron-job.org, Vercel Cron, etc.)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const querySecret = searchParams.get("secret");
    const headerSecret = request.headers.get("x-cron-secret");
    const providedSecret = headerSecret ?? querySecret;

    if (process.env.CRON_SECRET && providedSecret !== process.env.CRON_SECRET) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    console.log("[Profits] Starting daily profit calculation...");
    const results = await processDailyProfits();
    console.log("[Profits] Completed:", results);

    return NextResponse.json({
      success: true,
      message: "Profit calculation completed",
      results,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[Profits] Fatal error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to calculate profits",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

