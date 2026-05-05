"use client";

import { useState, useEffect } from "react";
import { Mail, Users, Send, Trash2, Eye } from "lucide-react";
import toast from "react-hot-toast";

interface Subscriber {
  id: string;
  email: string;
  status: string;
  createdAt: string;
}

interface Stats {
  totalSubscribers: number;
  activeSubscribers: number;
  unsubscribed: number;
}

export default function AdminNewsletterPage() {
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [showSendForm, setShowSendForm] = useState(false);
  const [newsLetterData, setNewsLetterData] = useState({
    subject: "",
    content: "",
  });

  useEffect(() => {
    fetchSubscribers();
  }, [page]);

  const fetchSubscribers = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/admin/newsletter?page=${page}&limit=20`);
      const data = await response.json();
      if (data.success) {
        setSubscribers(data.subscribers);
        setTotal(data.pagination.total);
        setStats(data.stats);
      } else {
        toast.error(data.error || "Failed to fetch subscribers");
      }
    } catch (error) {
      toast.error("Failed to fetch subscribers");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSendNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newsLetterData.subject.trim()) {
      toast.error("Subject is required");
      return;
    }

    if (!newsLetterData.content.trim()) {
      toast.error("Content is required");
      return;
    }

    setSending(true);
    try {
      const response = await fetch("/api/admin/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SEND_NEWSLETTER",
          subject: newsLetterData.subject,
          content: newsLetterData.content,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to send newsletter");
      }

      toast.success(data.message);
      setNewsLetterData({ subject: "", content: "" });
      setShowSendForm(false);
    } catch (error: any) {
      toast.error(error.message || "Failed to send newsletter");
    } finally {
      setSending(false);
    }
  };

  const handleDeleteSubscriber = async (subscriberId: string) => {
    if (!window.confirm("Are you sure you want to remove this subscriber?")) {
      return;
    }

    try {
      const response = await fetch("/api/admin/newsletter", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscriberId }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to delete subscriber");
      }

      toast.success("Subscriber removed");
      fetchSubscribers();
    } catch (error: any) {
      toast.error(error.message || "Failed to delete subscriber");
    }
  };

  const totalPages = Math.ceil(total / 20);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold">Newsletter Management</h1>
          <p className="text-gray-400">Manage subscribers and send newsletters</p>
        </div>
        <button
          onClick={() => setShowSendForm(!showSendForm)}
          className="px-4 py-2 bg-gradient-neon text-white rounded-lg hover:opacity-90 transition flex items-center gap-2"
        >
          <Send className="h-4 w-4" />
          Send Newsletter
        </button>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="glass rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Total Subscribers</p>
                <p className="text-3xl font-bold mt-2">{stats.totalSubscribers}</p>
              </div>
              <Users className="h-8 w-8 text-primary-500 opacity-20" />
            </div>
          </div>

          <div className="glass rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Active Subscribers</p>
                <p className="text-3xl font-bold text-success mt-2">{stats.activeSubscribers}</p>
              </div>
              <Mail className="h-8 w-8 text-success opacity-20" />
            </div>
          </div>

          <div className="glass rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Unsubscribed</p>
                <p className="text-3xl font-bold text-warning mt-2">{stats.unsubscribed}</p>
              </div>
              <Eye className="h-8 w-8 text-warning opacity-20" />
            </div>
          </div>
        </div>
      )}

      {/* Send Newsletter Form */}
      {showSendForm && (
        <div className="glass rounded-2xl p-6">
          <h2 className="text-xl font-bold mb-6">Send Newsletter</h2>
          <form onSubmit={handleSendNewsletter} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Subject</label>
              <input
                type="text"
                value={newsLetterData.subject}
                onChange={(e) => setNewsLetterData({ ...newsLetterData, subject: e.target.value })}
                placeholder="Newsletter subject"
                className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Content</label>
              <textarea
                value={newsLetterData.content}
                onChange={(e) => setNewsLetterData({ ...newsLetterData, content: e.target.value })}
                placeholder="Newsletter content (HTML supported)"
                rows={8}
                className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none font-mono text-sm"
              />
              <p className="text-xs text-gray-500 mt-2">
                HTML tags are supported. You can use formatting like &lt;strong&gt;, &lt;em&gt;, &lt;a href=""&gt;, etc.
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={sending}
                className="flex-1 py-3 px-4 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Send className="h-4 w-4" />
                {sending ? "Sending..." : `Send to ${stats?.activeSubscribers || 0} Subscribers`}
              </button>
              <button
                type="button"
                onClick={() => setShowSendForm(false)}
                className="flex-1 py-3 px-4 bg-dark-800 text-white font-semibold rounded-lg hover:bg-dark-700 transition"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Subscribers Table */}
      <div className="glass rounded-2xl p-6">
        <h2 className="text-xl font-bold mb-6">Subscribers</h2>

        {loading ? (
          <div className="text-center py-8 text-gray-400">Loading...</div>
        ) : subscribers.length === 0 ? (
          <div className="text-center py-8 text-gray-400">No subscribers found</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-dark-700">
                    <th className="text-left py-3 px-4">Email</th>
                    <th className="text-left py-3 px-4">Status</th>
                    <th className="text-left py-3 px-4">Subscribed</th>
                    <th className="text-left py-3 px-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {subscribers.map((subscriber) => (
                    <tr key={subscriber.id} className="border-b border-dark-700 hover:bg-dark-800/50">
                      <td className="py-3 px-4 font-mono text-sm">{subscriber.email}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-1 rounded text-xs font-semibold ${
                            subscriber.status === "ACTIVE"
                              ? "bg-success/20 text-success"
                              : "bg-warning/20 text-warning"
                          }`}
                        >
                          {subscriber.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-400">
                        {new Date(subscriber.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          onClick={() => handleDeleteSubscriber(subscriber.id)}
                          className="p-2 hover:bg-error/20 text-error rounded transition"
                          title="Delete subscriber"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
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
                <span className="px-4 py-2 text-gray-400">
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
    </div>
  );
}
