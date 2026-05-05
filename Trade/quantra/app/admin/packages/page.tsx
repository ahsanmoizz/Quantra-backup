"use client";

import { useState, useEffect } from "react";
import {
  RefreshCw,
  Plus,
  Edit,
  Trash2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import toast from "react-hot-toast";

interface Package {
  id: string;
  name: string;
  minAmount: number;
  maxAmount: number;
  dailyRate: number;
  durationDays: number;
  robotFee: number;
  isActive: boolean;
  investmentCount: number;
  createdAt: string;
  updatedAt: string;
}

interface PackageForm {
  name: string;
  minAmount: string;
  maxAmount: string;
  dailyRate: string;
  durationDays: string;
  robotFee: string;
  isActive: boolean;
}

const emptyForm: PackageForm = {
  name: "",
  minAmount: "",
  maxAmount: "",
  dailyRate: "",
  durationDays: "",
  robotFee: "10",
  isActive: true,
};

export default function AdminPackagesPage() {
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingPackage, setEditingPackage] = useState<Package | null>(null);
  const [form, setForm] = useState<PackageForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    fetchPackages();
  }, []);

  const fetchPackages = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/admin/packages");
      if (!response.ok) throw new Error("Failed to fetch packages");

      const data = await response.json();
      if (data.success) {
        setPackages(data.packages);
      } else {
        toast.error(data.error || "Failed to load packages");
      }
    } catch (error) {
      console.error("Error fetching packages:", error);
      toast.error("Failed to load packages");
    } finally {
      setLoading(false);
    }
  };

  const openCreateForm = () => {
    setEditingPackage(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEditForm = (pkg: Package) => {
    setEditingPackage(pkg);
    setForm({
      name: pkg.name,
      minAmount: pkg.minAmount.toString(),
      maxAmount: pkg.maxAmount.toString(),
      dailyRate: pkg.dailyRate.toString(),
      durationDays: pkg.durationDays.toString(),
      robotFee: pkg.robotFee.toString(),
      isActive: pkg.isActive,
    });
    setShowForm(true);
  };

  const handleFormChange = (key: keyof PackageForm, value: string | boolean) => {
    setForm({ ...form, [key]: value });
  };

  const handleSave = async () => {
    if (!form.name || !form.minAmount || !form.maxAmount || !form.dailyRate || !form.durationDays) {
      toast.error("Name, amounts, rate, and duration are required");
      return;
    }

    try {
      setSaving(true);
      const url = "/api/admin/packages";
      const method = editingPackage ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingPackage && { id: editingPackage.id }),
          ...form,
        }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success(editingPackage ? "Package updated successfully" : "Package created successfully");
        setShowForm(false);
        setEditingPackage(null);
        setForm(emptyForm);
        fetchPackages();
      } else {
        toast.error(data.error || "Failed to save package");
      }
    } catch (error) {
      console.error("Error saving package:", error);
      toast.error("Failed to save package");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (pkgId: string) => {
    if (!confirm("Are you sure you want to delete this package?")) return;

    try {
      setActionLoading(pkgId);
      const response = await fetch(`/api/admin/packages?id=${pkgId}`, { method: "DELETE" });
      const data = await response.json();

      if (data.success) {
        toast.success("Package deleted successfully");
        fetchPackages();
      } else {
        toast.error(data.error || "Failed to delete package");
      }
    } catch (error) {
      console.error("Error deleting package:", error);
      toast.error("Failed to delete package");
    } finally {
      setActionLoading(null);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Investment Packages</h1>
          <p className="text-gray-400">Create and manage investment packages</p>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={fetchPackages}
            disabled={loading}
            className="px-4 py-2 bg-dark-800 rounded-lg hover:bg-dark-700 transition flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            onClick={openCreateForm}
            className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Add Package
          </button>
        </div>
      </div>

      {/* Create/Edit Form */}
      {showForm && (
        <div className="glass rounded-2xl p-6">
          <h3 className="text-lg font-bold mb-4">{editingPackage ? "Edit Package" : "Create New Package"}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Package Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => handleFormChange("name", e.target.value)}
                placeholder="e.g. Starter, Pro, Premium"
                className="w-full px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Min Amount *</label>
              <input
                type="number"
                step="0.01"
                value={form.minAmount}
                onChange={(e) => handleFormChange("minAmount", e.target.value)}
                placeholder="100"
                className="w-full px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Max Amount *</label>
              <input
                type="number"
                step="0.01"
                value={form.maxAmount}
                onChange={(e) => handleFormChange("maxAmount", e.target.value)}
                placeholder="10000"
                className="w-full px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Daily Rate (%) *</label>
              <input
                type="number"
                step="0.01"
                value={form.dailyRate}
                onChange={(e) => handleFormChange("dailyRate", e.target.value)}
                placeholder="0.5"
                className="w-full px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Duration (Days) *</label>
              <input
                type="number"
                value={form.durationDays}
                onChange={(e) => handleFormChange("durationDays", e.target.value)}
                placeholder="30"
                className="w-full px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Robot Fee (%)</label>
              <input
                type="number"
                step="0.01"
                value={form.robotFee}
                onChange={(e) => handleFormChange("robotFee", e.target.value)}
                placeholder="10"
                className="w-full px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm"
              />
            </div>
            <div className="flex items-center gap-3">
              <label className="text-sm font-medium">Active</label>
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => handleFormChange("isActive", e.target.checked)}
                className="w-4 h-4"
              />
            </div>
          </div>
          <div className="flex gap-3 mt-6">
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-6 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition disabled:opacity-50"
            >
              {saving ? "Saving..." : editingPackage ? "Update Package" : "Create Package"}
            </button>
            <button
              onClick={() => { setShowForm(false); setEditingPackage(null); setForm(emptyForm); }}
              className="px-6 py-2 bg-dark-800 rounded-lg hover:bg-dark-700 transition"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Packages Table */}
      <div className="glass rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-dark-800/50">
                <th className="text-left p-4 font-medium">Name</th>
                <th className="text-left p-4 font-medium">Range</th>
                <th className="text-left p-4 font-medium">Daily Rate</th>
                <th className="text-left p-4 font-medium">Duration</th>
                <th className="text-left p-4 font-medium">Robot Fee</th>
                <th className="text-left p-4 font-medium">Status</th>
                <th className="text-left p-4 font-medium">Investments</th>
                <th className="text-left p-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center">
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500"></div>
                    </div>
                  </td>
                </tr>
              ) : packages.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="h-16 w-16 rounded-full bg-dark-800 flex items-center justify-center mb-4">
                        <RefreshCw className="h-8 w-8 text-gray-500" />
                      </div>
                      <p className="text-gray-400">No packages found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                packages.map((pkg) => (
                  <tr key={pkg.id} className="border-b border-dark-800/50 hover:bg-dark-800/30">
                    <td className="p-4 font-medium">{pkg.name}</td>
                    <td className="p-4">
                      {formatCurrency(pkg.minAmount)} - {formatCurrency(pkg.maxAmount)}
                    </td>
                    <td className="p-4 font-medium text-success">{pkg.dailyRate}%</td>
                    <td className="p-4">{pkg.durationDays} days</td>
                    <td className="p-4">{pkg.robotFee}%</td>
                    <td className="p-4">
                      <span className={`text-xs px-3 py-1 rounded-full ${pkg.isActive ? "bg-success/20 text-success" : "bg-gray-500/20 text-gray-400"}`}>
                        {pkg.isActive ? "ACTIVE" : "INACTIVE"}
                      </span>
                    </td>
                    <td className="p-4">{pkg.investmentCount}</td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEditForm(pkg)}
                          className="p-2 rounded-lg bg-dark-800 hover:bg-dark-700 transition"
                          title="Edit"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(pkg.id)}
                          disabled={actionLoading === pkg.id}
                          className="p-2 rounded-lg bg-error/10 text-error hover:bg-error/20 transition disabled:opacity-50"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
