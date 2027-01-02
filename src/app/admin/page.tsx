"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Edit3,
  ExternalLink,
  Loader2,
  Lock,
  LogOut,
  PhoneCall,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  EMERGENCY_CATEGORIES,
  formatCategoryLabel,
  formatIndonesianDate,
} from "@/lib/constants";
import { invalidateClientCachePrefix } from "@/lib/cache";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/ToastProvider";

type AdminRole = "superadmin" | "category_admin";

interface AdminUserInfo {
  id: number;
  username: string;
  displayName: string;
  role: AdminRole;
  assignedCategory: string | null;
}

interface AdminAccount {
  id: number;
  username: string;
  displayName: string;
  role: AdminRole;
  assignedCategory: string | null;
  createdAt: string;
}

interface AdminComplaint {
  id: number;
  ticketCode: string;
  category: string;
  title: string;
  description: string;
  reporterName: string;
  reporterPhone: string | null;
  isAnonymous: boolean;
  locationText: string;
  latitude: number | null;
  longitude: number | null;
  photoData: string | null;
  status: string;
  officialResponse: string | null;
  isPublic: boolean;
  createdAt: string;
}

interface AdminContact {
  id: number;
  name: string;
  roleLabel: string;
  category: string;
  phoneDisplay: string;
  whatsappNumber: string;
  whatsappTemplate: string;
  operatingHours: string;
  description: string | null;
  priorityOrder: number;
  isActive: boolean;
}

const EMPTY_CONTACT = {
  name: "",
  roleLabel: "",
  category: EMERGENCY_CATEGORIES[0] as string,
  phoneDisplay: "",
  whatsappNumber: "",
  whatsappTemplate: "Halo, saya membutuhkan bantuan layanan desa terkait:",
  operatingHours: "24 Jam Siaga",
  description: "",
  priorityOrder: 10,
  isActive: true,
};

const EMPTY_ADMIN_FORM = {
  username: "",
  displayName: "",
  password: "",
  role: "category_admin" as AdminRole,
  assignedCategory: COMPLAINT_CATEGORIES[0] as string,
};

export default function AdminPage() {
  const { showToast } = useToast();
  const [authChecked, setAuthChecked] = useState(false);
  const [user, setUser] = useState<AdminUserInfo | null>(null);
  const isSuper = user?.role === "superadmin";

  // Login state
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  // Tabs
  const [tab, setTab] = useState<"complaints" | "contacts" | "admins">("complaints");

  // Complaints state
  const [complaints, setComplaints] = useState<AdminComplaint[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    menunggu: 0,
    diproses: 0,
    selesai: 0,
  });
  const [loadingComplaints, setLoadingComplaints] = useState(false);
  const [statusFilter, setStatusFilter] = useState("Semua");
  const [categoryFilter, setCategoryFilter] = useState("Semua");
  const [searchQ, setSearchQ] = useState("");
  const [appliedQ, setAppliedQ] = useState("");

  // Edit Complaint modal
  const [editingComplaint, setEditingComplaint] =
    useState<AdminComplaint | null>(null);
  const [editStatus, setEditStatus] = useState("Diproses");
  const [editResponse, setEditResponse] = useState("");
  const [editPublic, setEditPublic] = useState(true);
  const [savingComplaint, setSavingComplaint] = useState(false);

  // Confirm delete modal (custom anti-confirm())
  const [deleteTarget, setDeleteTarget] = useState<{
    type: "complaint" | "contact" | "admin";
    id: number;
    label: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Contacts state
  const [contacts, setContacts] = useState<AdminContact[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [editingContactId, setEditingContactId] = useState<number | null>(null);
  const [contactForm, setContactForm] = useState(EMPTY_CONTACT);
  const [savingContact, setSavingContact] = useState(false);

  // Admin accounts state (superadmin only)
  const [adminAccounts, setAdminAccounts] = useState<AdminAccount[]>([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [editingAdminId, setEditingAdminId] = useState<number | null>(null);
  const [adminForm, setAdminForm] = useState(EMPTY_ADMIN_FORM);
  const [savingAdmin, setSavingAdmin] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((json) => {
        if (json.ok && json.data?.authenticated) {
          setUser(json.data.user);
        }
      })
      .finally(() => setAuthChecked(true));
  }, []);

  const loadComplaints = useCallback(async () => {
    setLoadingComplaints(true);
    try {
      const params = new URLSearchParams({ limit: "30" });
      if (statusFilter !== "Semua") params.set("status", statusFilter);
      if (isSuper && categoryFilter !== "Semua") {
        params.set("category", categoryFilter);
      }
      if (appliedQ) params.set("q", appliedQ);
      const res = await fetch(`/api/admin/complaints?${params.toString()}`);
      const json = await res.json();
      if (res.status === 401) {
        setUser(null);
        return;
      }
      if (!res.ok || !json.ok) {
        showToast(json.message || "Gagal memuat pengaduan.", "error");
        return;
      }
      setComplaints(json.data.items);
      setStats(json.data.stats);
    } catch {
      showToast("Gagal terhubung ke server.", "error");
    } finally {
      setLoadingComplaints(false);
    }
  }, [statusFilter, categoryFilter, appliedQ, isSuper, showToast]);

  const loadContacts = useCallback(async () => {
    setLoadingContacts(true);
    try {
      const res = await fetch("/api/admin/emergency-contacts");
      const json = await res.json();
      if (res.status === 401) {
        setUser(null);
        return;
      }
      if (!res.ok || !json.ok) {
        showToast(json.message || "Gagal memuat kontak darurat.", "error");
        return;
      }
      setContacts(json.data.items);
    } catch {
      showToast("Gagal terhubung ke server.", "error");
    } finally {
      setLoadingContacts(false);
    }
  }, [showToast]);

  const loadAdminAccounts = useCallback(async () => {
    if (!isSuper) return;
    setLoadingAdmins(true);
    try {
      const res = await fetch("/api/admin/users");
      const json = await res.json();
      if (res.status === 401) {
        setUser(null);
        return;
      }
      if (!res.ok || !json.ok) {
        showToast(json.message || "Gagal memuat daftar akun admin.", "error");
        return;
      }
      setAdminAccounts(json.data.items);
    } catch {
      showToast("Gagal terhubung ke server.", "error");
    } finally {
      setLoadingAdmins(false);
    }
  }, [isSuper, showToast]);

  useEffect(() => {
    if (!user) return;
    loadComplaints();
    loadContacts();
    if (user.role === "superadmin") {
      loadAdminAccounts();
    } else {
      setAdminAccounts([]);
    }
  }, [user, loadComplaints, loadContacts, loadAdminAccounts]);

  useEffect(() => {
    if (user && user.role !== "superadmin" && tab === "admins") {
      setTab("complaints");
    }
  }, [user, tab]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loggingIn) return;
    setLoggingIn(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json.message || "Login gagal.", "error");
        return;
      }
      setUser(json.data);
      setTab("complaints");
      setCategoryFilter("Semua");
      setStatusFilter("Semua");
      setSearchQ("");
      setAppliedQ("");
      setPassword("");
      showToast("Berhasil masuk ke panel aparatur desa.", "success");
    } catch {
      showToast("Gagal menghubungi server login.", "error");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setTab("complaints");
    setComplaints([]);
    setContacts([]);
    setAdminAccounts([]);
    setCategoryFilter("Semua");
    setStatusFilter("Semua");
    setSearchQ("");
    setAppliedQ("");
    setStats({ total: 0, menunggu: 0, diproses: 0, selesai: 0 });
    showToast("Anda telah keluar.", "info");
  };

  const openEditComplaint = (item: AdminComplaint) => {
    setEditingComplaint(item);
    setEditStatus(item.status);
    setEditResponse(item.officialResponse || "");
    setEditPublic(item.isPublic);
  };

  const handleSaveComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingComplaint || savingComplaint) return;
    setSavingComplaint(true);
    try {
      const res = await fetch(`/api/admin/complaints/${editingComplaint.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: editStatus,
          officialResponse: editResponse,
          isPublic: editPublic,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json.message || "Gagal memperbarui laporan.", "error");
        return;
      }
      invalidateClientCachePrefix("complaints:");
      invalidateClientCachePrefix("map:");
      setEditingComplaint(null);
      showToast("Tindak lanjut laporan disimpan.", "success");
      loadComplaints();
    } catch {
      showToast("Terjadi kesalahan koneksi.", "error");
    } finally {
      setSavingComplaint(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const url =
        deleteTarget.type === "complaint"
          ? `/api/admin/complaints/${deleteTarget.id}`
          : deleteTarget.type === "contact"
          ? `/api/admin/emergency-contacts/${deleteTarget.id}`
          : `/api/admin/users/${deleteTarget.id}`;
      const res = await fetch(url, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json.message || "Gagal menghapus data.", "error");
        return;
      }
      if (deleteTarget.type === "complaint") {
        invalidateClientCachePrefix("complaints:");
        invalidateClientCachePrefix("map:");
        loadComplaints();
      } else if (deleteTarget.type === "contact") {
        invalidateClientCachePrefix("emergency:");
        loadContacts();
      } else {
        loadAdminAccounts();
      }
      showToast(json.message || "Data berhasil dihapus.", "success");
      setDeleteTarget(null);
    } catch {
      showToast("Terjadi gangguan koneksi.", "error");
    } finally {
      setDeleting(false);
    }
  };

  const openAddAdmin = () => {
    setEditingAdminId(null);
    setAdminForm(EMPTY_ADMIN_FORM);
    setAdminModalOpen(true);
  };

  const openEditAdmin = (acc: AdminAccount) => {
    setEditingAdminId(acc.id);
    setAdminForm({
      username: acc.username,
      displayName: acc.displayName,
      password: "",
      role: acc.role,
      assignedCategory: acc.assignedCategory || (COMPLAINT_CATEGORIES[0] as string),
    });
    setAdminModalOpen(true);
  };

  const handleSaveAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingAdmin) return;
    setSavingAdmin(true);
    try {
      const url = editingAdminId
        ? `/api/admin/users/${editingAdminId}`
        : "/api/admin/users";
      const method = editingAdminId ? "PATCH" : "POST";

      const payload = editingAdminId
        ? {
            displayName: adminForm.displayName.trim(),
            password: adminForm.password,
            role: adminForm.role,
            assignedCategory:
              adminForm.role === "category_admin"
                ? adminForm.assignedCategory
                : null,
          }
        : {
            username: adminForm.username.trim(),
            displayName: adminForm.displayName.trim(),
            password: adminForm.password,
            role: adminForm.role,
            assignedCategory:
              adminForm.role === "category_admin"
                ? adminForm.assignedCategory
                : null,
          };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json.message || "Gagal menyimpan akun admin.", "error");
        return;
      }
      setAdminModalOpen(false);
      showToast(
        json.message ||
          (editingAdminId
            ? "Akun admin diperbarui."
            : "Akun admin ditambahkan."),
        "success"
      );
      if (editingAdminId && editingAdminId === user?.id && json.data) {
        setUser({
          id: json.data.id,
          username: json.data.username,
          displayName: json.data.displayName,
          role: json.data.role,
          assignedCategory: json.data.assignedCategory,
        });
      }
      loadAdminAccounts();
    } catch {
      showToast("Terjadi gangguan koneksi.", "error");
    } finally {
      setSavingAdmin(false);
    }
  };

  const openAddContact = () => {
    setEditingContactId(null);
    setContactForm(EMPTY_CONTACT);
    setContactModalOpen(true);
  };

  const openEditContact = (c: AdminContact) => {
    setEditingContactId(c.id);
    setContactForm({
      name: c.name,
      roleLabel: c.roleLabel,
      category: c.category,
      phoneDisplay: c.phoneDisplay,
      whatsappNumber: c.whatsappNumber,
      whatsappTemplate: c.whatsappTemplate,
      operatingHours: c.operatingHours,
      description: c.description || "",
      priorityOrder: c.priorityOrder,
      isActive: c.isActive,
    });
    setContactModalOpen(true);
  };

  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingContact) return;
    setSavingContact(true);
    try {
      const url = editingContactId
        ? `/api/admin/emergency-contacts/${editingContactId}`
        : "/api/admin/emergency-contacts";
      const method = editingContactId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...contactForm,
          priorityOrder: Number(contactForm.priorityOrder) || 10,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json.message || "Gagal menyimpan kontak.", "error");
        return;
      }
      invalidateClientCachePrefix("emergency:");
      setContactModalOpen(false);
      showToast(
        editingContactId
          ? "Kontak darurat diperbarui."
          : "Kontak darurat ditambahkan.",
        "success"
      );
      loadContacts();
    } catch {
      showToast("Terjadi gangguan koneksi.", "error");
    } finally {
      setSavingContact(false);
    }
  };

  if (!authChecked) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center text-sm text-slate-500">
        Memeriksa sesi aparatur...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="bg-white rounded-3xl border border-[#dbe7e1] p-8 shadow-sm space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-[#023b2a] text-[#6ee7b7] flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Login Aparatur Desa
            </h1>
            <p className="text-sm text-slate-600">
              Masuk untuk memproses pengaduan warga dan mengelola kontak darurat
              SIDAYA.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoComplete="username"
                placeholder="Masukkan username admin"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#ceddd6] text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                Kata Sandi
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                placeholder="Masukkan kata sandi"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#ceddd6] text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#009e66] hover:bg-[#008858] text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
            >
              {loggingIn && <Loader2 className="w-4 h-4 animate-spin" />}
              Masuk ke Panel Aparatur
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#047857]">
              Panel Pengelolaan Resmi
            </p>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                isSuper
                  ? "bg-emerald-50 text-[#047857] border-emerald-200"
                  : "bg-sky-50 text-sky-700 border-sky-200"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {isSuper
                ? "Superadmin • Semua Kategori"
                : `Admin • ${formatCategoryLabel(user.assignedCategory || "")}`}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Halo, {user.displayName}
          </h1>
          {!isSuper && user.assignedCategory && (
            <p className="text-xs sm:text-sm text-slate-600">
              Statistik dan daftar pengaduan di bawah hanya menampilkan kategori{" "}
              <strong className="text-slate-900">
                {formatCategoryLabel(user.assignedCategory)}
              </strong>
              .
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="self-start sm:self-center inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#d6e4dd] text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-sm font-semibold cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Keluar
        </button>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-[#dbe7e1] p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Total Laporan</p>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
            {stats.total}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#dbe7e1] p-4 shadow-sm">
          <p className="text-xs font-semibold text-amber-600">Menunggu</p>
          <p className="text-2xl sm:text-3xl font-extrabold text-amber-600 mt-1">
            {stats.menunggu}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#dbe7e1] p-4 shadow-sm">
          <p className="text-xs font-semibold text-sky-600">Diproses</p>
          <p className="text-2xl sm:text-3xl font-extrabold text-sky-600 mt-1">
            {stats.diproses}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#dbe7e1] p-4 shadow-sm">
          <p className="text-xs font-semibold text-emerald-700">Selesai</p>
          <p className="text-2xl sm:text-3xl font-extrabold text-emerald-700 mt-1">
            {stats.selesai}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#dbe7e1] pb-2">
        <button
          type="button"
          onClick={() => setTab("complaints")}
          className={`px-4 py-2 rounded-xl text-sm font-bold cursor-pointer ${
            tab === "complaints"
              ? "bg-[#023b2a] text-white"
              : "bg-white text-slate-700 border border-[#dbe7e1] hover:bg-emerald-50"
          }`}
        >
          Kelola Pengaduan ({stats.total})
        </button>
        <button
          type="button"
          onClick={() => setTab("contacts")}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer ${
            tab === "contacts"
              ? "bg-[#023b2a] text-white"
              : "bg-white text-slate-700 border border-[#dbe7e1] hover:bg-emerald-50"
          }`}
        >
          <PhoneCall className="w-4 h-4" />
          Kontak Darurat ({contacts.length})
        </button>
        {isSuper && (
          <button
            type="button"
            onClick={() => setTab("admins")}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer ${
              tab === "admins"
                ? "bg-[#023b2a] text-white"
                : "bg-white text-slate-700 border border-[#dbe7e1] hover:bg-emerald-50"
            }`}
          >
            <Users className="w-4 h-4" />
            Kelola Admin ({adminAccounts.length})
          </button>
        )}
      </div>

      {tab === "complaints" ? (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setAppliedQ(searchQ.trim());
              }}
              className="flex-1 flex gap-2"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="Cari kode tiket, judul, pelapor, atau lokasi..."
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#ceddd6] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold cursor-pointer"
              >
                Cari
              </button>
            </form>

            <div className="flex flex-wrap gap-2">
              {isSuper && (
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-[#ceddd6] bg-white text-sm"
                >
                  <option value="Semua">Semua Kategori</option>
                  {COMPLAINT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {formatCategoryLabel(cat)}
                    </option>
                  ))}
                </select>
              )}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-[#ceddd6] bg-white text-sm"
              >
                <option value="Semua">Semua Status</option>
                {COMPLAINT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={loadComplaints}
                className="px-3.5 py-2.5 rounded-xl bg-white border border-[#ceddd6] hover:bg-emerald-50 cursor-pointer"
                aria-label="Segarkan data pengaduan"
              >
                <RefreshCw
                  className={`w-4 h-4 ${loadingComplaints ? "animate-spin" : ""}`}
                />
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#dbe7e1] shadow-sm overflow-x-auto">
            <table className="fluid-table text-left">
              <thead className="bg-[#f4f8f6] border-b border-[#dbe7e1] text-slate-600 uppercase text-[11px] tracking-wider">
                <tr>
                  <th className="py-3 px-4">Tiket &amp; Waktu</th>
                  <th className="py-3 px-4">Judul &amp; Lokasi</th>
                  <th className="py-3 px-4">Pelapor &amp; WA</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {complaints.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-10 text-center text-slate-500 text-sm"
                    >
                      {loadingComplaints
                        ? "Memuat daftar laporan..."
                        : "Belum ada laporan yang sesuai filter."}
                    </td>
                  </tr>
                ) : (
                  complaints.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/80 align-top">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Link
                          href={`/lacak/${encodeURIComponent(c.ticketCode)}`}
                          className="font-bold text-[#047857] hover:underline inline-flex items-center gap-1"
                        >
                          {c.ticketCode}
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {formatIndonesianDate(c.createdAt)}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 min-w-[200px]">
                        <p className="font-bold text-slate-900">{c.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {formatCategoryLabel(c.category)} • {c.locationText}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p className="font-semibold text-slate-800">
                          {c.isAnonymous ? "Anonim" : c.reporterName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {c.reporterPhone || "-"}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={c.status} />
                        {!c.isPublic && (
                          <p className="text-[10px] font-semibold text-slate-500 mt-1">
                            Privat
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditComplaint(c)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#047857] text-xs font-bold cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Proses
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                type: "complaint",
                                id: c.id,
                                label: c.ticketCode,
                              })
                            }
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                            aria-label={`Hapus ${c.ticketCode}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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
      ) : tab === "contacts" ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-slate-600">
              Nomor yang aktif otomatis muncul di halaman{" "}
              <Link href="/darurat" className="text-emerald-700 font-bold underline">
                Kontak Darurat
              </Link>
              .
            </p>
            <button
              type="button"
              onClick={openAddContact}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#009e66] hover:bg-[#008858] text-white text-sm font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tambah Kontak
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {loadingContacts ? (
              <p className="text-sm text-slate-500">Memuat kontak...</p>
            ) : (
              contacts.map((c) => (
                <div
                  key={c.id}
                  className={`bg-white rounded-2xl border p-5 space-y-3 shadow-sm ${
                    c.isActive ? "border-[#dbe7e1]" : "border-slate-200 opacity-65"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                        {c.category}
                      </span>
                      <h3 className="font-extrabold text-slate-900 mt-1">
                        {c.name}
                      </h3>
                      <p className="text-xs text-slate-500">{c.roleLabel}</p>
                    </div>
                    {!c.isActive && (
                      <span className="text-[10px] font-bold bg-slate-200 text-slate-700 px-2 py-0.5 rounded">
                        Nonaktif
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-600 space-y-1">
                    <p className="font-bold text-slate-900 text-sm">
                      {c.phoneDisplay}
                    </p>
                    <p>WA: {c.whatsappNumber}</p>
                    <p>Jam: {c.operatingHours}</p>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => openEditContact(c)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#047857] text-xs font-bold cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({
                          type: "contact",
                          id: c.id,
                          label: c.name,
                        })
                      }
                      className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer"
                      aria-label={`Hapus ${c.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : isSuper ? (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-slate-600">
              Buat akun admin per kategori agar setiap petugas hanya melihat dan
              memproses aduan sesuai bidangnya.
            </p>
            <button
              type="button"
              onClick={openAddAdmin}
              className="self-start sm:self-center inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#009e66] hover:bg-[#008858] text-white text-sm font-bold cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              Tambah Admin
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-[#dbe7e1] shadow-sm overflow-x-auto">
            <table className="fluid-table text-left">
              <thead className="bg-[#f4f8f6] border-b border-[#dbe7e1] text-slate-600 uppercase text-[11px] tracking-wider">
                <tr>
                  <th className="py-3 px-4">Akun &amp; Nama</th>
                  <th className="py-3 px-4">Peran</th>
                  <th className="py-3 px-4">Cakupan Kategori</th>
                  <th className="py-3 px-4">Dibuat</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {adminAccounts.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-10 text-center text-slate-500 text-sm"
                    >
                      {loadingAdmins
                        ? "Memuat daftar akun admin..."
                        : "Belum ada akun admin terdaftar."}
                    </td>
                  </tr>
                ) : (
                  adminAccounts.map((acc) => {
                    const isSelf = acc.id === user?.id;
                    return (
                      <tr key={acc.id} className="hover:bg-slate-50/80 align-middle">
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-slate-900">
                            {acc.displayName}
                            {isSelf && (
                              <span className="ml-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-[#047857] border border-emerald-200">
                                Anda
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            @{acc.username}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                              acc.role === "superadmin"
                                ? "bg-emerald-50 text-[#047857] border-emerald-200"
                                : "bg-sky-50 text-sky-700 border-sky-200"
                            }`}
                          >
                            {acc.role === "superadmin"
                              ? "Superadmin"
                              : "Admin Kategori"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-sm text-slate-700">
                          {acc.role === "superadmin"
                            ? "Semua Kategori"
                            : acc.assignedCategory
                            ? formatCategoryLabel(acc.assignedCategory)
                            : "-"}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                          {formatIndonesianDate(acc.createdAt)}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditAdmin(acc)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#047857] text-xs font-bold cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              Edit
                            </button>
                            {!isSelf && (
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteTarget({
                                    type: "admin",
                                    id: acc.id,
                                    label: `${acc.displayName} (@${acc.username})`,
                                  })
                                }
                                className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                                aria-label={`Hapus akun ${acc.username}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* Modal Tambah/Edit Akun Admin */}
      {adminModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm p-4 flex items-center justify-center">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">
                {editingAdminId ? "Edit Akun Admin" : "Tambah Akun Admin"}
              </h2>
              <button
                type="button"
                onClick={() => setAdminModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAdmin} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Username *
                </label>
                <input
                  type="text"
                  required
                  disabled={editingAdminId !== null}
                  value={adminForm.username}
                  onChange={(e) =>
                    setAdminForm((f) => ({ ...f, username: e.target.value }))
                  }
                  placeholder="mis. admin_penerangan"
                  className="w-full px-3 py-2 rounded-xl border border-[#ceddd6] text-sm disabled:bg-slate-100 disabled:text-slate-500"
                />
                {!editingAdminId && (
                  <p className="text-[11px] text-slate-500">
                    Gunakan huruf, angka, titik, garis bawah, atau tanda strip.
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Nama Tampilan *
                </label>
                <input
                  type="text"
                  required
                  value={adminForm.displayName}
                  onChange={(e) =>
                    setAdminForm((f) => ({ ...f, displayName: e.target.value }))
                  }
                  placeholder="mis. Petugas Penerangan"
                  className="w-full px-3 py-2 rounded-xl border border-[#ceddd6] text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  {editingAdminId ? "Kata Sandi Baru (Opsional)" : "Kata Sandi *"}
                </label>
                <input
                  type="password"
                  required={editingAdminId === null}
                  minLength={editingAdminId === null ? 6 : undefined}
                  value={adminForm.password}
                  onChange={(e) =>
                    setAdminForm((f) => ({ ...f, password: e.target.value }))
                  }
                  autoComplete="new-password"
                  placeholder={
                    editingAdminId
                      ? "Kosongkan jika tidak ingin mengubah kata sandi"
                      : "Minimal 6 karakter"
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#ceddd6] text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">
                    Peran Akun *
                  </label>
                  <select
                    value={adminForm.role}
                    disabled={editingAdminId !== null && editingAdminId === user?.id}
                    onChange={(e) =>
                      setAdminForm((f) => ({
                        ...f,
                        role: e.target.value as AdminRole,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#ceddd6] text-sm disabled:bg-slate-100 disabled:text-slate-500"
                  >
                    <option value="category_admin">Admin Kategori</option>
                    <option value="superadmin">Superadmin (Semua)</option>
                  </select>
                </div>

                {adminForm.role === "category_admin" && (
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">
                      Kategori Laporan *
                    </label>
                    <select
                      value={adminForm.assignedCategory}
                      onChange={(e) =>
                        setAdminForm((f) => ({
                          ...f,
                          assignedCategory: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#ceddd6] text-sm"
                    >
                      {COMPLAINT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {formatCategoryLabel(cat)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {adminForm.role === "category_admin" && (
                <p className="text-xs text-sky-700 bg-sky-50 border border-sky-200 rounded-xl px-3 py-2">
                  Akun ini hanya bisa melihat, menghitung statistik, memproses,
                  dan menghapus laporan dari kategori{" "}
                  <strong>
                    {formatCategoryLabel(adminForm.assignedCategory)}
                  </strong>
                  . Tab Kontak Darurat tetap dapat diakses.
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdminModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingAdmin}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#009e66] hover:bg-[#008858] text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
                >
                  {savingAdmin && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingAdminId ? "Simpan Perubahan" : "Buat Akun Admin"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tindak Lanjut Pengaduan */}
      {editingComplaint && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm p-4 flex items-center justify-center">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-extrabold text-[#047857]">
                  {editingComplaint.ticketCode}
                </span>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Proses Pengaduan Warga
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingComplaint(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-sm bg-[#f6faf8] rounded-xl p-3.5 space-y-1.5 border border-[#dbe7e1]">
              <p className="font-bold text-slate-900">{editingComplaint.title}</p>
              <p className="text-xs text-slate-600">{editingComplaint.description}</p>
              <p className="text-xs text-emerald-700 font-semibold">
                Lokasi: {editingComplaint.locationText}
              </p>
              {editingComplaint.photoData && (
                <img
                  src={editingComplaint.photoData}
                  alt="Bukti laporan"
                  className="mt-2 w-full max-h-48 object-cover rounded-lg border border-slate-200"
                />
              )}
            </div>

            <form onSubmit={handleSaveComplaint} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Status Penanganan
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#ceddd6] text-sm"
                >
                  {COMPLAINT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Tanggapan / Catatan Progres Resmi
                </label>
                <textarea
                  value={editResponse}
                  onChange={(e) => setEditResponse(e.target.value)}
                  rows={4}
                  placeholder="Tuliskan tindakan yang sedang atau telah dilakukan aparatur desa..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#ceddd6] text-sm"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editPublic}
                  onChange={(e) => setEditPublic(e.target.checked)}
                  className="accent-emerald-600 w-4 h-4 rounded"
                />
                Tampilkan di halaman Transparansi &amp; Peta Sebaran publik
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingComplaint(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingComplaint}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#009e66] hover:bg-[#008858] text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
                >
                  {savingComplaint && (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  )}
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah/Edit Kontak Darurat */}
      {contactModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm p-4 flex items-center justify-center">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">
                {editingContactId ? "Edit Kontak Darurat" : "Tambah Kontak Darurat"}
              </h2>
              <button
                type="button"
                onClick={() => setContactModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveContact} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">
                    Nama Layanan *
                  </label>
                  <input
                    type="text"
                    required
                    value={contactForm.name}
                    onChange={(e) =>
                      setContactForm((f) => ({ ...f, name: e.target.value }))
                    }
                    placeholder="Ambulans Siaga Desa"
                    className="w-full px-3 py-2 rounded-xl border border-[#ceddd6] text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">
                    Kategori *
                  </label>
                  <select
                    value={contactForm.category}
                    onChange={(e) =>
                      setContactForm((f) => ({ ...f, category: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#ceddd6] text-sm"
                  >
                    {EMERGENCY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Label Unit / Jabatan *
                </label>
                <input
                  type="text"
                  required
                  value={contactForm.roleLabel}
                  onChange={(e) =>
                    setContactForm((f) => ({ ...f, roleLabel: e.target.value }))
                  }
                  placeholder="Layanan Medis 24 Jam"
                  className="w-full px-3 py-2 rounded-xl border border-[#ceddd6] text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">
                    Nomor Tampilan Telepon *
                  </label>
                  <input
                    type="text"
                    required
                    value={contactForm.phoneDisplay}
                    onChange={(e) =>
                      setContactForm((f) => ({
                        ...f,
                        phoneDisplay: e.target.value,
                      }))
                    }
                    placeholder="0812-3000-0118"
                    className="w-full px-3 py-2 rounded-xl border border-[#ceddd6] text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">
                    Nomor WhatsApp (628...) *
                  </label>
                  <input
                    type="text"
                    required
                    value={contactForm.whatsappNumber}
                    onChange={(e) =>
                      setContactForm((f) => ({
                        ...f,
                        whatsappNumber: e.target.value,
                      }))
                    }
                    placeholder="6281230000118"
                    className="w-full px-3 py-2 rounded-xl border border-[#ceddd6] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">
                    Jam Layanan *
                  </label>
                  <input
                    type="text"
                    required
                    value={contactForm.operatingHours}
                    onChange={(e) =>
                      setContactForm((f) => ({
                        ...f,
                        operatingHours: e.target.value,
                      }))
                    }
                    placeholder="24 Jam Siaga"
                    className="w-full px-3 py-2 rounded-xl border border-[#ceddd6] text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">
                    Urutan Tampil
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={999}
                    value={contactForm.priorityOrder}
                    onChange={(e) =>
                      setContactForm((f) => ({
                        ...f,
                        priorityOrder: Number(e.target.value) || 10,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#ceddd6] text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Template Pesan Otomatis WhatsApp *
                </label>
                <textarea
                  rows={2}
                  required
                  value={contactForm.whatsappTemplate}
                  onChange={(e) =>
                    setContactForm((f) => ({
                      ...f,
                      whatsappTemplate: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#ceddd6] text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Deskripsi Singkat
                </label>
                <textarea
                  rows={2}
                  value={contactForm.description}
                  onChange={(e) =>
                    setContactForm((f) => ({
                      ...f,
                      description: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#ceddd6] text-sm"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={contactForm.isActive}
                  onChange={(e) =>
                    setContactForm((f) => ({ ...f, isActive: e.target.checked }))
                  }
                  className="accent-emerald-600 w-4 h-4 rounded"
                />
                Aktif (tampil di halaman publik)
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setContactModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingContact}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#009e66] hover:bg-[#008858] text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
                >
                  {savingContact && (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  )}
                  Simpan Kontak
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Kustom (Anti-confirm()) */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm p-4 flex items-center justify-center">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-extrabold text-slate-900">
                Hapus Data?
              </h3>
              <p className="text-sm text-slate-600">
                Anda yakin ingin menghapus <strong>{deleteTarget.label}</strong>?
                Tindakan ini tidak dapat dibatalkan.
              </p>
            </div>
            <div className="flex justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
              >
                {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
