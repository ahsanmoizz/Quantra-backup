import { prisma } from "./prisma";

export interface AuditLogData {
  userId: string;
  action: string;
  description: string;
  changes?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
}

export async function logUserActivity(data: AuditLogData) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: data.userId,
        action: data.action,
        description: data.description,
        changes: data.changes ? JSON.stringify(data.changes) : null,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
      },
    });
  } catch (error) {
    console.error("Error logging user activity:", error);
    // Don't throw - logging should not block main operation
  }
}

export async function getUserActivityLog(userId: string, limit = 50) {
  try {
    const logs = await prisma.auditLog.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    return logs.map(log => ({
      ...log,
      changes: log.changes ? JSON.parse(log.changes) : null,
    }));
  } catch (error) {
    console.error("Error fetching activity log:", error);
    return [];
  }
}

export function extractClientInfo(headers: Headers): { ipAddress: string; userAgent: string } {
  const ipAddress = (headers.get("x-forwarded-for") || headers.get("x-real-ip") || "unknown").split(",")[0].trim();
  const userAgent = headers.get("user-agent") || "unknown";
  return { ipAddress, userAgent };
}
