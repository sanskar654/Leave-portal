import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  Briefcase, 
  Coffee, 
  HeartPulse, 
  Baby, 
  UserCheck,
  AlertCircle,
  ChevronLeft, 
  ChevronRight,
  TrendingUp
} from 'lucide-react';
import InteractiveCard from '../components/InteractiveCard';
import FlowingBackground from '../components/FlowingBackground';
import Navbar from '../components/Navbar';
import { toast } from 'react-hot-toast';

// Standard entitlements (fallback if leaveEntitlement not in API response)
const ENTITLEMENT_DEFAULTS = {
  earnedLeave: 15,
  casualLeave: 8,
  sickLeave: 8,
  maternityLeave: 182,
  paternityLeave: 7,
  unpaidLeave: 0
};

// SVG Ring Component for visual leave utilization
const RingProgress = ({ pct, color, size = 80, stroke = 8 }) => {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(pct, 100) / 100) * circ;
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(148,163,184,0.15)" strokeWidth={stroke} />
      <circle
        cx={size/2} cy={size/2} r={r} fill="none"
        stroke={color} strokeWidth={stroke}
        strokeDasharray={circ} strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 0.8s ease' }}
      />
    </svg>
  );
};

const LeaveBalances = ({ darkMode, toggleDarkMode, user, logout }) => {
  const [employeeData, setEmployeeData] = useState(null);
  const [leaves, setLeaves] = useState([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const location = useLocation();

  const fetchData = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/leave?limit=100', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        setLeaves(data.leaves || []);
        if (data.user) setEmployeeData(data.user);
      } else {
        toast.error('Failed to fetch leave data');
      }
    } catch (err) {
      toast.error('Error fetching leave data');
    }
  };

  useEffect(() => { fetchData(); }, []);

  // ── Month navigation data ──────────────────────────────────────────────────
  const year  = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const weekendsCount = (() => {
    let count = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      const day = new Date(year, month, d).getDay();
      if (day === 0 || day === 6) count++;
    }
    return count;
  })();

  const leavesTakenDays = (() => {
    const unique = new Set();
    leaves.forEach(leave => {
      if (leave.status === 'Approved' && leave.startDate && leave.endDate) {
        let cur = new Date(leave.startDate);
        const end = new Date(leave.endDate);
        while (cur <= end) {
          if (cur.getFullYear() === year && cur.getMonth() === month && cur.getDay() !== 0 && cur.getDay() !== 6) {
            unique.add(cur.toDateString());
          }
          cur.setDate(cur.getDate() + 1);
        }
      }
    });
    return unique.size;
  })();

  const workingDays = Math.max(0, daysInMonth - leavesTakenDays - weekendsCount);
  const attendancePct = daysInMonth - weekendsCount > 0
    ? Math.round((workingDays / (daysInMonth - weekendsCount)) * 100)
    : 100;

  // ── Leave entitlement + taken per type (dynamic calculations) ──────────────
  const entitlement = {
    ...ENTITLEMENT_DEFAULTS,
    ...(employeeData?.leaveEntitlement || {})
  };

  const { takenMap, remainingMap } = (() => {
    const t = { earnedLeave: 0, casualLeave: 0, sickLeave: 0, maternityLeave: 0, paternityLeave: 0, unpaidLeave: 0 };
    const ent = entitlement;

    // Sort approved leaves chronologically to allocate in order of occurrence
    const approvedLeaves = [...leaves]
      .filter(l => l.status === 'Approved')
      .sort((a, b) => new Date(a.startDate) - new Date(b.startDate));

    approvedLeaves.forEach(leave => {
      let days = leave.durationDays || 1;
      let field = null;
      switch (leave.leaveType) {
        case 'Earned Leave': field = 'earnedLeave'; break;
        case 'Casual Leave': field = 'casualLeave'; break;
        case 'Sick Leave': field = 'sickLeave'; break;
        case 'Maternity Leave': field = 'maternityLeave'; break;
        case 'Paternity Leave': field = 'paternityLeave'; break;
        default: field = 'unpaidLeave'; break;
      }

      if (field === 'unpaidLeave') {
        t.unpaidLeave += days;
      } else {
        const cap = ent[field] ?? 0;
        const currentTaken = t[field];
        const available = Math.max(0, cap - currentTaken);

        if (available >= days) {
          t[field] += days;
        } else {
          t[field] += available;
          const excess = days - available;
          if (field !== 'earnedLeave') {
            const elCap = ent.earnedLeave ?? 0;
            const elAlready = t.earnedLeave;
            const elAvailable = Math.max(0, elCap - elAlready);
            if (elAvailable >= excess) {
              t.earnedLeave += excess;
            } else {
              t.earnedLeave += elAvailable;
              t.unpaidLeave += (excess - elAvailable);
            }
          } else {
            t.unpaidLeave += excess;
          }
        }
      }
    });

    const r = {};
    Object.keys(ent).forEach(key => {
      if (key === 'unpaidLeave') {
        r[key] = t[key];
      } else {
        r[key] = Math.max(0, ent[key] - t[key]);
      }
    });

    return { takenMap: t, remainingMap: r };
  })();

  const getTakenForType = (key) => takenMap[key] || 0;

  const leaveTypes = [
    {
      key: 'earnedLeave', label: 'Earned Leave', shortLabel: 'EL',
      description: 'Statutory privilege leave per Factories Act',
      icon: Briefcase, gradient: 'from-violet-500 to-indigo-600',
      ringColor: '#8b5cf6', bg: 'bg-violet-50 dark:bg-violet-950/20',
      border: 'border-violet-200 dark:border-violet-800/40',
    },
    {
      key: 'casualLeave', label: 'Casual Leave', shortLabel: 'CL',
      description: 'For personal & unforeseen needs',
      icon: Coffee, gradient: 'from-blue-500 to-cyan-500',
      ringColor: '#3b82f6', bg: 'bg-blue-50 dark:bg-blue-950/20',
      border: 'border-blue-200 dark:border-blue-800/40',
    },
    {
      key: 'sickLeave', label: 'Sick Leave', shortLabel: 'SL',
      description: 'Medical leave for illness & recovery',
      icon: HeartPulse, gradient: 'from-emerald-500 to-teal-500',
      ringColor: '#10b981', bg: 'bg-emerald-50 dark:bg-emerald-950/20',
      border: 'border-emerald-200 dark:border-emerald-800/40',
    },
    {
      key: 'maternityLeave', label: 'Maternity Leave', shortLabel: 'ML',
      description: '26 weeks — Maternity Benefit Act 2017',
      icon: Baby, gradient: 'from-pink-500 to-rose-500',
      ringColor: '#ec4899', bg: 'bg-pink-50 dark:bg-pink-950/20',
      border: 'border-pink-200 dark:border-pink-800/40',
    },
    {
      key: 'paternityLeave', label: 'Paternity Leave', shortLabel: 'PL',
      description: 'Bonding leave for new fathers',
      icon: UserCheck, gradient: 'from-orange-500 to-amber-500',
      ringColor: '#f59e0b', bg: 'bg-orange-50 dark:bg-orange-950/20',
      border: 'border-orange-200 dark:border-orange-800/40',
    },
    {
      key: 'unpaidLeave', label: 'Unpaid Leave', shortLabel: 'UL',
      description: 'Leave without pay, when balance is exhausted',
      icon: AlertCircle, gradient: 'from-slate-500 to-slate-700',
      ringColor: '#64748b', bg: 'bg-slate-50 dark:bg-slate-900/30',
      border: 'border-slate-200 dark:border-slate-700/40',
    },
  ];

  // ── Stacked annual utilization data ───────────────────────────────────────
  const totalEnt = (entitlement.earnedLeave || 0) + (entitlement.casualLeave || 0) +
                   (entitlement.sickLeave || 0) + (entitlement.paternityLeave || 0);
  const totalTaken = leaveTypes
    .filter(t => t.key !== 'unpaidLeave' && t.key !== 'maternityLeave')
    .reduce((sum, t) => sum + getTakenForType(t.key), 0);
  const utilizationPct = totalEnt > 0 ? Math.min(100, Math.round((totalTaken / totalEnt) * 100)) : 0;

  const formatMonthYear = (d) => d.toLocaleString('default', { month: 'long', year: 'numeric' });

  return (
    <div className={`min-h-screen transition-colors duration-300 ${darkMode ? 'bg-slate-950/60' : 'bg-slate-50/60'}`}>
      <FlowingBackground />
      
      <Navbar darkMode={darkMode} toggleDarkMode={toggleDarkMode} user={user} logout={logout} pendingCount={0} />

      {/* Tab Navigation */}
      <div className="max-w-7xl mx-auto px-6 pt-4">
        <div className="flex gap-4 border-b border-slate-200 dark:border-slate-800">
          <Link to="/" className={`pb-3 px-4 font-semibold transition-colors border-b-2 ${
            location.pathname === '/' 
              ? 'border-violet-500 text-violet-600 dark:text-violet-400' 
              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
          }`}>Dashboard</Link>
          <Link to="/leave-balances" className={`pb-3 px-4 font-semibold transition-colors border-b-2 ${
            location.pathname === '/leave-balances' 
              ? 'border-violet-500 text-violet-600 dark:text-violet-400' 
              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
          }`}>Leave Balances</Link>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-6 py-8">

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>Leave Entitlements</h2>
            <p className={`text-sm ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              {employeeData?.employeeCode && <span className="font-semibold text-violet-500 mr-2">{employeeData.employeeCode}</span>}
              Annual leave allocation, usage, and balances.
            </p>
          </div>
          <div className={`flex items-center gap-2 px-4 py-2 rounded-xl ${darkMode ? 'bg-slate-800 text-slate-300' : 'bg-white text-slate-600'} shadow-sm border ${darkMode ? 'border-slate-700' : 'border-slate-200'}`}>
            <TrendingUp className="w-4 h-4 text-violet-500" />
            <span className="text-sm font-semibold">Annual Utilization: <span className="text-violet-500">{utilizationPct}%</span></span>
          </div>
        </div>

        {/* ═══ LEAVE ENTITLEMENT CARDS with ring progress ═══════════════════ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">
          {leaveTypes.map((lt) => {
            const ent   = entitlement[lt.key] ?? ENTITLEMENT_DEFAULTS[lt.key] ?? 0;
            const rem   = remainingMap[lt.key] ?? 0;
            const taken = takenMap[lt.key]     || 0;
            const pct   = ent > 0 ? Math.round((taken / ent) * 100) : 0;
            const isUnlimited = lt.key === 'unpaidLeave';
            const Icon = lt.icon;

            return (
              <InteractiveCard key={lt.key} className={`p-5 border ${lt.border} ${lt.bg}`}>
                <div className="flex items-start justify-between gap-4">
                  {/* Left: label + stats */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-3">
                      <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${lt.gradient} flex items-center justify-center text-white shadow-md flex-shrink-0`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <p className={`text-xs font-bold uppercase tracking-wider ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>{lt.label}</p>
                        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full`} style={{ backgroundColor: `${lt.ringColor}20`, color: lt.ringColor }}>{lt.shortLabel}</span>
                      </div>
                    </div>

                    {isUnlimited ? (
                      <div>
                        <p className={`text-3xl font-extrabold ${darkMode ? 'text-white' : 'text-slate-900'}`}>{taken}</p>
                        <p className={`text-xs mt-1 ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>days taken · no limit</p>
                      </div>
                    ) : (
                      <div>
                        <div className="flex items-end gap-2 mb-2">
                          <p className={`text-3xl font-extrabold ${darkMode ? 'text-white' : 'text-slate-900'}`}>{rem}</p>
                          <p className={`text-sm font-semibold mb-1 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>/ {ent} days</p>
                        </div>
                        <p className={`text-xs mb-3 ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>{lt.description}</p>
                        {/* Progress bar */}
                        <div className={`h-2 rounded-full ${darkMode ? 'bg-slate-700' : 'bg-slate-200'} overflow-hidden`}>
                          <div 
                            className={`h-2 rounded-full bg-gradient-to-r ${lt.gradient} transition-all duration-700`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="flex justify-between mt-1.5">
                          <span className={`text-[10px] font-semibold ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>{taken} taken</span>
                          <span className={`text-[10px] font-semibold ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>{pct}% used</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right: ring */}
                  {!isUnlimited && (
                    <div className="relative flex-shrink-0 flex items-center justify-center">
                      <RingProgress pct={pct} color={lt.ringColor} size={76} stroke={7} />
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className={`text-sm font-extrabold ${darkMode ? 'text-white' : 'text-slate-900'}`}>{pct}%</span>
                      </div>
                    </div>
                  )}
                </div>
              </InteractiveCard>
            );
          })}
        </div>

        {/* ═══ ANNUAL UTILIZATION STACKED BAR (replaces the boring banner) ══ */}
        <InteractiveCard className="p-6 mb-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <div>
              <h3 className={`text-base font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>Annual Leave Utilization</h3>
              <p className={`text-xs mt-0.5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                How your leave days are distributed across types this year
              </p>
            </div>
            <div className={`text-right`}>
              <p className={`text-2xl font-extrabold ${darkMode ? 'text-white' : 'text-slate-900'}`}>{totalTaken} <span className={`text-sm font-semibold ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>/ {totalEnt} days</span></p>
              <p className={`text-xs ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>Total taken (excl. maternity)</p>
            </div>
          </div>

          {/* Stacked progress bar */}
          <div className={`h-5 rounded-full overflow-hidden flex ${darkMode ? 'bg-slate-700' : 'bg-slate-200'} mb-4`}>
            {leaveTypes.filter(t => t.key !== 'unpaidLeave' && t.key !== 'maternityLeave').map((lt) => {
              const taken = getTakenForType(lt.key);
              const segPct = totalEnt > 0 ? (taken / totalEnt) * 100 : 0;
              if (segPct === 0) return null;
              return (
                <div
                  key={lt.key}
                  title={`${lt.label}: ${taken} days`}
                  className={`h-full bg-gradient-to-r ${lt.gradient} transition-all duration-700 first:rounded-l-full last:rounded-r-full`}
                  style={{ width: `${segPct}%` }}
                />
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap gap-4">
            {leaveTypes.filter(t => t.key !== 'unpaidLeave' && t.key !== 'maternityLeave').map((lt) => {
              const taken = getTakenForType(lt.key);
              const ent   = entitlement[lt.key] ?? ENTITLEMENT_DEFAULTS[lt.key] ?? 0;
              return (
                <div key={lt.key} className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full bg-gradient-to-br ${lt.gradient} flex-shrink-0`} />
                  <span className={`text-xs font-semibold ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>{lt.shortLabel}</span>
                  <span className={`text-xs ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>{taken}/{ent}d</span>
                </div>
              );
            })}
          </div>
        </InteractiveCard>

        {/* ═══ MONTHLY OVERVIEW — redesigned ═══════════════════════════════ */}
        <InteractiveCard className="p-6 mb-8">
          {/* Month nav */}
          <div className="flex items-center justify-between mb-6">
            <button onClick={() => setCurrentDate(new Date(year, month - 1, 1))} className={`p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors`}>
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h3 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>{formatMonthYear(currentDate)}</h3>
            <button onClick={() => setCurrentDate(new Date(year, month + 1, 1))} className={`p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors`}>
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* 4 metric tiles */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {[
              {
                label: 'Total Days',
                value: daysInMonth,
                sub: 'in this month',
                color: 'from-slate-500 to-slate-600',
                bg: darkMode ? 'bg-slate-800/60' : 'bg-slate-100',
              },
              {
                label: 'Weekends Off',
                value: weekendsCount,
                sub: 'weekly offs',
                color: 'from-blue-500 to-indigo-500',
                bg: darkMode ? 'bg-blue-950/20' : 'bg-blue-50',
              },
              {
                label: 'Leaves Taken',
                value: leavesTakenDays,
                sub: 'approved leaves',
                color: 'from-rose-500 to-pink-500',
                bg: darkMode ? 'bg-rose-950/20' : 'bg-rose-50',
              },
              {
                label: 'Working Days',
                value: workingDays,
                sub: `${attendancePct}% attendance`,
                color: 'from-violet-500 to-indigo-500',
                bg: darkMode ? 'bg-violet-950/20' : 'bg-violet-50',
              },
            ].map(tile => (
              <div key={tile.label} className={`${tile.bg} rounded-2xl p-4 text-center border ${darkMode ? 'border-slate-700/50' : 'border-slate-200'}`}>
                <p className={`text-[10px] font-bold uppercase tracking-widest mb-1 bg-gradient-to-r ${tile.color} bg-clip-text text-transparent`}>{tile.label}</p>
                <p className={`text-4xl font-extrabold ${darkMode ? 'text-white' : 'text-slate-900'}`}>{tile.value}</p>
                <p className={`text-[11px] mt-1 ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>{tile.sub}</p>
              </div>
            ))}
          </div>

          {/* Attendance progress bar */}
          <div className={`rounded-2xl p-4 border ${darkMode ? 'bg-emerald-950/20 border-emerald-900/30' : 'bg-emerald-50 border-emerald-200'}`}>
            <div className="flex items-center justify-between mb-2">
              <p className={`text-sm font-bold ${darkMode ? 'text-emerald-300' : 'text-emerald-700'}`}>Monthly Attendance Rate</p>
              <p className={`text-sm font-black ${darkMode ? 'text-white' : 'text-slate-900'}`}>{attendancePct}%</p>
            </div>
            <div className={`h-3 rounded-full ${darkMode ? 'bg-slate-700' : 'bg-emerald-200'} overflow-hidden`}>
              <div 
                className="h-3 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-700"
                style={{ width: `${attendancePct}%` }}
              />
            </div>
            <p className={`text-xs mt-2 ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>
              {workingDays} working days · {leavesTakenDays} leaves · {weekendsCount} weekly offs
            </p>
          </div>
        </InteractiveCard>

      </main>
    </div>
  );
};

export default LeaveBalances;