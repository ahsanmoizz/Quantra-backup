"use client";

import { useState } from "react";
import { CreditCard, AlertCircle, CheckCircle } from "lucide-react";
import toast from "react-hot-toast";

interface SeedResult {
  invoicesCreated: number;
  stats: {
    totalPaid: string;
    totalPending: string;
    totalOverdue: string;
    paidCount: number;
    pendingCount: number;
    overdueCount: number;
  };
  sample: any[];
}

export default function SeedInvoicesPage() {
  const [userId, setUserId] = useState("");
  const [invoiceCount, setInvoiceCount] = useState("12");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SeedResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSeed = async () => {
    if (!userId) {
      toast.error("Please enter a user ID");
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setResult(null);

      const response = await fetch("/api/admin/seed/invoices", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId,
          count: parseInt(invoiceCount),
        }),
      });

      const data = await response.json();

      if (data.success) {
        setResult(data.data);
        toast.success(data.message);
      } else {
        setError(data.error || "Failed to seed data");
        toast.error(data.error);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to seed data";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Seed Invoices</h1>
        <p className="text-gray-400">Generate realistic dummy billing invoices for testing</p>
      </div>

      {/* Info Box */}
      <div className="glass rounded-2xl p-6 border border-info/30">
        <div className="flex gap-3">
          <AlertCircle className="h-5 w-5 text-info flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-bold mb-1">What this does</h3>
            <ul className="text-sm text-gray-400 space-y-1">
              <li>• Creates realistic invoices with various statuses</li>
              <li>• Generates invoices spread across months</li>
              <li>• Realistic amounts ($29 - $499 range)</li>
              <li>• Status distribution: 50% paid, 20% pending, 30% overdue</li>
              <li>• Invoice numbers follow standard format</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Form */}
      {!result && (
        <div className="glass rounded-2xl p-6 max-w-2xl">
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium mb-2">User ID</label>
              <input
                type="text"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                placeholder="Enter the user ID to generate invoices for"
                className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none transition"
              />
              <p className="text-xs text-gray-500 mt-2">
                You can find user IDs in Admin → User Management
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Number of Invoices</label>
              <input
                type="number"
                value={invoiceCount}
                onChange={(e) => setInvoiceCount(e.target.value)}
                min="1"
                max="50"
                className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none transition"
              />
              <p className="text-xs text-gray-500 mt-2">
                Maximum 50 invoices per batch (1-50). Recommended: 12 for one year of monthly invoices
              </p>
            </div>

            {error && (
              <div className="p-4 rounded-lg bg-error/20 border border-error/30">
                <p className="text-sm text-error">{error}</p>
              </div>
            )}

            <button
              onClick={handleSeed}
              disabled={loading || !userId}
              className="w-full px-4 py-3 bg-gradient-neon text-white rounded-lg hover:opacity-90 transition font-medium disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <CreditCard className="h-4 w-4" />
              {loading ? "Generating..." : `Generate ${invoiceCount} Invoices`}
            </button>
          </div>
        </div>
      )}

      {/* Results */}
      {result && (
        <div className="glass rounded-2xl p-6 space-y-6">
          <div className="flex items-center gap-3 mb-4">
            <CheckCircle className="h-6 w-6 text-success" />
            <h2 className="text-xl font-bold">Invoices Created!</h2>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-success/20 border border-success/30">
              <p className="text-sm text-gray-400 mb-1">Paid</p>
              <p className="text-2xl font-bold text-success">${result.stats.totalPaid}</p>
              <p className="text-xs text-gray-500 mt-1">{result.stats.paidCount} invoices</p>
            </div>
            <div className="p-4 rounded-lg bg-yellow-500/20 border border-yellow-500/30">
              <p className="text-sm text-gray-400 mb-1">Pending</p>
              <p className="text-2xl font-bold text-yellow-500">${result.stats.totalPending}</p>
              <p className="text-xs text-gray-500 mt-1">{result.stats.pendingCount} invoices</p>
            </div>
            <div className="p-4 rounded-lg bg-error/20 border border-error/30">
              <p className="text-sm text-gray-400 mb-1">Overdue</p>
              <p className="text-2xl font-bold text-error">${result.stats.totalOverdue}</p>
              <p className="text-xs text-gray-500 mt-1">{result.stats.overdueCount} invoices</p>
            </div>
          </div>

          {/* Summary */}
          <div className="p-4 rounded-lg bg-dark-800/50">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-sm text-gray-400">Total Invoices Created</p>
                <p className="text-2xl font-bold">{result.invoicesCreated}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-400">Total Amount</p>
                <p className="text-2xl font-bold text-primary-500">
                  ${(
                    parseFloat(result.stats.totalPaid) +
                    parseFloat(result.stats.totalPending) +
                    parseFloat(result.stats.totalOverdue)
                  ).toFixed(2)}
                </p>
              </div>
            </div>
          </div>

          {/* Sample Invoices */}
          <div>
            <h3 className="font-bold mb-3">Sample of Generated Invoices</h3>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {result.sample.map((invoice, idx) => (
                <div key={idx} className="p-3 rounded-lg bg-dark-800/50 text-sm">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium">{invoice.invoiceNumber}</p>
                      <p className="text-xs text-gray-400">{invoice.description}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">${invoice.amount.toFixed(2)}</p>
                      <p
                        className={`text-xs font-medium ${
                          invoice.status === "PAID"
                            ? "text-success"
                            : invoice.status === "PENDING"
                              ? "text-yellow-500"
                              : "text-error"
                        }`}
                      >
                        {invoice.status}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    Due: {invoice.dueDate}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t border-dark-700">
            <button
              onClick={() => {
                setResult(null);
                setUserId("");
                setInvoiceCount("12");
              }}
              className="flex-1 px-4 py-2 bg-dark-800 rounded-lg hover:bg-dark-700 transition font-medium"
            >
              Generate More Invoices
            </button>
            <a
              href="/dashboard/billing"
              className="flex-1 px-4 py-2 bg-gradient-neon text-white rounded-lg hover:opacity-90 transition font-medium text-center"
            >
              View Billing
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
