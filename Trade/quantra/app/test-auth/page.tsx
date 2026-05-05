"use client";

import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function TestAuthPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login");
    }
  }, [status, router]);

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-dark p-4">
      <div className="glass rounded-2xl p-8 max-w-md w-full">
        <h1 className="text-2xl font-bold mb-6">Authentication Test</h1>

        {session ? (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-dark-800/50">
              <h2 className="font-semibold mb-2">Session Information</h2>
              <pre className="text-sm overflow-auto">
                {JSON.stringify(session, null, 2)}
              </pre>
            </div>

            <div className="p-4 rounded-lg bg-dark-800/50">
              <h2 className="font-semibold mb-2">User Details</h2>
              <p>Email: {session.user?.email}</p>
              <p>User ID: {session.user?.id}</p>
              <p>Admin: {session.user?.isAdmin ? "Yes" : "No"}</p>
            </div>

            <button
              onClick={() => signOut({ callbackUrl: "/auth/login" })}
              className="w-full py-3 px-4 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <div className="text-center">
            <p className="text-gray-400 mb-4">Not authenticated</p>
            <button
              onClick={() => router.push("/auth/login")}
              className="py-3 px-6 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition"
            >
              Go to Login
            </button>
          </div>
        )}

        <div className="mt-8 pt-6 border-t border-dark-700">
          <h3 className="font-semibold mb-3">Test Routes</h3>
          <div className="space-y-2">
            <button
              onClick={() => router.push("/auth/login")}
              className="w-full py-2 px-4 bg-dark-800 rounded-lg hover:bg-dark-700 transition text-left"
            >
              /login
            </button>
            <button
              onClick={() => router.push("/auth/register")}
              className="w-full py-2 px-4 bg-dark-800 rounded-lg hover:bg-dark-700 transition text-left"
            >
              /register
            </button>
            <button
              onClick={() => router.push("/dashboard")}
              className="w-full py-2 px-4 bg-dark-800 rounded-lg hover:bg-dark-700 transition text-left"
            >
              /dashboard
            </button>
            <button
              onClick={() => router.push("/")}
              className="w-full py-2 px-4 bg-dark-800 rounded-lg hover:bg-dark-700 transition text-left"
            >
              / (Home)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}