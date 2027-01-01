# 🏫 Smart Campus

### Integrated College Operations Automation System

**A centralized platform for smarter campus administration, resource management, and institutional workflows.**

---

## 📌 Table of Contents

1. [Project Overview](#-project-overview)
2. [Key Features](#-key-features)
3. [User Roles](#-user-roles)
4. [Core Functional Modules](#-core-functional-modules)
5. [System Workflows](#-system-workflows)
6. [System Architecture](#-system-architecture)
7. [Technology Stack](#-technology-stack)
8. [Project Structure](#-project-structure)
9. [Database Setup](#-database-setup)
10. [Installation and Setup](#-installation-and-setup)
11. [Running the Application](#-running-the-application)
12. [API Documentation](#-api-documentation)
13. [Security and Access Control](#-security-and-access-control)
14. [Analytics and Reporting](#-analytics-and-reporting)
15. [Health Monitoring](#-health-monitoring)
16. [Additional Enhancement – Admission Management System](#-additional-enhancement--admission-management-system)
17. [Development and Version Control](#-development-and-version-control)
18. [Project Objective](#-project-objective)

---

## 🌐 Project Overview

**Smart Campus – Integrated College Operations Automation System** is a full-stack application designed to digitize, centralize, and streamline administrative and operational activities within an educational institution.

Traditional campus administration involves several interconnected activities, including managing institutional resources, reserving classrooms and laboratories, processing faculty and staff requests, resolving infrastructure complaints, handling procurement, and coordinating institutional events. When these activities are managed through disconnected or manual processes, they can lead to delays, inefficient coordination, and limited visibility into operational progress.

Smart Campus addresses these challenges through a centralized platform that connects administrators, Heads of Departments (HODs), faculty members, and staff through structured digital workflows.

The platform provides:

- Centralized user, department, and permission management.
- Classroom and laboratory booking with availability validation.
- Faculty and staff request processing.
- Infrastructure complaint and maintenance tracking.
- Purchase requisition and procurement management.
- Event proposal submission and approval.
- Configurable multi-level approval workflows.
- In-app notifications and administrative dashboards.
- Resource utilization analytics and reporting.
- Audit logging for important operational activities.

The application follows a full-stack architecture using **React, FastAPI, SQLAlchemy, and MySQL**, with backend APIs responsible for business logic, authorization, validation, and workflow processing.

### An Additional Project Enhancement

Beyond the original campus operations functionality, the platform has been extended with an **Admission Management System**.

This additional module introduces a dedicated admission portal with campus information, department exploration, placement visualizations, AI-powered admission assistance, eligibility checking, fee estimation, inquiry tracking, and Admission Officer management.

The admission functionality extends the existing platform into the student admission domain without replacing its primary campus operations purpose.

---

## ✨ Key Features

### Core Campus Operations

- Centralized user and department management.
- Role-based and permission-based access control.
- Classroom and laboratory booking management.
- Room availability checks and overlapping-booking conflict detection.
- Faculty and staff request management.
- Infrastructure complaint and maintenance tracking.
- Purchase and resource requisition management.
- Vendor, quotation, purchase order, and goods receipt records.
- Event proposal and approval management.
- Configurable multi-level approval workflows.
- In-app notifications with read/unread tracking.
- Role-aware management dashboards.
- Room utilization analytics and downloadable CSV reports.
- Audit logging for important system activities.
- Department-aware access and operational workflows.

### Additional Admission Management Features

- Dedicated student admission portal.
- Campus overview and department explorer.
- Interactive placement and achievement dashboards.
- AI-powered admission chatbot using Google Gemini.
- Preliminary eligibility checker.
- Department- and admission-route-based fee estimator.
- Admission inquiry submission and tracking.
- Admission Officer inquiry management.
- Inquiry status updates, assignment, and follow-up management.
- Application conversion and management.

---

## 👥 User Roles

The core campus operations application supports four primary institutional roles.

| Role                     | Responsibilities                                                                           |
| ------------------------ | ------------------------------------------------------------------------------------------ |
| Administrator            | Manages users, departments, permissions, and institution-wide operations.                  |
| Head of Department (HOD) | Oversees departmental activities and reviews or approves requests within the department.   |
| Faculty                  | Submits classroom bookings, staff requests, complaints, requisitions, and event proposals. |
| Staff                    | Submits operational requests, reports infrastructure issues, and manages assigned tasks.   |

Access to application features and backend operations is controlled through role-based and permission-based authorization.

The additional admission module introduces a dedicated **Admission Officer** role for managing prospective student inquiries and related application workflows.

---

## ⚙️ Core Functional Modules

The following modules form the primary Smart Campus implementation.

### 1. User and Role Management

This module provides centralized management of application users and their access privileges.

**Implementation features:**

- User authentication and session management.
- User account and profile management.
- Department assignment and management.
- Role-based access control.
- Permission-based API authorization.
- Secure password hashing using Argon2.
- User activation and deactivation.

The backend validates user permissions before allowing access to protected operations. This ensures that administrative actions and departmental operations are restricted to authorized users.

### 2. Classroom and Laboratory Booking

This module manages institutional spaces and their booking requests.

**Implementation features:**

- Classroom and laboratory booking management.
- Room availability and booking information.
- Booking request submission.
- Booking status tracking.
- Approval and rejection workflows.
- Detection of overlapping bookings.
- Room utilization reporting.

The booking workflow validates submitted booking information and checks existing reservations for conflicting time periods before processing the request. This helps prevent overlapping reservations and improves resource utilization.

### 3. Faculty and Staff Request Management

This module provides a structured process for submitting and processing administrative requests.

**Implementation features:**

- Faculty and staff request submission.
- Request categorization and description.
- Request status tracking.
- Review and approval workflows.
- Request assignment and processing.
- Status updates and notifications.
- Staff task tracking.

Requests are stored centrally and processed through the applicable review workflow. Authorized users can review submissions, take action, and update their progress, while requesters can monitor their requests.

### 4. Infrastructure Complaints and Maintenance

This module supports reporting and tracking infrastructure-related issues across the institution.

**Implementation features:**

- Infrastructure and maintenance complaint submission.
- Complaint categorization and status tracking.
- Complaint assignment to responsible staff.
- Maintenance task management.
- Task status updates.
- Complaint resolution tracking.

The complaint workflow connects issue reporting with administrative review and task assignment. Assigned staff can update maintenance progress, allowing the complaint to be tracked through resolution and closure.

### 5. Purchase and Resource Requisition Management

This module manages institutional purchase and resource requirements.

**Implementation features:**

- Purchase and resource requisition submission.
- Item descriptions and quantity management.
- Estimated cost and justification records.
- Vendor management.
- Vendor quotation records.
- Purchase order tracking.
- Goods receipt records.
- Requisition review and approval workflows.

The module maintains structured records throughout the requisition and procurement process, supporting traceability from the initial resource request to subsequent purchasing activities.

### 6. Event and Activity Management

This module manages institutional event proposals and their approval processes.

**Implementation features:**

- Event proposal submission.
- Event details and scheduling information.
- Venue and expected attendee information.
- Event review and approval.
- Approval status tracking.
- Event completion tracking.
- Participant and resource allocation records.

Event proposals are processed through the applicable approval workflow. Authorized users can review proposals and update their status, while the system maintains the information required to coordinate institutional activities.

### 7. Notifications and Management Dashboard

This module provides users with notifications and a consolidated view of institutional activities.

**Implementation features:**

- Centralized in-app notifications.
- Read and unread notification tracking.
- Notification status updates.
- Dashboard summaries.
- Operational activity monitoring.
- Role-aware dashboard information.

The dashboard presents operational information relevant to the user's role, while notifications help users stay informed about important request and workflow updates.

---

## 🔄 System Workflows

Smart Campus organizes institutional activities through structured workflows that connect users, requests, approvers, and administrative operations.

### 1. Request Processing Workflow

1. A faculty member or staff member submits a request.
2. The backend validates the submitted information.
3. The request enters the appropriate review or approval process.
4. Authorized users review and take action on the request.
5. The request status is updated based on the action taken.
6. Relevant users receive notifications about the status change.

### 2. Multi-Level Approval Workflow

The approval module supports configurable workflows with multiple approval steps.

1. A user submits an eligible request.
2. The system identifies the applicable approval workflow.
3. The request is presented to the authorized approver.
4. The approver reviews and approves or rejects the request.
5. If additional approval steps are configured, the request proceeds through the workflow.
6. The final approval status is reflected in the application.

### 3. Complaint and Maintenance Workflow

1. A user submits an infrastructure complaint.
2. The complaint is recorded and made available for administrative review.
3. An authorized administrator or HOD assigns the complaint to responsible staff.
4. Assigned staff members access their tasks.
5. Staff update the task status as work progresses.
6. The complaint is tracked through resolution and closure.

### 4. Resource Booking Workflow

1. A user submits a classroom or laboratory booking request.
2. The backend validates the requested booking details.
3. Existing bookings are checked for overlapping time periods.
4. The request proceeds through the applicable approval process.
5. The booking status is updated based on the approval decision.

### 5. Procurement Workflow

1. An authorized user submits a resource requisition.
2. The system records the requested items, quantities, estimated costs, and justification.
3. The requisition enters the applicable review and approval process.
4. Procurement-related records, such as vendor quotations and purchase orders, are maintained.
5. Goods receipt information is recorded as applicable.
6. The requisition and associated procurement progress can be tracked.

---

## 🏗️ System Architecture

Smart Campus follows a **frontend-backend architecture** supported by a relational database.

### Frontend

The React application provides the user interface, application navigation, dashboards, and module-specific operations.

### Backend

The FastAPI application exposes RESTful APIs and handles:

- Authentication and authorization.
- Request and response validation.
- Business logic and data processing.
- Approval workflow execution.
- Department-aware access restrictions.
- Database operations and reporting.

### Database

MySQL stores application records, user information, institutional resources, bookings, requests, approvals, and related operational data.

### ORM and Data Validation

SQLAlchemy manages database interactions, while Pydantic handles request and response data validation.

### Authentication and Authorization

JWT-based authentication and backend permission checks protect application operations.

### Application Flow

```text
                    SMART CAMPUS
                         |
                         v
                       Users
                         |
                         v
                  React Frontend
                         |
                    REST APIs
                         |
                         v
                  FastAPI Backend
                         |
          +--------------+--------------+
          |              |              |
          v              v              v
       Security       Business       Workflow
       and RBAC        Logic         Processing
          |              |              |
          +--------------+--------------+
                         |
                         v
                   SQLAlchemy ORM
                         |
                         v
                     MySQL 8.0
```

The additional Admission Management module follows the same general frontend-backend approach. Its chatbot also communicates with the Google Gemini API through the backend.

---

## 🧰 Technology Stack

| Component                          | Technology           |
| ---------------------------------- | -------------------- |
| Frontend                           | React 19             |
| Build Tool                         | Vite                 |
| Routing                            | React Router         |
| HTTP Client                        | Axios                |
| UI Icons                           | Lucide React         |
| Frontend Styling                   | CSS                  |
| Backend Language                   | Python               |
| Backend Framework                  | FastAPI              |
| ORM                                | SQLAlchemy           |
| Data Validation                    | Pydantic             |
| Database                           | MySQL 8.0            |
| Database Driver                    | PyMySQL              |
| Authentication                     | JWT                  |
| Password Security                  | Argon2               |
| Configuration                      | Pydantic Settings    |
| Database Migrations                | Alembic              |
| API Documentation                  | OpenAPI / Swagger UI |
| AI Integration (Additional Module) | Google Gemini API    |
| Version Control                    | Git and GitHub       |

---

## 📁 Project Structure

The core application is organized into separate frontend, backend, and database directories.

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
│   │   │   │   ├── users.py
│   │   │   │   ├── admissions.py
│   │   │   │   └── admission_chatbot.py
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
│   │   ├── admission/
│   │   │   ├── AdmissionChatbot.jsx
│   │   │   └── AdmissionTools.jsx
│   │   ├── StudentAdmission.jsx
│   │   └── ...
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── README.md
└── .gitignore
```

The backend application is organized into API routes, dependencies, permissions, core configuration, database access, models, schemas, and services.

The frontend application is maintained separately, while the `database/` directory contains the SQL schema and sample data scripts.

The admission-related files shown above represent the additional functionality; the exact placement of components should follow the current source tree.

---

## 🗄️ Database Setup

The core project uses **MySQL 8.0** with the database name `smart_campus_db`.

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

---

## 🚀 Installation and Setup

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

Ensure MySQL is running, create `smart_campus_db`, and import the schema and sample data as described in the Database Setup section.

### 4. Configure the additional admission chatbot

The admission chatbot requires a valid Google Gemini API key.

Configure the following variables in the backend `.env` file:

```env
GEMINI_API_KEY=your_api_key
GEMINI_MODEL=your_supported_gemini_model
```

Use a model identifier supported by the configured Gemini API. Keep the API key private and never commit it to GitHub.

---

## ▶️ Running the Application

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

---

## 📡 API Documentation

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

### Core Campus API Modules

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

### Additional Admission API Endpoints

| Method | Endpoint                                   | Purpose                                                       |
| ------ | ------------------------------------------ | ------------------------------------------------------------- |
| GET    | `/api/v1/departments/admission-options`    | Retrieve department options for the admission portal.         |
| POST   | `/api/v1/admissions/inquiries`             | Submit a student admission inquiry.                           |
| GET    | `/api/v1/admissions/track/{tracking_code}` | Retrieve inquiry information using a tracking code and email. |
| POST   | `/api/v1/admission-chatbot/chat`           | Send a message to the AI admission assistant.                 |

The admission module also provides protected operations for Admission Officer inquiry management, follow-ups, and application handling.

The interactive Swagger documentation provides the complete available endpoint list, request schemas, and response details.

---

## 🔐 Security and Access Control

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
- Protected Admission Officer operations for admission records.
- Environment-based configuration for sensitive API credentials.

Frontend navigation and visibility are not treated as security boundaries. Backend permission checks determine whether a user is authorized to perform an operation.

---

## 📊 Analytics and Reporting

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

### Admission Analytics

The additional admission module provides administrative visibility into admission inquiries and their processing.

Admission-related management includes:

- Inquiry listing and search.
- Inquiry status monitoring.
- Assignment and follow-up management.
- Application conversion and management.

The admission analytics and management functionality is separate from the core campus operations analytics.

---

## ❤️ Health Monitoring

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

---

## 🎓 Additional Enhancement – Admission Management System

The Admission Management System is an additional functionality developed on top of the original Smart Campus operations platform.

It introduces a dedicated portal for prospective students and a management workflow for Admission Officers.

The enhancement demonstrates how the platform can be extended to support another important institutional process while retaining its original campus operations modules.

### 1. Premium Admission Portal

A dedicated admission interface provides prospective students with access to campus and admission-related information.

**Features:**

- Dedicated admission portal interface.
- Campus overview.
- Department exploration.
- Placement and achievement information.
- Integrated admission tools.
- Inquiry submission and tracking.

### 2. Campus Overview and Department Explorer

The portal provides an organized view of institutional information.

**Features:**

- Campus information and overview.
- Department-wise information.
- Department exploration interface.
- Placement and achievement highlights.

This allows prospective students to explore institutional information from a centralized admission portal.

### 3. Interactive Placement and Achievement Dashboard

The placement dashboard presents placement-related information through interactive visualizations.

**Features:**

- Placement statistics.
- Department-wise placement comparisons.
- Year-wise placement information.
- Interactive graphs and filters.
- Achievement-oriented visual summaries.

The dashboard supports visual exploration of placement information. Any demonstration or sample figures should be identified as illustrative rather than presented as verified institutional statistics.

### 4. AI-Powered Admission Chatbot

The admission chatbot integrates the **Google Gemini API** to provide conversational admission assistance.

**Implementation features:**

- Natural-language admission queries.
- Gemini API integration through the backend.
- Campus and department context supplied to the assistant.
- Conversational history for follow-up questions.
- Structured API responses for frontend display.

The chatbot helps prospective students understand admission-related information through a conversational interface.

### 5. Eligibility Checker

The eligibility checker provides a preliminary assessment based on the student's entered academic details.

**Features:**

- Academic qualification selection.
- Stream and subject information.
- Marks and category inputs.
- Entrance examination information.
- Preliminary eligibility feedback.

The result is indicative and intended for guidance. Final eligibility must be determined using the institution's applicable admission rules and official criteria.

### 6. Admission Fee Estimator

The fee estimator provides a structured estimate of admission-related expenses.

**Features:**

- Department selection.
- Admission route selection.
- Distinct illustrative fee structures for KCET, COMEDK, and Management.
- Department-based technical and non-technical fee categories.
- Recurring annual charges.
- One-time admission and registration charges.
- Optional hostel expenses.
- Four-year fee breakdown.

The estimator provides illustrative planning figures. It is not an official fee quotation, and actual fees must be confirmed using the institution's published fee structure.

### 7. Inquiry Submission and Tracking

This module allows prospective students to submit admission inquiries and monitor their progress.

**Features:**

- Student inquiry submission.
- Student name, email, phone, program, and qualification details.
- Unique inquiry tracking code generation.
- Inquiry tracking using the tracking code and registered email.
- Inquiry status visibility.

The tracking mechanism allows students to retrieve their inquiry information without requiring direct access to the administrative system.

### 8. Admission Officer Inquiry Management

A dedicated Admission Officer workflow supports administrative processing of student inquiries.

**Features:**

- Protected Admission Officer access.
- Inquiry listing and search.
- Inquiry detail retrieval.
- Inquiry status updates.
- Inquiry assignment.
- Follow-up record management.
- Conversion of inquiries into applications.
- Application listing and updates.

The workflow connects prospective student submissions with administrative inquiry processing and application management.

### Admission Workflow

```text
          Prospective Student
                  |
                  v
          Admission Portal
                  |
        +---------+---------+
        |         |         |
        v         v         v
     Campus   Eligibility   Fee
   Information  Checker   Estimator
        |         |         |
        +---------+---------+
                  |
                  v
          Submit Inquiry
                  |
                  v
          Generate Tracking
                 Code
                  |
                  v
          Admission Officer
                  |
        +---------+---------+
        |         |         |
        v         v         v
      Review   Assignment  Follow-ups
        |
        v
   Status Updates
        |
        v
 Application Conversion
        |
        v
 Application Management
```

---

## 💻 Development and Version Control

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

---

## 🎯 Project Objective

The primary objective of Smart Campus is to provide a centralized, secure, and structured institutional operations platform that reduces manual administrative work, improves coordination between departments, simplifies approval processes, increases operational transparency, and enables more effective utilization of institutional resources.

The additional Admission Management System extends the platform by introducing a dedicated student admission experience, AI-powered assistance, preliminary eligibility assessment, fee estimation, and structured inquiry processing.

Together, these capabilities demonstrate a broader approach to campus digitalization: **automating internal institutional operations while extending the platform to support prospective students and admission administration.**

---

### Project Highlights

| Area                      | Contribution                                                |
| ------------------------- | ----------------------------------------------------------- |
| Campus Operations         | Centralized institutional workflows and resource management |
| Workflow Automation       | Structured request processing and multi-level approvals     |
| Access Control            | Role-based and permission-based authorization               |
| Resource Management       | Booking, complaints, requisitions, and procurement          |
| Administrative Visibility | Dashboards, notifications, and analytics                    |
| Admission Enhancement     | Dedicated student admission portal and inquiry workflow     |
| AI Integration            | Gemini-powered admission assistance                         |
| Student Services          | Eligibility guidance, fee estimation, and inquiry tracking  |

**Smart Campus – Connecting campus operations, institutional workflows, and student admission through one integrated platform.**
