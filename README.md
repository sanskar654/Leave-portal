# 🚀 Leave Portal — Employee Leave Management System

> A full-stack MERN application for managing employee leave requests — built for modern organizations. Features role-based access for employees and managers, real-time notifications, rich analytics, and an elegant UI.

---

## 📸 Overview

| Role | View |
|------|------|
| **Employee** | Submit & track personal leave requests, view leave balances, download reports |
| **Manager** | Review & approve/reject ALL employee requests, view org-wide analytics |

---

## ✨ Features

### 🔐 Authentication
- JWT-based secure login and registration
- Role selection at signup: **Employee** or **Manager**
- Auto-generated unique employee codes (e.g. `EMP-1001`, `EMP-1002`)
- Persistent session with localStorage token
- Protected routes — employees and managers see different dashboards

### 👨‍💼 Employee Dashboard
- **Submit Leave Requests** — select type, date range, reason, emergency contact, handover colleague
- **Live Duration Calculator** — shows calculated working days (excludes weekends) before submitting
- **Leave History Table** — full history with status badges, manager comments, edit/cancel for pending
- **Monthly Leave Trend Chart** — area chart of approved leave days per month (current year)
- **Leave Type Distribution** — bar chart of leave days per type
- **Leave Health Card** — next upcoming approved leave countdown, monthly attendance %, year progress %
- **Download Report** — export full leave history as CSV
- **Activity Timeline** — recent leave activity feed with status indicators

### 📊 Leave Balances Page
- **6 Leave Entitlement Cards** — each with SVG ring progress, remaining/total days, progress bar, % used
  - Earned Leave (15 days) | Casual Leave (8 days) | Sick Leave (8 days)
  - Maternity Leave (182 days — per Maternity Benefit Act 2017) | Paternity Leave (7 days) | Unpaid Leave
- **Annual Utilization Stacked Bar** — shows leave type distribution in a segmented bar with legend
- **Monthly Overview** — 4 metric tiles (Total Days / Sundays Off / Leaves Taken / Working Days) with attendance rate progress bar
- Month navigation (previous/next)

### 🏢 Manager Console
- **Sees ALL employee leave requests** — regardless of when the employee or manager registered
- **Org-Wide Stats Cards** — Total Requests, Pending Reviews, Approved, Rejected
- **Analytics Charts** — Pie chart (status breakdown) + Bar chart (leave type distribution)
- **Smart Filter Panel** — search by name, filter by status, filter by leave type, sort by date/type
- **Paginated Table** — 10 requests per page with previous/next navigation
- **One-Click Approve / Reject** with comment modal
- **Balance Deduction** — approved leaves automatically deduct from employee's leave balance

### 🔔 Notification System
- **Real-time Bell Icon** in navbar with unread badge counter
- **Auto-polls** every 30 seconds in the background
- **Managers notified** instantly when any employee submits a leave request
- **Employees notified** when their leave is approved or rejected (with manager's comment)
- Rich notification dropdown with:
  - Color-coded type icons (submitted / approved / rejected)
  - Time-ago timestamps ("2m ago", "3h ago")
  - Unread dot indicators
  - Click-to-mark-read (single notification)
  - Mark-all-read button
  - Animated bell when unread notifications exist
  - Slide-down animation on open

### 🎨 UI / UX
- **Dark / Light Mode** toggle with localStorage persistence
- **Glassmorphism design** with animated flowing background
- **Interactive cards** with hover animations
- **Live clock** displayed in navbar
- **Responsive layout** — works on desktop and tablet
- **Toast notifications** for all user actions
- Smooth transitions and micro-animations throughout

---

## 🏗️ Tech Stack

### Backend
| Technology | Purpose |
|------------|---------|
| Node.js + Express | REST API server |
| MongoDB + Mongoose | Database & ODM |
| JSON Web Tokens | Authentication |
| bcrypt | Password hashing |
| Joi | Request validation |
| dotenvx | Environment management |

### Frontend
| Technology | Purpose |
|------------|---------|
| React 18 | UI framework |
| Vite | Build tool & dev server |
| React Router v6 | Client-side routing |
| Recharts | Charts & analytics |
| Lucide React | Icon library |
| React Hot Toast | Toast notifications |
| Tailwind CSS | Utility-first styling |

---

## 📁 Project Structure

```
Virtuebyte/
├── backend/
│   ├── controllers/
│   │   ├── authController.js          # Register, login (JWT)
│   │   ├── leaveController.js         # Employee & manager leave CRUD
│   │   └── notificationController.js  # Notification helpers & API
│   ├── middleware/
│   │   └── auth.js                    # JWT verification middleware
│   ├── models/
│   │   ├── User.js                    # User schema (leaveBalances + leaveEntitlement)
│   │   ├── LeaveRequest.js            # Leave request schema
│   │   └── Notification.js            # Notification schema
│   ├── routes/
│   │   ├── auth.js                    # POST /register, POST /login
│   │   ├── leave.js                   # Employee + manager leave routes
│   │   ├── analytics.js               # Analytics endpoints
│   │   └── notifications.js           # GET /notifications, PATCH mark-read
│   ├── .env                           # Environment variables (not committed)
│   └── server.js                      # Express app entry point
│
└── frontend/
    └── src/
        ├── components/
        │   ├── Navbar.jsx             # Navbar with live notification bell
        │   ├── InteractiveCard.jsx    # Reusable glassmorphic card
        │   └── FlowingBackground.jsx  # Animated background
        ├── contexts/
        │   └── AuthContext.jsx        # Auth state (user, login, logout)
        ├── pages/
        │   ├── AuthPage.jsx           # Login / Register with role selection
        │   ├── EmployeeDashboard.jsx  # Employee home + leave management
        │   ├── LeaveBalances.jsx      # Entitlement cards + utilization charts
        │   └── ManagerDashboard.jsx   # Manager console + org analytics
        └── App.jsx                    # Root routing + dark mode
```

---

## 🌐 API Reference

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/register` | Register new user (employee/manager) |
| POST | `/api/login` | Login and receive JWT |

### Leave (Employee)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/leave` | Get own leave requests + balances |
| POST | `/api/leave` | Submit new leave request |
| PUT | `/api/leave/:id` | Edit a pending leave request |
| DELETE | `/api/leave/:id` | Cancel a pending leave request |

### Leave (Manager)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/leaves/all` | Get ALL employee requests (with filters, pagination, stats) |
| PATCH | `/api/leave/:id/status` | Approve or reject a leave request |

### Notifications
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/notifications` | Get user's notifications (last 30) |
| PATCH | `/api/notifications/read-all` | Mark all notifications as read |
| PATCH | `/api/notifications/:id/read` | Mark single notification as read |

---

### 📊 Leave Entitlement & Spillover Policy
Based on Indian labor laws and standard corporate HR policy:

| Leave Type | Days/Year | Legal Basis |
|-----------|-----------|-------------|
| Earned Leave | 15 days | Factories Act, 1948 |
| Casual Leave | 8 days | Company policy |
| Sick Leave | 8 days | Company policy |
| Maternity Leave | 182 days (26 weeks) | Maternity Benefit (Amendment) Act, 2017 |
| Paternity Leave | 7 days | Company policy |
| Unpaid Leave | Unlimited | No statutory limit |

> 🔄 **Automatic Spillover Feature**: If an employee requests more leave days than a category's remaining balance (e.g. 10 days of Sick Leave with only 8 days balance), the system automatically deducts the remaining 8 days from Sick Leave and deducts the excess 2 days from **Earned Leave**. If Earned Leave is also fully consumed, the remainder rolls over into **Unpaid Leave**.


---

## ⚙️ Getting Started

### Prerequisites
- Node.js v18+
- MongoDB Atlas account (or local MongoDB)

### 1. Clone the repository
```bash
git clone <your-repo-url>
cd Virtuebyte
```

### 2. Backend Setup
```bash
cd backend
npm install
```

Create `.env` file:
```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key_here
PORT=5000
```

Start backend:
```bash
npm start
```

### 3. Frontend Setup
```bash
cd ../frontend
npm install
npm run dev
```

### 4. Access the App
| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:5000 |
| Health Check | http://localhost:5000/test |

---

## 🔐 User Roles & Flow

```
Register as Employee
  → Submit Leave Request
    → All Managers Notified (bell notification)
      → Manager Approves / Rejects with comment
        → Employee Notified (bell notification)
          → Employee Balance Deducted (on approval)
```

> **Key Rule**: Every manager sees ALL employee leave requests. There is no employee–manager assignment — requests are visible org-wide to all managers.

---

## 🛠️ Key Technical Decisions

| Decision | Rationale |
|----------|-----------|
| Separate `leaveEntitlement` + `leaveBalances` fields | Entitlement = original allocation (never changes). Balance = remaining (deducted on approval). Enables accurate "taken" calculation. |
| `GET /api/leaves/all` for managers | Completely separate from employee's `GET /api/leave` to avoid role-based filtering bugs. |
| `employeeCode` generated in `pre('validate')` | Ensures code exists before Mongoose validation runs, avoiding the `required` constraint failure. |
| Sort by `_id: -1` for employeeCode generation | `_id` is always insertion-ordered; string sort on `"EMP-xxx"` is lexicographic and incorrect. |
| Non-blocking notification calls | `notifyManagers().catch(() => {})` — notifications never block the main leave submission response. |

---

## 👨‍💻 Developer

**Sanskar Chitnis**  
Full-Stack MERN Developer  
for the Virtuebyte internship submission

---

*Leave Portal — Making employee leave management seamless, transparent, and data-driven.*
