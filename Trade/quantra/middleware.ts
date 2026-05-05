import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

export default async function middleware(req: NextRequest) {
  const pathname = req.nextUrl.pathname;
  const authSecret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;

  let token: any = null;
  try {
    // Auth.js v5 uses different default cookie names than NextAuth v4.
    // Try the common candidates so middleware works across versions.
    const cookieCandidates = [
      "__Secure-authjs.session-token",
      "authjs.session-token",
      "__Secure-next-auth.session-token",
      "next-auth.session-token",
    ];

    for (const cookieName of cookieCandidates) {
      token = await getToken({
        req,
        secret: authSecret,
        cookieName,
      });
      if (token) break;
    }
  } catch (err) {
    console.error("Middleware: getToken failed", {
      pathname,
      host: req.headers.get("host"),
      proto: req.headers.get("x-forwarded-proto"),
      error: err,
    });
  }

  const isAuth = !!token;

  const isUserAuthPage = pathname.startsWith("/auth/login") || pathname.startsWith("/auth/register");
  const isAdminPage = pathname.startsWith("/admin");
  const isAdminRoot = pathname === "/admin";
  const isProtectedAdminPage = isAdminPage && !isAdminRoot;
  const isUserProtectedPage = pathname.startsWith("/dashboard") || pathname.startsWith("/payments");
  const isApiRoute = pathname.startsWith("/api");

  // LOGGING: shows up in server logs (pm2/docker)
  // Only log cookie NAMES (never values) for debugging auth cookie issues.
  const cookieNames = req.cookies.getAll().map((c) => c.name);
  const hasAuthCookie = cookieNames.some(
    (n) => n.includes("authjs") || n.includes("next-auth")
  );
  console.log(
    `Middleware: ${pathname} | Authenticated: ${isAuth} | HasAuthCookie: ${hasAuthCookie}`
  );

  // Check maintenance mode for non-admin routes
  if (!isAdminPage && !isApiRoute) {
    if (process.env.MAINTENANCE_MODE === "true") {
      return NextResponse.redirect(new URL("/maintenance", req.url));
    }
  }

  // Redirect authenticated users away from auth pages
  if (isUserAuthPage) {
    if (isAuth) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    return NextResponse.next();
  }

  // /admin is the login gate page; keep it accessible.
  if (isAdminRoot) {
    return NextResponse.next();
  }

  // Protect user routes
  if (isUserProtectedPage) {
    if (!isAuth) {
      return NextResponse.redirect(new URL("/auth/login", req.url));
    }
  }

  // Protect admin routes
  if (isProtectedAdminPage) {
    if (!isAuth) {
      return NextResponse.redirect(new URL("/admin", req.url));
    }

    if (!token?.isAdmin || !(token as any)?.adminSecretVerified) {
      return NextResponse.redirect(new URL("/admin", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/admin/:path*",
    "/payments/:path*",
    "/auth/:path*",
  ],
};