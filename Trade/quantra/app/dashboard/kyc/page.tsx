"use client";

import { useState, useEffect } from "react";
import { Upload, AlertTriangle, CheckCircle, Clock, XCircle } from "lucide-react";
import toast from "react-hot-toast";

interface KYCStatus {
  id: string;
  status: "PENDING" | "REVIEWING" | "APPROVED" | "REJECTED" | "EXPIRED";
  documentType: string;
  firstName: string;
  lastName: string;
  nationality: string;
  rejectionReason?: string;
  approvedAt?: string;
  reviewedAt?: string;
  expiresAt?: string;
  createdAt: string;
  updatedAt: string;
}

export default function KYCPage() {
  const [kycStatus, setKycStatus] = useState<KYCStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [documentPreview, setDocumentPreview] = useState<string | null>(null);
  const [secondaryDocPreview, setSecondaryDocPreview] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    documentType: "PASSPORT",
    documentNumber: "",
    firstName: "",
    lastName: "",
    dateOfBirth: "",
    nationality: "",
    country: "",
    address: "",
    city: "",
    postalCode: "",
    phoneNumber: "",
  });

  useEffect(() => {
    fetchKYCStatus();
  }, []);

  const fetchKYCStatus = async () => {
    try {
      const response = await fetch("/api/user/kyc");
      const data = await response.json();
      if (data.success && data.kyc) {
        setKycStatus(data.kyc);
      }
    } catch (error) {
      console.error("Error fetching KYC status:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDocumentUpload = async (e: React.ChangeEvent<HTMLInputElement>, isSecondary: boolean) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("File size must be less than 5MB");
      return;
    }

    if (!file.type.startsWith("image/")) {
      toast.error("Only image files are allowed");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (isSecondary) {
        setSecondaryDocPreview(dataUrl);
        setFormData(prev => ({
          ...prev,
          documentImageUrl: dataUrl,
        }));
      } else {
        setDocumentPreview(dataUrl);
        setFormData(prev => ({
          ...prev,
          documentUrl: dataUrl,
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!documentPreview) {
      toast.error("Please upload your primary document");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/user/kyc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          documentUrl: documentPreview,
          documentImageUrl: secondaryDocPreview,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to submit KYC");
      }

      toast.success("KYC verification submitted successfully");
      fetchKYCStatus();
      setDocumentPreview(null);
      setSecondaryDocPreview(null);
      setFormData({
        documentType: "PASSPORT",
        documentNumber: "",
        firstName: "",
        lastName: "",
        dateOfBirth: "",
        nationality: "",
        country: "",
        address: "",
        city: "",
        postalCode: "",
        phoneNumber: "",
      });
    } catch (error: any) {
      toast.error(error.message || "Failed to submit KYC");
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      PENDING: { bg: "bg-yellow-500/20", text: "text-yellow-500", icon: Clock, label: "Pending Review" },
      REVIEWING: { bg: "bg-blue-500/20", text: "text-blue-500", icon: Clock, label: "Under Review" },
      APPROVED: { bg: "bg-success/20", text: "text-success", icon: CheckCircle, label: "Approved" },
      REJECTED: { bg: "bg-error/20", text: "text-error", icon: XCircle, label: "Rejected" },
      EXPIRED: { bg: "bg-warning/20", text: "text-warning", icon: AlertTriangle, label: "Expired" },
    };

    const config = statusConfig[status as keyof typeof statusConfig];
    const Icon = config.icon;

    return (
      <div className={`flex items-center gap-2 px-4 py-3 rounded-lg ${config.bg} ${config.text}`}>
        <Icon className="h-5 w-5" />
        <span className="font-semibold">{config.label}</span>
      </div>
    );
  };

  if (loading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">KYC Verification</h1>
        <p className="text-gray-400">Complete your identity verification to unlock all platform features</p>
      </div>

      {/* Status */}
      {kycStatus && (
        <div className="glass rounded-2xl p-6">
          <h2 className="text-xl font-bold mb-4">Verification Status</h2>
          <div className="space-y-4">
            {getStatusBadge(kycStatus.status)}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-gray-400">Name</div>
                <div className="font-semibold">{kycStatus.firstName} {kycStatus.lastName}</div>
              </div>
              <div>
                <div className="text-gray-400">Document Type</div>
                <div className="font-semibold">{kycStatus.documentType}</div>
              </div>
              <div>
                <div className="text-gray-400">Nationality</div>
                <div className="font-semibold">{kycStatus.nationality}</div>
              </div>
              <div>
                <div className="text-gray-400">Submitted</div>
                <div className="font-semibold">{new Date(kycStatus.createdAt).toLocaleDateString()}</div>
              </div>
              {kycStatus.status === "APPROVED" && kycStatus.expiresAt && (
                <div>
                  <div className="text-gray-400">Expires</div>
                  <div className="font-semibold">{new Date(kycStatus.expiresAt).toLocaleDateString()}</div>
                </div>
              )}
              {kycStatus.status === "REJECTED" && kycStatus.rejectionReason && (
                <div className="md:col-span-2">
                  <div className="text-gray-400">Rejection Reason</div>
                  <div className="text-error font-semibold mt-1">{kycStatus.rejectionReason}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Form - Only show if not approved */}
      {!kycStatus || kycStatus.status !== "APPROVED" ? (
        <div className="glass rounded-2xl p-6">
          <h2 className="text-xl font-bold mb-6">Submit Your Information</h2>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Document Type */}
            <div>
              <label className="block text-sm font-medium mb-2">Document Type</label>
              <select
                name="documentType"
                value={formData.documentType}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
              >
                <option value="PASSPORT">Passport</option>
                <option value="DRIVER_LICENSE">Driver's License</option>
                <option value="NATIONAL_ID">National ID</option>
              </select>
            </div>

            {/* Document Number */}
            <div>
              <label className="block text-sm font-medium mb-2">Document Number</label>
              <input
                type="text"
                name="documentNumber"
                value={formData.documentNumber}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                placeholder="Enter document number"
                required
              />
            </div>

            {/* Primary Document Upload */}
            <div>
              <label className="block text-sm font-medium mb-2">Primary Document Image</label>
              <div className="border-2 border-dashed border-dark-700 rounded-lg p-6">
                {documentPreview ? (
                  <div>
                    <img src={documentPreview} alt="Document preview" className="max-h-64 mx-auto rounded mb-4" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleDocumentUpload(e, false)}
                      className="w-full"
                    />
                  </div>
                ) : (
                  <label className="cursor-pointer">
                    <div className="flex flex-col items-center gap-2">
                      <Upload className="h-8 w-8 text-gray-500" />
                      <span className="text-sm text-gray-400">Click to upload or drag and drop</span>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleDocumentUpload(e, false)}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
              <p className="mt-2 text-sm text-gray-400">PNG, JPG up to 5MB</p>
            </div>

            {/* Secondary Document Upload */}
            <div>
              <label className="block text-sm font-medium mb-2">Secondary Document Image (Optional)</label>
              <div className="border-2 border-dashed border-dark-700 rounded-lg p-6">
                {secondaryDocPreview ? (
                  <div>
                    <img src={secondaryDocPreview} alt="Secondary doc preview" className="max-h-64 mx-auto rounded mb-4" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleDocumentUpload(e, true)}
                      className="w-full"
                    />
                  </div>
                ) : (
                  <label className="cursor-pointer">
                    <div className="flex flex-col items-center gap-2">
                      <Upload className="h-8 w-8 text-gray-500" />
                      <span className="text-sm text-gray-400">Click to upload or drag and drop</span>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleDocumentUpload(e, true)}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>

            {/* Personal Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">First Name</label>
                <input
                  type="text"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                  placeholder="First name"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Last Name</label>
                <input
                  type="text"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                  placeholder="Last name"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Date of Birth</label>
                <input
                  type="date"
                  name="dateOfBirth"
                  value={formData.dateOfBirth}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Nationality</label>
                <input
                  type="text"
                  name="nationality"
                  value={formData.nationality}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                  placeholder="Your nationality"
                  required
                />
              </div>
            </div>

            {/* Address Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Country</label>
                <input
                  type="text"
                  name="country"
                  value={formData.country}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                  placeholder="Country"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">City</label>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                  placeholder="City"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Street Address</label>
              <textarea
                name="address"
                value={formData.address}
                onChange={handleChange}
                rows={2}
                className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                placeholder="Street address"
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Postal Code</label>
                <input
                  type="text"
                  name="postalCode"
                  value={formData.postalCode}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                  placeholder="Postal code"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Phone Number (Optional)</label>
                <input
                  type="tel"
                  name="phoneNumber"
                  value={formData.phoneNumber}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                  placeholder="Phone number"
                />
              </div>
            </div>

            {/* Terms */}
            <div className="p-4 rounded-lg bg-warning/10 border border-warning/30">
              <p className="text-sm text-gray-300">
                By submitting this form, you confirm that the information provided is accurate and complete. False information may result in account suspension.
              </p>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 px-6 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? "Submitting..." : "Submit KYC Verification"}
            </button>
          </form>
        </div>
      ) : (
        <div className="glass rounded-2xl p-6">
          <div className="flex items-start gap-4">
            <CheckCircle className="h-12 w-12 text-success mt-1" />
            <div>
              <h2 className="text-xl font-bold mb-2">Verification Approved</h2>
              <p className="text-gray-300 mb-4">Your KYC verification has been approved. You can now use all platform features without restrictions.</p>
              {kycStatus.expiresAt && (
                <p className="text-sm text-gray-400">This verification will expire on {new Date(kycStatus.expiresAt).toLocaleDateString()}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
