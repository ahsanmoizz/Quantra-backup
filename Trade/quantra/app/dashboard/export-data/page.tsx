"use client";

import { useState } from "react";
import { Download, FileText } from "lucide-react";
import toast from "react-hot-toast";

export default function ExportDataPage() {
  const [exporting, setExporting] = useState<string | null>(null);

  const exportTypes = [
    {
      type: "trading-records",
      label: "Trading Records",
      description: "Download all your trading history including entry/exit prices and profits",
      icon: "📊",
    },
    {
      type: "referral-earnings",
      label: "Referral Earnings",
      description: "Download your referral commission history and earnings",
      icon: "👥",
    },
    {
      type: "deposits",
      label: "Deposit History",
      description: "Download all your deposit transactions",
      icon: "📥",
    },
    {
      type: "withdrawals",
      label: "Withdrawal History",
      description: "Download all your withdrawal transactions",
      icon: "📤",
    },
  ];

  const handleExport = async (type: string) => {
    setExporting(type);
    try {
      const response = await fetch(`/api/user/export?type=${type}`);

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to export data");
      }

      // Get the filename from the response headers
      const contentDisposition = response.headers.get("content-disposition");
      let filename = "export.csv";
      if (contentDisposition) {
        const matches = contentDisposition.match(/filename="?([^"]*)"?/);
        if (matches) {
          filename = matches[1];
        }
      }

      // Download the file
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success(`Downloaded ${filename}`);
    } catch (error: any) {
      toast.error(error.message || "Failed to export data");
      console.error(error);
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Export Your Data</h1>
        <p className="text-gray-400">Download your trading history and transaction records</p>
      </div>

      {/* Information Box */}
      <div className="glass rounded-2xl p-6 bg-blue-500/10 border border-blue-500/30">
        <div className="flex gap-4">
          <FileText className="h-6 w-6 text-blue-500 mt-1" />
          <div>
            <h3 className="font-bold mb-2">CSV Format</h3>
            <p className="text-sm text-gray-300">
              All exports are in CSV format, which can be opened in Excel, Google Sheets, or any spreadsheet application.
              You can use these files for your own records, accounting, or further analysis.
            </p>
          </div>
        </div>
      </div>

      {/* Export Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {exportTypes.map((exportType) => (
          <div key={exportType.type} className="glass rounded-2xl p-6">
            <div className="text-4xl mb-3">{exportType.icon}</div>
            <h3 className="text-lg font-bold mb-2">{exportType.label}</h3>
            <p className="text-gray-400 text-sm mb-4">{exportType.description}</p>
            <button
              onClick={() => handleExport(exportType.type)}
              disabled={exporting === exportType.type}
              className="w-full py-3 px-4 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Download className="h-4 w-4" />
              {exporting === exportType.type ? "Downloading..." : "Download CSV"}
            </button>
          </div>
        ))}
      </div>

      {/* Privacy Notice */}
      <div className="glass rounded-2xl p-6 bg-warning/10 border border-warning/30">
        <p className="text-sm text-gray-300">
          <strong>Privacy:</strong> Your data exports are generated on-demand and not stored on our servers.
          They are personal to you and should be treated confidentially. Do not share these files with others.
        </p>
      </div>
    </div>
  );
}
