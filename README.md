# Employee Leave Management System

A modern, professional leave management system with employee and manager dashboards, built with MERN stack.

## Features

### Core Features
- **User Registration & Authentication** with JWT and bcrypt
- **Employee Dashboard**: Create, view, edit, and delete leave requests
- **Manager Dashboard**: Approve/reject requests, view all employee requests
- **Leave Request Management**:
  - Leave types: Sick, Vacation, Personal, Other
  - Start/end dates
  - Reason for leave
  - Status tracking (Pending, Approved, Rejected)
- **Search, Filter & Sorting**: Search by employee name, filter by status or leave type, sort by date
- **Pagination**: Navigate through large numbers of requests

### Bonus Features
- **Dark Mode**: Toggle between light and dark themes
- **Charts & Analytics**: Visualize leave status distribution with Pie and Bar charts
- **Responsive Design**: Works on all screen sizes
- **Modern UI**: Clean, professional design

## Tech Stack

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose ODM
- JWT (JSON Web Tokens)
- bcrypt
- Joi (validation)
- CORS

### Frontend
- React.js
- Vite
- Tailwind CSS
- Lucide React (icons)
- Recharts (charts)
- Axios

## Installation & Setup

### Prerequisites
- Node.js installed
- MongoDB installed and running locally (or use MongoDB Atlas)

### Backend Setup
1. Navigate to the backend directory:
```bash
cd backend
```
2. Install dependencies:
```bash
npm install
```
3. Create a `.env` file in the backend directory:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/leave-management
JWT_SECRET=your-super-secret-key-here-change-in-production
```
4. Start the server:
```bash
npm start
```

### Frontend Setup
1. Navigate to the frontend directory:
```bash
cd frontend
```
2. Install dependencies:
```bash
npm install
```
3. Start the development server:
```bash
npm run dev
```

## Usage

1. Open your browser and go to `http://localhost:5173` (or the port shown in your terminal)
2. Register a new account:
   - Choose role: Employee or Manager
   - Enter name, email, and password
3. For Employees:
   - View your leave requests
   - Create new requests
   - Edit or delete pending requests
4. For Managers:
   - View all employee leave requests
   - Approve or reject pending requests
   - Search, filter, and sort requests
   - View analytics charts

## API Endpoints

### Authentication
- `POST /api/register` - Register a new user
- `POST /api/login` - Login user

### Leave Requests
- `POST /api/leave` - Create a new leave request (requires auth)
- `GET /api/leave` - Get leave requests (requires auth)
  - Query params: `search`, `status`, `leaveType`, `sortBy`, `page`, `limit`
- `PUT /api/leave/:id` - Update leave request (requires auth)
- `DELETE /api/leave/:id` - Delete leave request (requires auth)
- `PATCH /api/leave/:id/status` - Update leave status (manager only)

## Project Structure

```
leave-management-system/
├── backend/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── .env
│   ├── package.json
│   └── server.js
└── frontend/
    ├── src/
    │   ├── components/
    │   ├── contexts/
    │   ├── pages/
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── index.html
    ├── package.json
    ├── tailwind.config.js
    └── vite.config.js
```

## License

MIT
