/**
 * Dashboard Page - / (index.js)
 * RBAC: Only ROLE_ADVISOR can view content.
 * Features: Token debugger, countdown, class list API call.
 */
import { useState, useEffect, useCallback } from "react";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/router";
import Head from "next/head";

// ===== Mock API: Get Class List =====
async function fetchClassList(accessToken) {
  console.log("📡 [API] Calling mock API with token:", accessToken?.slice(0, 25) + "...");
  await new Promise((r) => setTimeout(r, 800));
  if (!accessToken) throw new Error("No access token");
  return [
    { id: "CS101", name: "Intro to Computer Science", students: 42 },
    { id: "CS201", name: "Data Structures & Algorithms", students: 38 },
    { id: "CS301", name: "Software Engineering", students: 35 },
    { id: "CS401", name: "Machine Learning", students: 28 },
    { id: "CS501", name: "Cloud Computing", students: 31 },
  ];
}

// ===== Access Denied Component =====
function AccessDenied({ role, userName }) {
  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-[#0f0b1a] via-[#1a1035] to-[#0d0820]" />
      <div className="absolute top-1/3 left-1/3 w-80 h-80 bg-red-600/10 rounded-full blur-3xl animate-pulse" />
      <div className="relative z-10 max-w-md mx-4 animate-fade-in text-center">
        <div className="backdrop-blur-xl bg-white/[0.04] border border-red-500/20 rounded-3xl p-8 shadow-2xl">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-red-500 to-orange-600 flex items-center justify-center shadow-lg shadow-red-500/30">
            <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">Truy Cập Bị Từ Chối</h1>
          <p className="text-gray-400 mb-4">Access Denied</p>
          <div className="p-3 rounded-xl bg-white/[0.04] border border-white/[0.06] mb-6">
            <p className="text-sm text-gray-300">Xin chào <span className="text-purple-400 font-semibold">{userName}</span></p>
            <p className="text-xs text-gray-500 mt-1">Role: <span className="text-red-400 font-mono">{role}</span></p>
            <p className="text-xs text-gray-500 mt-2">Chỉ <span className="text-green-400 font-mono">ROLE_ADVISOR</span> mới có thể truy cập trang này.</p>
          </div>
          <button onClick={() => signOut({ callbackUrl: "/login" })} className="w-full py-3 rounded-xl bg-gradient-to-r from-red-600 to-orange-600 text-white font-semibold text-sm hover:from-red-500 hover:to-orange-500 transition-all duration-300 shadow-lg shadow-red-600/25 cursor-pointer">
            Đăng Xuất (Sign Out)
          </button>
        </div>
      </div>
    </div>
  );
}

// ===== Dashboard Component =====
export default function Dashboard() {
  const { data: session, status, update } = useSession();
  const router = useRouter();
  const [timeLeft, setTimeLeft] = useState(0);
  const [classList, setClassList] = useState(null);
  const [apiLoading, setApiLoading] = useState(false);
  const [apiError, setApiError] = useState("");
  const [notification, setNotification] = useState(null);
  const [refreshCount, setRefreshCount] = useState(0);

  // Redirect unauthenticated users
  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
  }, [status, router]);

  // Countdown timer for token expiry
  useEffect(() => {
    if (!session?.accessTokenExpires) return;
    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.floor((session.accessTokenExpires - Date.now()) / 1000));
      setTimeLeft(remaining);
      if (remaining === 0) {
        setNotification({ type: "warning", message: "⏰ Token expired, refreshing..." });
        console.log("⏰ [Dashboard] Token expired, triggering refresh...");
        update(); // triggers JWT callback
        setRefreshCount((c) => c + 1);
        setTimeout(() => setNotification(null), 3000);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [session?.accessTokenExpires, update]);

  // Handle refresh error
  useEffect(() => {
    if (session?.error === "RefreshAccessTokenError") {
      setNotification({ type: "error", message: "❌ Refresh token failed! Please re-login." });
      setTimeout(() => signOut({ callbackUrl: "/login" }), 3000);
    }
  }, [session?.error]);

  const handleGetClassList = useCallback(async () => {
    setApiLoading(true);
    setApiError("");
    try {
      await update(); // Ensure fresh token
      const data = await fetchClassList(session?.accessToken);
      setClassList(data);
      setNotification({ type: "success", message: "✅ Class list loaded successfully!" });
      setTimeout(() => setNotification(null), 2500);
    } catch (err) {
      setApiError("Failed to fetch class list");
    } finally {
      setApiLoading(false);
    }
  }, [session?.accessToken, update]);

  // Loading state
  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0f0b1a]">
        <div className="w-10 h-10 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!session) return null;

  // RBAC Check: Only ROLE_ADVISOR can access
  if (session.user.role !== "ROLE_ADVISOR") {
    return <AccessDenied role={session.user.role} userName={session.user.name} />;
  }

  const tokenPercentage = Math.min(100, (timeLeft / 60) * 100);

  return (
    <>
      <Head>
        <title>Dashboard | NextAuth RBAC Demo</title>
        <meta name="description" content="Advisor dashboard with token rotation demo" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
      </Head>

      <div className="min-h-screen relative overflow-hidden">
        {/* Background */}
        <div className="fixed inset-0 bg-gradient-to-br from-[#0f0b1a] via-[#1a1035] to-[#0d0820] -z-10" />
        <div className="fixed top-0 right-0 w-[500px] h-[500px] bg-purple-600/10 rounded-full blur-3xl -z-10" />
        <div className="fixed bottom-0 left-0 w-[400px] h-[400px] bg-indigo-600/10 rounded-full blur-3xl -z-10" />

        {/* Notification Toast */}
        {notification && (
          <div className="fixed top-4 right-4 z-50 animate-slide-down">
            <div className={`px-5 py-3 rounded-xl backdrop-blur-xl border text-sm font-medium shadow-2xl ${
              notification.type === "success" ? "bg-green-500/10 border-green-500/20 text-green-400" :
              notification.type === "warning" ? "bg-yellow-500/10 border-yellow-500/20 text-yellow-400" :
              "bg-red-500/10 border-red-500/20 text-red-400"
            }`}>{notification.message}</div>
          </div>
        )}

        {/* Top Navigation */}
        <nav className="border-b border-white/[0.06] backdrop-blur-xl bg-white/[0.02]">
          <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-500/20">
                <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                </svg>
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">NextAuth RBAC</h2>
                <p className="text-[11px] text-gray-500">Token Rotation Demo</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-white">{session.user.name}</p>
                <p className="text-[11px] text-purple-400 font-mono">{session.user.role}</p>
              </div>
              <button onClick={() => signOut({ callbackUrl: "/login" })} className="px-4 py-2 rounded-xl bg-white/[0.06] border border-white/[0.08] text-sm text-gray-300 hover:bg-white/[0.1] hover:text-white transition-all duration-300 cursor-pointer">
                Đăng Xuất
              </button>
            </div>
          </div>
        </nav>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-6 py-8">
          <div className="mb-8 animate-fade-in">
            <h1 className="text-3xl font-bold text-white mb-1">Dashboard</h1>
            <p className="text-gray-400">Xin chào, {session.user.name}! Bạn đang đăng nhập với quyền <span className="text-purple-400 font-semibold">{session.user.role}</span></p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            {/* Token Countdown */}
            <div className="backdrop-blur-xl bg-white/[0.04] border border-white/[0.08] rounded-2xl p-5 animate-fade-in" style={{ animationDelay: "0.1s" }}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Token Expiry</span>
                <span className={`text-xs font-mono px-2 py-0.5 rounded-lg ${timeLeft > 30 ? "bg-green-500/10 text-green-400" : timeLeft > 10 ? "bg-yellow-500/10 text-yellow-400" : "bg-red-500/10 text-red-400 animate-countdown"}`}>
                  {timeLeft}s
                </span>
              </div>
              <div className="text-3xl font-bold text-white mb-2">{timeLeft}<span className="text-lg text-gray-500 ml-1">sec</span></div>
              <div className="w-full h-2 bg-white/[0.06] rounded-full overflow-hidden">
                <div className={`h-full rounded-full transition-all duration-1000 ease-linear ${tokenPercentage > 50 ? "bg-gradient-to-r from-green-500 to-emerald-400" : tokenPercentage > 16 ? "bg-gradient-to-r from-yellow-500 to-orange-400" : "bg-gradient-to-r from-red-500 to-pink-500"}`} style={{ width: `${tokenPercentage}%` }} />
              </div>
            </div>

            {/* Refresh Count */}
            <div className="backdrop-blur-xl bg-white/[0.04] border border-white/[0.08] rounded-2xl p-5 animate-fade-in" style={{ animationDelay: "0.2s" }}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Token Refreshes</span>
                <span className="text-xs bg-purple-500/10 text-purple-400 px-2 py-0.5 rounded-lg">Auto</span>
              </div>
              <div className="text-3xl font-bold text-white mb-2">{refreshCount}<span className="text-lg text-gray-500 ml-1">times</span></div>
              <p className="text-xs text-gray-500">Silent refresh via JWT callback</p>
            </div>

            {/* Role Badge */}
            <div className="backdrop-blur-xl bg-white/[0.04] border border-white/[0.08] rounded-2xl p-5 animate-fade-in" style={{ animationDelay: "0.3s" }}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Your Role</span>
                <span className="text-xs bg-green-500/10 text-green-400 px-2 py-0.5 rounded-lg">Active</span>
              </div>
              <div className="text-lg font-bold text-white mb-2 font-mono">{session.user.role}</div>
              <p className="text-xs text-gray-500">Full dashboard access granted</p>
            </div>
          </div>

          {/* Token Debugger + Class List */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Visual Debugger */}
            <div className="backdrop-blur-xl bg-white/[0.04] border border-white/[0.08] rounded-2xl p-6 animate-fade-in" style={{ animationDelay: "0.4s" }}>
              <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                Token Debugger
              </h3>
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-black/30 border border-white/[0.04]">
                  <span className="text-[10px] text-gray-500 uppercase tracking-wider">Access Token</span>
                  <p className="text-xs text-purple-300 font-mono mt-1 break-all">{session.accessToken || "N/A"}</p>
                </div>
                <div className="p-3 rounded-xl bg-black/30 border border-white/[0.04]">
                  <span className="text-[10px] text-gray-500 uppercase tracking-wider">Expires At</span>
                  <p className="text-xs text-indigo-300 font-mono mt-1">{session.accessTokenExpires ? new Date(session.accessTokenExpires).toLocaleString("vi-VN") : "N/A"}</p>
                </div>
                <div className="p-3 rounded-xl bg-black/30 border border-white/[0.04]">
                  <span className="text-[10px] text-gray-500 uppercase tracking-wider">Role</span>
                  <p className="text-xs text-green-300 font-mono mt-1">{session.user.role}</p>
                </div>
                <div className="p-3 rounded-xl bg-black/30 border border-white/[0.04]">
                  <span className="text-[10px] text-gray-500 uppercase tracking-wider">Session Error</span>
                  <p className="text-xs font-mono mt-1" style={{ color: session.error ? "#f87171" : "#6ee7b7" }}>{session.error || "None ✓"}</p>
                </div>
              </div>
            </div>

            {/* Class List Panel */}
            <div className="backdrop-blur-xl bg-white/[0.04] border border-white/[0.08] rounded-2xl p-6 animate-fade-in" style={{ animationDelay: "0.5s" }}>
              <h3 className="text-sm font-bold text-white mb-4">📚 Danh Sách Lớp Học (Class List)</h3>
              <button id="get-class-list" onClick={handleGetClassList} disabled={apiLoading} className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold text-sm hover:from-purple-500 hover:to-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 shadow-lg shadow-purple-600/25 mb-4 cursor-pointer">
                {apiLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                    Đang tải...
                  </span>
                ) : "🔍 Get Class List"}
              </button>
              {apiError && <p className="text-red-400 text-xs mb-3">{apiError}</p>}
              {classList && (
                <div className="space-y-2">
                  {classList.map((c) => (
                    <div key={c.id} className="flex items-center justify-between p-3 rounded-xl bg-black/20 border border-white/[0.04] hover:bg-white/[0.04] transition-all duration-200">
                      <div>
                        <p className="text-sm text-white font-medium">{c.name}</p>
                        <p className="text-[11px] text-gray-500 font-mono">{c.id}</p>
                      </div>
                      <span className="text-xs bg-purple-500/10 text-purple-400 px-2.5 py-1 rounded-lg">{c.students} SV</span>
                    </div>
                  ))}
                </div>
              )}
              {!classList && !apiLoading && (
                <div className="text-center py-8">
                  <p className="text-gray-500 text-sm">Nhấn nút trên để gọi API với accessToken</p>
                  <p className="text-gray-600 text-xs mt-1">Click the button to call the mock API</p>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </>
  );
}
