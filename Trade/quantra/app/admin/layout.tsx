"use client";

import { useState, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  Users,
  Wallet,
  Settings,
  Key,
  TrendingUp,
  LogOut,
  Menu,
  X,
  Bell,
  User,
  Shield,
  DollarSign,
  Package,
  Megaphone,
  BarChart3,
  MessageSquare,
  Mail,
} from "lucide-react";
import toast from "react-hot-toast";

interface AdminLayoutProps {
  children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAdminStatus = async () => {
      if (status === "loading") return;

      if (!session) {
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      try {
        const response = await fetch("/api/admin/check");
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.isAdmin) {
            setIsAdmin(true);
          } else {
            setIsAdmin(false);
            if (pathname !== "/admin") {
              toast.error("Admin access required");
              router.push("/admin");
            }
          }
        } else {
          setIsAdmin(false);
          if (pathname !== "/admin") {
            toast.error("Failed to verify admin status");
            router.push("/admin");
          }
        }
      } catch (error) {
        console.error("Admin check error:", error);
        setIsAdmin(false);
        if (pathname !== "/admin") {
          toast.error("Failed to verify admin status");
          router.push("/admin");
        }
      } finally {
        setLoading(false);
      }
    };

    checkAdminStatus();
  }, [session, status, router, pathname]);

  useEffect(() => {
    if (status === "loading") return;
    if (!session && pathname !== "/admin") {
      router.push("/admin");
    }
  }, [status, session, pathname, router]);

  const handleLogout = async () => {
    await signOut({ redirect: false });
    window.location.href = "/";
  };

  const navItems = [
    {
      name: "Dashboard",
      href: "/admin",
      icon: LayoutDashboard,
      active: pathname === "/admin",
    },
    {
      name: "Users",
      href: "/admin/users",
      icon: Users,
      active: pathname === "/admin/users",
    },
    {
      name: "Deposits",
      href: "/admin/deposits",
      icon: DollarSign,
      active: pathname === "/admin/deposits",
    },
    {
      name: "Withdrawals",
      href: "/admin/withdrawals",
      icon: Wallet,
      active: pathname === "/admin/withdrawals",
    },
    {
      name: "Investments",
      href: "/admin/investments",
      icon: BarChart3,
      active: pathname === "/admin/investments",
    },
    {
      name: "Packages",
      href: "/admin/packages",
      icon: Package,
      active: pathname === "/admin/packages",
    },
    {
      name: "Trading Pairs",
      href: "/admin/trading-pairs",
      icon: TrendingUp,
      active: pathname === "/admin/trading-pairs",
    },
    {
      name: "Trade Profits",
      href: "/admin/trading-profits",
      icon: DollarSign,
      active: pathname === "/admin/trading-profits",
    },
    {
      name: "Profit Distribution",
      href: "/admin/profits",
      icon: DollarSign,
      active: pathname === "/admin/profits",
    },
    {
      name: "Referrals",
      href: "/admin/referrals",
      icon: Users,
      active: pathname === "/admin/referrals",
    },
    {
      name: "Announcements",
      href: "/admin/announcements",
      icon: Megaphone,
      active: pathname === "/admin/announcements",
    },
    {
      name: "Newsletter",
      href: "/admin/newsletter",
      icon: Mail,
      active: pathname === "/admin/newsletter",
    },
    {
      name: "Tickets",
      href: "/admin/tickets",
      icon: MessageSquare,
      active: pathname === "/admin/tickets",
    },
    {
      name: "API Keys",
      href: "/admin/api-keys",
      icon: Key,
      active: pathname === "/admin/api-keys",
    },
    {
      name: "Wallet Addresses",
      href: "/admin/wallet-addresses",
      icon: Wallet,
      active: pathname === "/admin/wallet-addresses",
    },
    {
      name: "Platform Settings",
      href: "/admin/settings",
      icon: Settings,
      active: pathname === "/admin/settings",
    },
  ];

  if (loading || status === "loading") {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (!session) {
    return pathname === "/admin" ? <>{children}</> : null;
  }

  if (!isAdmin) {
    return pathname === "/admin" ? <>{children}</> : null;
  }

  return (
    <div className="min-h-screen bg-dark-900">
      {/* Mobile sidebar toggle */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-dark-900 border-b border-dark-800 p-4">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-lg bg-dark-800 hover:bg-dark-700 transition"
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div className="flex items-center gap-4">
            <Link href="/admin" className="text-xl font-bold">
              QUANTRA <span className="text-primary-500">Admin</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full w-64 bg-dark-900 border-r border-dark-800 z-40 transform transition-transform lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
      >
        <div className="h-full flex flex-col">
          {/* Logo */}
          <div className="p-6 border-b border-dark-800">
            <Link href="/admin" className="text-2xl font-bold">
              QUANTRA <span className="text-primary-500">Admin</span>
            </Link>
            <p className="text-sm text-gray-400 mt-1">Administration Panel</p>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 overflow-y-auto">
            <ul className="space-y-2">
              {navItems.map((item) => (
                <li key={item.name}>
                  <Link
                    href={item.href}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                      item.active
                        ? "bg-primary-500/20 text-primary-500 border border-primary-500/30"
                        : "text-gray-300 hover:bg-dark-800 hover:text-white"
                    }`}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <item.icon className="h-5 w-5" />
                    <span className="font-medium">{item.name}</span>
                  </Link>
                </li>
              ))}
            </ul>

            {/* Admin Info */}
            <div className="mt-8 p-4 rounded-lg bg-dark-800/50">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-primary-500/20 flex items-center justify-center">
                  <Shield className="h-5 w-5 text-primary-500" />
                </div>
                <div className="flex-1">
                  <p className="font-medium truncate">{session?.user?.name || "Admin"}</p>
                  <p className="text-xs text-gray-400 truncate">{session?.user?.email}</p>
                </div>
              </div>
            </div>
          </nav>

          {/* Logout Button */}
          <div className="p-4 border-t border-dark-800">
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-lg bg-error/10 text-error hover:bg-error/20 transition"
            >
              <LogOut className="h-5 w-5" />
              <span className="font-medium">Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="lg:ml-64 pt-16 lg:pt-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-dark-900/80 backdrop-blur-sm border-b border-dark-800 px-6 py-4 hidden lg:block">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold">
                {navItems.find((item) => item.active)?.name || "Dashboard"}
              </h1>
              <p className="text-sm text-gray-400">Administration Panel</p>
            </div>
            <div className="flex items-center gap-4">
              <button className="p-2 rounded-lg bg-dark-800 hover:bg-dark-700 transition">
                <Bell className="h-5 w-5" />
              </button>
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-primary-500/20 flex items-center justify-center">
                  <User className="h-4 w-4 text-primary-500" />
                </div>
                <div>
                  <p className="text-sm font-medium">{session?.user?.name || "Admin"}</p>
                  <p className="text-xs text-gray-400">Administrator</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="p-6">
          {children}
        </main>
      </div>

      {/* Overlay for mobile sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
}