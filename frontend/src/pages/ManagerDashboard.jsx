import { useState, useEffect } from 'react'
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, 
  BarChart, Bar, XAxis, YAxis, CartesianGrid 
} from 'recharts'
import { 
  LayoutDashboard, Check, X, Search, 
  FileText, Clock, Phone, UserCheck, MessageSquare, AlertCircle, Calendar 
} from 'lucide-react'
import { toast } from 'react-hot-toast'
import Navbar from '../components/Navbar'
import InteractiveCard from '../components/InteractiveCard'
import FlowingBackground from '../components/FlowingBackground'

const STATUS_COLORS = {
  Approved: { text: 'text-emerald-700 dark:text-emerald-400', bg: 'bg-emerald-100/60 dark:bg-emerald-950/30', border: 'border-emerald-200 dark:border-emerald-900/60' },
  Rejected: { text: 'text-rose-700 dark:text-rose-400', bg: 'bg-rose-100/60 dark:bg-rose-950/30', border: 'border-rose-200 dark:border-rose-900/60' },
  Pending: { text: 'text-amber-700 dark:text-amber-400', bg: 'bg-amber-100/60 dark:bg-amber-950/30', border: 'border-amber-200 dark:border-amber-900/60' }
}

const getStatusColor = (status) => {
  const colors = STATUS_COLORS[status] || STATUS_COLORS.Pending
  return `${colors.text} ${colors.bg} ${colors.border}`
}

const getStatusIcon = (status) => {
  switch (status) {
    case 'Approved':
      return <Check className="w-4 h-4 text-emerald-500" />
    case 'Rejected':
      return <X className="w-4 h-4 text-rose-500" />
    default:
      return <Clock className="w-4 h-4 text-amber-500 animate-pulse" />
  }
}

export default function ManagerDashboard({ darkMode, toggleDarkMode, user, logout }) {
  const [leaves, setLeaves] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [leaveTypeFilter, setLeaveTypeFilter] = useState('All')
  const [sortBy, setSortBy] = useState('createdAt')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  
  // Aggregate Stats State
  const [statsData, setStatsData] = useState({
    statusCounts: { Pending: 0, Approved: 0, Rejected: 0 },
    leaveTypeCounts: {}
  })

  // Review Dialog State
  const [showReviewModal, setShowReviewModal] = useState(false)
  const [activeRequest, setActiveRequest] = useState(null)
  const [reviewStatus, setReviewStatus] = useState('')
  const [reviewComment, setReviewComment] = useState('')

  const fetchLeaves = async () => {
    try {
      const params = new URLSearchParams({ page, limit: 10 })
      if (search) params.append('search', search)
      if (statusFilter !== 'All') params.append('status', statusFilter)
      if (leaveTypeFilter !== 'All') params.append('leaveType', leaveTypeFilter)
      if (sortBy) params.append('sort', sortBy)

      const res = await fetch(`http://localhost:5000/api/leaves/all?${params}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      })

      if (res.ok) {
        const data = await res.json()
        setLeaves(data.leaves)
        setTotalPages(data.totalPages)
        if (data.stats) {
          setStatsData(data.stats)
        }
      } else {
        toast.error('Failed to fetch leaves')
      }
    } catch (err) {
      toast.error('Error fetching leaves')
    }
  }

  useEffect(() => {
    fetchLeaves()
  }, [search, statusFilter, leaveTypeFilter, sortBy, page])

  const handleReviewClick = (leave, status) => {
    setActiveRequest(leave)
    setReviewStatus(status)
    setReviewComment('')
    setShowReviewModal(true)
  }

  const handleReviewSubmit = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch(`http://localhost:5000/api/leave/${activeRequest._id}/status`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json', 
          Authorization: `Bearer ${localStorage.getItem('token')}` 
        },
        body: JSON.stringify({ status: reviewStatus, comments: reviewComment })
      })

      if (res.ok) {
        toast.success(`Request successfully ${reviewStatus.toLowerCase()}!`)
        fetchLeaves()
        setShowReviewModal(false)
        setActiveRequest(null)
      } else {
        toast.error('Failed to update status')
      }
    } catch (err) {
      toast.error('Error updating status')
    }
  }

  // System Wide Statistics Cards
  const totalRequests = Object.values(statsData.statusCounts).reduce((a, b) => a + b, 0)
  const stats = [
    { 
      title: 'Total Requests', 
      value: totalRequests, 
      desc: 'Overall leaves submitted',
      icon: FileText, 
      color: 'from-blue-500 to-cyan-500',
      shadow: 'shadow-blue-500/20'
    },
    { 
      title: 'Pending Reviews', 
      value: statsData.statusCounts.Pending, 
      desc: 'Action required',
      icon: Clock, 
      color: 'from-amber-500 to-orange-500',
      shadow: 'shadow-amber-500/20'
    },
    { 
      title: 'Approved Leaves', 
      value: statsData.statusCounts.Approved, 
      desc: 'Active time-off schedule',
      icon: Check, 
      color: 'from-emerald-500 to-teal-500',
      shadow: 'shadow-emerald-500/20'
    },
    { 
      title: 'Rejected Requests', 
      value: statsData.statusCounts.Rejected, 
      desc: 'Declined requests',
      icon: X, 
      color: 'from-rose-500 to-pink-500',
      shadow: 'shadow-rose-500/20'
    }
  ]

  // Pie Chart Configuration
  const pieData = [
    { name: 'Pending', value: statsData.statusCounts.Pending, color: '#f59e0b' },
    { name: 'Approved', value: statsData.statusCounts.Approved, color: '#10b981' },
    { name: 'Rejected', value: statsData.statusCounts.Rejected, color: '#ef4444' }
  ].filter(d => d.value > 0)

  // Bar Chart Configuration
  const barData = Object.keys(statsData.leaveTypeCounts).map(type => ({
    name: type,
    count: statsData.leaveTypeCounts[type]
  }))

  const colors = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#3b82f6']

  return (
    <div className={`min-h-screen transition-colors duration-300 ${darkMode ? 'bg-slate-950/60' : 'bg-slate-50/60'}`}>
      <FlowingBackground />
      
      {/* ─── Shared Navbar ─────────────────────────────────────────────────────── */}
      <Navbar
        darkMode={darkMode}
        toggleDarkMode={toggleDarkMode}
        user={user}
        logout={logout}
        pendingCount={statsData.statusCounts.Pending}
      />

      {/* ─── Main Portal Content ───────────────────────────────────────────────── */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        
        {/* Dashboard Title */}
        <div className="mb-8">
          <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>Manager Console 📊</h2>
          <p className={`text-sm ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Review and manage leave submissions submitted by all employees across the organization.</p>
        </div>

        {/* Overview Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stats.map((stat) => {
            const Icon = stat.icon
            return (
              <InteractiveCard key={stat.title} className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className={`text-xs font-semibold ${darkMode ? 'text-slate-400' : 'text-slate-500'} uppercase tracking-wider mb-1`}>{stat.title}</p>
                    <p className={`text-3xl font-extrabold ${darkMode ? 'text-white' : 'text-slate-900'}`}>{stat.value}</p>
                    <p className={`text-xs ${darkMode ? 'text-slate-500' : 'text-slate-400'} mt-1`}>{stat.desc}</p>
                  </div>
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-tr ${stat.color} flex items-center justify-center text-white shadow-lg ${stat.shadow}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
              </InteractiveCard>
            )
          })}
        </div>

        {/* Charts & Analytics Visual Section */}
        {totalRequests > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* Pie Chart Card */}
            <InteractiveCard className="p-6">
              <h3 className={`text-lg font-bold mb-4 ${darkMode ? 'text-white' : 'text-slate-800'}`}>Overall Status Summary</h3>
              <div className="h-64 flex items-center justify-center relative">
                {pieData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label>
                        {pieData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: darkMode ? '#1e293b' : '#ffffff', 
                          borderColor: darkMode ? '#334155' : '#e2e8f0',
                          color: darkMode ? '#f8fafc' : '#0f172a'
                        }} 
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <span className="text-slate-400">No chart data</span>
                )}
                {/* Pie Chart Custom Legend */}
                <div className="absolute bottom-2 flex gap-4 text-xs font-semibold">
                  <span className="flex items-center gap-1.5 text-amber-500"><span className="w-2.5 h-2.5 bg-amber-500 rounded-full"></span> Pending</span>
                  <span className="flex items-center gap-1.5 text-emerald-500"><span className="w-2.5 h-2.5 bg-emerald-500 rounded-full"></span> Approved</span>
                  <span className="flex items-center gap-1.5 text-rose-500"><span className="w-2.5 h-2.5 bg-rose-500 rounded-full"></span> Rejected</span>
                </div>
              </div>
            </InteractiveCard>

            {/* Bar Chart Card */}
            <InteractiveCard className="p-6">
              <h3 className={`text-lg font-bold mb-4 ${darkMode ? 'text-white' : 'text-slate-800'}`}>Leaves Demands by Category</h3>
              <div className="h-64">
                {barData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barData}>
                      <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'} />
                      <XAxis dataKey="name" stroke={darkMode ? '#94a3b8' : '#64748b'} fontSize={10} />
                      <YAxis stroke={darkMode ? '#94a3b8' : '#64748b'} fontSize={12} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: darkMode ? '#1e293b' : '#ffffff', 
                          borderColor: darkMode ? '#334155' : '#e2e8f0',
                          color: darkMode ? '#f8fafc' : '#0f172a'
                        }} 
                      />
                      <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                        {barData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-slate-400">No category statistics yet</div>
                )}
              </div>
            </InteractiveCard>
          </div>
        )}

        {/* Filters Controls Panel */}
        <InteractiveCard className="p-5 mb-8">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3 flex-1 min-w-[260px]">
              <Search className={`w-5 h-5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`} />
              <input
                type="text"
                placeholder="Search employee names..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={`flex-1 px-4 py-2.5 rounded-xl border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 ${darkMode ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'}`}
              />
            </div>
            
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={`px-4 py-2.5 rounded-xl border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 ${darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>

            <select
                  value={leaveTypeFilter}
                  onChange={(e) => setLeaveTypeFilter(e.target.value)}
                  className={`px-4 py-2.5 rounded-xl border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 ${darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                >
                  <option value="All">All Categories</option>
                  <option value="Earned Leave">Earned Leave</option>
                  <option value="Casual Leave">Casual Leave</option>
                  <option value="Sick Leave">Sick Leave</option>
                  <option value="Maternity Leave">Maternity Leave</option>
                  <option value="Paternity Leave">Paternity Leave</option>
                  <option value="Unpaid Leave">Unpaid Leave</option>
                </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className={`px-4 py-2.5 rounded-xl border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 ${darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
            >
              <option value="createdAt:desc">Newest First</option>
              <option value="createdAt:asc">Oldest First</option>
              <option value="startDate:asc">Dates Ascending</option>
              <option value="leaveType:asc">Leave Category A-Z</option>
            </select>
          </div>
        </InteractiveCard>

        {/* Requests Manager Table Container */}
        <InteractiveCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className={`${darkMode ? 'bg-slate-900/60' : 'bg-slate-100/60'} border-b border-slate-200 dark:border-slate-800`}>
                <tr>
                  <th className={`px-6 py-4 text-left text-xs font-bold uppercase tracking-wider ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Employee</th>
                  <th className={`px-6 py-4 text-left text-xs font-bold uppercase tracking-wider ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Leave Details</th>
                  <th className={`px-6 py-4 text-left text-xs font-bold uppercase tracking-wider ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Handover & Contacts</th>
                  <th className={`px-6 py-4 text-left text-xs font-bold uppercase tracking-wider ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Reason / Comments</th>
                  <th className={`px-6 py-4 text-left text-xs font-bold uppercase tracking-wider ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Status</th>
                  <th className={`px-6 py-4 text-left text-xs font-bold uppercase tracking-wider ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {leaves.map((leave) => (
                  <tr key={leave._id} className="hover:bg-slate-50 dark:hover:bg-slate-900/30 transition-all duration-200">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-gradient-to-tr from-violet-600 to-indigo-600 rounded-xl flex items-center justify-center font-bold text-white text-sm shadow-md">
                          {leave.employeeName.charAt(0).toUpperCase()}
                        </div>
                        <span className={`font-semibold ${darkMode ? 'text-white' : 'text-slate-900'}`}>{leave.employeeName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className={`font-bold text-sm ${darkMode ? 'text-white' : 'text-slate-800'}`}>{leave.leaveType}</span>
                        <span className={`text-xs flex items-center gap-1 ${darkMode ? 'text-slate-400' : 'text-slate-500'} mt-1`}>
                          <Calendar className="w-3.5 h-3.5 text-violet-500" />
                          {new Date(leave.startDate).toLocaleDateString()} - {new Date(leave.endDate).toLocaleDateString()}
                        </span>
                        <span className="text-[10px] text-indigo-500 font-bold mt-1">Duration: {leave.durationDays || 1} Day{leave.durationDays > 1 ? 's' : ''}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1.5">
                        {leave.contactPhone ? (
                          <span className="text-xs flex items-center gap-1.5 text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-lg w-max">
                            <Phone className="w-3 h-3 text-indigo-500" /> {leave.contactPhone}
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-500 italic">No contact provided</span>
                        )}
                        {leave.handoverPartner ? (
                          <span className="text-xs flex items-center gap-1.5 text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-lg w-max">
                            <UserCheck className="w-3 h-3 text-emerald-500" /> {leave.handoverPartner}
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-500 italic">No handover colleague</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1.5 max-w-[280px]">
                        <span className={`text-sm ${darkMode ? 'text-slate-300' : 'text-slate-600'} italic`}>"{leave.reason}"</span>
                        {leave.comments && (
                          <span className="text-xs flex items-start gap-1 bg-violet-500/10 border border-violet-500/20 text-violet-400 p-1.5 rounded-lg">
                            <MessageSquare className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                            <span>Comment: {leave.comments}</span>
                          </span>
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
                      {leave.status === 'Pending' ? (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleReviewClick(leave, 'Approved')}
                            className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-bold transition-all duration-300 shadow-md shadow-emerald-500/20 hover:-translate-y-0.5"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Approve
                          </button>
                          <button
                            onClick={() => handleReviewClick(leave, 'Rejected')}
                            className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-700 hover:to-pink-700 text-white rounded-xl text-xs font-bold transition-all duration-300 shadow-md shadow-rose-500/20 hover:-translate-y-0.5"
                          >
                            <X className="w-3.5 h-3.5" />
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500 font-semibold italic">Reviewed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {leaves.length === 0 && (
            <div className={`p-16 text-center ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              <AlertCircle className="w-14 h-14 mx-auto mb-4 opacity-40 text-violet-500 animate-float" />
              <p className="text-lg font-bold mb-1">No leave requests found</p>
              <p className="text-sm">Requests submitted by employees matching your filters will show up here.</p>
            </div>
          )}

          {/* Paginated Navigation */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 p-6 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className={`px-4 py-2 rounded-xl font-semibold transition-all duration-205 ${page === 1 ? 'opacity-50 cursor-not-allowed' : darkMode ? 'bg-slate-800 hover:bg-slate-700 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-850'}`}
              >
                Previous
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={`w-10 h-10 rounded-xl font-semibold transition-all duration-205 ${page === p ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-600/30' : darkMode ? 'bg-slate-800 hover:bg-slate-700 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-850'}`}
                >
                  {p}
                </button>
              ))}
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className={`px-4 py-2 rounded-xl font-semibold transition-all duration-205 ${page === totalPages ? 'opacity-50 cursor-not-allowed' : darkMode ? 'bg-slate-800 hover:bg-slate-700 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-850'}`}
              >
                Next
              </button>
            </div>
          )}
        </InteractiveCard>
      </main>

      {/* ─── Review Dialog Modal ────────────────────────────────────────────────── */}
      {showReviewModal && activeRequest && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className={`w-full max-w-md rounded-3xl border p-8 transition-all duration-300 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-2xl'}`}>
            <h3 className="text-2xl font-black mb-2 flex items-center gap-2">
              {reviewStatus === 'Approved' ? (
                <>
                  <Check className="w-7 h-7 text-emerald-500" />
                  Approve Leave Request
                </>
              ) : (
                <>
                  <X className="w-7 h-7 text-rose-500" />
                  Reject Leave Request
                </>
              )}
            </h3>
            <p className={`text-sm mb-6 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              Reviewing leave request for <span className="font-bold text-violet-500">{activeRequest.employeeName}</span> ({activeRequest.leaveType}).
            </p>

            <form onSubmit={handleReviewSubmit} className="space-y-5">
              <div>
                <label className={`block text-xs font-bold mb-2 uppercase tracking-wide ${darkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                  Review Comments / Feedback
                </label>
                <textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  rows={4}
                  className={`w-full px-4 py-3 rounded-xl border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 resize-none ${darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                  placeholder={
                    reviewStatus === 'Approved' 
                      ? 'Add any additional handover details, back-to-work guidelines, or note (optional)...' 
                      : 'Provide a reason for rejection (e.g. team coverage limits, busy milestone)...'
                  }
                  required={reviewStatus === 'Rejected'} // Require comments only on rejection
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowReviewModal(false)
                    setActiveRequest(null)
                  }}
                  className={`flex-1 px-4 py-3 rounded-xl font-semibold transition-all duration-200 ${darkMode ? 'bg-slate-800 text-slate-300 hover:bg-slate-750' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`flex-1 px-4 py-3 rounded-xl font-semibold text-white transition-all duration-300 shadow-lg ${
                    reviewStatus === 'Approved'
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-emerald-500/25'
                      : 'bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-700 hover:to-pink-700 shadow-rose-500/25'
                  }`}
                >
                  Submit Decision
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
