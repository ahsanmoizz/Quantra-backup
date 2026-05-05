"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Lock, Mail, Zap, Shield } from "lucide-react";
import toast from "react-hot-toast";

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [step, setStep] = useState<"login" | "2fa">("login");
  const [userEmail, setUserEmail] = useState("");
  const [verifying2FA, setVerifying2FA] = useState(false);
  const [twoFACode, setTwoFACode] = useState("");
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    rememberMe: false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const result = await signIn("credentials", {
        email: formData.email,
        password: formData.password,
        callbackUrl: "/dashboard",
        redirect: false,
      });

      if (result?.error) {
        toast.error(result.error);
        setLoading(false);
        return;
      }

      // Verify the session cookie actually exists (common production issue behind proxies)
      const sessionRes = await fetch("/api/auth/session", { cache: "no-store" });
      const sessionJson = await sessionRes.json().catch(() => null);
      if (!sessionRes.ok || !sessionJson?.user) {
        console.error("Login succeeded but session is missing", {
          status: sessionRes.status,
          body: sessionJson,
        });
        toast.error("Login failed: session not created. Please try again.");
        setLoading(false);
        return;
      }

      // Check if user has 2FA enabled
      try {
        const twoFAResponse = await fetch("/api/user/two-factor");
        const twoFAData = await twoFAResponse.json();

        if (twoFAData.success && twoFAData.twoFactorEnabled) {
          // User has 2FA enabled - show 2FA verification screen
          setUserEmail(formData.email);
          setStep("2fa");
          toast.success("Please verify with your authenticator app");
        } else {
          // No 2FA - proceed to dashboard
          toast.success("Login successful!");
          router.replace("/dashboard");
          router.refresh();
        }
      } catch (twoFAErr) {
        console.error("Error checking 2FA status:", twoFAErr);
        // If we can't check 2FA, proceed with login (backward compatibility)
        toast.success("Login successful!");
        router.replace("/dashboard");
        router.refresh();
      }
    } catch (error) {
      toast.error("An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!twoFACode || twoFACode.length !== 6) {
      toast.error("Please enter a valid 6-digit code");
      return;
    }

    setVerifying2FA(true);
    try {
      const response = await fetch("/api/user/two-factor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "VERIFY",
          token: twoFACode,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Invalid 2FA code");
      }

      toast.success("2FA verified! Logging in...");
      router.push("/dashboard");
      router.refresh();
    } catch (error: any) {
      toast.error(error.message || "Invalid verification code");
    } finally {
      setVerifying2FA(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-dark p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-4">
            <div className="h-10 w-10 rounded-lg bg-gradient-neon flex items-center justify-center">
              <Zap className="h-6 w-6 text-white" />
            </div>
            <span className="text-2xl font-bold">QUANTRA</span>
          </div>
          <h1 className="text-3xl font-bold">{step === "login" ? "Welcome Back" : "Verify Identity"}</h1>
          <p className="text-gray-400 mt-2">
            {step === "login" ? "Sign in to your account" : "Enter your 2FA code"}
          </p>
        </div>

        {/* Login Form */}
        <div className="glass rounded-2xl p-8">
          {step === "login" ? (
            // Login Form
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium mb-2">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-500" />
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    className="w-full pl-10 pr-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    placeholder="Enter your email"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-500" />
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    className="w-full pl-10 pr-12 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-300"
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    name="rememberMe"
                    checked={formData.rememberMe}
                    onChange={handleChange}
                    className="h-4 w-4 text-primary-500 rounded border-dark-700 bg-dark-800 focus:ring-primary-500"
                  />
                  <span className="ml-2 text-sm">Remember me</span>
                </label>
                <Link
                  href="/auth/forgot-password"
                  className="text-sm text-primary-500 hover:text-primary-400"
                >
                  Forgot password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Signing in..." : "Sign In"}
              </button>
            </form>
          ) : (
            // 2FA Verification Form
            <form onSubmit={handleVerify2FA} className="space-y-6">
              <div className="p-4 rounded-lg bg-primary-500/10 border border-primary-500/30 flex items-start gap-3">
                <Shield className="h-5 w-5 text-primary-500 mt-0.5 flex-shrink-0" />
                <div className="text-sm">
                  <p className="font-semibold text-primary-500 mb-1">Two-Factor Authentication</p>
                  <p className="text-gray-300">
                    Your authenticator app has generated a 6-digit code. Enter it below to complete login.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">6-Digit Code</label>
                <input
                  type="text"
                  value={twoFACode}
                  onChange={(e) => setTwoFACode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  maxLength={6}
                  placeholder="000000"
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg text-center text-2xl tracking-widest font-mono focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                />
              </div>

              <button
                type="submit"
                disabled={verifying2FA || twoFACode.length !== 6}
                className="w-full py-3 px-4 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {verifying2FA ? "Verifying..." : "Verify Code"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep("login");
                  setTwoFACode("");
                }}
                className="w-full py-3 px-4 bg-dark-800 text-white font-semibold rounded-lg hover:bg-dark-700 transition"
              >
                Back
              </button>
            </form>
          )}

          <div className="mt-6 text-center">
            <p className="text-gray-400">
              Don&apos;t have an account?{" "}
              <Link
                href="/auth/register"
                className="text-primary-500 hover:text-primary-400 font-semibold"
              >
                Sign up
              </Link>
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-dark-700">
            <p className="text-xs text-gray-500 text-center">
              By signing in, you agree to our Terms of Service and Privacy Policy.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}