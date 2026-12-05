"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import { supabase } from "@/lib/supabaseClient";
import {
  Users,
  Key,
  Database,
  LayoutDashboard,
  LogOut,
  Loader2,
  PlayCircle,
  Plus,
  Trash2,
  Shield,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Menu,
  X,
} from "lucide-react";
import Link from "next/link";

// ── TYPES ──────────────────────────────────────────────────────────
type AdminTab = "overview" | "users" | "keys" | "database";

interface SystemUser {
  id: string;
  role: string;
  name?: string;
  branch?: string;
  created_at: string;
}

interface TeacherKey {
  id: string;
  key: string;
  used: boolean;
  used_by: string | null;
  users?: { name: string } | null;
  created_at: string;
}

const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "users", label: "User Directory", icon: Users },
  { id: "keys", label: "Access Keys", icon: Key },
  { id: "database", label: "Database Core", icon: Database },
];

// ── COMPONENT ──────────────────────────────────────────────────────
export default function AdminDashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [loadingToken, setLoadingToken] = useState(true);

  const [users, setUsers] = useState<SystemUser[]>([]);
  const [keys, setKeys] = useState<TeacherKey[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // Database Tab States
  const [dbTable, setDbTable] = useState("users");
  const [dbId, setDbId] = useState("");
  const [dbUpdates, setDbUpdates] = useState("");
  const [dbLoading, setDbLoading] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // ── INIT ─────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();
      if (error || !session) {
        router.push("/login");
        return;
      }
      setSessionToken(session.access_token);
      setLoadingToken(false);
    })();
  }, [router]);

  const showMsg = (type: "success" | "error", text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  };

  const fetchUsers = async () => {
    if (!sessionToken) return;
    setLoadingData(true);
    try {
      const res = await fetch("/api/admin/users", {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setUsers(json.data || []);
    } catch (e: any) {
      showMsg("error", e.message);
    } finally {
      setLoadingData(false);
    }
  };

  const fetchKeys = async () => {
    if (!sessionToken) return;
    setLoadingData(true);
    try {
      const res = await fetch("/api/admin/keys", {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setKeys(json.data || []);
    } catch (e: any) {
      showMsg("error", e.message);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (activeTab === "users") fetchUsers();
    else if (activeTab === "keys") fetchKeys();
    else if (activeTab === "overview") {
      fetchUsers();
      fetchKeys();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, sessionToken]);

  const handleCreateKey = async () => {
    try {
      const res = await fetch("/api/admin/keys", {
        method: "POST",
        headers: { Authorization: `Bearer ${sessionToken}` },
        body: JSON.stringify({}),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      showMsg("success", "New authorization key generated.");
      fetchKeys();
    } catch (e: any) {
      showMsg("error", e.message);
    }
  };

  const handleDeleteKey = async (id: string) => {
    if (!confirm("Irrevocably delete this access key?")) return;
    try {
      const res = await fetch(`/api/admin/keys/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      if (!res.ok) throw new Error("Failed to delete key");
      showMsg("success", "Access key deleted.");
      fetchKeys();
    } catch (e: any) {
      showMsg("error", e.message);
    }
  };

  const handleDbUpdate = async () => {
    if (!dbTable || !dbId || !dbUpdates) {
      showMsg("error", "All fields are required.");
      return;
    }
    setDbLoading(true);
    try {
      let parsedUpdates;
      try {
        parsedUpdates = JSON.parse(dbUpdates);
      } catch {
        throw new Error("Invalid JSON format in updates payload.");
      }

      const res = await fetch("/api/admin/database", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ table: dbTable, id: dbId, updates: parsedUpdates }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      showMsg("success", "Database record updated successfully.");
      setDbId("");
      setDbUpdates("");
    } catch (e: any) {
      showMsg("error", e.message);
    } finally {
      setDbLoading(false);
    }
  };

  if (loadingToken) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 size={28} className="animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex selection:bg-primary/20">
      {/* Mobile Sidebar Scrim */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/45 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── SIDEBAR ── */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-card/95 backdrop-blur-xl rounded-2xl my-3 ml-3 flex flex-col border border-border shadow-lg transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-[110%]"
        }`}
      >
        <div className="h-18 flex items-center gap-3 px-5 border-b border-border/60">
          <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary flex-shrink-0">
            <Shield size={18} />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-serif font-bold text-foreground tracking-tight leading-none">
              AIMS Admin
            </h1>
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground mt-1 font-medium">
              System Console
            </p>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="ml-auto lg:hidden p-1.5 rounded-lg hover:bg-accent text-muted-foreground"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto scrollbar-hide">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-colors font-medium text-sm ${
                activeTab === item.id
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent/60"
              }`}
            >
              <item.icon size={17} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="px-3 pb-4 pt-3 border-t border-border/60 space-y-1">
          <Link
            href="/dashboard/teacher"
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-colors font-medium text-sm text-muted-foreground hover:text-foreground hover:bg-accent/60"
          >
            <ArrowLeft size={17} />
            Teacher Portal
          </Link>
          <button
            onClick={async () => {
              await supabase.auth.signOut();
              router.push("/login");
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-colors font-medium text-sm text-destructive hover:bg-destructive/10"
          >
            <LogOut size={17} />
            Logout
          </button>
        </div>
      </aside>

      {/* ── MAIN CONTENT ── */}
      <div className="flex-1 lg:ml-[18.75rem] flex flex-col min-h-screen relative">
        <header className="h-16 bg-card/90 backdrop-blur-xl mx-3 sm:mx-5 mt-3 rounded-2xl sticky top-3 z-30 flex items-center justify-between px-4 sm:px-6 gap-4 shadow-xs border border-border">
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden w-9 h-9 rounded-xl border border-border flex items-center justify-center bg-background"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <div>
              <p className="text-[10px] font-semibold text-primary uppercase tracking-[0.18em]">
                Administration
              </p>
              <h2 className="text-lg font-bold tracking-tight capitalize">
                {navItems.find((n) => n.id === activeTab)?.label ?? activeTab}
              </h2>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                System Healthy
              </span>
            </div>
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          <AnimatePresence mode="wait">
            {message && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className={`mb-6 p-4 rounded-xl flex items-center gap-3 text-sm font-medium border ${
                  message.type === "success"
                    ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300"
                    : "bg-destructive/10 border-destructive/25 text-destructive"
                }`}
              >
                {message.type === "success" ? (
                  <CheckCircle2 size={18} />
                ) : (
                  <AlertTriangle size={18} />
                )}
                {message.text}
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
            >
              {/* OVERVIEW TAB */}
              {activeTab === "overview" && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div className="p-6 rounded-2xl aims-glass-card">
                    <div className="w-11 h-11 rounded-xl bg-primary/10 border border-primary/15 flex items-center justify-center mb-4 text-primary">
                      <Users size={20} />
                    </div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                      Registered Users
                    </p>
                    <p className="text-3xl font-bold font-mono tabular-nums">
                      {users.length}
                    </p>
                  </div>
                  <div className="p-6 rounded-2xl aims-glass-card">
                    <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mb-4 text-amber-600 dark:text-amber-400">
                      <Key size={20} />
                    </div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                      Faculty Access Keys
                    </p>
                    <p className="text-3xl font-bold font-mono tabular-nums">
                      {keys.length}
                    </p>
                  </div>
                  <div className="p-6 rounded-2xl aims-glass-card">
                    <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-4 text-emerald-600 dark:text-emerald-400">
                      <Database size={20} />
                    </div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                      Database Status
                    </p>
                    <p className="text-xl font-bold mt-2 text-emerald-600 dark:text-emerald-400">
                      Connected
                    </p>
                  </div>
                </div>
              )}

              {/* USERS TAB */}
              {activeTab === "users" && (
                <div className="space-y-4">
                  {loadingData ? (
                    <div className="text-center py-12 text-muted-foreground text-sm">
                      <Loader2 className="animate-spin mx-auto mb-2" size={20} />
                      Loading user directory...
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-border bg-card overflow-x-auto shadow-xs">
                      <table className="w-full text-left border-collapse min-w-[600px]">
                        <thead>
                          <tr className="bg-muted/50 border-b border-border">
                            <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                              User ID
                            </th>
                            <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                              Role
                            </th>
                            <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                              Branch
                            </th>
                            <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                              Created
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/70">
                          {users.map((u) => (
                            <tr
                              key={u.id}
                              className="hover:bg-muted/30 transition-colors"
                            >
                              <td className="px-5 py-3.5 font-mono text-xs text-foreground">
                                {u.id}
                              </td>
                              <td className="px-5 py-3.5">
                                <span
                                  className={`px-2.5 py-1 rounded-md text-[10px] uppercase font-bold tracking-wider border ${
                                    u.role === "student"
                                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                                      : u.role === "teacher"
                                        ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                                        : "bg-primary/10 text-primary border-primary/20"
                                  }`}
                                >
                                  {u.role}
                                </span>
                              </td>
                              <td className="px-5 py-3.5 text-sm font-medium text-muted-foreground">
                                {u.branch || "—"}
                              </td>
                              <td className="px-5 py-3.5 text-xs text-muted-foreground">
                                {new Date(u.created_at).toLocaleDateString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* KEYS TAB */}
              {activeTab === "keys" && (
                <div className="space-y-5">
                  <div className="flex justify-end">
                    <button
                      onClick={handleCreateKey}
                      className="px-5 py-2.5 rounded-xl aims-btn-primary font-semibold text-sm flex items-center gap-2"
                    >
                      <Plus size={16} /> Generate Key
                    </button>
                  </div>
                  {loadingData ? (
                    <div className="text-center py-12 text-muted-foreground text-sm">
                      <Loader2 className="animate-spin mx-auto mb-2" size={20} />
                      Loading access keys...
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {keys.map((k) => (
                        <div
                          key={k.id}
                          className="p-5 rounded-2xl aims-glass-card relative overflow-hidden"
                        >
                          <div
                            className={`absolute top-0 right-0 px-3 py-1 rounded-bl-xl text-[10px] font-bold uppercase tracking-wider ${
                              k.used
                                ? "bg-muted text-muted-foreground"
                                : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                            }`}
                          >
                            {k.used ? "Used" : "Available"}
                          </div>
                          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-1">
                            Access Key
                          </p>
                          <p className="text-base font-mono font-bold text-foreground mb-4 break-all pr-14">
                            {k.key}
                          </p>
                          <div className="flex items-center justify-between pt-3 border-t border-border/60">
                            <span
                              className="text-xs text-muted-foreground font-mono truncate max-w-[180px]"
                              title={k.used_by || "Unused"}
                            >
                              {k.users?.name
                                ? `${k.users.name}`
                                : k.used_by
                                  ? `${k.used_by.substring(0, 8)}...`
                                  : "Unclaimed"}
                            </span>
                            <button
                              onClick={() => handleDeleteKey(k.id)}
                              className="p-2 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive hover:text-white transition-colors"
                              aria-label="Delete key"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* DATABASE TAB */}
              {activeTab === "database" && (
                <div className="max-w-2xl mx-auto space-y-5">
                  <div className="p-4 rounded-xl border border-amber-500/25 bg-amber-500/10 flex items-start gap-3">
                    <AlertTriangle
                      className="text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5"
                      size={18}
                    />
                    <div>
                      <h4 className="text-sm font-semibold text-amber-700 dark:text-amber-300">
                        Direct Database Update
                      </h4>
                      <p className="text-xs text-amber-700/80 dark:text-amber-300/80 mt-0.5">
                        Updates applied here bypass standard form validation.
                        Verify table, ID, and JSON syntax before applying.
                      </p>
                    </div>
                  </div>

                  <div className="p-6 rounded-2xl aims-glass-card space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Target Table
                      </label>
                      <select
                        value={dbTable}
                        onChange={(e) => setDbTable(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border focus:border-primary focus:ring-2 focus:ring-primary/15 text-sm font-medium outline-none transition-all"
                      >
                        {[
                          "users",
                          "students",
                          "teachers",
                          "branches",
                          "labs",
                          "teacher_keys",
                        ].map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Primary Key ID
                      </label>
                      <input
                        value={dbId}
                        onChange={(e) => setDbId(e.target.value)}
                        placeholder="UUID or Roll Number"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border focus:border-primary focus:ring-2 focus:ring-primary/15 text-sm font-mono outline-none transition-all"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        JSON Payload
                      </label>
                      <textarea
                        value={dbUpdates}
                        onChange={(e) => setDbUpdates(e.target.value)}
                        placeholder='{"column": "new_value"}'
                        rows={5}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border focus:border-primary focus:ring-2 focus:ring-primary/15 text-sm font-mono outline-none transition-all resize-none"
                      />
                    </div>

                    <button
                      disabled={dbLoading}
                      onClick={handleDbUpdate}
                      className="w-full py-3 rounded-xl aims-btn-primary font-semibold text-sm disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {dbLoading ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <PlayCircle size={16} />
                      )}
                      Apply Update
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
