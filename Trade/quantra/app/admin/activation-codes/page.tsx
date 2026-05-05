"use client";

import { useState, useEffect } from "react";
import { Copy, Trash2, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";

interface ActivationCode {
  id: string;
  code: string;
  isUsed: boolean;
  usedBy?: string;
  usedAt?: string;
  expiresAt: string;
  createdAt: string;
}

export default function ActivationCodesPage() {
  const [codes, setCodes] = useState<ActivationCode[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [quantity, setQuantity] = useState(10);
  const [validDays, setValidDays] = useState(30);
  const [showUsed, setShowUsed] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    fetchCodes();
  }, [page, showUsed]);

  const fetchCodes = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `/api/admin/activation-codes?page=${page}&limit=20&showUsed=${showUsed}`
      );
      const data = await response.json();
      if (data.success) {
        setCodes(data.codes);
        setTotal(data.pagination.total);
      } else {
        toast.error(data.error || "Failed to fetch codes");
      }
    } catch (error) {
      toast.error("Failed to fetch activation codes");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (quantity < 1 || quantity > 1000) {
      toast.error("Quantity must be between 1 and 1000");
      return;
    }

    setGenerating(true);
    try {
      const response = await fetch("/api/admin/activation-codes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity, validDays }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to generate codes");
      }

      toast.success(`Generated ${data.quantity} activation codes!`);
      setQuantity(10);
      setValidDays(30);
      fetchCodes();
    } catch (error: any) {
      toast.error(error.message || "Failed to generate codes");
    } finally {
      setGenerating(false);
    }
  };

  const copyToClipboard = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success("Code copied to clipboard");
  };

  const handleDelete = async (codeId: string) => {
    if (!window.confirm("Are you sure you want to delete this code?")) {
      return;
    }

    try {
      const response = await fetch("/api/admin/activation-codes", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codeId }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to delete code");
      }

      toast.success("Code deleted");
      fetchCodes();
    } catch (error: any) {
      toast.error(error.message || "Failed to delete code");
    }
  };

  const totalPages = Math.ceil(total / 20);
  const unusedCount = codes.filter((c) => !c.isUsed).length;
  const usedCount = codes.filter((c) => c.isUsed).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Activation Codes</h1>
        <p className="text-gray-400">Generate and manage account activation codes</p>
      </div>

      {/* Generate Form */}
      <div className="glass rounded-2xl p-6">
        <h2 className="text-xl font-bold mb-6">Generate New Codes</h2>
        <form onSubmit={handleGenerate} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Quantity</label>
              <input
                type="number"
                min="1"
                max="1000"
                value={quantity}
                onChange={(e) => setQuantity(parseInt(e.target.value))}
                className="w-full px-4 py-2 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Valid For (Days)</label>
              <input
                type="number"
                min="1"
                max="365"
                value={validDays}
                onChange={(e) => setValidDays(parseInt(e.target.value))}
                className="w-full px-4 py-2 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={generating}
                className="w-full py-2 px-4 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                {generating ? "Generating..." : "Generate"}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass rounded-2xl p-6">
          <div className="text-sm text-gray-400">Total Codes</div>
          <div className="text-3xl font-bold mt-2">{total}</div>
        </div>
        <div className="glass rounded-2xl p-6">
          <div className="text-sm text-gray-400">Unused</div>
          <div className="text-3xl font-bold text-success mt-2">{unusedCount}</div>
        </div>
        <div className="glass rounded-2xl p-6">
          <div className="text-sm text-gray-400">Used</div>
          <div className="text-3xl font-bold text-warning mt-2">{usedCount}</div>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-4">
        <button
          onClick={() => {
            setShowUsed(false);
            setPage(1);
          }}
          className={`px-4 py-2 rounded-lg transition ${!showUsed ? "bg-gradient-neon text-white" : "bg-dark-800 hover:bg-dark-700"}`}
        >
          Unused Codes
        </button>
        <button
          onClick={() => {
            setShowUsed(true);
            setPage(1);
          }}
          className={`px-4 py-2 rounded-lg transition ${showUsed ? "bg-gradient-neon text-white" : "bg-dark-800 hover:bg-dark-700"}`}
        >
          All Codes
        </button>
      </div>

      {/* Codes Table */}
      <div className="glass rounded-2xl p-6">
        <h2 className="text-xl font-bold mb-6">Activation Codes</h2>

        {loading ? (
          <div className="text-center py-8 text-gray-400">Loading...</div>
        ) : codes.length === 0 ? (
          <div className="text-center py-8 text-gray-400">No codes found</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-dark-700">
                    <th className="text-left py-3 px-4">Code</th>
                    <th className="text-left py-3 px-4">Status</th>
                    <th className="text-left py-3 px-4">Expires</th>
                    <th className="text-left py-3 px-4">Used By</th>
                    <th className="text-left py-3 px-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {codes.map((code) => (
                    <tr key={code.id} className="border-b border-dark-700 hover:bg-dark-800/50">
                      <td className="py-3 px-4 font-mono text-sm">{code.code}</td>
                      <td className="py-3 px-4">
                        {code.isUsed ? (
                          <span className="px-2 py-1 bg-warning/20 text-warning text-xs rounded">
                            Used
                          </span>
                        ) : (
                          <span className="px-2 py-1 bg-success/20 text-success text-xs rounded">
                            Available
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-sm">
                        {new Date(code.expiresAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 text-sm">
                        {code.usedBy ? (
                          <div>
                            <div className="font-mono text-xs">{code.usedBy}</div>
                            <div className="text-gray-500 text-xs">
                              {code.usedAt && new Date(code.usedAt).toLocaleDateString()}
                            </div>
                          </div>
                        ) : (
                          <span className="text-gray-500">-</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => copyToClipboard(code.code)}
                            className="p-2 hover:bg-dark-700 rounded transition"
                            title="Copy code"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                          {!code.isUsed && (
                            <button
                              onClick={() => handleDelete(code.id)}
                              className="p-2 hover:bg-error/20 text-error rounded transition"
                              title="Delete code"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-6 flex justify-center gap-2">
                <button
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 bg-dark-800 rounded hover:bg-dark-700 disabled:opacity-50"
                >
                  Previous
                </button>
                <div className="flex items-center gap-2">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    const pageNum = i + 1;
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setPage(pageNum)}
                        className={`px-3 py-2 rounded ${page === pageNum ? "bg-gradient-neon text-white" : "bg-dark-800 hover:bg-dark-700"}`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>
                <button
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages}
                  className="px-4 py-2 bg-dark-800 rounded hover:bg-dark-700 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
