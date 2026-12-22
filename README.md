# HR Admin Portal

A role-based Human Resource Management application built with **React 19, TypeScript, and Vite**. The portal provides a centralized interface for managing employees, attendance, departments, designations, employee types, and a **Maker–Checker** peer-approval workflow with **Audit History**, server-side pagination, responsive layouts, and Light/Dark theme support.

## 1. Project Modules

1. Dashboard
2. Employees
3. Employee Types
4. Departments
5. Designations
6. Attendance
7. Maker–Checker
8. Audit History

## 2. Roles & Permissions

| Feature / Module | Common | Maker | Checker |
|---|:---:|:---:|:---:|
| View Dashboard & HR Modules | ✅ | ✅ | ✅ |
| Add / Edit Attendance directly | ❌ | ✅ | ✅ |
| Submit Create / Update / Delete requests | ❌ | ✅ | ✅ |
| Access Maker–Checker queue | ❌ | ✅ | ✅ |
| Review & Approve / Reject pending requests | ❌ | ✅ | ✅ |
| View Audit History | ✅ | ✅ | ✅ |

> **Self-Approval Restriction (4-Eyes Rule):** A `MAKER` cannot review, approve, or reject their own submitted request—they can only **View** it. Another Maker (`maker2`) or a `CHECKER` can review and approve/reject it. The same rule applies to `CHECKER` requests.

## 3. Technology Stack

| Technology | Version | Purpose |
|---|---|---|
| React | 19.3.1 | Frontend UI development |
| React DOM | 19.3.1 | Rendering React components |
| TypeScript | 6.0.3 | Type safety |
| Vite | 8.3.8 | Development server and build tool |
| Astryx Design Core | 0.7.17 | Reusable UI components and theme provider |
| Astryx Theme Neutral | 0.7.17 | Theme package |
| Redux Toolkit | 2.15.0 | Global state management |
| React Redux | 9.3.1 | Redux integration |
| React Router DOM | 7.18.6 | Routing and navigation |
| Axios | 1.21.1 | API communication (Bearer token headers) |
| Tailwind CSS | 4.3.5 | Utility-first CSS framework |
| Lucide React | 1.77.0 | UI icons |
| Formik | 2.4.9 | Form management |
| Yup | 1.7.1 | Form validation |
| React Toastify | 11.2.0 | Toast notifications |

## 4. Key Features

### Server-Side Pagination
- Implemented server-side pagination using `page` and `limit` query parameters across Employees, Employee Types, Departments, Designations, Attendance, Maker–Checker, and Audit History.
- Accurate Audit History `effectiveTotal` calculation based on Approved and Rejected record counts.

### Maker–Checker & Audit History
- Pending requests (`/requests`) and reviewed audit records (`/audit-requests`) are maintained separately.
- Once approved or rejected, requests are removed from the pending queue and recorded in Audit History.
- Audit History supports old-versus-new data comparison, search, and status filtering (`ALL`, `APPROVED`, `REJECTED`).
- Pill-style action buttons with **Review** in Maker–Checker and **View** in Audit History.

### Form Validation
- Letters-only validation for First Name and Last Name with live input filtering (`/^[A-Za-z\s]+$/`).
- Email format validation and Indian mobile number validation (10-digit requirement with `+91` prefix).
- Backdated joining dates restricted during employee creation.

### Login & Responsive UI
- Token-based authentication (`POST /auth/login`) with Show/Hide password toggle, Enter-key navigation from Username to Password, and Light/Dark theme toggle.
- Two-row responsive mobile header for screens up to `520px` (Row 1: Menu toggle + title; Row 2: Avatar, name, role, theme toggle, logout).
- Astryx Design Core integration (`@astryxdesign/core`, `@astryxdesign/theme-neutral`, custom `astryx-themes`, Avatar, and DatePicker).

## 5. Maker–Checker Lifecycle

1. User logs in via `POST /auth/login` and receives a Bearer token and role.
2. A `MAKER` or `CHECKER` submits a Create, Update, or Delete request (`POST /requests`).
3. The request is saved with `PENDING` status without directly modifying master records.
4. Another authorized user (`maker2` or `CHECKER`—never the request creator) reviews the request and approves (`PATCH /requests/:id/approve`) or rejects (`PATCH /requests/:id/reject`) it with optional remarks.
5. The reviewed request moves from pending `/requests` to `/audit-requests`, and approved changes update the corresponding master record.

## 6. API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/auth/login` | User authentication & Bearer token issuance |
| `GET` | `/dashboard/summary` | Fetch dashboard counts & pending request metrics |
| `CRUD` | `/employees` | Manage employee records |
| `CRUD` | `/employee-types` | Manage employee types |
| `CRUD` | `/departments` | Manage departments |
| `CRUD` | `/designations` | Manage designations |
| `CRUD` | `/attendance` | Manage attendance records |
| `CRUD` | `/requests` | Create & fetch pending Maker–Checker requests |
| `PATCH` | `/requests/:id/approve` | Approve a pending peer request |
| `PATCH` | `/requests/:id/reject` | Reject a pending peer request |
| `GET` | `/audit-requests` | Fetch reviewed audit history |

## 7. Local Setup

### Prerequisites
- Node.js & npm
- Running PostgreSQL database (`localhost:5432`)
- Running [`hr-admin-backend`](https://github.com/mahabalii/hr-admin-backend) (`http://localhost:8080`)
