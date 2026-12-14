import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useRequireAdmin } from "../hooks/useRequireAdmin";
import { useLiveAdminData, formatINR, timeAgo, type AdminUserRow } from "./adminApi";
import {
  HomeIcon,
  ArrowLeftIcon,
  ArrowPathIcon,
  CheckIcon,
  ClipboardDocumentIcon,
  MagnifyingGlassIcon,
} from "@heroicons/react/24/solid";

/**
 * Every user who has signed in to yearnit.in, with their unique ID (YN-001 ...), their own
 * Amazon tracking ID, sign-in history, and the orders/commission credited to that ID.
 * Live: reloads every 15 s from /api/admin?action=users (public.tracking_ids + orders).
 */
const AdminUsers = () => {
  const { isAdmin } = useRequireAdmin();
  const navigate = useNavigate();
  const [copied, setCopied] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const { data, error, loading, updatedAt, refresh } = useLiveAdminData<{ users: AdminUserRow[] }>(
    "users",
    {},
    15_000
  );
  const users = useMemo(() => data?.users ?? [], [data]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.uniqueNo.toLowerCase().includes(q) ||
        u.trackingId.toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q)
    );
  }, [users, query]);

  const totals = useMemo(() => {
    const dayAgo = Date.now() - 86_400_000;
    return {
      activeToday: users.filter((u) => u.lastLogin && new Date(u.lastLogin).getTime() > dayAgo).length,
      orders: users.reduce((s, u) => s + u.orders, 0),
      commission: users.reduce((s, u) => s + u.commission, 0),
    };
  }, [users]);

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      // clipboard blocked
    }
  };

  if (isAdmin === null) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <p className="text-gray-500 text-sm font-semibold">Verifying Administrator Access...</p>
      </div>
    );
  }
  if (!isAdmin) return null;

  const CopyTag = ({ tag }: { tag: string }) => (
    <span className="inline-flex items-center gap-1.5 bg-yn-sunken px-2 py-0.5 rounded-lg border border-yn-line">
      <span className="font-mono text-yn-ink font-bold">{tag}</span>
      <button onClick={() => copy(tag)} className="text-yn-subtle hover:text-yn-ink p-0.5" title="Copy tracking ID">
        {copied === tag ? <CheckIcon className="w-3.5 h-3.5 text-emerald-600" /> : <ClipboardDocumentIcon className="w-3.5 h-3.5" />}
      </button>
    </span>
  );

  const emptyText = error
    ? error
    : loading && !data
      ? "Loading users…"
      : users.length === 0
        ? "No one has signed in yet. Users appear here, with their unique ID, the moment they sign in."
        : "No users match your search.";

  return (
    <div className="min-h-screen bg-yn-page text-gray-900 font-poppins">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/admin/dashboard")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-semibold transition"
            >
              <ArrowLeftIcon className="w-4 h-4 text-gray-500" />
              <span>Admin Dashboard</span>
            </button>
            <button
              onClick={() => navigate("/")}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-semibold transition"
            >
              <HomeIcon className="w-4 h-4 text-gray-500" />
              <span>Storefront</span>
            </button>
          </div>
          <button
            onClick={refresh}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-semibold transition"
            title="Refresh now"
          >
            <ArrowPathIcon className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">Users & Tracking IDs</h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1 flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${error ? "bg-rose-500" : "bg-emerald-500 animate-pulse"}`} />
              {error
                ? "Live data unavailable"
                : updatedAt
                  ? `Live · updated ${updatedAt.toLocaleTimeString("en-IN")} · refreshes every 15 s`
                  : "Loading live data…"}
            </p>
          </div>
          <label className="relative w-full sm:w-72">
            <span className="sr-only">Search users</span>
            <MagnifyingGlassIcon className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search YN-001, email or tracking ID"
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-yn-ink/20"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            ["Signed-in users", users.length.toLocaleString()],
            ["Active in last 24 h", totals.activeToday.toLocaleString()],
            ["Orders credited", totals.orders.toLocaleString()],
            ["Commission credited", formatINR(totals.commission)],
          ].map(([label, value]) => (
            <div key={label} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
              <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">{label}</p>
              <p className="text-xl font-black text-gray-900 mt-1">{data ? value : "—"}</p>
            </div>
          ))}
        </div>

        {/* Mobile cards */}
        <div className="sm:hidden space-y-3">
          {filtered.length === 0 ? (
            <div className={`bg-white rounded-2xl p-6 text-center text-sm font-medium border border-gray-100 ${error ? "text-rose-600" : "text-gray-400"}`}>
              {emptyText}
            </div>
          ) : (
            filtered.map((u) => (
              <div key={u.uniqueNo} className="bg-white rounded-2xl p-4 border border-gray-200 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-black text-yn-ink">{u.uniqueNo}</span>
                  <span className="text-gray-500">last seen {timeAgo(u.lastLogin)}</span>
                </div>
                <p className="font-semibold text-gray-900 break-all">{u.email || "—"}</p>
                <CopyTag tag={u.trackingId} />
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-gray-100 text-center">
                  <div>
                    <span className="text-[10px] text-gray-400 block">Sign-ins</span>
                    <span className="font-bold">{u.loginCount}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400 block">Orders</span>
                    <span className="font-bold">{u.orders}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400 block">Commission</span>
                    <span className="font-extrabold text-emerald-600">{formatINR(u.commission)}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Table */}
        <div className="hidden sm:block bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50/80 border-b border-gray-100 text-gray-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Unique ID</th>
                  <th className="py-3.5 px-4">Email</th>
                  <th className="py-3.5 px-4">Tracking ID</th>
                  <th className="py-3.5 px-4">First sign-in</th>
                  <th className="py-3.5 px-4">Last sign-in</th>
                  <th className="py-3.5 px-4 text-right">Sign-ins</th>
                  <th className="py-3.5 px-4 text-right">Orders</th>
                  <th className="py-3.5 px-4 text-right">Sales</th>
                  <th className="py-3.5 px-4 text-right">Commission</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} className={`py-12 text-center font-medium ${error ? "text-rose-600" : "text-gray-400"}`}>
                      {emptyText}
                    </td>
                  </tr>
                ) : (
                  filtered.map((u) => (
                    <tr key={u.uniqueNo} className="hover:bg-gray-50/60 transition">
                      <td className="py-3 px-4 font-mono font-black text-yn-ink">{u.uniqueNo}</td>
                      <td className="py-3 px-4 font-semibold text-gray-900">{u.email || "—"}</td>
                      <td className="py-3 px-4"><CopyTag tag={u.trackingId} /></td>
                      <td className="py-3 px-4 text-gray-600" title={u.firstLogin ? new Date(u.firstLogin).toLocaleString("en-IN") : ""}>
                        {u.firstLogin ? new Date(u.firstLogin).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—"}
                      </td>
                      <td className="py-3 px-4 text-gray-600" title={u.lastLogin ? new Date(u.lastLogin).toLocaleString("en-IN") : ""}>
                        {timeAgo(u.lastLogin)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-gray-800">{u.loginCount}</td>
                      <td className="py-3 px-4 text-right font-bold text-gray-800">{u.orders}</td>
                      <td className="py-3 px-4 text-right font-extrabold text-gray-900">{formatINR(u.revenue)}</td>
                      <td className="py-3 px-4 text-right font-extrabold text-emerald-600">{formatINR(u.commission)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminUsers;
