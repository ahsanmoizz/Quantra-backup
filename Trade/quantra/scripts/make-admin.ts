import { Prisma, PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function makeAdmin(email: string) {
  try {
    const user = await prisma.user.update({
      where: { email },
      data: { isAdmin: true },
    });

    console.log(`✅ User ${email} is now an ADMIN`);
    console.log("User details:", user);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      console.error(`❌ No user found with email: ${email}`);
    } else {
      console.error("❌ Error:", error);
    }
  } finally {
    await prisma.$disconnect();
  }
}

const argEmail = process.argv.find((arg) => arg.includes("@") && !arg.startsWith("--"));
const adminEmail = argEmail || process.env.ADMIN_EMAIL;

if (!adminEmail || adminEmail === "your-email@example.com") {
  console.log("Usage:");
  console.log("  npx tsx scripts/make-admin.ts you@example.com");
  console.log("  (or) set ADMIN_EMAIL=you@example.com and run the script");
  process.exit(1);
}

makeAdmin(adminEmail);
