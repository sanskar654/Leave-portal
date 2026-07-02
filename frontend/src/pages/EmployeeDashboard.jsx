import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { 
  Plus, Edit, Trash2, Clock, CheckCircle, XCircle, 
  Calendar as CalendarIcon, 
  LayoutDashboard, Phone, UserCheck, MessageSquare, Download, Coins
} from 'lucide-react'
import { 
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, Cell 
} from 'recharts'
import { toast } from 'react-hot-toast'
import Navbar from '../components/Navbar'
import InteractiveCard from '../components/InteractiveCard'
import FlowingBackground from '../components/FlowingBackground'

// Helper function to calculate leave days excluding weekends
const calculateLeaveDays = (startDate, endDate) => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  let count = 0;
  
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const dayOfWeek = new Date(d).getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) { // 0 = Sunday, 6 = Saturday
      count++;
    }
  }
  
  return count;
};

const EmployeeDashboard = ({ darkMode, toggleDarkMode, user, logout }) => {
  const [leaves, setLeaves] = useState([])
  const [chartTab, setChartTab] = useState('trend')
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [formData, setFormData] = useState({ 
    leaveType: 'Earned Leave', 
    startDate: '', 
    endDate: '', 
    reason: '',
    contactPhone: '',
    handoverPartner: ''
  })
  const [employeeData, setEmployeeData] = useState(null)
  const location = useLocation();

  useEffect(() => {
    fetchLeaves()
  }, [])

  const fetchLeaves = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/leave?limit=100', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      })
      if (res.ok) {
        const data = await res.json()
        setLeaves(data.leaves)
        if (data.user) {
          setEmployeeData(data.user)
        }
      } else {
        toast.error('Failed to fetch leaves')
      }
    } catch (err) {
      toast.error('Error fetching leaves')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // Check if start date is after end date
    if (new Date(formData.startDate) > new Date(formData.endDate)) {
      toast.error('Start date cannot be after end date')
      return
    }

    try {
      const config = {
        method: editingId ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(formData)
      }

      const url = editingId ? `http://localhost:5000/api/leave/${editingId}` : 'http://localhost:5000/api/leave'
      const res = await fetch(url, config)

      if (res.ok) {
        toast.success(editingId ? 'Leave request updated!' : 'New leave requested successfully!')
        fetchLeaves()
        setShowModal(false)
        setEditingId(null)
        setFormData({ 
          leaveType: 'Earned Leave', 
          startDate: '', 
          endDate: '', 
          reason: '',
          contactPhone: '',
          handoverPartner: ''
        })
      } else {
        const data = await res.json()
        toast.error(data.msg || 'Failed to save leave')
      }
    } catch (err) {
      toast.error('Error saving leave')
    }
  }

  const handleEdit = (leave) => {
    setEditingId(leave._id)
    setFormData({
      leaveType: leave.leaveType,
      startDate: new Date(leave.startDate).toISOString().split('T')[0],
      endDate: new Date(leave.endDate).toISOString().split('T')[0],
      reason: leave.reason,
      contactPhone: leave.contactPhone || '',
      handoverPartner: leave.handoverPartner || ''
    })
    setShowModal(true)
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this leave request?')) return
    try {
      const res = await fetch(`http://localhost:5000/api/leave/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      })
      if (res.ok) {
        toast.success('Leave request cancelled')
        fetchLeaves()
      } else {
        toast.error('Failed to delete leave')
      }
    } catch (err) {
      toast.error('Error deleting leave')
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'Approved':
        return 'text-emerald-700 dark:text-emerald-400 bg-emerald-100/60 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
      case 'Rejected':
        return 'text-rose-700 dark:text-rose-400 bg-rose-100/60 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800'
      default:
        return 'text-amber-700 dark:text-amber-400 bg-amber-100/60 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800'
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Approved':
        return <CheckCircle className="w-4 h-4 text-emerald-500" />
      case 'Rejected':
        return <XCircle className="w-4 h-4 text-rose-500" />
      default:
        return <Clock className="w-4 h-4 text-amber-500 animate-pulse" />
    }
  }

  // Stats Calculations
  const pendingCount = leaves.filter(l => l.status === 'Pending').length
  const approvedCount = leaves.filter(l => l.status === 'Approved').length
  const totalApprovedDays = leaves
    .filter(l => l.status === 'Approved')
    .reduce((acc, curr) => acc + (curr.durationDays || 1), 0)

  const rejectedCount = leaves.filter(l => l.status === 'Rejected').length

  const stats = [
    { 
      title: 'Pending Approvals', 
      value: pendingCount, 
      desc: 'Awaiting manager response',
      icon: Clock, 
      color: 'from-amber-500 to-orange-500',
      shadow: 'shadow-amber-500/20'
    },
    { 
      title: 'Approved Requests', 
      value: approvedCount, 
      desc: 'Ready for time-off',
      icon: CheckCircle, 
      color: 'from-emerald-500 to-teal-500',
      shadow: 'shadow-emerald-500/20'
    },
    { 
      title: 'Total Active Days', 
      value: `${totalApprovedDays} Days`, 
      desc: 'Leave taken this year',
      icon: CalendarIcon, 
      color: 'from-purple-500 to-indigo-500',
      shadow: 'shadow-purple-500/20'
    },
    {
      title: 'Rejected',
      value: rejectedCount,
      desc: 'Not approved by manager',
      icon: XCircle,
      color: 'from-rose-500 to-pink-500',
      shadow: 'shadow-rose-500/20'
    }
  ]

  // Leave Type Chart Data
  const typeCounts = leaves.reduce((acc, curr) => {
    if (curr.status === 'Approved') {
      acc[curr.leaveType] = (acc[curr.leaveType] || 0) + (curr.durationDays || 1)
    }
    return acc
  }, {})

  const chartData = Object.keys(typeCounts).map(type => ({
    name: type,
    days: typeCounts[type]
  }))

  // Monthly Leave Trend Data (Approved Leave Days per month in current year)
  const getMonthlyTrendData = () => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentYear = new Date().getFullYear();
    const monthlyData = months.map(month => ({
      name: month,
      days: 0
    }));

    if (Array.isArray(leaves)) {
      leaves.forEach(leave => {
        if (leave.status === 'Approved' && leave.startDate && leave.endDate) {
          let current = new Date(leave.startDate);
          const end = new Date(leave.endDate);
          while (current <= end) {
            if (current.getFullYear() === currentYear) {
              const m = current.getMonth();
              if (m >= 0 && m < 12) {
                // Exclude weekends (Saturday & Sunday) to represent working days leave
                if (current.getDay() !== 0 && current.getDay() !== 6) {
                  monthlyData[m].days += 1;
                }
              }
            }
            current.setDate(current.getDate() + 1);
          }
        }
      });
    }

    return monthlyData;
  };

  const monthlyTrendData = getMonthlyTrendData();

  const colors = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#3b82f6']

  const calculatedDays = formData.startDate && formData.endDate 
    ? calculateLeaveDays(formData.startDate, formData.endDate)
    : 0

  const downloadReport = () => {
    if (leaves.length === 0) {
      toast.error('No leave requests to download!')
      return
    }

    // CSV Header
    let csvContent = 'Leave Type,Start Date,End Date,Duration (Days),Status,Reason,Contact Phone,Handover Partner,Manager Comments\n'

    // Add each leave to CSV
    leaves.forEach((leave) => {
      csvContent += `"${leave.leaveType}","${new Date(leave.startDate).toLocaleDateString()}","${new Date(leave.endDate).toLocaleDateString()}","${leave.durationDays || 1}","${leave.status}","${leave.reason}","${leave.contactPhone || ''}","${leave.handoverPartner || ''}","${leave.comments || ''}"\n`
    })

    // Create a Blob
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)

    // Create a temporary link element
    const link = document.createElement('a')
    link.setAttribute('href', url)
    link.setAttribute('download', `leave-report-${user.name.toLowerCase().replace(/\s+/g, '-')}-${new Date().toISOString().split('T')[0]}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)

    toast.success('Report downloaded successfully!')
  }

  return (
    <div className={`min-h-screen transition-colors duration-300 ${darkMode ? 'bg-slate-950/60' : 'bg-slate-50/60'}`}>
      <FlowingBackground />
      
      {/* Shared Navbar */}
      <Navbar
        darkMode={darkMode}
        toggleDarkMode={toggleDarkMode}
        user={user}
        logout={logout}
        pendingCount={pendingCount}
      />

      {/* Tab Navigation */}
      <div className="max-w-7xl mx-auto px-6 pt-4">
        <div className="flex gap-4 border-b border-slate-200 dark:border-slate-800">
          <Link
            to="/"
            className={`pb-3 px-4 font-semibold transition-colors border-b-2 ${location.pathname === '/' 
              ? 'border-violet-500 text-violet-600 dark:text-violet-400' 
              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
          >
            Dashboard
          </Link>
          <Link
            to="/leave-balances"
            className={`pb-3 px-4 font-semibold transition-colors border-b-2 ${location.pathname === '/leave-balances' 
              ? 'border-violet-500 text-violet-600 dark:text-violet-400' 
              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
          >
            Leave Balances
          </Link>
        </div>
      </div>

      {/* Main Portal Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        
        {/* Dashboard Title & Trigger */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>Welcome, {user.name} 👋</h2>
            <p className={`text-sm ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              {employeeData?.employeeCode && <span className="font-semibold text-violet-500 mr-2">{employeeData.employeeCode}</span>}
              Manage, request, and track your leave schedule easily.
            </p>
          </div>
          <button
            onClick={() => {
              setEditingId(null)
              setFormData({ leaveType: 'Earned Leave', startDate: '', endDate: '', reason: '', contactPhone: '', handoverPartner: '' })
              setShowModal(true)
            }}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white rounded-2xl font-semibold transition-all duration-300 shadow-lg shadow-violet-600/35 hover:-translate-y-0.5"
          >
            <Plus className="w-5 h-5" />
            New Request
          </button>
        </div>

        {/* Overview Stats Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {stats.map((stat) => {
            const Icon = stat.icon
            return (
              <InteractiveCard
                key={stat.title}
                className="p-6"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className={`text-xs font-semibold ${darkMode ? 'text-slate-400' : 'text-slate-500'} uppercase tracking-wider mb-1`}>{stat.title}</p>
                    <p className={`text-3xl font-extrabold ${darkMode ? 'text-white' : 'text-slate-900'}`}>{stat.value}</p>
                    <p className={`text-xs ${darkMode ? 'text-slate-500' : 'text-slate-400'} mt-1`}>{stat.desc}</p>
                  </div>
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-tr ${stat.color} flex items-center justify-center text-white shadow-lg ${stat.shadow}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                </div>
              </InteractiveCard>
            )
          })}
        </div>



        {/* Activity Timeline */}
        {leaves.length > 0 && (
          <InteractiveCard className="p-6 mb-8">
            <h3 className={`text-base font-bold mb-4 ${darkMode ? 'text-white' : 'text-slate-900'}`} flex items-center gap-2>
              <CalendarIcon className="w-5 h-5 text-violet-500" />
              Recent Activity
            </h3>
            <div className="relative pl-6">
              {/* Vertical line */}
              <div className="absolute left-2 top-1 bottom-1 w-0.5 bg-gradient-to-b from-violet-500 via-indigo-500 to-transparent rounded-full" />
              
              {leaves.slice(0, 5).map((leave, idx) => {
                const color = leave.status === 'Approved' ? '#10b981' : leave.status === 'Rejected' ? '#ef4444' : '#f59e0b'
                return (
                  <div key={leave._id} className="flex items-start gap-4 mb-4 last:mb-0">
                    <div
                      className="absolute left-0.5 w-4 h-4 rounded-full border-2 border-slate-900 flex-shrink-0 mt-1"
                      style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}80` }}
                    />
                    <div className="ml-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-sm font-bold ${darkMode ? 'text-white' : 'text-slate-800'}`}>{leave.leaveType}</span>
                        <span
                          className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full"
                          style={{ backgroundColor: `${color}20`, color }}
                        >
                          {leave.status}
                        </span>
                      </div>
                      <p className={`text-xs mt-0.5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                        {new Date(leave.startDate).toLocaleDateString()} — {new Date(leave.endDate).toLocaleDateString()} · {leave.durationDays || 1} day{(leave.durationDays || 1) > 1 ? 's' : ''}
                      </p>
                      {leave.comments && (
                        <p className="text-xs text-violet-400 italic mt-0.5">💬 "{leave.comments}"</p>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </InteractiveCard>
        )}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <InteractiveCard className="lg:col-span-2 p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
                <div>
                  <h3 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-slate-800'}`}>
                    {chartTab === 'trend' ? 'Monthly Leave Trend' : 'Leave Types Distribution'}
                  </h3>
                  <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                    {chartTab === 'trend' 
                      ? `Approved working days leave taken in ${new Date().getFullYear()}` 
                      : 'Approved leave days split by leave type'}
                  </p>
                </div>
                <div className="flex bg-slate-100 dark:bg-slate-900 p-1 rounded-xl">
                  <button
                    onClick={() => setChartTab('trend')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      chartTab === 'trend'
                        ? 'bg-white dark:bg-slate-800 text-violet-600 dark:text-violet-400 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    Monthly Trend
                  </button>
                  <button
                    onClick={() => setChartTab('types')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      chartTab === 'types'
                        ? 'bg-white dark:bg-slate-800 text-violet-600 dark:text-violet-400 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    Leave Types
                  </button>
                </div>
              </div>

              <div className="h-64">
                {chartTab === 'trend' ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={monthlyTrendData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorDays" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'} vertical={false} />
                      <XAxis dataKey="name" stroke={darkMode ? '#94a3b8' : '#64748b'} fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis stroke={darkMode ? '#94a3b8' : '#64748b'} fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: darkMode ? '#1e293b' : '#ffffff', 
                          borderColor: darkMode ? '#334155' : '#e2e8f0',
                          color: darkMode ? '#f8fafc' : '#0f172a',
                          borderRadius: '12px',
                          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                        }} 
                      />
                      <Area type="monotone" dataKey="days" stroke="#8b5cf6" strokeWidth={3} fillOpacity={1} fill="url(#colorDays)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'} vertical={false} />
                        <XAxis dataKey="name" stroke={darkMode ? '#94a3b8' : '#64748b'} fontSize={11} tickLine={false} axisLine={false} />
                        <YAxis stroke={darkMode ? '#94a3b8' : '#64748b'} fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: darkMode ? '#1e293b' : '#ffffff', 
                            borderColor: darkMode ? '#334155' : '#e2e8f0',
                            color: darkMode ? '#f8fafc' : '#0f172a',
                            borderRadius: '12px',
                            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                          }} 
                        />
                        <Bar dataKey="days" radius={[8, 8, 0, 0]}>
                          {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400 dark:text-slate-500">
                      <CalendarIcon className="w-12 h-12 mb-2 text-slate-300 dark:text-slate-700" />
                      <p className="text-sm font-semibold">No approved leaves yet</p>
                      <p className="text-xs">Once a request is approved, distribution will appear here.</p>
                    </div>
                  )
                )}
              </div>
            </div>
          </InteractiveCard>

          <InteractiveCard className="p-6 flex flex-col justify-between">
            <div>
              <h3 className={`text-lg font-bold mb-1 ${darkMode ? 'text-white' : 'text-slate-800'}`}>Leave Health</h3>
              <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'} mb-5`}>Your activity metrics at a glance.</p>
            </div>
            <div className="space-y-3">
              {(() => {
                const now = new Date();
                const startOfYear = new Date(now.getFullYear(), 0, 1);
                const endOfYear = new Date(now.getFullYear(), 11, 31);
                const yearProgress = Math.round(((now - startOfYear) / (endOfYear - startOfYear)) * 100);

                // Next upcoming approved leave
                const upcomingLeave = leaves
                  .filter(l => l.status === 'Approved' && new Date(l.startDate) > now)
                  .sort((a, b) => new Date(a.startDate) - new Date(b.startDate))[0];
                const daysUntilLeave = upcomingLeave
                  ? Math.ceil((new Date(upcomingLeave.startDate) - now) / (1000 * 60 * 60 * 24))
                  : null;

                // Monthly attendance rate
                const currentYear = now.getFullYear();
                const currentMonth = now.getMonth();
                const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
                let sundaysThisMonth = 0;
                for (let d = 1; d <= daysInMonth; d++) {
                  if (new Date(currentYear, currentMonth, d).getDay() === 0) sundaysThisMonth++;
                }
                const workingDaysTotal = daysInMonth - sundaysThisMonth;
                const daysPassedSoFar = now.getDate();
                let workingDaysPassed = 0;
                for (let d = 1; d <= Math.min(daysPassedSoFar, daysInMonth); d++) {
                  if (new Date(currentYear, currentMonth, d).getDay() !== 0) workingDaysPassed++;
                }
                const leaveDaysThisMonth = leaves.filter(l => {
                  if (l.status !== 'Approved') return false;
                  const s = new Date(l.startDate); const e = new Date(l.endDate);
                  return (s.getFullYear() === currentYear && s.getMonth() === currentMonth) ||
                         (e.getFullYear() === currentYear && e.getMonth() === currentMonth);
                }).reduce((sum, l) => sum + (l.durationDays || 0), 0);
                const attendanceRate = workingDaysPassed > 0
                  ? Math.max(0, Math.round(((workingDaysPassed - leaveDaysThisMonth) / workingDaysPassed) * 100))
                  : 100;

                return (
                  <>
                    {/* Next Leave */}
                    <div className={`p-3.5 rounded-2xl border ${darkMode ? 'bg-indigo-950/30 border-indigo-900/20' : 'bg-indigo-50 border-indigo-100'}`}>
                      <p className={`text-xs font-semibold mb-1 ${darkMode ? 'text-indigo-300' : 'text-indigo-600'}`}>Next Approved Leave</p>
                      {upcomingLeave ? (
                        <div className="flex items-center justify-between">
                          <span className={`text-sm font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>{upcomingLeave.leaveType}</span>
                          <span className={`text-sm font-black ${darkMode ? 'text-indigo-300' : 'text-indigo-700'}`}>in {daysUntilLeave}d</span>
                        </div>
                      ) : (
                        <span className={`text-sm font-semibold ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>No upcoming leaves</span>
                      )}
                    </div>

                    {/* Attendance Rate */}
                    <div className={`p-3.5 rounded-2xl border ${darkMode ? 'bg-emerald-950/30 border-emerald-900/20' : 'bg-emerald-50 border-emerald-100'}`}>
                      <div className="flex items-center justify-between mb-2">
                        <p className={`text-xs font-semibold ${darkMode ? 'text-emerald-300' : 'text-emerald-700'}`}>Monthly Attendance</p>
                        <span className={`text-sm font-black ${darkMode ? 'text-white' : 'text-slate-900'}`}>{attendanceRate}%</span>
                      </div>
                      <div className={`h-1.5 rounded-full ${darkMode ? 'bg-slate-700' : 'bg-emerald-200'}`}>
                        <div className="h-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-700" style={{ width: `${attendanceRate}%` }} />
                      </div>
                    </div>

                    {/* Year Progress */}
                    <div className={`p-3.5 rounded-2xl border ${darkMode ? 'bg-violet-950/30 border-violet-900/20' : 'bg-violet-50 border-violet-100'}`}>
                      <div className="flex items-center justify-between mb-2">
                        <p className={`text-xs font-semibold ${darkMode ? 'text-violet-300' : 'text-violet-700'}`}>{new Date().getFullYear()} Progress</p>
                        <span className={`text-sm font-black ${darkMode ? 'text-white' : 'text-slate-900'}`}>{yearProgress}%</span>
                      </div>
                      <div className={`h-1.5 rounded-full ${darkMode ? 'bg-slate-700' : 'bg-violet-200'}`}>
                        <div className="h-1.5 rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-all duration-700" style={{ width: `${yearProgress}%` }} />
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
          </InteractiveCard>
        </div>

        {/* Requests Table Container */}
        <InteractiveCard className="overflow-hidden">
          <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex flex-wrap gap-4 justify-between items-center">
            <h3 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>Leave History</h3>
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold px-3 py-1 bg-violet-100 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300 rounded-full">
                {leaves.length} Total Requests
              </span>
              <button
                onClick={downloadReport}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-xl text-sm font-semibold transition-all duration-300 shadow-md shadow-indigo-500/25 hover:-translate-y-0.5"
              >
                <Download className="w-4 h-4" />
                Download Report
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className={`${darkMode ? 'bg-slate-900/60' : 'bg-slate-100/60'} border-b border-slate-200 dark:border-slate-800`}>
                <tr>
                  <th className={`px-6 py-4 text-left text-xs font-bold uppercase tracking-wider ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Type</th>
                  <th className={`px-6 py-4 text-left text-xs font-bold uppercase tracking-wider ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Duration</th>
                  <th className={`px-6 py-4 text-left text-xs font-bold uppercase tracking-wider ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Reason / Handover</th>
                  <th className={`px-6 py-4 text-left text-xs font-bold uppercase tracking-wider ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Status</th>
                  <th className={`px-6 py-4 text-left text-xs font-bold uppercase tracking-wider ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Manager Review</th>
                  <th className={`px-6 py-4 text-left text-xs font-bold uppercase tracking-wider ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {leaves.map((leave) => (
                  <tr key={leave._id} className={`hover:bg-slate-50 dark:hover:bg-slate-900/30 transition-all duration-200`}>
                    <td className={`px-6 py-4 font-semibold ${darkMode ? 'text-white' : 'text-slate-900'}`}>{leave.leaveType}</td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className={`font-bold text-sm ${darkMode ? 'text-white' : 'text-slate-800'}`}>
                          {leave.durationDays || 1} Day{(leave.durationDays || 1) > 1 ? 's' : ''}
                        </span>
                        <span className={`text-xs flex items-center gap-1 ${darkMode ? 'text-slate-400' : 'text-slate-500'} mt-1`}>
                          <CalendarIcon className="w-3.5 h-3.5 text-violet-500" />
                          {new Date(leave.startDate).toLocaleDateString()} — {new Date(leave.endDate).toLocaleDateString()}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1 max-w-[280px]">
                        <span className={`text-sm ${darkMode ? 'text-slate-200' : 'text-slate-700'} line-clamp-2`}>{leave.reason}</span>
                        {(leave.contactPhone || leave.handoverPartner) && (
                          <div className="flex flex-wrap gap-2 mt-1">
                            {leave.contactPhone && (
                              <span className="text-[10px] font-medium flex items-center gap-1 bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 px-2 py-0.5 rounded">
                                <Phone className="w-2.5 h-2.5 text-indigo-500" /> {leave.contactPhone}
                              </span>
                            )}
                            {leave.handoverPartner && (
                              <span className="text-[10px] font-medium flex items-center gap-1 bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 px-2 py-0.5 rounded">
                                <UserCheck className="w-2.5 h-2.5 text-emerald-500" /> {leave.handoverPartner}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${getStatusColor(leave.status)}`}>
                        {getStatusIcon(leave.status)}
                        {leave.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {leave.comments ? (
                        <div className={`flex items-start gap-1.5 p-3 rounded-lg text-xs max-w-[200px] border ${leave.status === 'Approved' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border-rose-500/20'}`}>
                          <MessageSquare className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                          <span className="italic">"{leave.comments}"</span>
                        </div>
                      ) : (
                        <span className={`text-xs italic ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>No comments yet</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {leave.status === 'Pending' ? (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleEdit(leave)}
                            className="p-2 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/30 rounded-xl transition-all duration-200"
                            title="Edit request"
                          >
                            <Edit className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => handleDelete(leave._id)}
                            className="p-2 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/30 rounded-xl transition-all duration-200"
                            title="Cancel request"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs font-semibold text-slate-400">Locked</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {leaves.length === 0 && (
            <div className={`p-16 text-center ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              <CalendarIcon className="w-14 h-14 mx-auto mb-4 opacity-40 text-violet-500 animate-float" />
              <p className="text-lg font-bold mb-1">No leave requests recorded</p>
              <p className="text-sm">Click "New Request" above to register your first leave request.</p>
            </div>
          )}
        </InteractiveCard>
      </main>

      {/* Modal Form Overlay */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className={`w-full max-w-lg rounded-3xl border p-8 transition-all duration-300 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-2xl'}`}>
            <h3 className={`text-2xl font-black mb-6 ${darkMode ? 'text-white' : 'text-slate-900'}`} flex items-center gap-2>
              <LayoutDashboard className="w-6 h-6 text-violet-500" />
              {editingId ? 'Modify Leave Request' : 'New Leave Request'}
            </h3>
            
            <form onSubmit={handleSubmit} className="space-y-5">
              
              <div>
                <label className={`block text-xs font-bold mb-2 uppercase tracking-wider ${darkMode ? 'text-slate-400' : 'text-slate-700'}`}>Leave Category</label>
                <select
                  value={formData.leaveType}
                  onChange={(e) => setFormData({ ...formData, leaveType: e.target.value })}
                  className={`w-full px-4 py-3.5 rounded-xl border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 ${darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                >
                  <option value="Earned Leave">Earned Leave</option>
                  <option value="Casual Leave">Casual Leave</option>
                  <option value="Sick Leave">Sick Leave</option>
                  <option value="Maternity Leave">Maternity Leave</option>
                  <option value="Paternity Leave">Paternity Leave</option>
                  <option value="Unpaid Leave">Unpaid Leave</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-bold mb-2 uppercase tracking-wider ${darkMode ? 'text-slate-400' : 'text-slate-700'}`}>Start Date</label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    required
                    className={`w-full px-4 py-3 rounded-xl border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 ${darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-bold mb-2 uppercase tracking-wider ${darkMode ? 'text-slate-400' : 'text-slate-700'}`}>End Date</label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    required
                    className={`w-full px-4 py-3 rounded-xl border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 ${darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                  />
                </div>
              </div>

              {/* Show calculated days duration badge */}
              {calculatedDays > 0 && (
                <div className={`p-3 rounded-xl flex items-center gap-2 border ${darkMode ? 'bg-violet-900/20 border-violet-800 text-violet-300' : 'bg-violet-50 border-violet-200 text-violet-700'}`} text-sm font-semibold>
                  <CalendarIcon className="w-5 h-5 text-violet-500" />
                  Calculated Duration: {calculatedDays} Day{calculatedDays > 1 ? 's' : ''} Leave Request
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-bold mb-2 uppercase tracking-wider ${darkMode ? 'text-slate-400' : 'text-slate-700'}`}>Emergency Phone Number</label>
                  <input
                    type="text"
                    value={formData.contactPhone}
                    onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                    placeholder="e.g. +1 (555) 123-4567"
                    className={`w-full px-4 py-3 rounded-xl border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 ${darkMode ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-bold mb-2 uppercase tracking-wider ${darkMode ? 'text-slate-400' : 'text-slate-700'}`}>Handover Colleague</label>
                  <input
                    type="text"
                    value={formData.handoverPartner}
                    onChange={(e) => setFormData({ ...formData, handoverPartner: e.target.value })}
                    placeholder="e.g. Jane Doe (jane@org.com)"
                    className={`w-full px-4 py-3 rounded-xl border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 ${darkMode ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'}`}
                  />
                </div>
              </div>

              <div>
                <label className={`block text-xs font-bold mb-2 uppercase tracking-wider ${darkMode ? 'text-slate-400' : 'text-slate-700'}`}>Detailed Reason</label>
                <textarea
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  required
                  rows={3}
                  className={`w-full px-4 py-3 rounded-xl border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 resize-none ${darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                  placeholder="Explain why you are requesting leave..."
                />
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false)
                    setEditingId(null)
                    setFormData({ leaveType: 'Earned Leave', startDate: '', endDate: '', reason: '', contactPhone: '', handoverPartner: '' })
                  }}
                  className={`flex-1 px-4 py-3.5 rounded-xl font-semibold transition-all duration-200 ${darkMode ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-3.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white rounded-xl font-semibold transition-all duration-300 shadow-md shadow-violet-600/30"
                >
                  {editingId ? 'Save Changes' : 'Submit Leave'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default EmployeeDashboard
