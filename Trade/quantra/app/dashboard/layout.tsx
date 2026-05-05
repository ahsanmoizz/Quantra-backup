"use client";

import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
  BarChart3,
  Bell,
  CreditCard,
  Home,
  LogOut,
  Menu,
  Package,
  Settings,
  TrendingUp,
  Users,
  Wallet,
  X,
  Zap,
  List,
  UserCheck,
  FileText,
} from "lucide-react";

const navigation = [
  { name: "Home", href: "/dashboard", icon: Home },
  { name: "Trading Pair List", href: "/dashboard/trading-pairs", icon: BarChart3 },
  { name: "API Binding", href: "/dashboard/api-binding", icon: Package },
  { name: "Trading Records", href: "/dashboard/trading-records", icon: CreditCard },
  { name: "Billing Details", href: "/dashboard/billing", icon: FileText },
  { name: "Deposit", href: "/payments/deposit", icon: CreditCard },
  { name: "Transfer", href: "/payments/transfer", icon: CreditCard },
  { name: "Withdraw", href: "/payments/withdraw", icon: CreditCard },
  { name: "Pool Investment", href: "/dashboard/pool-trading", icon: TrendingUp },
  { name: "Deposit List", href: "/dashboard/deposit-list", icon: List },
  { name: "Activation", href: "/dashboard/activation", icon: UserCheck },
  { name: "Settings", href: "/dashboard/settings", icon: Settings },
  { name: "Tickets", href: "/dashboard/tickets", icon: Bell },
  { name: "Network", href: "/dashboard/network", icon: Users },
  { name: "News", href: "/dashboard/news", icon: Bell },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (status === "loading") return;
    if (!session) {
      router.push("/auth/login");
    }
  }, [status, session, router]);

  useEffect(() => {
    setAvatarUrl(((session?.user as any)?.image as string | null) || null);
  }, [session?.user]);

  useEffect(() => {
    const fetchUnread = async () => {
      try {
        if (!session?.user?.id) return;
        const res = await fetch("/api/user/notifications?limit=1&page=1", {
          cache: "no-store",
        });
        const data = await res.json();
        if (res.ok && data?.success) {
          setUnreadNotifications(Number(data.unreadCount || 0));
        }
      } catch {
        // ignore
      }
    };

    fetchUnread();
  }, [pathname, session?.user?.id]);

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark-900">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      window.location.href = "/";
    } catch (error) {
      console.error("Logout error:", error);
      window.location.href = "/";
    }
  };

  const handleBellClick = () => {
    router.push("/dashboard/notifications");
  };

  const handleAvatarClick = () => {
    avatarInputRef.current?.click();
  };

  const handleAvatarFile = async (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    if (file.size > 3 * 1024 * 1024) return;

    try {
      setAvatarUploading(true);
      const form = new FormData();
      form.append("avatar", file);

      const res = await fetch("/api/user/avatar", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || "Failed to upload avatar");
      }
      setAvatarUrl(data.image || null);
      router.refresh();
    } catch (e) {
      console.error("Avatar upload failed", e);
    } finally {
      setAvatarUploading(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  };

  return (
    <div className="min-h-screen bg-dark-900">
      {/* Mobile sidebar */}
      <div className={`fixed inset-0 z-50 lg:hidden ${sidebarOpen ? "block" : "hidden"}`}>
        <div className="fixed inset-0 bg-black/80" onClick={() => setSidebarOpen(false)} />
        <div className="fixed inset-y-0 left-0 w-64 bg-dark-800 p-6">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <img src="/logoT1.png" alt="Logo" className="h-8 w-8 object-contain" />
              <span className="text-xl font-bold">QUANTRA</span>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="text-gray-400 hover:text-white"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
          <nav className="space-y-2">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-300 hover:bg-dark-700 hover:text-white transition"
                onClick={() => setSidebarOpen(false)}
              >
                <item.icon className="h-5 w-5" />
                {item.name}
              </Link>
            ))}
          </nav>
        </div>
      </div>

      {/* Desktop sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:z-50 lg:flex lg:w-64 lg:flex-col">
        <div className="flex grow flex-col gap-y-5 overflow-y-auto bg-dark-800 px-6 pb-4">
          <div className="flex h-16 shrink-0 items-center gap-3">
            <img src="/logoT1.png" alt="Logo" className="h-10 w-10 object-contain" />
            <div>
              <div className="text-xl font-bold">QUANTRA</div>
              <div className="text-xs text-gray-400">Intelligent Trading</div>
            </div>
          </div>
          <nav className="flex flex-1 flex-col">
            <ul className="flex flex-1 flex-col gap-y-2">
              {navigation.map((item) => (
                <li key={item.name}>
                  <Link
                    href={item.href}
                    className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-300 hover:bg-dark-700 hover:text-white transition"
                  >
                    <item.icon className="h-5 w-5" />
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-auto pt-4 border-t border-dark-700">
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-300 hover:bg-dark-700 hover:text-white transition w-full"
              >
                <LogOut className="h-5 w-5" />
                Sign out
              </button>
            </div>
          </nav>
        </div>
      </div>

      {/* Main content */}
      <div className="lg:pl-64">
        {/* Top bar */}
        <div className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-4 border-b border-dark-700 bg-dark-800 px-4 sm:gap-x-6 sm:px-6 lg:px-8">
          <button
            type="button"
            className="-m-2.5 p-2.5 text-gray-400 lg:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-6 w-6" />
          </button>

          <div className="flex flex-1 items-center justify-end gap-x-4">
            <button
              onClick={handleBellClick}
              className="relative p-2 text-gray-400 hover:text-white"
              aria-label="Notifications"
            >
              <Bell className="h-6 w-6" />
              {unreadNotifications > 0 && (
                <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500" />
              )}
            </button>

            <div className="flex items-center gap-x-4">
              <div className="text-right">
                <div className="text-sm font-semibold">{session.user?.email}</div>
                <div className="text-xs text-gray-400">Trader</div>
              </div>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleAvatarFile(e.target.files?.[0] || null)}
              />
              <button
                type="button"
                onClick={handleAvatarClick}
                className="h-8 w-8 rounded-full bg-gradient-neon flex items-center justify-center overflow-hidden"
                aria-label="Upload avatar"
                disabled={avatarUploading}
              >
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarUrl}
                    alt="Avatar"
                    className="h-8 w-8 object-cover"
                  />
                ) : (
                  <span className="text-sm font-bold">
                    {session.user?.email?.charAt(0).toUpperCase()}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Page content */}
        <main className="py-6">
          <div className="px-4 sm:px-6 lg:px-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
