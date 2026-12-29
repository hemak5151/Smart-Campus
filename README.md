# Smart Campus – Integrated College Operations Automation System

A centralized web-based platform for managing academic and administrative operations within an educational institution. Smart Campus brings together campus resources, requests, complaints, procurement, approvals, staff assignments, notifications, and analytics through role-based workflows.

## Table of Contents

1. [Project Overview](#project-overview)
2. [Key Features](#key-features)
3. [User Roles](#user-roles)
4. [Application Modules](#application-modules)
5. [Core Workflows](#core-workflows)
6. [System Architecture](#system-architecture)
7. [Technology Stack](#technology-stack)
8. [Project Structure](#project-structure)
9. [Database Setup](#database-setup)
10. [Installation and Setup](#installation-and-setup)
11. [Running the Application](#running-the-application)
12. [API Documentation](#api-documentation)
13. [Security and Authorization](#security-and-authorization)
14. [Analytics and Reporting](#analytics-and-reporting)

---

## Project Overview

Smart Campus is an integrated college operations automation system designed to simplify and streamline institutional activities.

The platform provides a centralized environment for managing users, departments, classrooms, laboratories, bookings, faculty and staff requests, infrastructure complaints, resource requisitions, events, approval workflows, and notifications.

It follows a role-based access control model with permission-based authorization, allowing different categories of users to access the operations relevant to their responsibilities.

The system combines a React frontend, FastAPI backend, and MySQL database to provide an integrated application for campus administration and operational coordination.

## Key Features

- **User and Department Management:** Centralized management of institutional users, roles, permissions, and departments.
- **Room and Laboratory Booking:** Manage institutional spaces, submit booking requests, process approvals, and prevent overlapping bookings.
- **Staff Request Management:** Submit, review, process, and track faculty and staff requests.
- **Complaint and Maintenance Management:** Record infrastructure complaints, assign maintenance responsibilities, and track resolution.
- **Resource and Purchase Requisitions:** Manage procurement requests, item details, estimated costs, vendors, quotations, and purchase records.
- **Event Management:** Handle institutional event proposals, reviews, approvals, and completion tracking.
- **Approval Workflows:** Support structured, multi-level approval processes with designated approvers and permission checks.
- **Staff Assigned Work:** Provide staff members with a dedicated interface for viewing and updating assigned operational tasks.
- **Notifications:** Maintain in-app notifications and read/unread status.
- **Management Dashboard:** Present relevant campus statistics and operational summaries.
- **Analytics and Reporting:** Provide operational analytics and downloadable reports.
- **Audit Logging:** Maintain records of important system activities.

## User Roles

Smart Campus supports four primary roles.

| Role | Responsibilities |
|---|---|
| ADMIN | Manage users, roles, permissions, departments, and institutional operations. |
| HOD | Review departmental activities, coordinate resources, and participate in authorized approval operations. |
| FACULTY | Submit and track bookings, requests, complaints, requisitions, and event proposals. |
| STAFF | Access campus services, submit relevant requests, and handle work assigned through operational workflows. |

Access to application operations is controlled through role-based and permission-based authorization.

## Application Modules

### 1. User and Role Management

Provides centralized user and access management.

- Manage institutional users.
- Organize users according to their assigned roles.
- Support role-based access control (RBAC).
- Apply permission-based authorization.
- Secure authentication using JWT.
- Manage institutional departments.

### 2. Room and Laboratory Booking

Handles the management and allocation of campus spaces.

- Manage classrooms, laboratories, and other institutional spaces.
- Submit room and laboratory booking requests.
- Track booking information and processing status.
- Support authorized booking approval and rejection.
- Detect overlapping bookings to prevent scheduling conflicts.
- Provide room utilization information for analytics.

### 3. Faculty and Staff Request Management

Provides a structured process for handling institutional requests.

- Submit faculty and staff requests.
- Maintain request categories and descriptions.
- Track request status and review information.
- Support approval, rejection, and completion operations.
- Integrate request processing with notifications.
- Support assigned operational work where applicable.

### 4. Infrastructure Complaints and Maintenance

Centralizes campus infrastructure and maintenance activities.

- Submit infrastructure and maintenance complaints.
- Track complaint status.
- Provide complaint-management interfaces for authorized users.
- Assign maintenance responsibilities to staff members.
- Allow assigned staff to access their maintenance tasks.
- Update task status as work progresses.
- Track complaints through resolution and closure.

### 5. Purchase and Resource Requisition Management

Handles institutional purchase and resource requirements.

- Submit purchase and resource requisitions.
- Maintain item descriptions, quantities, estimated costs, and justifications.
- Manage vendor-related information and quotations.
- Track purchase orders and goods receipts.
- Support requisition review and approval.
- Provide assigned operational work through the staff task interface where applicable.

### 6. Event and Activity Management

Supports institutional event proposals and their approval processes.

- Submit institutional event proposals.
- Record event details, venues, dates, and expected attendees.
- Review and approve or reject event requests.
- Track event processing and completion.
- Maintain event-related participant and resource information.
- Support assigned event-related work where applicable.

### 7. Approval Workflow Management

Provides a centralized mechanism for processing approval-related operations.

- Support approval workflows for staff requests, requisitions, and events.
- Organize approval activities into structured workflow steps.
- Associate workflow steps with designated approver roles or individuals.
- Validate authorization before approval actions.
- Track approval-related status changes.
- Integrate approval processing with the corresponding application modules.

### 8. Staff Assigned Work

Provides staff members with a dedicated workspace for operational responsibilities.

- Retrieve tasks assigned to the authenticated staff member.
- Display assigned work originating from supported operational modules.
- Support assigned work associated with complaints, staff requests, requisitions, and events.
- Allow staff members to update task status.
- Enforce assignment ownership when retrieving and updating tasks.
- Display assigned-work information on the staff dashboard.

### 9. Notifications

Keeps users informed about relevant application activities.

- Provide centralized in-app notifications.
- Retrieve unread notifications.
- Track notification read and unread status.
- Allow users to mark notifications as read.
- Display unread notification counts in the application interface.
- Refresh unread notification information periodically.

### 10. Management Dashboard

Provides an overview of campus operations.

- Display relevant operational statistics.
- Present room and booking information.
- Show pending staff requests.
- Display open complaints.
- Provide pending requisition and event information.
- Adapt dashboard information and navigation according to user roles.

### 11. Analytics and Reporting

Provides analytical information about institutional operations.

The application includes analytics for:

- Room utilization
- Staff requests
- Complaints
- Requisitions
- Events

Supported reporting functionality also includes export operations for retrieving analytical information.

## Core Workflows

### Staff Request Workflow

1. A faculty member or staff member submits a request.
2. The request becomes available to authorized users for review.
3. The request is processed through the applicable approval or management workflow.
4. Where operational work is assigned, the responsible staff member can access it through My Tasks.
5. The assigned staff member updates the task status.

### Complaint and Maintenance Workflow

1. An authorized user submits an infrastructure or maintenance complaint.
2. The complaint is displayed in the complaint-management interface.
3. An administrator or authorized management user assigns the complaint to a staff member.
4. The assigned staff member accesses the complaint through My Tasks.
5. The staff member updates the task status as maintenance work progresses.

### Requisition Workflow

1. A user submits a resource or purchase requisition.
2. The requisition is made available for the applicable review process.
3. Authorized users perform the required approval actions.
4. The application maintains the requisition's workflow status.
5. Assigned operational work can be accessed through the staff task interface where applicable.

### Event Approval Workflow

1. An event proposal is submitted through the application.
2. The proposal enters the applicable approval process.
3. Authorized users review and process the request.
4. The application maintains the event's processing status.
5. Related assigned work can be handled through the staff task interface where applicable.

### Staff Assigned Work Workflow

1. An operational item is assigned to a staff member.
2. The backend makes the assigned item available through the corresponding My Tasks API.
3. The staff member retrieves their assigned work.
4. The staff member updates the status of the task.
5. The updated status is reflected in the relevant operational module.

## System Architecture

Smart Campus follows a layered frontend-backend-database architecture.

```text
                 USERS
                   |
                   v
        +----------------------+
        |   React Frontend    |
        |                      |
        | Role-Based Interface |
        | Application Modules  |
        +----------------------+
                   |
                   | REST API Requests
                   v
        +----------------------+
        |    FastAPI Backend   |
        |                      |
        | API Routes           |
        | Authentication       |
        | Authorization        |
        | Business Logic       |
        | Request Validation   |
        +----------------------+
                   |
                   v
        +----------------------+
        |    SQLAlchemy ORM    |
        +----------------------+
                   |
                   v
        +----------------------+
        |     MySQL 8.0        |
        |                      |
        | Institutional Data   |
        | Operational Records  |
        | Workflow Information |
        +----------------------+
```

### Frontend Layer

The frontend is responsible for the application's user interface and user interactions.

- Developed using React and JavaScript.
- Uses JSX for component-based interface development.
- Uses Vite for development and production build tooling.
- Uses React Router for frontend routing support.
- Uses Axios for HTTP communication.
- Uses Lucide React for interface icons.
- Uses CSS for styling and layout.
- Provides role-aware navigation and module-specific interfaces.

### Backend Layer

The backend handles API operations, application logic, authentication, and authorization.

- Developed using Python and FastAPI.
- Organizes functionality through modular API routes.
- Uses SQLAlchemy for database operations.
- Uses Pydantic for request and response validation.
- Uses JWT-based authentication.
- Uses permission dependencies to protect authorized operations.
- Provides REST APIs for the frontend.

### Database Layer

MySQL provides persistent relational data storage.

- Stores institutional and operational information.
- Maintains relationships between application entities.
- Supports structured database queries.
- Is accessed through SQLAlchemy.

## Technology Stack

| Category | Technology |
|---|---|
| Frontend Framework | React 19 |
| Frontend Build Tool | Vite 8 |
| Programming Languages | JavaScript, Python |
| UI Markup | JSX |
| Frontend Routing | React Router |
| HTTP Communication | Axios |
| Icon Library | Lucide React |
| Linting | Oxlint |
| Styling | CSS |
| Backend Framework | FastAPI |
| ORM | SQLAlchemy |
| Data Validation | Pydantic |
| Database | MySQL 8.0 |
| Database Driver | PyMySQL |
| Database Migrations | Alembic |
| Authentication | JWT |
| Password Hashing | Argon2 |
| Configuration | Python dotenv, Pydantic Settings |
| API Documentation | OpenAPI, Swagger UI |
| Version Control | Git and GitHub |

## Project Structure

The repository separates the frontend, backend, and database resources.

```text
Smart-Campus/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── routes/
│   │   │   └── dependencies.py
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── db/
│   │   ├── core/
│   │   └── main.py
│   │
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── UsersPage.jsx
│   │   ├── DepartmentsPage.jsx
│   │   ├── BookingsPage.jsx
│   │   ├── StaffRequestsPage.jsx
│   │   ├── ComplaintsPage.jsx
│   │   ├── RequisitionsPage.jsx
│   │   ├── EventsPage.jsx
│   │   ├── ApprovalWorkflowsPage.jsx
│   │   ├── AnalyticsPage.jsx
│   │   ├── MyTasksPage.jsx
│   │   └── NotificationsPage.jsx
│   │
│   ├── package.json
│   ├── vite.config.js
│   └── index.html
│
├── database/
│   ├── schema.sql
│   └── seed_data.sql
│
├── README.md
└── .gitignore
```

The tree highlights the principal application components and directories. Additional module-specific components and supporting files are maintained in their respective directories.

## Database Setup

Smart Campus uses **MySQL 8.0** with the database name `smart_campus_db`.

### 1. Create the Database

Open MySQL and execute:

```sql
CREATE DATABASE smart_campus_db;
```

### 2. Import the Database Schema

From the project root, open the MySQL command-line client:

```bash
mysql -u root -p
```

Select the database and import the schema:

```sql
USE smart_campus_db;
SOURCE database/schema.sql;
```

The schema file contains the database table definitions, relationships, constraints, indexes, and seven analytical views.

### 3. Configure Initial User Accounts

The sample seed data intentionally excludes the `users` table to avoid distributing password hashes or account credentials.

Before importing the sample data, create the required user accounts securely.

The sample records reference user IDs 1–5. Ensure those IDs exist and correspond to the intended sample users before importing the seed data.

### 4. Import Sample Data

From the MySQL command-line client, execute:

```sql
SOURCE database/seed_data.sql;
```

The sample data contains records for supported institutional and operational areas, including:

- Departments
- Buildings and rooms
- Resources
- Bookings
- Requests
- Complaints
- Events
- Procurement records
- Notifications
- Approval workflows

**Important:** The sample data is intended for development and demonstration. Back up an existing database before importing it. `INSERT IGNORE` helps avoid duplicate-key insertions, but it does not synchronize existing records with the sample data.

### Database Files

| File | Description |
|---|---|
| `database/schema.sql` | Database structure, relationships, constraints, indexes, and analytical views. |
| `database/seed_data.sql` | Sample database records for development and demonstration. |

## Installation and Setup

### Prerequisites

Install the following:

- Python
- Node.js and npm
- MySQL Server 8.0
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/hemak5151/Smart-Campus.git
cd Smart-Campus
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv .venv
```

Activate it using Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install the backend dependencies:

```bash
python -m pip install -r requirements.txt
```

Configure the required database connection and application settings in the backend environment configuration.

Ensure that MySQL is running and the database has been created and initialized before starting the backend.

### 3. Frontend Setup

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install frontend dependencies:

```bash
npm install
```

## Running the Application

Both the backend and frontend must be running to use the application.

### Start the Backend

From the `backend` directory, activate the virtual environment and run:

```bash
python -m uvicorn app.main:app --reload
```

Backend URL:

```text
http://127.0.0.1:8000
```

### Start the Frontend

From the `frontend` directory, run:

```bash
npm run dev
```

Vite starts the development server and displays the frontend URL in the terminal.

The default development URL is:

```text
http://localhost:5173
```

Open the URL in a browser to access Smart Campus.

### Frontend Development Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Starts the Vite development server. |
| `npm run build` | Creates the production frontend build. |
| `npm run preview` | Previews the production build locally. |
| `npm run lint` | Runs Oxlint on the frontend codebase. |

The frontend uses the React Vite plugin and supports Hot Module Replacement (HMR) during development.

## API Documentation

The backend exposes REST API endpoints under the common prefix:

```text
/api/v1
```

FastAPI generates interactive API documentation using OpenAPI.

Once the backend is running, access:

**Swagger UI**

```text
http://127.0.0.1:8000/docs
```

**OpenAPI Schema**

```text
http://127.0.0.1:8000/openapi.json
```

Swagger UI allows developers to:

- Explore available API endpoints.
- Review request and response schemas.
- Inspect endpoint parameters.
- Understand authentication requirements.
- Test supported API operations.

### API Modules

| Module | API Route Prefix |
|---|---|
| Authentication | `/auth` |
| Users | `/users` |
| Departments | `/departments` |
| Rooms | `/rooms` |
| Bookings | `/bookings` |
| Staff Requests | `/requests` |
| Complaints | `/complaints` |
| Requisitions | `/requisitions` |
| Events | `/events` |
| Notifications | `/notifications` |
| Dashboard | `/dashboard` |
| Analytics | `/analytics` |
| Approval Workflows | `/approvals` |

## Security and Authorization

Security is integrated into the application's backend architecture.

- **JWT Authentication:** Authenticates users and supports protected API access.
- **Role-Based Access Control:** Organizes application access according to user roles.
- **Permission-Based Authorization:** Restricts protected operations according to assigned permissions.
- **Password Security:** Uses password hashing to protect stored credentials.
- **Request Validation:** Uses Pydantic schemas to validate API data.
- **Protected API Operations:** Applies authentication and authorization dependencies to protected endpoints.
- **Task Ownership Validation:** Restricts staff task retrieval and status updates to the assigned staff member.
- **Approval Authorization:** Validates permissions before processing approval actions.

The backend enforces authorization rules so that access restrictions are not dependent solely on frontend navigation or interface visibility.

## Analytics and Reporting

Smart Campus provides analytical functionality for monitoring campus operations.

Available analytics areas include:

- Room utilization
- Staff requests
- Complaints
- Requisitions
- Events

The room utilization API supports retrieving analytical information and exporting reports.

**Room utilization report:**

```http
GET /api/v1/analytics/room-utilization
```

**Export room utilization report:**

```http
GET /api/v1/analytics/room-utilization/export
```

Date-range filters can be supplied to retrieve reports for a specific period.

## Health Monitoring

The backend provides health-check endpoints:

```http
GET /health
GET /health/db
```

These endpoints provide application and database connectivity information.

## Development and Version Control

The project uses Git and GitHub for source-code management.

Repository: https://github.com/hemak5151/Smart-Campus

Frontend and backend functionality are maintained in separate application directories, while database schema and sample data are maintained independently.

---

## Project Objective

The objective of Smart Campus is to provide a centralized, secure, and structured institutional operations platform that reduces manual administrative work, improves transparency, streamlines approval processes, coordinates operational responsibilities, and supports effective utilization of institutional resources.

## Author

**Hema K**

**Project:** Smart Campus – Integrated College Operations Automation System

**Repository:** https://github.com/hemak5151/Smart-Campus