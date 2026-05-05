"use client";

import { useState, useEffect } from "react";
import {
  MessageSquare,
  Search,
  Filter,
  RefreshCw,
  Mail,
  ChevronDown,
  Eye,
  Reply,
  CheckCircle,
  Clock,
  AlertCircle,
  User,
  Send,
  X,
  Shield,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";

interface TicketMessage {
  id: string;
  message: string;
  isAdmin: boolean;
  createdAt: string;
  user: { name: string; email: string };
}

interface Ticket {
  id: string;
  subject: string;
  message: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
  createdAt: string;
  updatedAt: string;
  adminReply: string | null;
  user: { name: string; email: string };
  messages: TicketMessage[];
}

interface TicketStats {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  closed: number;
}

export default function AdminTicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [replyText, setReplyText] = useState("");
  const [replying, setReplying] = useState(false);
  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/tickets");
      if (!response.ok) throw new Error(`Failed to fetch tickets: ${response.status}`);
      const data = await response.json();
      setTickets(data.tickets || data || []);
    } catch (err) {
      console.error("Error fetching tickets:", err);
      setError(err instanceof Error ? err.message : "Failed to load tickets");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (ticketId: string, newStatus: string) => {
    setUpdating(ticketId);
    try {
      const response = await fetch(`/api/admin/tickets?id=${ticketId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!response.ok) throw new Error("Failed to update ticket status");
      toast.success(`Ticket marked as ${newStatus}`);
      await fetchTickets();
      if (selectedTicket?.id === ticketId) {
        setSelectedTicket((prev) => prev ? { ...prev, status: newStatus as Ticket["status"] } : null);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update status");
    } finally {
      setUpdating(null);
    }
  };

  const handleReply = async () => {
    if (!selectedTicket || !replyText.trim()) return;
    setReplying(true);
    try {
      const response = await fetch(`/api/admin/tickets?id=${selectedTicket.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: replyText.trim() }),
      });
      if (!response.ok) throw new Error("Failed to send reply");
      toast.success("Reply sent successfully");
      setReplyText("");
      await fetchTickets();
      const updated = tickets.find((t) => t.id === selectedTicket.id);
      if (updated) setSelectedTicket(updated);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send reply");
    } finally {
      setReplying(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "OPEN": return <AlertCircle className="h-5 w-5 text-error" />;
      case "IN_PROGRESS": return <Clock className="h-5 w-5 text-yellow-500" />;
      case "RESOLVED": return <CheckCircle className="h-5 w-5 text-success" />;
      case "CLOSED": return <XCircle className="h-5 w-5 text-gray-500" />;
      default: return <Clock className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      OPEN: "bg-error/20 text-error",
      IN_PROGRESS: "bg-yellow-500/20 text-yellow-500",
      RESOLVED: "bg-success/20 text-success",
      CLOSED: "bg-gray-500/20 text-gray-400",
    };
    const labels: Record<string, string> = {
      OPEN: "Open",
      IN_PROGRESS: "In Progress",
      RESOLVED: "Resolved",
      CLOSED: "Closed",
    };
    return (
      <span className={`px-3 py-1 text-xs rounded-full font-medium flex items-center gap-1.5 w-fit ${styles[status] || styles.OPEN}`}>
        {getStatusIcon(status)}
        {labels[status] || status}
      </span>
    );
  };

  const getStats = (): TicketStats => {
    return {
      total: tickets.length,
      open: tickets.filter((t) => t.status === "OPEN").length,
      inProgress: tickets.filter((t) => t.status === "IN_PROGRESS").length,
      resolved: tickets.filter((t) => t.status === "RESOLVED").length,
      closed: tickets.filter((t) => t.status === "CLOSED").length,
    };
  };

  const filteredTickets = tickets.filter((ticket) => {
    if (filter !== "all" && ticket.status !== filter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        ticket.subject.toLowerCase().includes(q) ||
        ticket.user.email.toLowerCase().includes(q) ||
        ticket.user.name?.toLowerCase().includes(q) ||
        ticket.message.toLowerCase().includes(q)
      );
    }
    return true;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="glass rounded-2xl p-6">
          <div className="text-center py-8">
            <div className="h-16 w-16 rounded-full bg-error/10 flex items-center justify-center mx-auto mb-4">
              <MessageSquare className="h-8 w-8 text-error" />
            </div>
            <h3 className="text-lg font-bold mb-2">Error Loading Tickets</h3>
            <p className="text-gray-400 mb-4">{error}</p>
            <button
              onClick={fetchTickets}
              className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  const stats = getStats();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Support Tickets</h1>
          <p className="text-gray-400">Manage user support requests and inquiries</p>
        </div>
        <button
          onClick={fetchTickets}
          className="p-2 rounded-lg bg-dark-800 hover:bg-dark-700 transition text-gray-400 hover:text-white"
          title="Refresh"
        >
          <RefreshCw className="h-5 w-5" />
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="glass rounded-2xl p-6">
          <div className="text-2xl font-bold">{stats.total}</div>
          <div className="text-sm text-gray-400">Total</div>
        </div>
        <div className="glass rounded-2xl p-6">
          <div className="text-2xl font-bold text-error">{stats.open}</div>
          <div className="text-sm text-gray-400">Open</div>
        </div>
        <div className="glass rounded-2xl p-6">
          <div className="text-2xl font-bold text-yellow-500">{stats.inProgress}</div>
          <div className="text-sm text-gray-400">In Progress</div>
        </div>
        <div className="glass rounded-2xl p-6">
          <div className="text-2xl font-bold text-success">{stats.resolved}</div>
          <div className="text-sm text-gray-400">Resolved</div>
        </div>
        <div className="glass rounded-2xl p-6">
          <div className="text-2xl font-bold text-gray-400">{stats.closed}</div>
          <div className="text-sm text-gray-400">Closed</div>
        </div>
      </div>

      {/* Filter */}
      <div className="glass rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="flex items-center gap-2">
            <Filter className="h-5 w-5 text-gray-400" />
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="bg-dark-800 border border-dark-700 rounded-lg px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
            >
              <option value="all">All Tickets</option>
              <option value="OPEN">Open</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="RESOLVED">Resolved</option>
              <option value="CLOSED">Closed</option>
            </select>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search tickets..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-dark-800 border border-dark-700 rounded-lg pl-10 pr-4 py-2 text-sm focus:border-primary-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Tickets Table + Detail Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* Table */}
        <div className={`glass rounded-2xl p-6 ${selectedTicket ? "xl:col-span-3" : "xl:col-span-5"}`}>
          <h2 className="text-xl font-bold mb-6">All Tickets</h2>

          {filteredTickets.length === 0 ? (
            <div className="text-center py-12">
              <div className="h-16 w-16 rounded-full bg-dark-800 flex items-center justify-center mx-auto mb-4">
                <MessageSquare className="h-8 w-8 text-gray-500" />
              </div>
              <h3 className="text-lg font-bold mb-2">No Tickets Found</h3>
              <p className="text-gray-400">
                {searchQuery || filter !== "all"
                  ? "No tickets match your search criteria."
                  : "No support tickets have been submitted yet."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTickets.map((ticket) => (
                <div
                  key={ticket.id}
                  onClick={() => setSelectedTicket(ticket)}
                  className={`p-4 rounded-lg border cursor-pointer transition ${
                    selectedTicket?.id === ticket.id
                      ? "bg-primary-500/10 border-primary-500/30"
                      : "bg-dark-800/50 border-dark-700 hover:border-primary-500/30"
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <div className="font-semibold">{ticket.subject}</div>
                      <div className="text-sm text-gray-400 flex items-center gap-2 mt-1">
                        <User className="h-3.5 w-3.5" />
                        {ticket.user.name || ticket.user.email}
                        <span className="text-gray-600">|</span>
                        <Mail className="h-3.5 w-3.5" />
                        {ticket.user.email}
                      </div>
                    </div>
                    {getStatusBadge(ticket.status)}
                  </div>
                  <p className="text-sm text-gray-400 line-clamp-2 mt-2">{ticket.message}</p>
                  <div className="text-xs text-gray-500 mt-2">{new Date(ticket.createdAt).toLocaleDateString()}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Detail Panel */}
        {selectedTicket && (
          <div className="xl:col-span-2">
            <div className="glass rounded-2xl p-6 sticky top-24">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold">Ticket Details</h2>
                <button
                  onClick={() => setSelectedTicket(null)}
                  className="p-1.5 rounded-lg bg-dark-800 hover:bg-dark-700 transition text-gray-400"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Ticket Info */}
              <div className="space-y-4 mb-6">
                <div>
                  <div className="text-sm text-gray-400">Subject</div>
                  <div className="font-semibold">{selectedTicket.subject}</div>
                </div>
                <div>
                  <div className="text-sm text-gray-400">From</div>
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-gray-400" />
                    <span>{selectedTicket.user.name || selectedTicket.user.email}</span>
                  </div>
                  <div className="text-sm text-gray-500">{selectedTicket.user.email}</div>
                </div>
                <div>
                  <div className="text-sm text-gray-400">Created</div>
                  <div>{new Date(selectedTicket.createdAt).toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-sm text-gray-400 mb-2">Status</div>
                  <div className="flex flex-wrap gap-2">
                    {["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"].map((status) => (
                      <button
                        key={status}
                        onClick={() => handleStatusChange(selectedTicket.id, status)}
                        disabled={updating === selectedTicket.id}
                        className={`px-3 py-1.5 text-xs rounded-lg border transition ${
                          selectedTicket.status === status
                            ? "bg-primary-500/20 text-primary-500 border-primary-500/30"
                            : "bg-dark-800 border-dark-700 text-gray-400 hover:border-primary-500/30"
                        }`}
                      >
                        {status === "OPEN" ? "Open" :
                         status === "IN_PROGRESS" ? "In Progress" :
                         status === "RESOLVED" ? "Resolved" : "Closed"}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Messages */}
              <div className="space-y-4 mb-6 max-h-80 overflow-y-auto">
                {/* Initial message */}
                <div className="p-4 rounded-lg bg-dark-800/50 border border-dark-700">
                  <div className="flex items-center gap-2 mb-2">
                    <User className="h-4 w-4 text-primary-500" />
                    <span className="text-sm font-medium">{selectedTicket.user.name || selectedTicket.user.email}</span>
                    <span className="text-xs text-gray-500 ml-auto">
                      {new Date(selectedTicket.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm text-gray-300">{selectedTicket.message}</p>
                </div>

                {/* Replies */}
                {selectedTicket.messages?.map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-4 rounded-lg border ${
                      msg.isAdmin
                        ? "bg-primary-500/10 border-primary-500/30 ml-4"
                        : "bg-dark-800/50 border-dark-700"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      {msg.isAdmin ? (
                        <Shield className="h-4 w-4 text-primary-500" />
                      ) : (
                        <User className="h-4 w-4 text-gray-400" />
                      )}
                      <span className="text-sm font-medium">
                        {msg.isAdmin ? "Admin" : msg.user.name || msg.user.email}
                      </span>
                      <span className="text-xs text-gray-500 ml-auto">
                        {new Date(msg.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-sm text-gray-300">{msg.message}</p>
                  </div>
                )) ?? null}
              </div>

              {/* Reply Box */}
              <div>
                <label className="block text-sm font-medium mb-2">Reply</label>
                <textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Type your reply..."
                  rows={4}
                  className="w-full bg-dark-800 border border-dark-700 rounded-lg px-4 py-3 text-sm focus:border-primary-500 focus:outline-none resize-none"
                />
                <button
                  onClick={handleReply}
                  disabled={replying || !replyText.trim()}
                  className="mt-3 w-full px-4 py-3 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {replying ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Send Reply
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
