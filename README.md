# Smart Campus – Integrated College Operations Automation System

## Project Overview

Smart Campus is a web-based college operations automation system designed to simplify and streamline administrative and academic activities within an educational institution.

The system provides a centralized platform for managing users, departments, classroom bookings, faculty and staff requests, infrastructure complaints, resource requisitions, event approvals, and notifications.

It implements role-based access control and configurable multi-level approval workflows to ensure that institutional activities follow structured authorization processes.

## Key Features

### 1. User and Role Management

- Centralized user management for administrators, HODs, faculty, and staff.
- Role-based access control (RBAC).
- Permission-based authorization.
- Secure authentication using JWT.
- Password hashing and protected API endpoints.
- Department management.

### 2. Classroom and Laboratory Booking

- Manage classrooms, laboratories, and other institutional spaces.
- Submit room booking requests.
- Track booking status.
- Approve or reject booking requests.
- Detect overlapping bookings to prevent scheduling conflicts.
- Room utilization analytics.

### 3. Faculty and Staff Request Management

- Submit faculty and staff requests.
- Categorize requests and maintain descriptions.
- Track request status and review remarks.
- Support approval, rejection, and completion workflows.
- Generate notifications when request statuses change.

### 4. Infrastructure Complaints and Maintenance

- Submit infrastructure and maintenance complaints.
- Track complaint status.
- Assign maintenance responsibilities.
- Maintain maintenance task records and status history.
- Track complaints through resolution and closure.

### 5. Purchase and Resource Requisition Management

- Submit purchase and resource requisitions.
- Maintain item details, quantities, estimated costs, and justifications.
- Manage vendors and vendor quotations.
- Track purchase orders and goods receipts.
- Support requisition review and approval.

### 6. Event and Activity Approval

- Submit institutional event proposals.
- Record event details, venue, dates, and expected attendees.
- Review and approve or reject event requests.
- Track event completion.
- Maintain event participants and resource allocations.

### 7. Notifications and Management Dashboard

- Centralized in-app notifications.
- Notification read/unread tracking.
- Notification preferences and templates.
- Dashboard summaries for institutional activities.
- Automated reminders for pending requests.
- Escalation notifications for overdue requests.

## Advanced Features

- **Configurable Multi-Level Approval Workflows:** Define approval workflows with multiple steps, designated approver roles, and individual approvers.
- **Booking Conflict Detection:** Identify overlapping room bookings to prevent scheduling conflicts.
- **Automated Reminders and Escalations:** Periodically identify pending requests and generate reminders and escalation notifications based on configured time thresholds.
- **Resource Utilization Analytics:** Analyze room booking activity and generate downloadable CSV reports.
- **Audit Logging:** Maintain records of important system activities.
- **Role-Based Authorization:** Restrict operations according to assigned roles and permissions.

## Technology Stack

| Component             | Technology       |
| --------------------- | ---------------- |
| Frontend              | React.js         |
| Build Tool            | Vite             |
| Styling               | CSS              |
| Backend               | Python, FastAPI  |
| Database              | MySQL 8.0        |
| ORM                   | SQLAlchemy 2.0   |
| Data Validation       | Pydantic         |
| Authentication        | JWT              |
| Password Security     | Password Hashing |
| Background Scheduling | APScheduler      |
| API Documentation     | OpenAPI          |
| Version Control       | Git and GitHub   |

## User Roles

| Role                     | Responsibilities                                                             |
| ------------------------ | ---------------------------------------------------------------------------- |
| Administrator            | Manage users, roles, permissions, departments, and institutional operations. |
| Head of Department (HOD) | Review and approve departmental requests and activities.                     |
| Faculty                  | Submit bookings, requests, complaints, requisitions, and event proposals.    |
| Staff                    | Submit requests, report infrastructure issues, and track their submissions.  |

Access to system operations is controlled through role and permission-based authorization.

## System Architecture

The application follows a frontend-backend architecture.

1. The React frontend provides the user interface and role-based navigation.
2. The FastAPI backend exposes RESTful APIs and implements application business logic.
3. SQLAlchemy manages database interactions.
4. MySQL stores institutional records and workflow information.
5. APScheduler executes scheduled reminder and escalation tasks.
6. JWT authentication and permission checks protect API operations.

## Project Structure

```text
Smart Campus/
│
├── backend/
│   └── app/
│       ├── api/
│       │   └── routes/
│       ├── models/
│       ├── schemas/
│       ├── services/
│       ├── db/
│       ├── core/
│       └── main.py
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── UsersPage.jsx
│   │   ├── DepartmentsPage.jsx
│   │   ├── BookingsPage.jsx
│   │   ├── StaffRequestsPage.jsx
│   │   ├── ComplaintsPage.jsx
│   │   ├── RequisitionsPage.jsx
│   │   ├── EventsPage.jsx
│   │   └── NotificationsPage.jsx
│   └── package.json
│
├── database/
│   ├── schema.sql
│   └── seed_data.sql
│
├── README.md
└── .gitignore
```

## Database Setup

The project uses MySQL 8.0 and the database name is `smart_campus_db`.

### 1. Create the database

Open MySQL and execute:

```sql
CREATE DATABASE smart_campus_db;
```

### 2. Import the database schema

From the project root, open the MySQL command-line client:

```powershell
mysql -u root -p
```

Then execute:

```sql
USE smart_campus_db;
SOURCE database/schema.sql;
```

The schema file contains the database table definitions, constraints, relationships, indexes, and seven analytical views.

### 3. Configure initial user accounts

The sample seed data intentionally excludes the `users` table to avoid distributing password hashes or account credentials.

Before importing the seed data, create the required user accounts securely. The current sample records reference user IDs 1–5, so ensure those IDs exist and correspond to the intended sample users.

### 4. Import sample data

From the MySQL command-line client:

```sql
SOURCE database/seed_data.sql;
```

The seed file contains sample records for the system's departments, buildings, rooms, resources, bookings, requests, complaints, events, procurement records, notifications, approval workflows, and related tables.

**Important:** The sample seed data is intended for development and demonstration. Back up an existing database before importing it. `INSERT IGNORE` helps avoid duplicate-key insertions, but does not synchronize existing records with the seed data.

### Database Files

| File                     | Description                                                |
| ------------------------ | ---------------------------------------------------------- |
| `database/schema.sql`    | Database structure, constraints, relationships, and views. |
| `database/seed_data.sql` | Sample database records for development and demonstration. |

## Running the Application

### Backend Setup

Open a terminal and navigate to the backend directory:

```powershell
cd backend
```

Activate the virtual environment:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install the dependencies using the project's requirements file:

```powershell
python -m pip install -r requirements.txt
```

Configure the required database connection and application settings in the backend environment configuration.

Start the FastAPI server:

```powershell
python -m uvicorn app.main:app --reload
```

Backend URL:

```text
http://127.0.0.1:8000
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

### Frontend Setup

Open another terminal and navigate to the frontend directory:

```powershell
cd frontend
```

Install dependencies:

```powershell
npm install
```

Start the development server:

```powershell
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

## API Modules

The backend exposes RESTful endpoints under:

```text
/api/v1
```

| Module                | Main API Routes  |
| --------------------- | ---------------- |
| Authentication        | `/auth`          |
| Users                 | `/users`         |
| Departments           | `/departments`   |
| Rooms                 | `/rooms`         |
| Bookings              | `/bookings`      |
| Staff Requests        | `/requests`      |
| Complaints            | `/complaints`    |
| Resource Requisitions | `/requisitions`  |
| Events                | `/events`        |
| Notifications         | `/notifications` |
| Dashboard             | `/dashboard`     |
| Analytics             | `/analytics`     |
| Approval Workflows    | `/approvals`     |

## Analytics and Reporting

The system provides room utilization analytics through:

```text
GET /api/v1/analytics/room-utilization
```

Download room utilization reports in CSV format through:

```text
GET /api/v1/analytics/room-utilization/export
```

Date-range filters can be supplied to retrieve reports for a specific period.

## Health Monitoring

The backend provides health-check endpoints:

```text
GET /health
GET /health/db
```

These endpoints provide application and database connectivity status.

## Version Control

The project is maintained using Git and GitHub.

Repository: [Smart Campus – GitHub](https://github.com/hemak5151/Smart-Campus)

Development is organized into feature-based milestones, with changes committed and pushed regularly.

## Project Objective

The objective of Smart Campus is to provide a centralized, secure, and structured institutional operations platform that reduces manual administrative work, improves transparency, simplifies approval processes, and enables better utilization of institutional resources.
