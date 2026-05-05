"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  MessageSquare,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  User,
  Shield,
  Send,
} from "lucide-react";
import toast from "react-hot-toast";

interface Ticket {
  id: string;
  subject: string;
  message: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
  adminReply?: string;
  createdAt: string;
  updatedAt: string;
}

interface Message {
  id: string;
  ticketId: string;
  userId: string;
  message: string;
  isAdmin: boolean;
  createdAt: string;
}

export default function TicketDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (params.id) {
      fetchTicket();
      fetchMessages();
    }
  }, [params.id]);

  const fetchTicket = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/user/tickets/${params.id}`);
      const data = await response.json();

      if (data.success) {
        setTicket(data.ticket);
      } else {
        toast.error(data.error || "Failed to load ticket");
        router.push("/dashboard/tickets");
      }
    } catch (error) {
      toast.error("Failed to load ticket");
      router.push("/dashboard/tickets");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async () => {
    try {
      const response = await fetch(`/api/user/tickets/${params.id}/messages`);
      const data = await response.json();

      if (data.success) {
        setMessages(data.messages);
      }
    } catch (error) {
      console.error("Failed to load messages:", error);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newMessage.trim()) {
      toast.error("Please enter a message");
      return;
    }

    try {
      setSending(true);
      const response = await fetch(`/api/user/tickets/${params.id}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message: newMessage }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success("Message sent");
        setNewMessage("");
        fetchMessages();
      } else {
        toast.error(data.error || "Failed to send message");
      }
    } catch (error) {
      toast.error("Failed to send message");
      console.error(error);
    } finally {
      setSending(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "OPEN":
        return "bg-blue-500/10 text-blue-500";
      case "IN_PROGRESS":
        return "bg-yellow-500/10 text-yellow-500";
      case "RESOLVED":
        return "bg-green-500/10 text-green-500";
      case "CLOSED":
        return "bg-gray-500/10 text-gray-500";
      default:
        return "bg-gray-500/10 text-gray-500";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "OPEN":
        return <AlertCircle className="w-4 h-4" />;
      case "IN_PROGRESS":
        return <Clock className="w-4 h-4" />;
      case "RESOLVED":
        return <CheckCircle className="w-4 h-4" />;
      case "CLOSED":
        return <XCircle className="w-4 h-4" />;
      default:
        return <AlertCircle className="w-4 h-4" />;
    }
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          <p className="mt-2 text-gray-400">Loading ticket...</p>
        </div>
      </div>
    );
  }

  if (!ticket) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push("/dashboard/tickets")}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-white">Ticket #{ticket.id.slice(0, 8)}</h1>
            <p className="text-gray-400">{ticket.subject}</p>
          </div>
        </div>

        <span className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium ${getStatusColor(ticket.status)}`}>
          {getStatusIcon(ticket.status)}
          {ticket.status.replace("_", " ")}
        </span>
      </div>

      {/* Ticket Info */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-blue-500/10 rounded-lg">
              <Clock className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <p className="text-sm text-gray-400">Created</p>
              <p className="font-medium text-white">{formatDateTime(ticket.createdAt)}</p>
            </div>
          </div>
        </div>

        <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-purple-500/10 rounded-lg">
              <Clock className="w-5 h-5 text-purple-500" />
            </div>
            <div>
              <p className="text-sm text-gray-400">Last Updated</p>
              <p className="font-medium text-white">{formatDateTime(ticket.updatedAt)}</p>
            </div>
          </div>
        </div>

        <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-green-500/10 rounded-lg">
              <MessageSquare className="w-5 h-5 text-green-500" />
            </div>
            <div>
              <p className="text-sm text-gray-400">Messages</p>
              <p className="font-medium text-white">{messages.length} messages</p>
            </div>
          </div>
        </div>
      </div>

      {/* Conversation */}
      <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
        <div className="p-6 border-b border-gray-800">
          <h2 className="text-lg font-medium text-white">Conversation</h2>
        </div>

        <div className="p-6 space-y-6 max-h-[500px] overflow-y-auto">
          {/* Initial Ticket Message */}
          <div className="flex gap-4">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 bg-blue-500/10 rounded-full flex items-center justify-center">
                <User className="w-5 h-5 text-blue-500" />
              </div>
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-white">You</span>
                <span className="text-sm text-gray-400">{formatDateTime(ticket.createdAt)}</span>
              </div>
              <div className="bg-gray-800 rounded-lg p-4">
                <p className="text-gray-300 whitespace-pre-wrap">{ticket.message}</p>
              </div>
            </div>
          </div>

          {/* Admin Reply if exists */}
          {ticket.adminReply && (
            <div className="flex gap-4">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 bg-purple-500/10 rounded-full flex items-center justify-center">
                  <Shield className="w-5 h-5 text-purple-500" />
                </div>
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium text-white">Support Team</span>
                  <span className="text-sm text-gray-400">{formatDateTime(ticket.updatedAt)}</span>
                </div>
                <div className="bg-purple-500/5 border border-purple-500/20 rounded-lg p-4">
                  <p className="text-gray-300 whitespace-pre-wrap">{ticket.adminReply}</p>
                </div>
              </div>
            </div>
          )}

          {/* Additional Messages */}
          {messages.map((message) => (
            <div key={message.id} className="flex gap-4">
              <div className="flex-shrink-0">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${message.isAdmin ? "bg-purple-500/10" : "bg-blue-500/10"}`}>
                  {message.isAdmin ? (
                    <Shield className="w-5 h-5 text-purple-500" />
                  ) : (
                    <User className="w-5 h-5 text-blue-500" />
                  )}
                </div>
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium text-white">
                    {message.isAdmin ? "Support Team" : "You"}
                  </span>
                  <span className="text-sm text-gray-400">{formatDateTime(message.createdAt)}</span>
                </div>
                <div className={`rounded-lg p-4 ${message.isAdmin ? "bg-purple-500/5 border border-purple-500/20" : "bg-gray-800"}`}>
                  <p className="text-gray-300 whitespace-pre-wrap">{message.message}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Message Input */}
        {ticket.status !== "CLOSED" && (
          <div className="p-6 border-t border-gray-800">
            <form onSubmit={handleSendMessage} className="flex gap-3">
              <div className="flex-1">
                <textarea
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type your message here..."
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  rows={3}
                  maxLength={2000}
                />
              </div>
              <button
                type="submit"
                disabled={sending || !newMessage.trim()}
                className="self-end px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {sending ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Sending...</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Send className="w-4 h-4" />
                    <span>Send</span>
                  </div>
                )}
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Help Tips */}
      {ticket.status === "OPEN" && (
        <div className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/20 rounded-xl p-6">
          <h3 className="text-lg font-medium text-white mb-2">Ticket Tips</h3>
          <ul className="space-y-2 text-gray-300">
            <li className="flex items-center gap-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span>Our support team typically responds within 24 hours</span>
            </li>
            <li className="flex items-center gap-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span>Please provide as much detail as possible about your issue</span>
            </li>
            <li className="flex items-center gap-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span>Include transaction IDs, screenshots, or error messages if applicable</span>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}