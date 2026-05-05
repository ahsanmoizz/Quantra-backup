"use client";

import { useState, useEffect } from "react";
import {
  RefreshCw,
  Plus,
  Edit,
  Trash2,
  Eye,
  Pin,
  XCircle,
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

interface AnnouncementForm {
  title: string;
  content: string;
  isPinned: boolean;
  isActive: boolean;
}

const emptyForm: AnnouncementForm = {
  title: "",
  content: "",
  isPinned: false,
  isActive: true,
};

export default function AdminAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null);
  const [form, setForm] = useState<AnnouncementForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/admin/announcements");
      if (!response.ok) throw new Error("Failed to fetch announcements");

      const data = await response.json();
      if (data.success) {
        setAnnouncements(data.announcements);
      } else {
        toast.error(data.error || "Failed to load announcements");
      }
    } catch (error) {
      console.error("Error fetching announcements:", error);
      toast.error("Failed to load announcements");
    } finally {
      setLoading(false);
    }
  };

  const openCreateForm = () => {
    setEditingAnnouncement(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEditForm = (announcement: Announcement) => {
    setEditingAnnouncement(announcement);
    setForm({
      title: announcement.title,
      content: announcement.content,
      isPinned: announcement.isPinned,
      isActive: announcement.isActive,
    });
    setShowForm(true);
  };

  const handleFormChange = (key: keyof AnnouncementForm, value: string | boolean) => {
    setForm({ ...form, [key]: value });
  };

  const handleSave = async () => {
    if (!form.title || !form.content) {
      toast.error("Title and content are required");
      return;
    }

    try {
      setSaving(true);
      const url = "/api/admin/announcements";
      const method = editingAnnouncement ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingAnnouncement && { id: editingAnnouncement.id }),
          ...form,
        }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success(editingAnnouncement ? "Announcement updated successfully" : "Announcement created successfully");
        setShowForm(false);
        setEditingAnnouncement(null);
        setForm(emptyForm);
        fetchAnnouncements();
      } else {
        toast.error(data.error || "Failed to save announcement");
      }
    } catch (error) {
      console.error("Error saving announcement:", error);
      toast.error("Failed to save announcement");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (announcementId: string) => {
    if (!confirm("Are you sure you want to delete this announcement?")) return;

    try {
      setActionLoading(announcementId);
      const response = await fetch(`/api/admin/announcements?id=${announcementId}`, { method: "DELETE" });
      const data = await response.json();

      if (data.success) {
        toast.success("Announcement deleted successfully");
        fetchAnnouncements();
      } else {
        toast.error(data.error || "Failed to delete announcement");
      }
    } catch (error) {
      console.error("Error deleting announcement:", error);
      toast.error("Failed to delete announcement");
    } finally {
      setActionLoading(null);
    }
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

  const truncateContent = (content: string, maxLength = 120) => {
    if (content.length <= maxLength) return content;
    return content.slice(0, maxLength) + "...";
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Announcements</h1>
          <p className="text-gray-400">Create and manage platform announcements</p>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={fetchAnnouncements}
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
            Add Announcement
          </button>
        </div>
      </div>

      {/* Create/Edit Form */}
      {showForm && (
        <div className="glass rounded-2xl p-6">
          <h3 className="text-lg font-bold mb-4">{editingAnnouncement ? "Edit Announcement" : "Create New Announcement"}</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Title *</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => handleFormChange("title", e.target.value)}
                placeholder="Announcement title"
                className="w-full px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Content *</label>
              <textarea
                value={form.content}
                onChange={(e) => handleFormChange("content", e.target.value)}
                placeholder="Announcement content..."
                rows={6}
                className="w-full px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm resize-none"
              />
            </div>
            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isPinned}
                  onChange={(e) => handleFormChange("isPinned", e.target.checked)}
                  className="w-4 h-4"
                />
                Pin to top
              </label>
              <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => handleFormChange("isActive", e.target.checked)}
                  className="w-4 h-4"
                />
                Active
              </label>
            </div>
          </div>
          <div className="flex gap-3 mt-6">
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-6 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition disabled:opacity-50"
            >
              {saving ? "Saving..." : editingAnnouncement ? "Update Announcement" : "Create Announcement"}
            </button>
            <button
              onClick={() => { setShowForm(false); setEditingAnnouncement(null); setForm(emptyForm); }}
              className="px-6 py-2 bg-dark-800 rounded-lg hover:bg-dark-700 transition"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Announcements Table */}
      <div className="glass rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-dark-800/50">
                <th className="text-left p-4 font-medium w-8"></th>
                <th className="text-left p-4 font-medium">Title</th>
                <th className="text-left p-4 font-medium">Content</th>
                <th className="text-left p-4 font-medium">Status</th>
                <th className="text-left p-4 font-medium">Created</th>
                <th className="text-left p-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center">
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500"></div>
                    </div>
                  </td>
                </tr>
              ) : announcements.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="h-16 w-16 rounded-full bg-dark-800 flex items-center justify-center mb-4">
                        <RefreshCw className="h-8 w-8 text-gray-500" />
                      </div>
                      <p className="text-gray-400">No announcements found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                announcements.map((announcement) => (
                  <tr key={announcement.id} className="border-b border-dark-800/50 hover:bg-dark-800/30">
                    <td className="p-4">
                      {announcement.isPinned && (
                        <Pin className="h-4 w-4 text-primary-500" />
                      )}
                    </td>
                    <td className="p-4 font-medium max-w-[200px]">
                      <p className="truncate">{announcement.title}</p>
                    </td>
                    <td className="p-4 text-sm text-gray-400 max-w-[300px]">
                      <p className="truncate">{truncateContent(announcement.content)}</p>
                    </td>
                    <td className="p-4">
                      <span className={`text-xs px-3 py-1 rounded-full ${
                        announcement.isActive
                          ? "bg-success/20 text-success"
                          : "bg-gray-500/20 text-gray-400"
                      }`}>
                        {announcement.isActive ? "ACTIVE" : "INACTIVE"}
                      </span>
                    </td>
                    <td className="p-4 text-sm text-gray-400">{formatDate(announcement.createdAt)}</td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setSelectedAnnouncement(announcement)}
                          className="p-2 rounded-lg bg-dark-800 hover:bg-dark-700 transition"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => openEditForm(announcement)}
                          className="p-2 rounded-lg bg-dark-800 hover:bg-dark-700 transition"
                          title="Edit"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(announcement.id)}
                          disabled={actionLoading === announcement.id}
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

      {/* Announcement Detail Modal */}
      {selectedAnnouncement && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="glass rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <h2 className="text-xl font-bold">{selectedAnnouncement.title}</h2>
                  {selectedAnnouncement.isPinned && (
                    <Pin className="h-5 w-5 text-primary-500" />
                  )}
                </div>
                <button
                  onClick={() => setSelectedAnnouncement(null)}
                  className="p-2 rounded-lg hover:bg-dark-800 transition"
                >
                  <XCircle className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-6">
                {/* Status & Meta */}
                <div className="flex items-center gap-4">
                  <span className={`text-xs px-3 py-1 rounded-full ${
                    selectedAnnouncement.isActive
                      ? "bg-success/20 text-success"
                      : "bg-gray-500/20 text-gray-400"
                  }`}>
                    {selectedAnnouncement.isActive ? "ACTIVE" : "INACTIVE"}
                  </span>
                  <span className="text-sm text-gray-400">
                    Created {formatDate(selectedAnnouncement.createdAt)}
                  </span>
                  {selectedAnnouncement.updatedAt !== selectedAnnouncement.createdAt && (
                    <span className="text-sm text-gray-400">
                      Updated {formatDate(selectedAnnouncement.updatedAt)}
                    </span>
                  )}
                </div>

                {/* Content */}
                <div className="p-4 rounded-lg bg-dark-800/50">
                  <h3 className="font-bold mb-3">Content</h3>
                  <div className="text-sm text-gray-300 whitespace-pre-wrap leading-relaxed">
                    {selectedAnnouncement.content}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
