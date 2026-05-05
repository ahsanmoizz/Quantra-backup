"use client";

import { useState, useEffect } from "react";
import { CheckCircle, XCircle, Clock, Download } from "lucide-react";
import toast from "react-hot-toast";

interface KYCSubmission {
  id: string;
  userId: string;
  documentType: string;
  documentNumber: string;
  documentUrl: string;
  firstName: string;
  lastName: string;
  nationality: string;
  country: string;
  address: string;
  city: string;
  postalCode: string;
  status: "PENDING" | "REVIEWING" | "APPROVED" | "REJECTED" | "EXPIRED";
  rejectionReason?: string;
  user: {
    id: string;
    email: string;
    name: string;
  };
  createdAt: string;
  reviewedAt?: string;
}

export default function AdminKYCPage() {
  const [submissions, setSubmissions] = useState<KYCSubmission[]>([]);
  const [loading, setLoading] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState("PENDING");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedKYC, setSelectedKYC] = useState<KYCSubmission | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  useEffect(() => {
    fetchSubmissions();
  }, [page, selectedStatus]);

  const fetchSubmissions = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `/api/admin/kyc?page=${page}&limit=20&status=${selectedStatus}`
      );
      const data = await response.json();
      if (data.success) {
        setSubmissions(data.submissions);
        setTotal(data.pagination.total);
      } else {
        toast.error(data.error || "Failed to fetch submissions");
      }
    } catch (error) {
      toast.error("Failed to fetch KYC submissions");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (kycId: string) => {
    setReviewing(true);
    try {
      const response = await fetch("/api/admin/kyc", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kycId,
          action: "APPROVE",
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to approve KYC");
      }

      toast.success("KYC approved successfully");
      setSelectedKYC(null);
      fetchSubmissions();
    } catch (error: any) {
      toast.error(error.message || "Failed to approve KYC");
    } finally {
      setReviewing(false);
    }
  };

  const handleReject = async (kycId: string) => {
    if (!rejectionReason.trim()) {
      toast.error("Please provide a rejection reason");
      return;
    }

    setReviewing(true);
    try {
      const response = await fetch("/api/admin/kyc", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kycId,
          action: "REJECT",
          rejectionReason,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to reject KYC");
      }

      toast.success("KYC rejected successfully");
      setSelectedKYC(null);
      setRejectionReason("");
      fetchSubmissions();
    } catch (error: any) {
      toast.error(error.message || "Failed to reject KYC");
    } finally {
      setReviewing(false);
    }
  };

  const totalPages = Math.ceil(total / 20);
  const statuses = ["PENDING", "REVIEWING", "APPROVED", "REJECTED", "EXPIRED"];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">KYC Verification Management</h1>
        <p className="text-gray-400">Review and approve user KYC submissions</p>
      </div>

      {/* Filters */}
      <div className="flex gap-2 overflow-x-auto">
        {statuses.map((status) => (
          <button
            key={status}
            onClick={() => {
              setSelectedStatus(status);
              setPage(1);
            }}
            className={`px-4 py-2 rounded-lg whitespace-nowrap transition ${
              selectedStatus === status
                ? "bg-gradient-neon text-white"
                : "bg-dark-800 hover:bg-dark-700"
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {/* Submissions Table */}
      <div className="glass rounded-2xl p-6">
        <h2 className="text-xl font-bold mb-6">Submissions</h2>

        {loading ? (
          <div className="text-center py-8 text-gray-400">Loading...</div>
        ) : submissions.length === 0 ? (
          <div className="text-center py-8 text-gray-400">No submissions found</div>
        ) : (
          <>
            <div className="space-y-4">
              {submissions.map((submission) => (
                <div key={submission.id} className="p-4 rounded-lg bg-dark-800/50 border border-dark-700 hover:border-primary-500/50 transition cursor-pointer" onClick={() => setSelectedKYC(submission)}>
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <div className="font-bold">{submission.firstName} {submission.lastName}</div>
                      <div className="text-sm text-gray-400">{submission.user.email}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      {submission.status === "APPROVED" && (
                        <CheckCircle className="h-5 w-5 text-success" />
                      )}
                      {submission.status === "REJECTED" && (
                        <XCircle className="h-5 w-5 text-error" />
                      )}
                      {submission.status === "PENDING" && (
                        <Clock className="h-5 w-5 text-warning" />
                      )}
                      <span className="px-2 py-1 bg-dark-700 text-xs rounded">
                        {submission.status}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <div className="text-gray-400">Document Type</div>
                      <div className="font-mono">{submission.documentType}</div>
                    </div>
                    <div>
                      <div className="text-gray-400">Nationality</div>
                      <div>{submission.nationality}</div>
                    </div>
                    <div>
                      <div className="text-gray-400">Country</div>
                      <div>{submission.country}</div>
                    </div>
                    <div>
                      <div className="text-gray-400">Submitted</div>
                      <div>{new Date(submission.createdAt).toLocaleDateString()}</div>
                    </div>
                  </div>
                </div>
              ))}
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
                <span className="px-4 py-2">
                  Page {page} of {totalPages}
                </span>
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

      {/* Detail Modal */}
      {selectedKYC && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="glass rounded-2xl max-w-2xl max-h-[90vh] overflow-y-auto w-full">
            <div className="p-6 space-y-6">
              {/* Header */}
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-2xl font-bold">{selectedKYC.firstName} {selectedKYC.lastName}</h2>
                  <p className="text-gray-400">{selectedKYC.user.email}</p>
                </div>
                <button
                  onClick={() => setSelectedKYC(null)}
                  className="text-2xl text-gray-400 hover:text-white"
                >
                  ×
                </button>
              </div>

              {/* Personal Information */}
              <div>
                <h3 className="text-lg font-bold mb-4">Personal Information</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="text-gray-400">First Name</div>
                    <div className="font-semibold">{selectedKYC.firstName}</div>
                  </div>
                  <div>
                    <div className="text-gray-400">Last Name</div>
                    <div className="font-semibold">{selectedKYC.lastName}</div>
                  </div>
                  <div>
                    <div className="text-gray-400">Nationality</div>
                    <div className="font-semibold">{selectedKYC.nationality}</div>
                  </div>
                  <div>
                    <div className="text-gray-400">Document Type</div>
                    <div className="font-mono">{selectedKYC.documentType}</div>
                  </div>
                  <div className="col-span-2">
                    <div className="text-gray-400">Document Number</div>
                    <div className="font-mono">{selectedKYC.documentNumber}</div>
                  </div>
                </div>
              </div>

              {/* Address */}
              <div>
                <h3 className="text-lg font-bold mb-4">Address</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="text-gray-400">Country</div>
                    <div className="font-semibold">{selectedKYC.country}</div>
                  </div>
                  <div>
                    <div className="text-gray-400">City</div>
                    <div className="font-semibold">{selectedKYC.city}</div>
                  </div>
                  <div className="col-span-2">
                    <div className="text-gray-400">Street Address</div>
                    <div className="font-semibold">{selectedKYC.address}</div>
                  </div>
                  <div>
                    <div className="text-gray-400">Postal Code</div>
                    <div className="font-mono">{selectedKYC.postalCode}</div>
                  </div>
                </div>
              </div>

              {/* Document Preview */}
              {selectedKYC.documentUrl && (
                <div>
                  <h3 className="text-lg font-bold mb-4">Document Image</h3>
                  <img
                    src={selectedKYC.documentUrl}
                    alt="Document"
                    className="max-h-96 rounded border border-dark-700"
                  />
                  <a
                    href={selectedKYC.documentUrl}
                    download
                    className="mt-2 inline-flex items-center gap-2 text-primary-500 hover:text-primary-400"
                  >
                    <Download className="h-4 w-4" />
                    Download
                  </a>
                </div>
              )}

              {/* Rejection Reason (if rejected) */}
              {selectedKYC.status === "REJECTED" && selectedKYC.rejectionReason && (
                <div className="p-4 rounded-lg bg-error/10 border border-error/30">
                  <div className="text-error font-bold mb-1">Rejection Reason</div>
                  <div className="text-gray-300">{selectedKYC.rejectionReason}</div>
                </div>
              )}

              {/* Action Buttons */}
              {selectedKYC.status === "PENDING" && (
                <div className="space-y-4">
                  <button
                    onClick={() => handleApprove(selectedKYC.id)}
                    disabled={reviewing}
                    className="w-full py-3 px-4 bg-success text-white font-semibold rounded-lg hover:opacity-90 disabled:opacity-50"
                  >
                    {reviewing ? "Processing..." : "Approve"}
                  </button>

                  <div>
                    <label className="block text-sm font-medium mb-2">Rejection Reason (if rejecting)</label>
                    <textarea
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Why are you rejecting this submission?"
                      rows={3}
                      className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                    />
                    <button
                      onClick={() => handleReject(selectedKYC.id)}
                      disabled={reviewing || !rejectionReason.trim()}
                      className="w-full mt-2 py-3 px-4 bg-error text-white font-semibold rounded-lg hover:opacity-90 disabled:opacity-50"
                    >
                      {reviewing ? "Processing..." : "Reject"}
                    </button>
                  </div>
                </div>
              )}

              <button
                onClick={() => setSelectedKYC(null)}
                className="w-full py-2 px-4 bg-dark-800 rounded hover:bg-dark-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
