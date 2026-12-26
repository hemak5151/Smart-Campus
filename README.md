# Smart Campus – Integrated College Operations Automation System

## Project Overview

Smart Campus is a web-based application designed to automate and streamline college administrative operations. It provides a centralized platform for administrators, Heads of Departments (HODs), faculty and staff to manage campus resources, requests, approvals and maintenance activities.

## Key Features

- User and role management with role-based access control.
- Classroom and laboratory booking with conflict detection.
- Faculty and staff request management.
- Infrastructure complaint submission and maintenance tracking.
- Purchase and resource requisition management.
- Event and activity approval workflows.
- In-app notifications and read-status tracking.
- Configurable multi-level approval workflows.
- Automated reminders and escalation of pending requests.
- Resource utilization analytics and CSV report export.
- Role-based management dashboard.

## Technology Stack

| Component         | Technology          |
| ----------------- | ------------------- |
| Frontend          | React, Vite, CSS    |
| Backend           | Python, FastAPI     |
| Database          | MySQL               |
| ORM               | SQLAlchemy          |
| Authentication    | JWT                 |
| Validation        | Pydantic            |
| Automation        | APScheduler         |
| API Documentation | OpenAPI, Swagger UI |

## User Roles

- **Administrator:** Manages users, departments, resources and approvals.
- **HOD:** Reviews requests and participates in approval workflows.
- **Faculty:** Submits requests, bookings and complaints.
- **Staff:** Submits and tracks operational requests.

## Project Structure

```text
Smart Campus/
├── backend/
│   └── app/
│       ├── api/
│       ├── db/
│       ├── models/
│       ├── schemas/
│       └── services/
├── frontend/
│   └── src/
├── .gitignore
└── README.md
```

## Getting Started

### Backend

```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

### Frontend

```powershell
cd frontend
npm run dev
```

### Access the Application

- Frontend: http://localhost:5173
- Backend: http://127.0.0.1:8000
- API Documentation: http://127.0.0.1:8000/docs
- Health Check: http://127.0.0.1:8000/health

## Database

The application uses MySQL for persistent storage of users, roles, bookings, requests, complaints, approvals and notifications.

Database name: `smart_campus_db`

Keep database credentials and authentication secrets in the backend environment configuration. Do not commit `.env` files to GitHub.

## Project Status

Core frontend modules and backend APIs are implemented. The frontend production build and backend health checks have passed.
