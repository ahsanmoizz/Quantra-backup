"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Copy, Check, QrCode, Upload, AlertTriangle, DollarSign } from "lucide-react";
import toast from "react-hot-toast";

type Network = "TRC20" | "ERC20" | "BEP20";

export default function DepositPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [selectedNetwork, setSelectedNetwork] = useState<Network>("TRC20");
  const [formData, setFormData] = useState({
    amount: "",
    txHash: "",
    proofImage: null as File | null,
  });
  const [depositHistory, setDepositHistory] = useState<any[]>([]);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [walletAddresses, setWalletAddresses] = useState<Record<Network, string | null>>({
    TRC20: null,
    ERC20: null,
    BEP20: null,
  });
  const [qrImages, setQrImages] = useState<Record<Network, string | null>>({
    TRC20: null,
    ERC20: null,
    BEP20: null,
  });
  const [walletsLoading, setWalletsLoading] = useState(true);

  const currentAddress = walletAddresses[selectedNetwork];

  useEffect(() => {
    fetchWalletAddresses();
    fetchDepositHistory();
  }, []);

  const fetchWalletAddresses = async () => {
    try {
      setWalletsLoading(true);
      const response = await fetch("/api/platform/wallet-addresses");
      const data = await response.json();
      if (response.ok && data?.success && data.addresses) {
        setWalletAddresses({
          TRC20: data.addresses.TRC20 ?? null,
          ERC20: data.addresses.ERC20 ?? null,
          BEP20: data.addresses.BEP20 ?? null,
        });
        setQrImages({
          TRC20: data.qrImages?.TRC20 ?? null,
          ERC20: data.qrImages?.ERC20 ?? null,
          BEP20: data.qrImages?.BEP20 ?? null,
        });
      }
    } catch (error) {
      console.error("Failed to fetch wallet addresses:", error);
    } finally {
      setWalletsLoading(false);
    }
  };

  const fetchDepositHistory = async () => {
    try {
      const response = await fetch("/api/payments/deposit");
      const data = await response.json();
      if (response.ok && data?.success) {
        setDepositHistory(
          (data.deposits || []).map((d: any) => ({
            id: d.id,
            amount: Number(d.amount || 0),
            network: d.network,
            txHash: d.txHash,
            status: d.status,
            createdAt: new Date(d.createdAt).toLocaleDateString(),
          }))
        );
      }
    } catch (error) {
      console.error("Failed to fetch deposit history:", error);
    }
  };

  const handleCopyAddress = (address: string) => {
    if (!address?.trim()) {
      toast.error("Wallet address is not configured yet");
      return;
    }
    navigator.clipboard.writeText(address);
    setCopied(address);
    toast.success("Address copied to clipboard!");
    setTimeout(() => setCopied(null), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const amount = parseFloat(formData.amount);

    // Validate amount
    if (!amount || amount < 10) {
      toast.error("Minimum deposit amount is 10 USDT");
      setLoading(false);
      return;
    }

    if (!formData.txHash.trim()) {
      toast.error("Please enter transaction hash");
      setLoading(false);
      return;
    }

    try {
      const payload = new FormData();
      payload.append("amount", amount.toString());
      payload.append("network", selectedNetwork);
      payload.append("txHash", formData.txHash.trim());
      if (formData.proofImage) {
        payload.append("proof", formData.proofImage);
      }

      const response = await fetch("/api/payments/deposit", {
        method: "POST",
        body: payload,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Deposit submission failed");
      }

      toast.success("Deposit submitted successfully! It will be reviewed by our team.");

      // Reset form
      setFormData({
        amount: "",
        txHash: "",
        proofImage: null,
      });
      setImagePreview(null);

      // Refresh history
      fetchDepositHistory();

      // Refresh page after delay
      setTimeout(() => {
        router.refresh();
      }, 1000);
    } catch (error: any) {
      toast.error(error.message || "Deposit submission failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error("File size must be less than 5MB");
        return;
      }

      // Validate file type
      if (!file.type.startsWith("image/")) {
        toast.error("Please upload an image file");
        return;
      }

      setFormData(prev => ({
        ...prev,
        proofImage: file,
      }));

      // Show preview
      const reader = new FileReader();
      reader.onload = (event) => {
        setImagePreview(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      PENDING: "bg-yellow-500/20 text-yellow-500",
      APPROVED: "bg-success/20 text-success",
      REJECTED: "bg-error/20 text-error",
    };
    return (
      <span className={`px-2 py-1 text-xs rounded ${styles[status as keyof typeof styles]}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Deposit USDT</h1>
        <p className="text-gray-400">Add funds to your deposit wallet</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Step 1: Wallet Address */}
        <div className="glass rounded-2xl p-6">
          <h2 className="text-xl font-bold mb-6">Step 1: Send USDT to Platform Address</h2>

          {/* Network Selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium mb-3">Select Network</label>
            <div className="flex gap-2">
              {(["TRC20", "ERC20", "BEP20"] as const).map((network) => (
                <button
                  key={network}
                  type="button"
                  className={`px-4 py-3 rounded-lg font-medium transition ${selectedNetwork === network ? "bg-gradient-neon text-white" : "bg-dark-800 hover:bg-dark-700"}`}
                  onClick={() => setSelectedNetwork(network)}
                >
                  {network}
                </button>
              ))}
            </div>
          </div>

          {/* Wallet Address */}
          <div className="mb-6">
            <label className="block text-sm font-medium mb-3">Platform USDT Wallet Address</label>
            <div className="relative">
              <div className="p-4 rounded-lg bg-dark-800 border border-dark-700 font-mono text-sm break-all">
                {walletsLoading ? "Loading..." : (currentAddress || "Not configured")}
              </div>
              <button
                type="button"
                onClick={() => handleCopyAddress(currentAddress || "")}
                disabled={!currentAddress}
                className="absolute right-3 top-3 p-2 rounded-lg bg-dark-700 hover:bg-dark-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {copied === currentAddress && currentAddress ? (
                  <Check className="h-4 w-4 text-success" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>
            <p className="mt-2 text-sm text-gray-400">
              Copy this address exactly. Only send USDT on the {selectedNetwork} network.
            </p>
          </div>

          {!walletsLoading && !currentAddress && (
            <div className="p-4 rounded-lg bg-error/10 border border-error/30">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-error mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium text-error">Address not configured</p>
                  <p className="text-gray-300 mt-1">
                    Deposit address for {selectedNetwork} is not configured yet. Please contact support.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* QR Code */}
          <div className="mb-6">
            <label className="block text-sm font-medium mb-3">QR Code</label>
            <div className="p-6 rounded-lg bg-white inline-block">
              {qrImages[selectedNetwork] ? (
                <img
                  src={qrImages[selectedNetwork] as string}
                  alt={`${selectedNetwork} deposit QR`}
                  className="h-48 w-48 object-contain"
                />
              ) : (
                <div className="h-48 w-48 bg-gray-200 flex items-center justify-center">
                  <QrCode className="h-32 w-32 text-gray-400" />
                </div>
              )}
            </div>
            <p className="mt-2 text-sm text-gray-400">
              {qrImages[selectedNetwork] ? "Scan QR code to get wallet address" : "QR not configured for this network"}
            </p>
          </div>

          {/* Warnings */}
          <div className="space-y-3">
            <div className="p-4 rounded-lg bg-error/10 border border-error/30">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-error mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium text-error">Important Warning</p>
                  <p className="text-gray-300 mt-1">
                    Only send USDT to this address. Sending any other cryptocurrency will result in permanent loss.
                    Minimum deposit: 10 USDT.
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-primary-500/10 border border-primary-500/30">
              <div className="flex items-start gap-3">
                <DollarSign className="h-5 w-5 text-primary-500 mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium text-primary-500">Network Fees</p>
                  <p className="text-gray-300 mt-1">
                    {selectedNetwork} network fees apply. Make sure to include sufficient gas fees for the transaction.
                    Deposits typically take 5-30 minutes to confirm.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Step 2: Submit Proof */}
        <div className="glass rounded-2xl p-6">
          <h2 className="text-xl font-bold mb-6">Step 2: Submit Transaction Proof</h2>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Amount */}
            <div>
              <label className="block text-sm font-medium mb-2">USDT Amount</label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-500" />
                <input
                  type="number"
                  name="amount"
                  value={formData.amount}
                  onChange={handleChange}
                  min="10"
                  step="0.01"
                  className="w-full pl-10 pr-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                  placeholder="Enter amount sent (minimum 10 USDT)"
                  required
                />
              </div>
              <p className="mt-2 text-sm text-gray-400">
                Enter the exact amount you sent (including network fees if deducted from amount)
              </p>
            </div>

            {/* Transaction Hash */}
            <div>
              <label className="block text-sm font-medium mb-2">Transaction Hash (TX ID)</label>
              <textarea
                name="txHash"
                value={formData.txHash}
                onChange={handleChange}
                rows={3}
                className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition font-mono text-sm"
                placeholder="Paste your transaction hash here"
                required
              />
              <p className="mt-2 text-sm text-gray-400">
                Find this in your wallet&apos;s transaction history after sending USDT
              </p>
            </div>

            {/* Upload Screenshot (Optional) */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Upload Screenshot (Optional)
              </label>
              {imagePreview ? (
                <div className="space-y-3">
                  <div className="relative rounded-lg overflow-hidden bg-dark-800">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="w-full h-48 object-cover"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setImagePreview(null);
                        setFormData(prev => ({ ...prev, proofImage: null }));
                        const input = document.getElementById("screenshot-upload") as HTMLInputElement;
                        if (input) input.value = "";
                      }}
                      className="flex-1 px-4 py-2 bg-error/20 text-error rounded-lg hover:bg-error/30 transition"
                    >
                      Remove Image
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const input = document.getElementById("screenshot-upload");
                        input?.click();
                      }}
                      className="flex-1 px-4 py-2 bg-dark-800 rounded-lg hover:bg-dark-700 transition"
                    >
                      Change Image
                    </button>
                  </div>
                </div>
              ) : (
                <div className="border-2 border-dashed border-dark-700 rounded-lg p-8 text-center hover:border-primary-500/50 transition cursor-pointer"
                  onClick={() => document.getElementById("screenshot-upload")?.click()}
                >
                  <Upload className="h-12 w-12 text-gray-500 mx-auto mb-4" />
                  <p className="text-gray-400 mb-2">Drag & drop or click to upload</p>
                  <p className="text-sm text-gray-500">
                    Upload screenshot of transaction confirmation (max 5MB)
                  </p>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="screenshot-upload"
                  />
                  <label
                    htmlFor="screenshot-upload"
                    className="inline-block mt-4 px-4 py-2 bg-dark-800 rounded-lg hover:bg-dark-700 transition cursor-pointer"
                  >
                    Choose File
                  </label>
                </div>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 px-6 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Submitting..." : "Submit Deposit"}
            </button>

            {/* Processing Info */}
            <div className="p-4 rounded-lg bg-dark-800/50">
              <h3 className="font-semibold mb-2">Deposit Processing</h3>
              <ul className="text-sm text-gray-400 space-y-1 list-disc pl-5">
                <li>Deposits are manually reviewed by our team</li>
                <li>Processing time: 1-6 hours during business hours</li>
                <li>You will receive a notification when approved</li>
                <li>Contact support if deposit is not credited within 12 hours</li>
              </ul>
            </div>
          </form>
        </div>
      </div>

      {/* Deposit History */}
      <div className="glass rounded-2xl p-6">
        <h2 className="text-xl font-bold mb-6">Deposit History</h2>

        {depositHistory.length === 0 ? (
          <div className="text-center py-12">
            <div className="h-16 w-16 rounded-full bg-dark-800 flex items-center justify-center mx-auto mb-4">
              <DollarSign className="h-8 w-8 text-gray-500" />
            </div>
            <h3 className="text-lg font-bold mb-2">No deposits yet</h3>
            <p className="text-gray-400">Your deposit history will appear here</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-dark-700">
                  <th className="py-3 px-4 text-left">Amount</th>
                  <th className="py-3 px-4 text-left">Network</th>
                  <th className="py-3 px-4 text-left">TX Hash</th>
                  <th className="py-3 px-4 text-left">Date</th>
                  <th className="py-3 px-4 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {depositHistory.map((deposit) => (
                  <tr key={deposit.id} className="border-b border-dark-700/50 hover:bg-dark-800/50 transition">
                    <td className="py-3 px-4">
                      <div className="font-semibold">${deposit.amount.toFixed(2)}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono text-sm">{deposit.network}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono text-sm truncate max-w-[200px]" title={deposit.txHash}>
                        {deposit.txHash}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-sm">{deposit.createdAt}</div>
                    </td>
                    <td className="py-3 px-4">
                      {getStatusBadge(deposit.status)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Stats */}
        <div className="mt-6 pt-6 border-t border-dark-700">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-dark-800/50">
              <div className="text-sm text-gray-400">Total Deposits</div>
              <div className="text-2xl font-bold">
                ${depositHistory.reduce((sum, d) => sum + d.amount, 0).toFixed(2)}
              </div>
            </div>
            <div className="p-4 rounded-lg bg-dark-800/50">
              <div className="text-sm text-gray-400">Pending</div>
              <div className="text-2xl font-bold">
                {depositHistory.filter(d => d.status === "PENDING").length}
              </div>
            </div>
            <div className="p-4 rounded-lg bg-dark-800/50">
              <div className="text-sm text-gray-400">Last Deposit</div>
              <div className="text-2xl font-bold">
                ${depositHistory[0]?.amount.toFixed(2) || "0.00"}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}