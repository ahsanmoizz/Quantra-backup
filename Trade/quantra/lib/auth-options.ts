import NextAuth from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "./prisma";
import bcrypt from "bcryptjs";

const authSecret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;

export const { handlers, auth, signIn, signOut } = NextAuth({
  // Required in many proxy/PM2/Nginx deployments (Auth.js v5)
  trustHost: true,
  adapter: PrismaAdapter(prisma),
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        adminSecret: { label: "Admin Secret", type: "password" },
      },
      async authorize(credentials) {
        const creds =
          credentials as
            | { email: string; password: string; adminSecret?: string }
            | undefined;
        if (!creds?.email || !creds?.password) {
          throw new Error("Please enter email and password");
        }

        let user;
        try {
          user = await prisma.user.findUnique({
            where: { email: creds.email },
          });
        } catch (err) {
          console.error("Auth authorize: database lookup failed", err);
          throw new Error("Login temporarily unavailable. Please try again.");
        }

        if (!user) {
          throw new Error("Invalid email or password");
        }

        if (user.isBanned) {
          throw new Error("Your account has been suspended. Contact support.");
        }

        const isValid = await bcrypt.compare(creds.password, user.password);

        if (!isValid) {
          throw new Error("Invalid email or password");
        }


        const configuredAdminSecret = process.env.ADMIN_PANEL_SECRET_CODE;
        const adminSecretVerified =
          !!configuredAdminSecret &&
          user.isAdmin === true &&
          typeof creds.adminSecret === "string" &&
          creds.adminSecret.length > 0 &&
          creds.adminSecret === configuredAdminSecret;

        return {
          id: user.id,
          email: user.email,
          isAdmin: user.isAdmin,
          adminSecretVerified,
          name: user.name || user.email.split("@")[0],
          image: user.image,
        };
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.isAdmin = user.isAdmin;
        token.adminSecretVerified = (user as any).adminSecretVerified === true;
        (token as any).image = (user as any).image;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.isAdmin = token.isAdmin as boolean;
        (session.user as any).adminSecretVerified = token.adminSecretVerified === true;

        try {
          const dbUser = await prisma.user.findUnique({
            where: { id: token.id as string },
            select: { image: true, name: true, email: true },
          });
          (session.user as any).image = dbUser?.image || null;
          session.user.name = dbUser?.name || session.user.name;
          session.user.email = dbUser?.email || session.user.email;
        } catch (err) {
          console.error("Auth session: database lookup failed", err);
        }
      }
      return session;
    },
  },
  events: {
    async signIn({ user }) {
      // Fire-and-forget: log login and send alert
      if (user?.id) {
        try {
          // Log login history
          await prisma.loginHistory.create({
            data: {
              userId: user.id,
              ipAddress: "server-side",
              userAgent: "web-browser",
              location: "Unknown",
              success: true,
            },
          });

          // Send login alert email (checks user preference internally)
          const { sendLoginAlert } = await import("./notify");
          await sendLoginAlert(user.id, "server-side", "web-browser");
        } catch (err) {
          console.error("Login event handler error:", err);
        }
      }
    },
  },
  pages: {
    signIn: "/auth/login",
    error: "/auth/login",
  },
  secret: authSecret,
});
