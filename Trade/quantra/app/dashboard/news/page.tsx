"use client";

import { useState, useEffect } from "react";
import {
  Bell,
  Megaphone,
  Calendar,
  Pin,
  Clock,
  Search,
  Filter,
  ExternalLink,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import toast from "react-hot-toast";

interface Announcement {
  id: string;
  title: string;
  content: string;
  isActive: boolean;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export default function NewsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<string>("ALL"); // ALL, PINNED, ACTIVE
  const [subscribeEmail, setSubscribeEmail] = useState("");
  const [subscribing, setSubscribing] = useState(false);

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      setPageError(null);
      const response = await fetch("/api/announcements");
      const data = await response.json();

      if (data.success) {
        setAnnouncements(data.announcements);
      } else {
        toast.error(data.error || "Failed to load announcements");
      }
    } catch (error) {
      toast.error("Failed to load announcements");
      setPageError("Failed to load announcements. Please try again.");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredAnnouncements = () => {
    let filtered = announcements;

    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter(
        (announcement) =>
          announcement.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          announcement.content.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply status filter
    if (filter === "PINNED") {
      filtered = filtered.filter((announcement) => announcement.isPinned);
    } else if (filter === "ACTIVE") {
      filtered = filtered.filter((announcement) => announcement.isActive);
    }

    // Sort: pinned first, then by date (newest first)
    return filtered.sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return "Today";
    } else if (diffDays === 1) {
      return "Yesterday";
    } else if (diffDays < 7) {
      return `${diffDays} days ago`;
    } else {
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    }
  };

  const filteredAnnouncements = getFilteredAnnouncements();

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!subscribeEmail.trim()) {
      toast.error("Please enter your email address");
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(subscribeEmail.trim())) {
      toast.error("Please enter a valid email address");
      return;
    }

    setSubscribing(true);
    try {
      const response = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: subscribeEmail.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to subscribe");
      }

      toast.success(data.message || "Successfully subscribed!");
      setSubscribeEmail("");
    } catch (error: any) {
      toast.error(error.message || "Failed to subscribe to newsletter");
      console.error(error);
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">News & Announcements</h1>
          <p className="text-gray-400">Stay updated with the latest platform news</p>
        </div>
        <div className="flex items-center gap-2 text-primary-500">
          <Bell className="w-5 h-5" />
          <span className="text-sm font-medium">
            {announcements.filter((a) => a.isActive).length} active announcements
          </span>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Total Announcements</p>
              <p className="text-2xl font-bold mt-1">{announcements.length}</p>
            </div>
            <div className="p-3 bg-primary-500/20 rounded-lg">
              <Megaphone className="w-6 h-6 text-primary-500" />
            </div>
          </div>
        </div>

        <div className="glass rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Pinned</p>
              <p className="text-2xl font-bold mt-1">
                {announcements.filter((a) => a.isPinned).length}
              </p>
            </div>
            <div className="p-3 bg-primary-500/20 rounded-lg">
              <Pin className="w-6 h-6 text-primary-500" />
            </div>
          </div>
        </div>

        <div className="glass rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">This Month</p>
              <p className="text-2xl font-bold mt-1">
                {
                  announcements.filter((a) => {
                    const announcementDate = new Date(a.createdAt);
                    const now = new Date();
                    return (
                      announcementDate.getMonth() === now.getMonth() &&
                      announcementDate.getFullYear() === now.getFullYear()
                    );
                  }).length
                }
              </p>
            </div>
            <div className="p-3 bg-primary-500/20 rounded-lg">
              <Calendar className="w-6 h-6 text-primary-500" />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search announcements..."
            className="w-full pl-10 pr-4 py-2 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="text-gray-400 w-5 h-5" />
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-4 py-2 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
          >
            <option value="ALL">All Announcements</option>
            <option value="PINNED">Pinned Only</option>
            <option value="ACTIVE">Active Only</option>
          </select>
        </div>
      </div>

      {/* Announcements List */}
      <div className="space-y-4">
        {pageError && !loading ? (
          <div className="glass rounded-2xl p-8 text-center">
            <div className="h-16 w-16 rounded-full bg-error/20 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="h-8 w-8 text-error" />
            </div>
            <h3 className="text-xl font-bold mb-2">Failed to Load Announcements</h3>
            <p className="text-gray-400 mb-4">{pageError}</p>
            <button
              onClick={fetchAnnouncements}
              className="inline-flex items-center gap-2 px-6 py-3 bg-primary-500 rounded-lg hover:bg-primary-600 transition font-semibold"
            >
              <RefreshCw className="h-4 w-4" />
              Try Again
            </button>
          </div>
        ) : loading ? (
          <div className="glass rounded-2xl p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500 mx-auto"></div>
            <p className="mt-4 text-gray-400">Loading announcements...</p>
          </div>
        ) : filteredAnnouncements.length === 0 ? (
          <div className="glass rounded-2xl p-8 text-center">
            <Megaphone className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-bold mb-1">No announcements found</h3>
            <p className="text-gray-400">
              {searchQuery || filter !== "ALL"
                ? "Try adjusting your search or filters"
                : "No announcements have been posted yet"}
            </p>
          </div>
        ) : (
          filteredAnnouncements.map((announcement) => (
            <div
              key={announcement.id}
              className={`glass rounded-2xl border ${announcement.isPinned ? "border-primary-500/30" : "border-transparent"} overflow-hidden`}
            >
              <div className="p-6">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      {announcement.isPinned && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-primary-500/10 text-primary-500 rounded-full text-xs font-medium">
                          <Pin className="w-3 h-3" />
                          Pinned
                        </span>
                      )}
                      {!announcement.isActive && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-dark-700 text-gray-400 rounded-full text-xs font-medium">
                          <Clock className="w-3 h-3" />
                          Inactive
                        </span>
                      )}
                      <span className="text-sm text-gray-400">
                        {formatDate(announcement.createdAt)}
                      </span>
                    </div>

                    <h3 className="text-xl font-bold mb-3">
                      {announcement.title}
                    </h3>

                    <div className="max-w-none">
                      <p className="text-gray-300 whitespace-pre-wrap">
                        {announcement.content.length > 300
                          ? `${announcement.content.substring(0, 300)}...`
                          : announcement.content}
                      </p>
                    </div>

                    {announcement.content.length > 300 && (
                      <button
                        onClick={() => {
                          toast.success("Opening announcement details...");
                        }}
                        className="inline-flex items-center gap-2 mt-4 text-primary-500 hover:text-primary-400 transition-colors"
                      >
                        <span>Read more</span>
                        <ExternalLink className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="flex-shrink-0">
                    <div className="flex items-center gap-2 text-sm text-gray-400">
                      <Clock className="w-4 h-4" />
                      <span>Updated {formatDate(announcement.updatedAt)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Subscription Section */}
      <div className="glass rounded-2xl p-6 border border-primary-500/20">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h3 className="text-lg font-medium text-white mb-2">
              Never miss an update
            </h3>
            <p className="text-gray-400">
              Subscribe to receive important announcements via email
            </p>
          </div>
          <form onSubmit={handleSubscribe} className="flex gap-3">
            <input
              type="email"
              placeholder="Your email address"
              value={subscribeEmail}
              onChange={(e) => setSubscribeEmail(e.target.value)}
              disabled={subscribing}
              className="px-4 py-2 bg-dark-800 border border-dark-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary-500 flex-1 min-w-0 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={subscribing}
              className="px-6 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-all duration-200 whitespace-nowrap font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {subscribing ? "Subscribing..." : "Subscribe"}
            </button>
          </form>
        </div>
      </div>

      {/* Help Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass rounded-2xl p-6">
          <h4 className="text-lg font-medium text-white mb-4">Announcement Types</h4>
          <ul className="space-y-3">
            <li className="flex items-center gap-3">
              <div className="w-2 h-2 bg-primary-500 rounded-full"></div>
              <span className="text-gray-300">Platform Updates & New Features</span>
            </li>
            <li className="flex items-center gap-3">
              <div className="w-2 h-2 bg-success rounded-full"></div>
              <span className="text-gray-300">Maintenance & Downtime Notices</span>
            </li>
            <li className="flex items-center gap-3">
              <div className="w-2 h-2 bg-error rounded-full"></div>
              <span className="text-gray-300">Security Alerts & Important Warnings</span>
            </li>
            <li className="flex items-center gap-3">
              <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
              <span className="text-gray-300">Promotions & Special Offers</span>
            </li>
          </ul>
        </div>

        <div className="glass rounded-2xl p-6">
          <h4 className="text-lg font-medium text-white mb-4">Need Help?</h4>
          <p className="text-gray-400 mb-4">
            If you have questions about any announcement or need clarification:
          </p>
          <div className="space-y-3">
            <button
              onClick={() => toast.success("Opening support...")}
              className="w-full text-left px-4 py-3 bg-dark-800 hover:bg-dark-700 rounded-lg transition-colors"
            >
              <div className="font-medium text-white">Contact Support</div>
              <div className="text-sm text-gray-400">Get help from our team</div>
            </button>
            <button
              onClick={() => toast.success("Opening FAQ...")}
              className="w-full text-left px-4 py-3 bg-dark-800 hover:bg-dark-700 rounded-lg transition-colors"
            >
              <div className="font-medium text-white">Check FAQ</div>
              <div className="text-sm text-gray-400">Find answers to common questions</div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}