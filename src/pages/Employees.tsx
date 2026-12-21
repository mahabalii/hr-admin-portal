import { useEffect, useState, type FormEvent } from "react";
import { useSelector } from "react-redux";
import { Search, Users, Plus, Pencil, Trash2, X } from "lucide-react";
import { toast } from "react-toastify";
import { confirmDelete } from "../utils/confirmDelete";

import type { RootState } from "../store/store";
import {
  getEmployees,
  getPaginatedEmployees,
  type Employee,
} from "../services/employeeService";
import {
  getDepartments,
  type Department,
} from "../services/departmentService";
import {
  getDesignations,
  type Designation,
} from "../services/designationService";
import {
  getEmployeeTypes,
  type EmployeeType,
} from "../services/employeeTypeService";
import { submitRequest } from "../services/requestService";
import AstryxDatePicker from "../components/AstryxDatePicker";

type EmployeeAction = "CREATE" | "UPDATE" | "DELETE";
type EmployeeForm = Omit<Employee, "id">;
type FieldErrors = Record<string, string>;

const ITEMS_PER_PAGE = 5;

const emptyForm: EmployeeForm = {
  employeeId: "",
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  department: "",
  designation: "",
  employeeType: "",
  joiningDate: "",
  status: "ACTIVE",
};

const getTodayDate = (): string => {
  const today = new Date();

  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(today.getDate()).padStart(2, "0")}`;
};

// Name validation (letters and spaces only)
const validateName = (value: string, label: string): string => {
  const trimmed = value.trim();

  if (!trimmed) {
    return `${label} is required.`;
  }

  if (!/^[A-Za-z\s]+$/.test(trimmed)) {
    return `${label} must contain only letters.`;
  }

  return "";
};

// Email validation
const validateEmail = (email: string): string => {
  const value = email.trim();

  if (!value) {
    return "Email is required.";
  }

  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  if (!emailRegex.test(value)) {
    return "Please enter a valid email address.";
  }

  return "";
};

// Indian mobile number validation
const validatePhone = (phone: string): string => {
  if (!phone.trim()) {
    return "Mobile number is required.";
  }

  if (!/^\d+$/.test(phone)) {
    return "Mobile number must contain only digits.";
  }

  if (!/^[6-9]\d{9}$/.test(phone)) {
    return "Please enter a valid 10-digit mobile number.";
  }

  return "";
};

function Employees() {
  const user = useSelector((state: RootState) => state.auth.user);
  const isMaker = user?.role === "MAKER" || user?.role === "CHECKER";
  
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [employeeTypes, setEmployeeTypes] = useState<EmployeeType[]>([]);

  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dropdownLoading, setDropdownLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [requestAction, setRequestAction] =
    useState<EmployeeAction>("CREATE");

  const [selectedEmployee, setSelectedEmployee] =
    useState<Employee | null>(null);

  const [employeeForm, setEmployeeForm] =
    useState<EmployeeForm>(emptyForm);

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  // Fetch dropdown data once on mount
  useEffect(() => {
    let cancelled = false;

    const fetchDropdownData = async () => {
      try {
        setDropdownLoading(true);

        const [departmentRes, designationRes, employeeTypeRes] =
          await Promise.all([
            getDepartments(),
            getDesignations(),
            getEmployeeTypes(),
          ]);

        if (!cancelled) {
          setDepartments(
            Array.isArray(departmentRes?.data) ? departmentRes.data : []
          );
          setDesignations(
            Array.isArray(designationRes?.data) ? designationRes.data : []
          );
          setEmployeeTypes(
            Array.isArray(employeeTypeRes?.data) ? employeeTypeRes.data : []
          );
        }
      } catch (err) {
        console.error("Dropdown API Error:", err);
        if (!cancelled) {
          toast.error("Unable to load form dropdown data.");
        }
      } finally {
        if (!cancelled) setDropdownLoading(false);
      }
    };

    void fetchDropdownData();

    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch server-side paginated + cached employees
  useEffect(() => {
    let cancelled = false;

    const fetchEmployeesPage = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getPaginatedEmployees(
          currentPage,
          ITEMS_PER_PAGE,
          search
        );

        if (!cancelled) {
          const items = Array.isArray(response.data) ? response.data : [];
          setEmployees(items);

          const effectiveTotal =
            search.trim() &&
            items.length < ITEMS_PER_PAGE &&
            currentPage === 1
              ? items.length
              : response.total;

          setTotalRecords(effectiveTotal);
        }
      } catch (err) {
        console.error("Employee API Error:", err);
        if (!cancelled) {
          setError("Unable to load employees. Please try again.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void fetchEmployeesPage();

    return () => {
      cancelled = true;
    };
  }, [currentPage, search]);

  // Pagination
  const totalPages = Math.ceil(totalRecords / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

  // Validate individual fields
  const validateField = (
    field: keyof EmployeeForm,
    value: string
  ): string => {
    switch (field) {
      case "firstName":
        return validateName(value, "First name");

      case "lastName":
        return validateName(value, "Last name");

      case "email":
        return validateEmail(value);

      case "phone":
        return validatePhone(value);

      case "department":
        return value ? "" : "Please select a department.";

      case "designation":
        return value ? "" : "Please select a designation.";

      case "employeeType":
        return value ? "" : "Please select an employee type.";

      case "joiningDate":
        if (!value) {
          return "Joining date is required.";
        }

        if (requestAction === "CREATE" && value < getTodayDate()) {
          return "Back-date joining is not allowed.";
        }

        return "";

      default:
        return "";
    }
  };

  // Validate all mandatory fields together
  const validateForm = (): FieldErrors => {
    const errors: FieldErrors = {};

    const requiredFields: (keyof EmployeeForm)[] = [
      "firstName",
      "lastName",
      "email",
      "phone",
      "department",
      "designation",
      "employeeType",
      "joiningDate",
    ];

    requiredFields.forEach((field) => {
      const message = validateField(field, employeeForm[field]);

      if (message) {
        errors[field] = message;
      }
    });

    return errors;
  };

  // Open Add Employee form
  const handleAdd = () => {
    setRequestAction("CREATE");
    setSelectedEmployee(null);
    setEmployeeForm(emptyForm);
    setFieldErrors({});
    setShowForm(true);
  };

  // Open Edit Employee form
  const handleEdit = (employee: Employee) => {
    const employeeData: EmployeeForm = {
      employeeId: employee.employeeId ?? "",
      firstName: employee.firstName ?? "",
      lastName: employee.lastName ?? "",
      email: employee.email ?? "",
      phone: String(employee.phone ?? "")
        .replace(/^\+91/, "")
        .replace(/\D/g, "")
        .slice(0, 10),
      department: employee.department ?? "",
      designation: employee.designation ?? "",
      employeeType: employee.employeeType ?? "",
      joiningDate: employee.joiningDate ?? "",
      status: employee.status ?? "ACTIVE",
    };

    setRequestAction("UPDATE");
    setSelectedEmployee(employee);
    setEmployeeForm(employeeData);
    setFieldErrors({});
    setShowForm(true);
  };

  // Close form
  const closeForm = () => {
    setShowForm(false);
    setSelectedEmployee(null);
    setEmployeeForm(emptyForm);
    setFieldErrors({});
    setRequestAction("CREATE");
  };

  // Handle normal input changes
  const handleInputChange = (
    field: keyof EmployeeForm,
    value: string
  ) => {
    setEmployeeForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setFieldErrors((previous) => {
      if (!previous[field]) return previous;

      return {
        ...previous,
        [field]: validateField(field, value),
      };
    });
  };

  // Handle name changes (letters and spaces only)
  const handleNameChange = (
    field: "firstName" | "lastName",
    value: string
  ) => {
    const lettersOnly = value.replace(/[^A-Za-z\s]/g, "");

    setEmployeeForm((previous) => ({
      ...previous,
      [field]: lettersOnly,
    }));

    setFieldErrors((previous) => {
      if (!previous[field]) return previous;

      return {
        ...previous,
        [field]: validateField(field, lettersOnly),
      };
    });
  };

  // Handle mobile number changes
  const handlePhoneChange = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 10);

    setEmployeeForm((previous) => ({
      ...previous,
      phone: digits,
    }));

    setFieldErrors((previous) => {
      if (!previous.phone) return previous;

      return {
        ...previous,
        phone: validatePhone(digits),
      };
    });
  };

  // Submit Create / Update request
  const handleSubmitRequest = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!user) return;

    const errors = validateForm();
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      toast.error("Please correct all highlighted fields.");
      return;
    }

    if (
      requestAction === "CREATE" &&
      employeeForm.joiningDate < getTodayDate()
    ) {
      toast.error("Back-date joining is not allowed.");
      return;
    }

    try {
      setFormLoading(true);

      // Duplicate employee ID check across all records
      if (employeeForm.employeeId.trim() !== "") {
        const allEmployeesRes = await getEmployees();
        const allEmployees = Array.isArray(allEmployeesRes?.data)
          ? allEmployeesRes.data
          : employees;

        const duplicateId = allEmployees.some(
          (employee) =>
            String(employee.employeeId ?? "").toLowerCase() ===
              employeeForm.employeeId.trim().toLowerCase() &&
            employee.id !== selectedEmployee?.id
        );

        if (duplicateId) {
          toast.error("This Employee ID already exists.");
          return;
        }
      }

      const { employeeId, ...employeeDetails } = employeeForm;

      const payload = {
        module: "EMPLOYEES",
        action: requestAction,
        requestedBy: user.username,

        ...(requestAction === "UPDATE" && selectedEmployee
          ? {
              recordId: selectedEmployee.id,
              oldData: {
                employeeId: selectedEmployee.employeeId,
                firstName: selectedEmployee.firstName,
                lastName: selectedEmployee.lastName,
                email: selectedEmployee.email,
                phone: selectedEmployee.phone,
                department: selectedEmployee.department,
                designation: selectedEmployee.designation,
                employeeType: selectedEmployee.employeeType,
                joiningDate: selectedEmployee.joiningDate,
                status: selectedEmployee.status,
              },
            }
          : {}),

        newData: {
          ...(requestAction === "UPDATE" ? { employeeId } : {}),
          ...employeeDetails,
          firstName: employeeDetails.firstName.trim(),
          lastName: employeeDetails.lastName.trim(),
          phone: `+91${employeeForm.phone}`,
        },
      };

      await submitRequest(payload);

      toast.success(
        requestAction === "CREATE"
          ? "Employee creation request submitted!"
          : "Employee update request submitted!"
      );

      closeForm();
    } catch (err) {
      console.error("Employee request error:", err);
      toast.error("Unable to submit request. Please try again.");
    } finally {
      setFormLoading(false);
    }
  };

  // Submit Delete request
  const handleDelete = async (employee: Employee) => {
    if (!user) return;

    const confirmed = await confirmDelete(
      `Submit a removal request for ${employee.firstName} ${employee.lastName}?`
    );

    if (!confirmed) return;

    try {
      const payload = {
        module: "EMPLOYEES",
        action: "DELETE" as const,
        recordId: employee.id,
        requestedBy: user.username,
        oldData: {
          employeeId: employee.employeeId,
          firstName: employee.firstName,
          lastName: employee.lastName,
          email: employee.email,
          phone: employee.phone,
          department: employee.department,
          designation: employee.designation,
          employeeType: employee.employeeType,
          joiningDate: employee.joiningDate,
          status: employee.status,
        },
      };

      await submitRequest(payload);
      toast.success("Employee removal request submitted!");
    } catch (err) {
      console.error("Employee removal error:", err);
      toast.error("Unable to submit removal request.");
    }
  };

  if (!user) {
    return <p>Please login to continue.</p>;
  }

  const activeDepartments = departments.filter(
    (item) => item.status === "ACTIVE"
  );

  const activeDesignations = designations.filter(
    (item) =>
      item.status === "ACTIVE" &&
      item.department === employeeForm.department
  );

  const activeEmployeeTypes = employeeTypes.filter(
    (item) => item.status === "ACTIVE"
  );

  const availableDepartments = [
    ...activeDepartments,
    ...departments.filter(
      (item) =>
        item.departmentName === employeeForm.department &&
        item.status !== "ACTIVE"
    ),
  ];

  const availableDesignations = [
    ...activeDesignations,
    ...designations.filter(
      (item) =>
        item.designationName === employeeForm.designation &&
        item.department === employeeForm.department &&
        item.status !== "ACTIVE"
    ),
  ];

  const availableEmployeeTypes = [
    ...activeEmployeeTypes,
    ...employeeTypes.filter(
      (item) =>
        item.typeName === employeeForm.employeeType &&
        item.status !== "ACTIVE"
    ),
  ];

  return (
    <div className="employees-page">
      {/* Page Heading */}
      <div className="employees-heading">
        <div>
          <h1>Employees</h1>
          <p>Manage and view employee records</p>
        </div>

        {isMaker && (
          <button
            className="employee-add-btn"
            onClick={handleAdd}
            disabled={loading || dropdownLoading}
          >
            <Plus size={18} />
            Add Employee
          </button>
        )}
      </div>

      {/* Search and Count */}
      <div className="employees-toolbar">
        <div className="employee-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search employees..."
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setCurrentPage(1);
            }}
          />
        </div>

        <div className="employee-count">
          <Users size={18} />
          <span>{totalRecords} Employees</span>
        </div>
      </div>

      {/* Employee Table */}
      <div className="employees-table-wrapper">
        {loading ? (
          <p className="table-message">Loading employees...</p>
        ) : error ? (
          <p className="table-error">{error}</p>
        ) : (
          <table className="employees-table">
            <thead>
              <tr>
                <th>Employee ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Department</th>
                <th>Designation</th>
                <th>Employee Type</th>
                <th>Status</th>
                {isMaker && <th>Actions</th>}
              </tr>
            </thead>

            <tbody>
              {employees.length > 0 ? (
                employees.map((employee) => (
                  <tr key={employee.id}>
                    <td>{employee.employeeId}</td>

                    <td>
                      {employee.firstName} {employee.lastName}
                    </td>

                    <td>{employee.email}</td>
                    <td>{employee.phone}</td>
                    <td>{employee.department}</td>
                    <td>{employee.designation}</td>
                    <td>{employee.employeeType}</td>

                    <td>
                      <span
                        className={`employee-status ${
                          employee.status === "ACTIVE"
                            ? "status-active"
                            : "status-inactive"
                        }`}
                      >
                        {employee.status}
                      </span>
                    </td>

                    {isMaker && (
                      <td>
                        <div className="employee-actions">
                          <button
                            className="employee-edit-btn"
                            title="Edit employee"
                            onClick={() => handleEdit(employee)}
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            className="employee-delete-btn"
                            title="Remove employee"
                            onClick={() => void handleDelete(employee)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={isMaker ? 9 : 8} className="no-employees">
                    No employees found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {!loading && !error && (
        <div className="employees-pagination">
          <span>
            Showing {employees.length === 0 ? 0 : startIndex + 1}
            {" - "}
            {startIndex + employees.length}
            {" of "}
            {totalRecords}
          </span>

          <div>
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((page) => page - 1)}
            >
              Previous
            </button>

            <span>
              {currentPage} / {Math.max(totalPages, 1)}
            </span>

            <button
              disabled={currentPage >= totalPages || totalPages === 0}
              onClick={() => setCurrentPage((page) => page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Add / Edit Employee Modal */}
      {showForm && (
        <div className="employee-modal-overlay">
          <div className="employee-modal">
            <div className="employee-modal-header">
              <div>
                <h2>
                  {requestAction === "CREATE"
                    ? "Add Employee"
                    : "Update Employee"}
                </h2>

                <p>This request will be sent to Checker for approval.</p>
              </div>

              <button
                className="employee-modal-close"
                onClick={closeForm}
                type="button"
              >
                <X size={21} />
              </button>
            </div>

            <form
              className="employee-modal-form"
              onSubmit={handleSubmitRequest}
              noValidate
            >
              <div className="employee-modal-grid">
                {/* First Name */}
                <div className="employee-form-field">
                  <label>
                    First Name <span className="required-star">*</span>
                  </label>

                  <input
                    value={employeeForm.firstName}
                    onChange={(event) =>
                      handleNameChange("firstName", event.target.value)
                    }
                    placeholder="First name"
                    aria-invalid={Boolean(fieldErrors.firstName)}
                  />

                  {fieldErrors.firstName && (
                    <small className="field-error">
                      {fieldErrors.firstName}
                    </small>
                  )}
                </div>

                {/* Last Name */}
                <div className="employee-form-field">
                  <label>
                    Last Name <span className="required-star">*</span>
                  </label>

                  <input
                    value={employeeForm.lastName}
                    onChange={(event) =>
                      handleNameChange("lastName", event.target.value)
                    }
                    placeholder="Last name"
                    aria-invalid={Boolean(fieldErrors.lastName)}
                  />

                  {fieldErrors.lastName && (
                    <small className="field-error">
                      {fieldErrors.lastName}
                    </small>
                  )}
                </div>

                {/* Email */}
                <div className="employee-form-field">
                  <label>
                    Email <span className="required-star">*</span>
                  </label>

                  <input
                    type="text"
                    value={employeeForm.email}
                    onChange={(event) =>
                      handleInputChange("email", event.target.value)
                    }
                    placeholder="employee@example.com"
                    autoComplete="email"
                    aria-invalid={Boolean(fieldErrors.email)}
                  />

                  {fieldErrors.email && (
                    <small className="field-error">{fieldErrors.email}</small>
                  )}
                </div>

                {/* Phone */}
                <div className="employee-form-field">
                  <label>
                    Phone <span className="required-star">*</span>
                  </label>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <span>+91</span>

                    <input
                      type="text"
                      maxLength={10}
                      inputMode="numeric"
                      value={employeeForm.phone}
                      onChange={(event) =>
                        handlePhoneChange(event.target.value)
                      }
                      placeholder="10 digit mobile number"
                      autoComplete="tel-national"
                      aria-invalid={Boolean(fieldErrors.phone)}
                    />
                  </div>

                  {fieldErrors.phone && (
                    <small className="field-error">{fieldErrors.phone}</small>
                  )}
                </div>

                {/* Department */}
                <div className="employee-form-field">
                  <label>
                    Department <span className="required-star">*</span>
                  </label>

                  <select
                    value={employeeForm.department}
                    disabled={dropdownLoading}
                    onChange={(event) => {
                      const value = event.target.value;

                      setEmployeeForm((previous) => ({
                        ...previous,
                        department: value,
                        designation: "",
                      }));

                      setFieldErrors((previous) => ({
                        ...previous,
                        department: "",
                        designation: "",
                      }));
                    }}
                    aria-invalid={Boolean(fieldErrors.department)}
                  >
                    <option value="">Select Department</option>

                    {availableDepartments.map((item) => (
                      <option key={item.id} value={item.departmentName}>
                        {item.departmentName}
                      </option>
                    ))}
                  </select>

                  {fieldErrors.department && (
                    <small className="field-error">
                      {fieldErrors.department}
                    </small>
                  )}
                </div>

                {/* Designation */}
                <div className="employee-form-field">
                  <label>
                    Designation <span className="required-star">*</span>
                  </label>

                  <select
                    value={employeeForm.designation}
                    disabled={dropdownLoading || !employeeForm.department}
                    onChange={(event) =>
                      handleInputChange("designation", event.target.value)
                    }
                    aria-invalid={Boolean(fieldErrors.designation)}
                  >
                    <option value="">Select Designation</option>

                    {availableDesignations.map((item) => (
                      <option key={item.id} value={item.designationName}>
                        {item.designationName}
                      </option>
                    ))}
                  </select>

                  {fieldErrors.designation && (
                    <small className="field-error">
                      {fieldErrors.designation}
                    </small>
                  )}
                </div>

                {/* Employee Type */}
                <div className="employee-form-field">
                  <label>
                    Employee Type <span className="required-star">*</span>
                  </label>

                  <select
                    value={employeeForm.employeeType}
                    disabled={dropdownLoading}
                    onChange={(event) =>
                      handleInputChange("employeeType", event.target.value)
                    }
                    aria-invalid={Boolean(fieldErrors.employeeType)}
                  >
                    <option value="">Select Employee Type</option>

                    {availableEmployeeTypes.map((item) => (
                      <option key={item.id} value={item.typeName}>
                        {item.typeName}
                      </option>
                    ))}
                  </select>

                  {fieldErrors.employeeType && (
                    <small className="field-error">
                      {fieldErrors.employeeType}
                    </small>
                  )}
                </div>

                {/* Joining Date */}
                <div className="employee-form-field">
                  <label>
                    Joining Date <span className="required-star">*</span>
                  </label>

                  <AstryxDatePicker
                    value={employeeForm.joiningDate}
                    min={requestAction === "CREATE" ? getTodayDate() : undefined}
                    hasError={Boolean(fieldErrors.joiningDate)}
                    placeholder="Select joining date"
                    placement="top"
                    onChange={(date) => handleInputChange("joiningDate", date)}
                  />

                  {fieldErrors.joiningDate && (
                    <small className="field-error">
                      {fieldErrors.joiningDate}
                    </small>
                  )}

                  {requestAction === "CREATE" && (
                    <small>
                      Back-date joining is not allowed. Today or a future date
                      is allowed.
                    </small>
                  )}
                </div>

                {/* Optional Status */}
                <div className="employee-form-field">
                  <label>Status</label>

                  <select
                    value={employeeForm.status}
                    onChange={(event) =>
                      handleInputChange("status", event.target.value)
                    }
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>
                </div>
              </div>

              {/* Form Actions */}
              <div className="employee-modal-actions">
                <button
                  type="button"
                  className="employee-cancel-btn"
                  onClick={closeForm}
                  disabled={formLoading}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="employee-submit-btn"
                  disabled={formLoading || dropdownLoading}
                >
                  {formLoading ? "Submitting..." : "Submit for Approval"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Employees;