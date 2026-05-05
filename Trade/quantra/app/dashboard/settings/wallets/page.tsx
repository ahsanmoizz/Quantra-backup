"use client";

import { useState, useEffect } from "react";
import { Plus, Trash2, Copy, Check, Wallet } from "lucide-react";
import toast from "react-hot-toast";

interface WalletAddress {
  id: string;
  address: string;
  network: "TRC20" | "ERC20" | "BEP20";
  label: string;
  verified: boolean;
}

export default function WalletsPage() {
  const [wallets, setWallets] = useState<WalletAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [adding, setAdding] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    label: "",
    address: "",
    network: "TRC20" as const,
  });

  useEffect(() => {
    fetchWallets();
  }, []);

  const fetchWallets = async () => {
    try {
      const response = await fetch("/api/user/wallets");
      const data = await response.json();
      if (data.success) {
        setWallets(data.wallets);
      }
    } catch (error) {
      console.error("Error fetching wallets:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddWallet = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.label.trim() || !formData.address.trim()) {
      toast.error("Please fill in all fields");
      return;
    }

    setAdding(true);
    try {
      const response = await fetch("/api/user/wallets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to add wallet");
      }

      toast.success("Wallet added successfully");
      setWallets([...wallets, data.wallet]);
      setFormData({ label: "", address: "", network: "TRC20" });
      setShowAddForm(false);
    } catch (error: any) {
      toast.error(error.message || "Failed to add wallet");
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteWallet = async (walletId: string) => {
    if (!window.confirm("Are you sure you want to delete this wallet?")) {
      return;
    }

    try {
      const response = await fetch("/api/user/wallets", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ walletId }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to delete wallet");
      }

      toast.success("Wallet deleted successfully");
      setWallets(wallets.filter((w) => w.id !== walletId));
    } catch (error: any) {
      toast.error(error.message || "Failed to delete wallet");
    }
  };

  const copyToClipboard = (address: string, walletId: string) => {
    navigator.clipboard.writeText(address);
    setCopiedId(walletId);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (loading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold">Wallet Addresses</h1>
          <p className="text-gray-400">Manage your cryptocurrency wallet addresses for trading and withdrawals</p>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="px-4 py-2 bg-gradient-neon text-white rounded-lg hover:opacity-90 transition flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Add Wallet
        </button>
      </div>

      {/* Add Wallet Form */}
      {showAddForm && (
        <div className="glass rounded-2xl p-6">
          <h2 className="text-xl font-bold mb-6">Add New Wallet Address</h2>
          <form onSubmit={handleAddWallet} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Wallet Label</label>
              <input
                type="text"
                value={formData.label}
                onChange={(e) => setFormData({ ...formData, label: e.target.value })}
                placeholder="e.g., My USDT Wallet"
                className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Network</label>
              <select
                value={formData.network}
                onChange={(e) => setFormData({ ...formData, network: e.target.value as any })}
                className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              >
                <option value="TRC20">TRC20 (Tron)</option>
                <option value="ERC20">ERC20 (Ethereum)</option>
                <option value="BEP20">BEP20 (Binance Smart Chain)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Wallet Address</label>
              <textarea
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="Paste your wallet address here"
                rows={2}
                className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none font-mono text-sm"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={adding}
                className="flex-1 py-3 px-4 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50"
              >
                {adding ? "Adding..." : "Add Wallet"}
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="flex-1 py-3 px-4 bg-dark-800 text-white font-semibold rounded-lg hover:bg-dark-700 transition"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Wallets List */}
      <div className="glass rounded-2xl p-6">
        <h2 className="text-xl font-bold mb-6">Your Wallets</h2>

        {wallets.length === 0 ? (
          <div className="text-center py-12">
            <Wallet className="h-12 w-12 text-gray-500 mx-auto mb-4" />
            <h3 className="text-lg font-bold mb-2">No Wallets Added</h3>
            <p className="text-gray-400 mb-4">Add a wallet address to get started</p>
            <button
              onClick={() => setShowAddForm(true)}
              className="px-4 py-2 bg-gradient-neon text-white rounded-lg hover:opacity-90 transition"
            >
              Add Your First Wallet
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {wallets.map((wallet) => (
              <div key={wallet.id} className="p-4 rounded-lg bg-dark-800/50 border border-dark-700">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-bold">{wallet.label}</h3>
                    <div className="text-sm text-gray-400 flex items-center gap-2">
                      <span className="px-2 py-1 bg-primary-500/20 text-primary-400 rounded text-xs">
                        {wallet.network}
                      </span>
                      {wallet.verified && (
                        <span className="px-2 py-1 bg-success/20 text-success rounded text-xs">
                          Verified
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteWallet(wallet.id)}
                    className="p-2 hover:bg-error/20 text-error rounded transition"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex gap-2 items-center">
                  <code className="flex-1 px-3 py-2 bg-dark-900 rounded text-sm text-gray-300 break-all font-mono">
                    {wallet.address}
                  </code>
                  <button
                    onClick={() => copyToClipboard(wallet.address, wallet.id)}
                    className="p-2 hover:bg-primary-500/20 text-primary-400 rounded transition"
                  >
                    {copiedId === wallet.id ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Information */}
      <div className="glass rounded-2xl p-6 bg-info/10 border border-blue-500/30">
        <h3 className="font-bold mb-2">Important Information</h3>
        <ul className="text-sm text-gray-300 space-y-2 list-disc pl-5">
          <li>Only add wallet addresses that you own and have access to</li>
          <li>Double-check wallet addresses before saving - blockchain transactions are irreversible</li>
          <li>Use the correct network (TRC20, ERC20, or BEP20) for your wallet address</li>
          <li>Your wallet addresses are encrypted and securely stored</li>
          <li>You can update your wallet addresses at any time from this page</li>
        </ul>
      </div>
    </div>
  );
}
