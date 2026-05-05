import { Prisma, PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function setUserPassword(email: string, newPassword: string) {
  try {
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    const user = await prisma.user.update({
      where: { email },
      data: { password: hashedPassword },
      select: { id: true, email: true, isAdmin: true, isActive: true },
    });

    console.log(`✅ Password updated for ${user.email}`);
    console.log(`   isAdmin=${user.isAdmin} isActive=${user.isActive}`);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      console.error(`❌ No user found with email: ${email}`);
    } else {
      console.error("❌ Error updating password:", error);
    }
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

const [, , emailArg, passwordArg] = process.argv;

if (!emailArg || !passwordArg) {
  console.log("Usage:");
  console.log('  npx tsx scripts/set-user-password.ts admin@quantra.com "NewPassword"');
  process.exit(1);
}

setUserPassword(emailArg, passwordArg);
