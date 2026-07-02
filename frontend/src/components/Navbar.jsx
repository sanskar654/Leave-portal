import { useState, useEffect, useRef, useCallback } from 'react';
import { LogOut, Moon, Sun, Bell, CheckCheck, Clock, CheckCircle, XCircle, FileText } from 'lucide-react';

// ─── Live Clock ───────────────────────────────────────────────────────────────
const useLiveClock = () => {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return time;
};

// ─── Time ago helper ─────────────────────────────────────────────────────────
const timeAgo = (dateStr) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1)  return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)  return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

// ─── Notification type config ─────────────────────────────────────────────────
const NOTIF_CONFIG = {
  leave_submitted: { icon: FileText,    color: 'text-amber-500',   bg: 'bg-amber-500/10 border-amber-500/20' },
  leave_approved:  { icon: CheckCircle, color: 'text-emerald-500', bg: 'bg-emerald-500/10 border-emerald-500/20' },
  leave_rejected:  { icon: XCircle,     color: 'text-rose-500',    bg: 'bg-rose-500/10 border-rose-500/20' },
  leave_pending:   { icon: Clock,       color: 'text-blue-500',    bg: 'bg-blue-500/10 border-blue-500/20' },
};

// ─── Navbar ───────────────────────────────────────────────────────────────────
const Navbar = ({ darkMode, toggleDarkMode, user, logout }) => {
  const time = useLiveClock();
  const [showNotif, setShowNotif] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingNotifs, setLoadingNotifs] = useState(false);
  const dropdownRef = useRef(null);
  const isManager = user?.role === 'manager';

  const dateStr = time.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const timeStr = time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  // ── Fetch notifications ───────────────────────────────────────────────────
  const fetchNotifications = useCallback(async (silent = false) => {
    if (!silent) setLoadingNotifs(true);
    try {
      const res = await fetch('http://localhost:5000/api/notifications', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (_) {}
    if (!silent) setLoadingNotifs(false);
  }, []);

  // Poll every 30 seconds in the background
  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(() => fetchNotifications(true), 30000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowNotif(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleBellClick = async () => {
    setShowNotif(prev => !prev);
    if (!showNotif) fetchNotifications();
  };

  const markAllRead = async () => {
    try {
      await fetch('http://localhost:5000/api/notifications/read-all', {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (_) {}
  };

  const markOneRead = async (id) => {
    try {
      await fetch(`http://localhost:5000/api/notifications/${id}/read`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (_) {}
  };

  return (
    <nav
      className={`sticky top-0 z-40 backdrop-blur-xl border-b transition-all duration-300 ${
        darkMode ? 'bg-slate-900/80 border-slate-800/80' : 'bg-white/90 border-slate-200/80'
      }`}
      style={{ boxShadow: darkMode ? '0 1px 20px rgba(0,0,0,0.4)' : '0 1px 20px rgba(0,0,0,0.08)' }}
    >
      <div className="max-w-7xl mx-auto px-6 py-3.5">
        <div className="flex items-center justify-between">

          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <img src="/logo.jpg" alt="Logo" className="w-10 h-10 rounded-xl object-cover shadow-lg" />
            <div>
              <h1
                className="text-xl font-black bg-gradient-to-r from-violet-500 to-indigo-500 bg-clip-text text-transparent"
                style={{ fontFamily: 'Outfit, sans-serif', letterSpacing: '-0.03em' }}
              >
                Leave Portal
              </h1>
              <p className={`text-[10px] font-bold uppercase tracking-widest ${isManager ? 'text-emerald-500' : 'text-violet-500'}`}>
                {isManager ? 'Manager Console' : 'Employee Dashboard'}
              </p>
            </div>
          </div>

          {/* Live Date & Time */}
          <div className={`hidden lg:flex flex-col items-center gap-0.5 px-5 py-2 rounded-xl border ${
            darkMode ? 'bg-slate-800/50 border-slate-700/60 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'
          }`}>
            <span className="text-xs font-bold tracking-widest uppercase opacity-60">{dateStr}</span>
            <span className="text-sm font-mono font-bold tracking-wider">{timeStr}</span>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-3">

            {/* ─── Notification Bell ───────────────────────────────────────── */}
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={handleBellClick}
                className={`relative p-2.5 rounded-xl transition-all duration-300 hover:scale-105 ${
                  darkMode ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200 shadow-sm'
                }`}
                aria-label="Notifications"
              >
                <Bell className={`w-5 h-5 ${unreadCount > 0 ? 'animate-wiggle' : ''}`} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 bg-gradient-to-tr from-rose-500 to-pink-500 rounded-full flex items-center justify-center text-white text-[10px] font-black shadow-lg shadow-rose-500/40 animate-bounce">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {showNotif && (
                <div className={`absolute right-0 mt-2 w-80 rounded-2xl border shadow-2xl z-50 overflow-hidden ${
                  darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                }`}
                style={{ animation: 'slideDown 0.2s ease' }}>

                  {/* Dropdown header */}
                  <div className={`flex items-center justify-between px-4 py-3 border-b ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-violet-500" />
                      <h3 className={`font-bold text-sm ${darkMode ? 'text-white' : 'text-slate-800'}`}>Notifications</h3>
                      {unreadCount > 0 && (
                        <span className="text-[10px] font-black px-1.5 py-0.5 rounded-full bg-violet-500/15 text-violet-500">{unreadCount} new</span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllRead}
                        className="flex items-center gap-1 text-xs font-semibold text-violet-500 hover:text-violet-400 transition-colors"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Mark all read
                      </button>
                    )}
                  </div>

                  {/* Notification list */}
                  <div className="max-h-80 overflow-y-auto">
                    {loadingNotifs ? (
                      <div className="p-6 text-center">
                        <div className="w-6 h-6 border-2 border-violet-500 border-t-transparent rounded-full animate-spin mx-auto" />
                      </div>
                    ) : notifications.length === 0 ? (
                      <div className={`p-8 text-center ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                        <Bell className="w-10 h-10 mx-auto mb-2 opacity-30" />
                        <p className="text-sm font-semibold">All caught up! 🎉</p>
                        <p className="text-xs mt-1">No notifications yet.</p>
                      </div>
                    ) : (
                      notifications.map((n) => {
                        const cfg = NOTIF_CONFIG[n.type] || NOTIF_CONFIG.leave_pending;
                        const Icon = cfg.icon;
                        return (
                          <div
                            key={n._id}
                            onClick={() => !n.isRead && markOneRead(n._id)}
                            className={`flex items-start gap-3 p-4 border-b cursor-pointer transition-all duration-200 ${
                              darkMode ? 'border-slate-800 hover:bg-slate-800/50' : 'border-slate-50 hover:bg-slate-50'
                            } ${!n.isRead ? (darkMode ? 'bg-slate-800/30' : 'bg-violet-50/50') : ''}`}
                          >
                            <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 border ${cfg.bg}`}>
                              <Icon className={`w-4 h-4 ${cfg.color}`} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className={`text-xs font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>{n.title}</p>
                              <p className={`text-xs mt-0.5 leading-relaxed ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>{n.message}</p>
                              <p className="text-[10px] mt-1 text-violet-400 font-semibold">{timeAgo(n.createdAt)}</p>
                            </div>
                            {!n.isRead && (
                              <div className="w-2 h-2 rounded-full bg-violet-500 flex-shrink-0 mt-1.5" />
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Footer */}
                  {notifications.length > 0 && (
                    <div className={`px-4 py-2 border-t text-center ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                      <p className={`text-[10px] font-semibold ${darkMode ? 'text-slate-600' : 'text-slate-400'}`}>
                        Showing last {notifications.length} notifications · auto-refresh 30s
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Dark Mode Toggle */}
            <button
              onClick={toggleDarkMode}
              className={`p-2.5 rounded-xl transition-all duration-300 hover:scale-105 ${
                darkMode
                  ? 'bg-slate-800 text-yellow-400 hover:bg-slate-700'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200 shadow-sm'
              }`}
            >
              {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {/* User Info */}
            <div className={`hidden md:flex items-center gap-3 px-4 py-2 rounded-xl border ${
              darkMode ? 'bg-slate-800/40 border-slate-700' : 'bg-white border-slate-200 shadow-sm'
            }`}>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white font-black text-sm shadow-md ${
                isManager
                  ? 'bg-gradient-to-tr from-emerald-500 to-teal-500 shadow-emerald-500/30'
                  : 'bg-gradient-to-tr from-violet-500 to-indigo-500 shadow-violet-500/30'
              }`}>
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="text-left">
                <p className={`text-sm font-bold ${darkMode ? 'text-white' : 'text-slate-800'}`}>{user.name}</p>
                <p className={`text-[10px] font-bold uppercase tracking-widest ${isManager ? 'text-emerald-500' : 'text-violet-500'}`}>
                  {isManager ? 'Manager' : 'Employee'}
                </p>
              </div>
            </div>

            {/* Logout */}
            <button
              onClick={logout}
              className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white rounded-xl font-bold transition-all duration-300 shadow-md shadow-rose-500/25 hover:-translate-y-0.5 text-sm"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </div>

      {/* Slide-down animation keyframe */}
      <style>{`
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes wiggle {
          0%, 100% { transform: rotate(0deg); }
          25% { transform: rotate(-10deg); }
          75% { transform: rotate(10deg); }
        }
        .animate-wiggle { animation: wiggle 0.5s ease-in-out; }
      `}</style>
    </nav>
  );
};

export default Navbar;
