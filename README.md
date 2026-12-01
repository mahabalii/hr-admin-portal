# HR Admin Portal

A role-based Human Resource Management application built using **React 19, TypeScript, and Vite**. The portal provides a centralized interface for managing employee records, attendance, departments, designations, employee types, and Maker–Checker approval workflows.

The application includes role-based access control, server-side pagination, Audit History, responsive layouts, and Light/Dark theme support. Mockoon is used as the mock REST API server.

## 1. Project Overview

The HR Admin Portal supports three user roles:

### Common
- View all HR modules.
- Add attendance records directly.
- View Audit History.
- Cannot access Maker–Checker functionality.

### Maker
- View HR modules.
- Submit Create, Update, and Delete requests.
- Submitted requests receive `PENDING` status.
- Cannot approve or reject requests.
- Main records are updated only after Checker approval.

### Checker
- View HR modules.
- Review pending requests in the Maker–Checker queue.
- Approve or reject submitted requests.
- Provide rejection remarks.
- Cannot directly submit Create, Update, or Delete requests.

### Audit History
- Available to Common, Maker, and Checker roles.
- Displays approved and rejected requests.
- Provides old-versus-new data comparison.
- Supports search, status filtering (`ALL`, `APPROVED`, `REJECTED`), and server-side pagination.

## 2. Project Modules

1. Dashboard
2. Employees
3. Employee Types
4. Departments
5. Designations
6. Attendance
7. Maker–Checker
8. Audit History

## 3. Technology Stack

| Technology | Version | Purpose |
|---|---|---|
| React | 19.3.1 | Frontend UI development |
| React DOM | 19.3.1 | Rendering React components |
| TypeScript | 6.0.3 | Type safety |
| Vite | 8.3.8 | Development server and build tool |
| Astryx Design Core | 0.7.17 | Reusable UI components and theme provider |
| Astryx Theme Neutral | 0.7.17 | Theme package |
| StyleX | 0.19.2 | Styling system dependency |
| Redux Toolkit | 2.15.0 | Global state management |
| React Redux | 9.3.1 | Redux integration |
| React Router DOM | 7.18.6 | Routing and navigation |
| Axios | 1.21.1 | API communication |
| Tailwind CSS | 4.3.5 | Utility-first CSS framework |
| Lucide React | 1.77.0 | UI icons |
| Formik | 2.4.9 | Form management |
| Yup | 1.7.1 | Form validation |
| React Toastify | 11.2.0 | Toast notifications |

## 4. Key Features and Improvements

### 4.1 Server-Side Pagination
- Implemented server-side pagination using `page` and `limit` parameters.
- Pagination is available across Employees, Employee Types, Departments, Designations, Attendance, Maker–Checker, and Audit History.
- Fixed Audit History `effectiveTotal` calculation using Approved and Rejected record counts.
- Improved accurate record counts and page number generation.

### 4.2 Maker–Checker Workflow and Mockoon Improvements
- Separated pending requests (`/requests`) and reviewed audit records (`/audit-requests`) into independent Data Buckets.
- After approval or rejection, requests are removed from the pending requests bucket and recorded in the audit bucket.
- Approved requests update the corresponding main module data.
- Cleaned up inactive and obsolete Mockoon routes.

### 4.3 Form Validation
- First Name and Last Name use letters-only validation.
- Added live input filtering using `/^[A-Za-z\s]+$/`.
- Added email format validation.
- Added Indian mobile number validation with a 10-digit requirement and `+91` prefix.
- Restricted backdated joining dates during employee creation.

### 4.4 Login Page Improvements
- Added Show/Hide Password functionality using Eye and EyeOff icons.
- Pressing Enter in the Username field moves focus to the Password field.
- Added Light/Dark theme toggle on the login page.

### 4.5 Responsive Mobile Layout
- Improved the dashboard layout for mobile devices.
- For phone screens up to 520px, the header is organized into two rows:
  - First row: Menu toggle and HR Admin Portal title.
  - Second row: User avatar, name, role, theme toggle, and logout button.

### 4.6 Action Button UI Improvements
- Added a Review label alongside the Eye icon in the Maker–Checker table.
- Added a View label alongside the Eye icon in Audit History.
- Added pill-style button styling for better visual consistency.

## 5. Astryx Design Core Integration

The project uses Astryx Design Core for reusable UI components and theme management.

### Integrated Packages
- `@astryxdesign/core`
- `@astryxdesign/theme-neutral`

### Usage
- Astryx Theme Provider wraps the application.
- Custom themes are imported from the `astryx-themes` configuration.
- Avatar and DatePicker components are used in the application.
- Theme integration helps maintain a consistent UI experience.

## 6. Mockoon API Configuration

Mockoon is used as the mock REST API server.

### Environment Details

| Configuration | Value |
|---|---|
| Environment Name | Hr admin portal api |
| Base URL | `http://localhost:3001` |
| Total Routes | 12 |
| Data Buckets | 7 |

### Active API Routes

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | Root endpoint |
| POST | `/auth/login` | User authentication |
| PATCH | `/requests/:id/approve` | Approve a pending request |
| PATCH | `/requests/:id/reject` | Reject a pending request |
| CRUD | `/requests` | Manage pending requests |
| CRUD | `/employees` | Manage employee records |
| CRUD | `/employee-types` | Manage employee types |
| CRUD | `/departments` | Manage departments |
| CRUD | `/designations` | Manage designations |
| CRUD | `/attendance` | Manage attendance records |
| GET | `/dashboard/summary` | Fetch dashboard summary |
| CRUD | `/audit-requests` | Manage reviewed audit records |

### Data Buckets

The Mockoon environment contains seven Data Buckets:

1. `employees`
2. `employee-types`
3. `departments`
4. `designations`
5. `attendance`
6. `requests`
7. `auditRequests`

**Note:** The API endpoint `/audit-requests` is connected to the Mockoon Data Bucket named `auditRequests`.

### Dashboard Summary API

The dashboard uses a single API endpoint:

`GET /dashboard/summary?requestedBy=<username>`

It returns:
- Total Employees
- Employee Types
- Departments
- My Pending Requests
- Total Pending Requests

Pending request counts are calculated according to the logged-in user and role.

## 7. Maker–Checker Request Lifecycle

1. Maker submits a Create, Update, or Delete request.
2. The request is stored in `/requests` with `PENDING` status.
3. Checker reviews the pending request.
4. Checker approves or rejects the request.
5. The reviewed request is removed from the pending requests bucket.
6. The reviewed request is stored in the `auditRequests` bucket through `/audit-requests`.
7. If approved, the corresponding main module record is updated.
8. Audit History displays the reviewed request with old-versus-new data comparison.

## 8. Role and Access Summary

| Feature | Common | Maker | Checker |
|---|---|---|---|
| View HR modules | Yes | Yes | Yes |
| Add Attendance directly | Yes | No | No |
| Submit Create/Update/Delete requests | No | Yes | No |
| Review pending requests | No | No | Yes |
| Approve/Reject requests | No | No | Yes |
| View Audit History | Yes | Yes | Yes |
| Access Maker–Checker module | No | Yes | Yes |

## 9. Project Setup and Installation

### Prerequisites
- Node.js
- npm
- Visual Studio Code
- Mockoon

### Step 1: Clone the Repository

Replace the placeholder with your actual GitHub repository URL.

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd <PROJECT_FOLDER_NAME>
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Configure Environment Variables

Create a `.env` file in the project root:

```env
VITE_API_BASE_URL=http://localhost:3001
```

Make sure the URL matches your Mockoon environment.

### Step 4: Start Mockoon

1. Open Mockoon.
2. Select the `Hr admin portal api` environment.
3. Confirm that all 12 API routes and 7 Data Buckets are configured.
4. Start the environment on port `3001`.
5. Keep Mockoon running while using the application.

### Step 5: Run the Development Server

```bash
npm run dev
```

Open the local URL provided by Vite in your browser.

### Step 6: Create Production Build

```bash
npm run build
```

### Step 7: Preview Production Build

```bash
npm run preview
```

## 10. TypeScript Configuration

The project uses TypeScript with the following configuration:

- Target: `ES2023`
- Module: `ESNext`
- Module Resolution: `Bundler`
- JSX: `react-jsx`
- Type checking includes unused local variables and unused parameters.

## 11. Notes

- Keep the Mockoon environment running while using the application.
- Ensure `.env` points to the correct Mockoon API URL.
- API responses and initial records depend on the configured Mockoon Data Buckets.
- Do not commit private credentials or environment-specific secrets.

## 12. Future Enhancements

Potential future improvements include:

- Integration with a production backend and database.
- Automated testing for role permissions and approval workflows.
- Additional reporting and dashboard analytics.
- Enhanced API error handling and monitoring.

---

**Built with React 19, TypeScript, Vite, Astryx Design Core, Redux Toolkit, Axios, and Mockoon.**