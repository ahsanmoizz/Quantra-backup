import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/mailer";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || !session.user.isAdmin) {
      return NextResponse.json(
        { error: "Unauthorized - Admin access required" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const status = searchParams.get("status") || "ACTIVE";
    const skip = (page - 1) * limit;

    const where: Record<string, any> = {};
    if (status !== "all") {
      where.status = status;
    }

    const [subscribers, total] = await Promise.all([
      prisma.newsletterSubscriber.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.newsletterSubscriber.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      subscribers,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      stats: {
        totalSubscribers: await prisma.newsletterSubscriber.count(),
        activeSubscribers: await prisma.newsletterSubscriber.count({
          where: { status: "ACTIVE" },
        }),
        unsubscribed: await prisma.newsletterSubscriber.count({
          where: { status: "UNSUBSCRIBED" },
        }),
      },
    });
  } catch (error) {
    console.error("Error fetching subscribers:", error);
    return NextResponse.json(
      { error: "Failed to fetch subscribers" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || !session.user.isAdmin) {
      return NextResponse.json(
        { error: "Unauthorized - Admin access required" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { action, subject, content, recipientEmails } = body;

    if (action === "SEND_NEWSLETTER") {
      if (!subject || !content) {
        return NextResponse.json(
          { error: "Subject and content are required" },
          { status: 400 }
        );
      }

      // Get active subscribers if no specific recipients provided
      let subscribers: any[] = [];
      if (recipientEmails && Array.isArray(recipientEmails)) {
        subscribers = recipientEmails;
      } else {
        const subscriberDocs = await prisma.newsletterSubscriber.findMany({
          where: { status: "ACTIVE" },
          select: { email: true },
        });
        subscribers = subscriberDocs.map((s) => s.email);
      }

      if (subscribers.length === 0) {
        return NextResponse.json(
          { error: "No active subscribers found" },
          { status: 400 }
        );
      }

      let successCount = 0;
      let failureCount = 0;

      // Send email to each subscriber
      for (const email of subscribers) {
        try {
          await sendEmail({
            to: email,
            subject: subject,
            html: `
              <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#0A0F1E;color:#E2E8F0;border-radius:12px;">
                <h1 style="font-family:Orbitron,sans-serif;color:#F4B942;font-size:24px;margin-bottom:24px;">QUANTRA</h1>

                <div style="background:#1A1F2E;padding:20px;border-radius:8px;margin-bottom:24px;">
                  <h2 style="font-size:18px;margin-top:0;">${subject}</h2>
                  <div style="color:#E2E8F0;line-height:1.6;">${content}</div>
                </div>

                <div style="border-top:1px solid #374151;padding-top:16px;">
                  <p style="font-size:12px;color:#6B7280;">
                    You're receiving this email as a subscriber to QUANTRA's newsletter.
                    To unsubscribe, visit your account settings.
                  </p>
                </div>
              </div>`,
          });
          successCount++;
        } catch (err) {
          console.error(`Failed to send email to ${email}:`, err);
          failureCount++;
        }
      }

      return NextResponse.json({
        success: true,
        message: `Newsletter sent to ${successCount} subscribers${failureCount > 0 ? ` (${failureCount} failed)` : ""}`,
        stats: { successCount, failureCount, totalAttempted: subscribers.length },
      });
    }

    return NextResponse.json(
      { error: "Invalid action" },
      { status: 400 }
    );
  } catch (error) {
    console.error("Error in newsletter operation:", error);
    return NextResponse.json(
      { error: "Failed to process newsletter operation" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || !session.user.isAdmin) {
      return NextResponse.json(
        { error: "Unauthorized - Admin access required" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { subscriberId } = body;

    if (!subscriberId) {
      return NextResponse.json(
        { error: "Subscriber ID is required" },
        { status: 400 }
      );
    }

    await prisma.newsletterSubscriber.delete({
      where: { id: subscriberId },
    });

    return NextResponse.json({
      success: true,
      message: "Subscriber removed successfully",
    });
  } catch (error) {
    console.error("Error deleting subscriber:", error);
    return NextResponse.json(
      { error: "Failed to delete subscriber" },
      { status: 500 }
    );
  }
}
