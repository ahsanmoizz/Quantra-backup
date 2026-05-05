"use client";

import { useEffect, useState } from "react";
import { Save, RefreshCw, AlertTriangle, Wallet, Upload } from "lucide-react";
import toast from "react-hot-toast";

type Network = "TRC20" | "ERC20" | "BEP20";

function normalizePublicUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

function withCacheBust(value: unknown): string | null {
  const normalized = normalizePublicUrl(value);
  if (!normalized) return null;
  const sep = normalized.includes("?") ? "&" : "?";
  return `${normalized}${sep}t=${Date.now()}`;
}

export default function AdminWalletAddressesPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingQr, setUploadingQr] = useState<Record<Network, boolean>>({
    TRC20: false,
    ERC20: false,
    BEP20: false,
  });
  const [addresses, setAddresses] = useState<Record<Network, string>>({
    TRC20: "",
    ERC20: "",
    BEP20: "",
  });
  const [settlementNetwork, setSettlementNetwork] = useState<Network>("TRC20");
  const [qrImages, setQrImages] = useState<Record<Network, string | null>>({
    TRC20: null,
    ERC20: null,
    BEP20: null,
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/admin/wallet-addresses");
      const data = await response.json();
      if (!response.ok || !data?.success) {
        throw new Error(data?.error || "Failed to load wallet addresses");
      }

      setAddresses({
        TRC20: data.addresses?.TRC20 || "",
        ERC20: data.addresses?.ERC20 || "",
        BEP20: data.addresses?.BEP20 || "",
      });
      setSettlementNetwork((data.settlementNetwork as Network) || "TRC20");

      // QR images are available from public endpoint (admin endpoint focuses on addresses)
      try {
        const publicRes = await fetch("/api/platform/wallet-addresses", { cache: "no-store" });
        const publicData = await publicRes.json();
        if (publicRes.ok && publicData?.success) {
          setQrImages({
            TRC20: withCacheBust(publicData.qrImages?.TRC20),
            ERC20: withCacheBust(publicData.qrImages?.ERC20),
            BEP20: withCacheBust(publicData.qrImages?.BEP20),
          });
        }
      } catch {
        // ignore
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to load wallet addresses");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSave = async () => {
    try {
      setSaving(true);
      const response = await fetch("/api/admin/wallet-addresses", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          addresses,
          settlementNetwork,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data?.success) {
        throw new Error(data?.error || "Failed to save wallet addresses");
      }

      toast.success("Wallet addresses saved");
      fetchData();
    } catch (error: any) {
      toast.error(error.message || "Failed to save wallet addresses");
    } finally {
      setSaving(false);
    }
  };

  const handleUploadQr = async (network: Network, file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file");
      return;
    }

    try {
      setUploadingQr((prev) => ({ ...prev, [network]: true }));
      const form = new FormData();
      form.append("network", network);
      form.append("qr", file);

      const res = await fetch("/api/admin/wallet-addresses/qr", {
        method: "POST",
        body: form,
      });

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || "Failed to upload QR");
      }

      setQrImages((prev) => ({ ...prev, [network]: withCacheBust(data.qrImage) }));
      toast.success(`${network} QR uploaded`);
    } catch (error: any) {
      toast.error(error.message || "Failed to upload QR");
    } finally {
      setUploadingQr((prev) => ({ ...prev, [network]: false }));
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Platform Wallet Addresses</h1>
          <p className="text-gray-400">Configure where users send deposits and what wallet is attributed for trades</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchData}
            disabled={loading}
            className="px-4 py-2 bg-dark-800 rounded-lg hover:bg-dark-700 transition flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition flex items-center gap-2 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </div>

      <div className="glass rounded-2xl p-6">
        <div className="flex items-start gap-3 p-4 rounded-lg bg-error/10 border border-error/30 mb-6">
          <AlertTriangle className="h-5 w-5 text-error mt-0.5" />
          <div className="text-sm">
            <p className="font-medium text-error">Be careful</p>
            <p className="text-gray-300 mt-1">Blockchain transfers are irreversible. Double-check network and address before saving.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-2">Trade settlement network (admin wallet attribution)</label>
            <select
              value={settlementNetwork}
              onChange={(e) => setSettlementNetwork(e.target.value as Network)}
              className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
            >
              <option value="TRC20">TRC20 (Tron)</option>
              <option value="ERC20">ERC20 (Ethereum)</option>
              <option value="BEP20">BEP20 (BSC)</option>
            </select>
            <p className="mt-2 text-sm text-gray-400">Trades will store the selected network’s address in trade records for audit.</p>
          </div>

          {(Object.keys(addresses) as Network[]).map((network) => (
            <div key={network} className="p-4 rounded-lg bg-dark-800/50 border border-dark-700">
              <div className="flex items-center gap-2 mb-3">
                <Wallet className="h-4 w-4 text-primary-500" />
                <h3 className="font-semibold">{network} USDT Address</h3>
              </div>
              <textarea
                value={addresses[network]}
                onChange={(e) => setAddresses((prev) => ({ ...prev, [network]: e.target.value }))}
                rows={2}
                placeholder={network === "TRC20" ? "T..." : "0x..."}
                className="w-full px-4 py-3 bg-dark-900 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none font-mono text-sm"
              />
              <p className="mt-2 text-xs text-gray-400">Used on the user deposit page for {network}.</p>

              <div className="mt-4">
                <label className="block text-xs font-medium mb-2 text-gray-300">Deposit QR Image (optional)</label>
                {qrImages[network] ? (
                  <div className="mb-3">
                    <img
                      src={qrImages[network] as string}
                      alt={`${network} QR`}
                      className="h-40 w-40 object-contain bg-white rounded-lg p-2"
                    />
                  </div>
                ) : (
                  <p className="text-xs text-gray-400 mb-3">No QR uploaded yet.</p>
                )}

                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-2 px-4 py-2 bg-dark-900 border border-dark-700 rounded-lg hover:bg-dark-800 transition cursor-pointer text-sm">
                    <Upload className="h-4 w-4" />
                    {uploadingQr[network] ? "Uploading..." : "Upload QR"}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      disabled={uploadingQr[network]}
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        handleUploadQr(network, file);
                        if (e.currentTarget) e.currentTarget.value = "";
                      }}
                    />
                  </label>
                  <span className="text-xs text-gray-400">PNG/JPG/WEBP, max 2MB</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
