# Smart Campus – Integrated College Operations Automation System

## Table of Contents

- [Project Overview](#project-overview)
- [Key Features](#key-features)
- [User Roles](#user-roles)
- [Functional Modules](#functional-modules)
- [System Workflows](#system-workflows)
- [System Architecture](#system-architecture)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Database Setup](#database-setup)
- [Installation and Setup](#installation-and-setup)
- [Running the Application](#running-the-application)
- [API Documentation](#api-documentation)
- [Security and Access Control](#security-and-access-control)
- [Analytics and Reporting](#analytics-and-reporting)
- [Health Monitoring](#health-monitoring)
- [Development and Version Control](#development-and-version-control)
- [Project Objective](#project-objective)

---

## Project Overview

Smart Campus is a full-stack college operations automation system designed to simplify and streamline administrative and operational activities within an educational institution.

The application provides a centralized platform for administrators, Heads of Departments (HODs), faculty members, and staff to manage institutional resources, classroom and laboratory bookings, staff requests, infrastructure complaints, purchase requisitions, event proposals, approval workflows, and notifications.

It combines a React-based frontend, a FastAPI backend, and a MySQL relational database to provide structured workflows, centralized data management, and role-based access control.

The system is designed to reduce manual administrative work, improve coordination between departments, provide visibility into operational activities, and make institutional resource management more efficient.

## Key Features

- Centralized user and department management.
- Role-based and permission-based access control.
- Classroom and laboratory booking management.
- Booking availability checks and overlapping-booking conflict detection.
- Faculty and staff request management.
- Infrastructure complaint and maintenance tracking.
- Purchase and resource requisition management.
- Vendor, quotation, purchase order, and goods receipt records.
- Event proposal and approval management.
- Configurable multi-level approval workflows.
- In-app notifications and read/unread tracking.
- Management dashboard with operational summaries.
- Room utilization analytics and downloadable CSV reports.
- Audit logging for important system activities.
- Department-aware access and operational workflows.

## User Roles

The application supports four primary user roles.

| Role                     | Responsibilities                                                                      |
| ------------------------ | ------------------------------------------------------------------------------------- |
| Administrator            | Manage users, departments, permissions, and institution-wide operations.              |
| Head of Department (HOD) | Manage departmental activities and review or approve requests within the department.  |
| Faculty                  | Submit room bookings, staff requests, complaints, requisitions, and event proposals.  |
| Staff                    | Submit requests, report infrastructure issues, and manage assigned operational tasks. |

Access to application features and backend operations is controlled through role-based and permission-based authorization.

## Functional Modules

### 1. User and Role Management

This module provides centralized management of application users and their access privileges.

Features include:

- User authentication and session management.
- User account and profile management.
- Department assignment and management.
- Role-based access control.
- Permission-based API authorization.
- Secure password hashing.
- User activation and deactivation.

### 2. Classroom and Laboratory Booking

This module manages institutional spaces and their booking requests.

Features include:

- Classroom and laboratory booking management.
- Room availability and booking information.
- Booking request submission.
- Booking status tracking.
- Approval and rejection workflows.
- Detection of overlapping bookings.
- Room utilization reporting.

### 3. Faculty and Staff Request Management

This module provides a structured process for submitting and processing administrative requests.

Features include:

- Faculty and staff request submission.
- Request categorization and description.
- Request status tracking.
- Review and approval workflows.
- Request assignment and processing.
- Status updates and notifications.
- Staff task tracking.

### 4. Infrastructure Complaints and Maintenance

This module supports reporting and tracking infrastructure-related issues.

Features include:

- Infrastructure and maintenance complaint submission.
- Complaint categorization and status tracking.
- Complaint assignment to responsible staff.
- Maintenance task management.
- Task status updates.
- Complaint resolution tracking.

### 5. Purchase and Resource Requisition Management

This module manages institutional purchase and resource requirements.

Features include:

- Purchase and resource requisition submission.
- Item descriptions and quantity management.
- Estimated cost and justification records.
- Vendor management.
- Vendor quotation records.
- Purchase order tracking.
- Goods receipt records.
- Requisition review and approval workflows.

### 6. Event and Activity Management

This module manages institutional event proposals and their approval processes.

Features include:

- Event proposal submission.
- Event details and scheduling information.
- Venue and expected attendee information.
- Event review and approval.
- Approval status tracking.
- Event completion tracking.
- Participant and resource allocation records.

### 7. Notifications and Management Dashboard

This module provides users with notifications and a consolidated view of institutional activities.

Features include:

- Centralized in-app notifications.
- Read and unread notification tracking.
- Notification status updates.
- Dashboard summaries.
- Operational activity monitoring.
- Role-aware dashboard information.

## System Workflows

Smart Campus organizes institutional activities through structured workflows.

### Request Processing Workflow

1. A faculty member or staff member submits a request.
2. The backend validates the submitted information.
3. The request enters the appropriate review or approval process.
4. Authorized users review and take action on the request.
5. The request status is updated.
6. Relevant users receive notifications about the status change.

### Multi-Level Approval Workflow

The approval module supports configurable workflows with multiple approval steps.

1. A user submits an eligible request.
2. The system identifies the applicable approval workflow.
3. The request is presented to the authorized approver.
4. The approver reviews and approves or rejects the request.
5. If additional approval steps are configured, the request proceeds through the workflow.
6. The final approval status is reflected in the application.

### Complaint and Maintenance Workflow

1. A user submits an infrastructure complaint.
2. The complaint is recorded and made available for administrative review.
3. An authorized administrator or HOD assigns the complaint to responsible staff.
4. Assigned staff members access their tasks.
5. Staff update the task status as work progresses.
6. The complaint is tracked through resolution and closure.

### Resource Booking Workflow

1. A user submits a classroom or laboratory booking request.
2. The backend validates the requested booking details.
3. Existing bookings are checked for overlapping time periods.
4. The request proceeds through the applicable approval process.
5. The booking status is updated based on the approval decision.

## System Architecture

Smart Campus follows a frontend-backend architecture with a relational database.

**Frontend**

The React application provides the user interface, application navigation, dashboards, and module-specific operations.

**Backend**

The FastAPI application exposes RESTful APIs and handles authentication, authorization, request validation, business logic, and workflow processing.

**Database**

MySQL stores application records, user information, institutional resources, bookings, requests, approvals, and related operational data.

**ORM and Data Validation**

SQLAlchemy manages database interactions, while Pydantic handles request and response data validation.

**Authentication and Authorization**

JWT-based authentication and backend permission checks protect application operations.

### Application Flow

```text
             Users
               |
               v
       React Frontend
               |
               v
        FastAPI Backend
               |
       -----------------
       |       |       |
       v       v       v
   Security  Business  Workflows
   and RBAC   Logic    and Services
       |       |       |
       -----------------
               |
               v
       SQLAlchemy ORM
               |
               v
          MySQL 8.0
```

## Technology Stack

| Component           | Technology           |
| ------------------- | -------------------- |
| Frontend            | React 19             |
| Build Tool          | Vite                 |
| Routing             | React Router         |
| HTTP Client         | Axios                |
| UI Icons            | Lucide React         |
| Frontend Styling    | CSS                  |
| Backend Language    | Python               |
| Backend Framework   | FastAPI              |
| ORM                 | SQLAlchemy           |
| Data Validation     | Pydantic             |
| Database            | MySQL 8.0            |
| Database Driver     | PyMySQL              |
| Authentication      | JWT                  |
| Password Security   | Argon2               |
| Configuration       | Pydantic Settings    |
| Database Migrations | Alembic              |
| API Documentation   | OpenAPI / Swagger UI |
| Version Control     | Git and GitHub       |

## Project Structure

```text
Smart-Campus/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── routes/
│   │   │   │   ├── analytics.py
│   │   │   │   ├── approvals.py
│   │   │   │   ├── auth.py
│   │   │   │   ├── bookings.py
│   │   │   │   ├── complaints.py
│   │   │   │   ├── dashboard.py
│   │   │   │   ├── departments.py
│   │   │   │   ├── events.py
│   │   │   │   ├── notifications.py
│   │   │   │   ├── requisitions.py
│   │   │   │   ├── staff_requests.py
│   │   │   │   └── users.py
│   │   │   ├── dependencies.py
│   │   │   └── permissions.py
│   │   │
│   │   ├── core/
│   │   ├── db/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py
│   │
│   ├── scripts/
│   └── requirements.txt
│
├── database/
│   ├── schema.sql
│   └── seed_data.sql
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── README.md
└── .gitignore
```

The backend application is located in `backend/app/`. It is organized into API routes, dependencies, permissions, core configuration, database access, models, schemas, and services.

The frontend application is maintained separately in `frontend/`, while the `database/` directory contains the SQL schema and sample data scripts.

## Database Setup

The project uses **MySQL 8.0** with the database name `smart_campus_db`.

### 1. Create the database

Open the MySQL command-line client:

```powershell
mysql -u root -p
```

Create the database:

```sql
CREATE DATABASE smart_campus_db;
```

Select the database:

```sql
USE smart_campus_db;
```

### 2. Import the database schema

From the project root, execute:

```sql
SOURCE database/schema.sql;
```

The schema defines the database tables, relationships, constraints, indexes, and analytical views required by the application.

### 3. Configure initial user accounts

The sample seed data intentionally excludes the `users` table to avoid distributing password hashes or account credentials.

Create the required user accounts through the application's supported account setup process or an appropriate secure database initialization procedure.

The current sample records reference user IDs 1–5. Ensure those user records exist and correspond to the intended sample users before importing the seed data.

### 4. Import sample data

Execute:

```sql
SOURCE database/seed_data.sql;
```

The seed file contains sample records for departments, buildings, rooms, resources, bookings, requests, complaints, events, procurement records, notifications, approval workflows, and related tables.

**Important:** The sample data is intended for development and demonstration. Back up an existing database before importing it. `INSERT IGNORE` prevents certain duplicate-key insertions but does not synchronize existing records with the seed data.

### Database Files

| File                     | Description                                                                    |
| ------------------------ | ------------------------------------------------------------------------------ |
| `database/schema.sql`    | Database structure, relationships, constraints, indexes, and analytical views. |
| `database/seed_data.sql` | Sample records for development and demonstration.                              |

## Installation and Setup

### Prerequisites

Install the following before running the application:

- Python 3.10 or later.
- Node.js and npm.
- MySQL 8.0.
- Git.

### 1. Clone the repository

```powershell
git clone https://github.com/hemak5151/Smart-Campus.git
```

Navigate into the project:

```powershell
cd Smart-Campus
```

### 2. Configure the backend

Navigate to the backend directory:

```powershell
cd backend
```

Create a Python virtual environment:

```powershell
python -m venv .venv
```

Activate it:

```powershell
.\.venv\Scripts\Activate.ps1
```

If PowerShell blocks activation, run:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

Then activate the environment again:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install the backend dependencies:

```powershell
python -m pip install -r requirements.txt
```

Configure the required database connection and application settings using the backend environment configuration.

Do not commit environment files containing passwords, secrets, or credentials.

### 3. Configure the database

Ensure MySQL is running, create `smart_campus_db`, and import the schema and sample data as described in the [Database Setup](#database-setup) section.

## Running the Application

The frontend and backend must run in separate terminals.

### Backend

Open a terminal in the project root and navigate to the backend:

```powershell
cd backend
```

Activate the virtual environment:

```powershell
.\.venv\Scripts\Activate.ps1
```

Start the FastAPI server:

```powershell
python -m uvicorn app.main:app --reload
```

The backend will be available at:

```text
http://127.0.0.1:8000
```

### Frontend

Open another terminal in the project root:

```powershell
cd frontend
```

Install frontend dependencies:

```powershell
npm install
```

Start the Vite development server:

```powershell
npm run dev
```

The frontend will be available at:

```text
http://localhost:5173
```

## API Documentation

The backend exposes RESTful API endpoints under the base path:

```text
/api/v1
```

FastAPI automatically provides interactive API documentation through Swagger UI.

**Swagger UI:**

```text
http://127.0.0.1:8000/docs
```

**OpenAPI schema:**

```text
http://127.0.0.1:8000/openapi.json
```

### API Modules

| Module                | API Route               |
| --------------------- | ----------------------- |
| Authentication        | `/api/v1/auth`          |
| Users                 | `/api/v1/users`         |
| Departments           | `/api/v1/departments`   |
| Bookings              | `/api/v1/bookings`      |
| Staff Requests        | `/api/v1/requests`      |
| Complaints            | `/api/v1/complaints`    |
| Resource Requisitions | `/api/v1/requisitions`  |
| Events                | `/api/v1/events`        |
| Notifications         | `/api/v1/notifications` |
| Dashboard             | `/api/v1/dashboard`     |
| Analytics             | `/api/v1/analytics`     |
| Approval Workflows    | `/api/v1/approvals`     |

The available endpoints and request parameters can be explored through the interactive Swagger documentation.

## Security and Access Control

Security is implemented across the frontend and backend, with authorization enforced at the API level.

Key security measures include:

- JWT-based authentication.
- Password hashing using Argon2.
- Role-based access control.
- Permission-based authorization.
- Protected backend API endpoints.
- Department-aware access restrictions.
- Backend validation of incoming request data.
- Controlled access to approval and administrative operations.

Frontend navigation and visibility are not treated as security boundaries. Backend permission checks determine whether a user is authorized to perform an operation.

## Analytics and Reporting

The application provides operational analytics to support institutional monitoring and resource management.

Available analytics include:

- Room utilization analysis.
- Faculty and staff request statistics.
- Complaint tracking and analysis.
- Requisition statistics.
- Event activity analysis.
- Downloadable CSV reports for supported analytics.

### Room Utilization

The room utilization endpoint is:

```http
GET /api/v1/analytics/room-utilization
```

The corresponding CSV export endpoint is:

```http
GET /api/v1/analytics/room-utilization/export
```

Date-range filters can be supplied where supported to retrieve information for a specific reporting period.

## Health Monitoring

The backend provides health-check endpoints to monitor application and database connectivity.

**Application health:**

```http
GET /health
```

**Database health:**

```http
GET /health/db
```

These endpoints help verify whether the backend application is running and whether database connectivity is available.

## Development and Version Control

The project is maintained using Git and GitHub.

**Repository:** [Smart Campus – GitHub](https://github.com/hemak5151/Smart-Campus)

Development is organized into feature-based changes, with meaningful commits used to track implementation progress and maintain the project history.

Recommended development practices include:

- Keep frontend and backend responsibilities separated.
- Organize backend functionality into routes, models, schemas, and services.
- Enforce authorization on the backend.
- Validate application inputs.
- Keep database schema and sample data scripts version-controlled.
- Use environment variables for sensitive configuration.
- Avoid committing virtual environments, dependency folders, generated build files, or credentials.
- Test application workflows after significant changes.

## Project Objective

The objective of Smart Campus is to provide a centralized, secure, and structured institutional operations platform that reduces manual administrative work, improves coordination between departments, simplifies approval processes, increases operational transparency, and enables more effective utilization of institutional resources.
