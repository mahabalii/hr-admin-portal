import { useEffect, useState, type FormEvent } from "react";
import { useSelector } from "react-redux";
import {
  Search,
  Building2,
  Plus,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "react-toastify";

import type { RootState } from "../store/store";
import {
  getDepartments,
  getPaginatedDepartments,
  type Department,
} from "../services/departmentService";
import { submitRequest } from "../services/requestService";
import { confirmDelete } from "../utils/confirmDelete";

import "../App.css";

type Action = "CREATE" | "UPDATE" | "DELETE";
type DepartmentForm = Omit<Department, "id">;

type FieldErrors = {
  departmentName?: string;
  description?: string;
};

const emptyForm: DepartmentForm = {
  departmentCode: "",
  departmentName: "",
  description: "",
  status: "ACTIVE",
};

const ITEMS_PER_PAGE = 5;

function Departments() {
  const user = useSelector((state: RootState) => state.auth.user);
  const isMaker = user?.role === "MAKER" || user?.role === "CHECKER";
  
  const [departments, setDepartments] = useState<Department[]>([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [showForm, setShowForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [action, setAction] = useState<Action>("CREATE");
  const [selectedItem, setSelectedItem] = useState<Department | null>(null);
  const [form, setForm] = useState<DepartmentForm>(emptyForm);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  // Fetch server-side paginated + cached departments
  useEffect(() => {
    let cancelled = false;

    const fetchDepartmentsPage = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getPaginatedDepartments(
          currentPage,
          ITEMS_PER_PAGE,
          searchTerm
        );

        if (!cancelled) {
          const items = Array.isArray(response.data) ? response.data : [];
          setDepartments(items);

          const effectiveTotal =
            searchTerm.trim() &&
            items.length < ITEMS_PER_PAGE &&
            currentPage === 1
              ? items.length
              : response.total;

          setTotalRecords(effectiveTotal);
        }
      } catch (err) {
        console.error("Departments API Error:", err);
        if (!cancelled) {
          setError("Unable to load departments. Please try again.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void fetchDepartmentsPage();

    return () => {
      cancelled = true;
    };
  }, [currentPage, searchTerm]);

  const totalPages = Math.ceil(totalRecords / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

  // Add Department
  const handleAdd = () => {
    setAction("CREATE");
    setSelectedItem(null);
    setForm(emptyForm);
    setFieldErrors({});
    setShowForm(true);
  };

  // Edit Department
  const handleEdit = (item: Department) => {
    setAction("UPDATE");
    setSelectedItem(item);

    setForm({
      departmentCode: item.departmentCode ?? "",
      departmentName: item.departmentName ?? "",
      description: item.description ?? "",
      status: item.status ?? "ACTIVE",
    });

    setFieldErrors({});
    setShowForm(true);
  };

  // Close Form
  const closeForm = () => {
    setShowForm(false);
    setSelectedItem(null);
    setForm(emptyForm);
    setFieldErrors({});
    setAction("CREATE");
  };

  // Validate Individual Field
  const validateField = (
    field: keyof FieldErrors,
    value: string
  ) => {
    if (!value.trim()) {
      return field === "departmentName"
        ? "Department Name is required."
        : "Description is required.";
    }

    return "";
  };

  // Handle Input Change
  const handleChange = (
    field: keyof DepartmentForm,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    if (field === "departmentName" || field === "description") {
      setFieldErrors((previous) => ({
        ...previous,
        [field]: validateField(field, value),
      }));
    }
  };

  // Validate All Fields Together
  const validateForm = () => {
    const errors: FieldErrors = {
      departmentName: validateField(
        "departmentName",
        form.departmentName
      ),
      description: validateField(
        "description",
        form.description
      ),
    };

    setFieldErrors(errors);

    return !errors.departmentName && !errors.description;
  };

  // Submit Create / Update Request
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!user) return;
    if (!validateForm()) return;

    try {
      setFormLoading(true);

      if (action === "UPDATE") {
        const allDeptsRes = await getDepartments();
        const allDepartments = Array.isArray(allDeptsRes?.data)
          ? allDeptsRes.data
          : departments;

        const duplicate = allDepartments.some(
          (item) =>
            String(item.departmentCode ?? "").toLowerCase() ===
              form.departmentCode.trim().toLowerCase() &&
            item.id !== selectedItem?.id
        );

        if (duplicate) {
          toast.error("This Department Code already exists.");
          return;
        }
      }

      const payload = {
        module: "DEPARTMENTS",
        action,
        requestedBy: user.username,

        ...(action === "UPDATE" && selectedItem
          ? {
              recordId: selectedItem.id,
              oldData: {
                departmentCode: selectedItem.departmentCode,
                departmentName: selectedItem.departmentName,
                description: selectedItem.description,
                status: selectedItem.status,
              },
            }
          : {}),

        newData: {
          ...(action === "UPDATE"
            ? { departmentCode: form.departmentCode.trim() }
            : {}),
          departmentName: form.departmentName.trim(),
          description: form.description.trim(),
          status: form.status,
        },
      };

      await submitRequest(payload);

      toast.success(
        action === "CREATE"
          ? "Department request submitted"
          : "Department update request submitted"
      );

      closeForm();
    } catch (err) {
      console.error("Department request error:", err);
      toast.error("Unable to submit request. Please try again.");
    } finally {
      setFormLoading(false);
    }
  };

  // Delete Request
  const handleDelete = async (item: Department) => {
    if (!user) return;

    const confirmed = await confirmDelete(
      `Submit removal request for ${item.departmentName}?`
    );

    if (!confirmed) return;

    try {
      const payload = {
        module: "DEPARTMENTS",
        action: "DELETE" as const,
        recordId: item.id,
        requestedBy: user.username,
        oldData: {
          departmentCode: item.departmentCode,
          departmentName: item.departmentName,
          description: item.description,
          status: item.status,
        },
      };

      await submitRequest(payload);

      toast.success("Department delete request submitted");
    } catch (err) {
      console.error("Department deletion error:", err);
      toast.error("Unable to submit removal request.");
    }
  };

  if (!user) return <p>Please login to continue.</p>;

  return (
    <div className="employee-types-page">
      <div className="page-heading">
        <div>
          <h1>Departments</h1>
          <p>View and manage departments</p>
        </div>

        {isMaker && (
          <button
            className="employee-add-btn"
            onClick={handleAdd}
            disabled={loading}
          >
            <Plus size={18} />
            Add Department
          </button>
        )}
      </div>

      <div className="employee-types-toolbar">
        <div className="employee-types-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search departments..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>

        <div className="employee-types-count">
          <Building2 size={18} />

          <span>
            Total Departments: <strong>{totalRecords}</strong>
          </span>
        </div>
      </div>

      {loading && (
        <div className="table-message">
          Loading departments...
        </div>
      )}

      {!loading && error && (
        <div className="table-error">
          {error}
        </div>
      )}

      {!loading && !error && (
        <div className="employee-types-table-wrapper">
          <table className="employee-types-table">
            <thead>
              <tr>
                <th>Department Code</th>
                <th>Department Name</th>
                <th>Description</th>
                <th>Status</th>
                {isMaker && <th>Actions</th>}
              </tr>
            </thead>

            <tbody>
              {departments.map((item) => (
                <tr key={item.id}>
                  <td>{item.departmentCode ?? "—"}</td>
                  <td>{item.departmentName ?? "—"}</td>
                  <td>{item.description ?? "—"}</td>

                  <td>
                    <span
                      className={
                        item.status === "ACTIVE"
                          ? "status-active"
                          : "status-inactive"
                      }
                    >
                      {item.status ?? "—"}
                    </span>
                  </td>

                  {isMaker && (
                    <td>
                      <div className="employee-actions">
                        <button
                          className="employee-edit-btn"
                          title="Edit Department"
                          onClick={() => handleEdit(item)}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          className="employee-delete-btn"
                          title="Delete Department"
                          onClick={() => void handleDelete(item)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}

              {departments.length === 0 && (
                <tr>
                  <td
                    colSpan={isMaker ? 5 : 4}
                    className="table-message"
                  >
                    No departments found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {!loading && !error && (
        <div className="employees-pagination">
          <span>
            Showing {departments.length === 0 ? 0 : startIndex + 1}
            {" - "}
            {startIndex + departments.length}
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

      {showForm && (
        <div className="employee-modal-overlay">
          <div className="employee-modal">
            <div className="employee-modal-header">
              <div>
                <h2>
                  {action === "CREATE"
                    ? "Add Department"
                    : "Update Department"}
                </h2>

                <p>
                  This request will be sent to Checker for approval.
                </p>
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
              onSubmit={handleSubmit}
              noValidate
            >
              <div className="employee-modal-grid">
                <div className="employee-form-field">
                  <label>
                    Department Name
                    <span className="required-star">*</span>
                  </label>

                  <input
                    type="text"
                    value={form.departmentName}
                    aria-invalid={!!fieldErrors.departmentName}
                    onChange={(e) =>
                      handleChange("departmentName", e.target.value)
                    }
                    placeholder="Enter department name"
                  />

                  {fieldErrors.departmentName && (
                    <small className="field-error">
                      {fieldErrors.departmentName}
                    </small>
                  )}
                </div>

                <div className="employee-form-field">
                  <label>
                    Description
                    <span className="required-star">*</span>
                  </label>

                  <input
                    type="text"
                    value={form.description}
                    aria-invalid={!!fieldErrors.description}
                    onChange={(e) =>
                      handleChange("description", e.target.value)
                    }
                    placeholder="Enter description"
                  />

                  {fieldErrors.description && (
                    <small className="field-error">
                      {fieldErrors.description}
                    </small>
                  )}
                </div>

                <div className="employee-form-field">
                  <label>Status</label>

                  <select
                    value={form.status}
                    onChange={(e) =>
                      handleChange("status", e.target.value)
                    }
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>
                </div>
              </div>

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
                  disabled={formLoading}
                >
                  {formLoading
                    ? "Submitting..."
                    : "Submit for Approval"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Departments;