import { useEffect, useState, type FormEvent } from "react";
import { useSelector } from "react-redux";
import {
  Search,
  BriefcaseBusiness,
  Plus,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "react-toastify";

import type { RootState } from "../store/store";
import {
  getPaginatedDesignations,
  type Designation,
} from "../services/designationService";
import {
  getDepartments,
  type Department,
} from "../services/departmentService";
import { submitRequest } from "../services/requestService";
import { confirmDelete } from "../utils/confirmDelete";
import "../App.css";

type Action = "CREATE" | "UPDATE" | "DELETE";
type DesignationForm = Omit<Designation, "id" | "designationCode">;
type FieldErrors = { designationName?: string; department?: string };

const ITEMS_PER_PAGE = 5;

const emptyForm: DesignationForm = {
  designationName: "",
  department: "",
  status: "ACTIVE",
};

const safeText = (value: unknown): string =>
  typeof value === "string" ? value : value == null ? "" : String(value);

function Designations() {
  const user = useSelector((state: RootState) => state.auth.user);
  const isMaker = user?.role === "MAKER" || user?.role === "CHECKER";

  const [designations, setDesignations] = useState<Designation[]>([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [showForm, setShowForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [action, setAction] = useState<Action>("CREATE");
  const [selectedItem, setSelectedItem] = useState<Designation | null>(null);
  const [form, setForm] = useState<DesignationForm>(emptyForm);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  // Fetch departments once for the modal dropdown
  useEffect(() => {
    let cancelled = false;

    const fetchDepartmentsList = async () => {
      try {
        const departmentResponse = await getDepartments();
        if (!cancelled) {
          setDepartments(
            Array.isArray(departmentResponse?.data)
              ? departmentResponse.data
              : []
          );
        }
      } catch (err) {
        console.error("Departments fetch error:", err);
      }
    };

    void fetchDepartmentsList();
    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch server-side paginated + cached designations
  useEffect(() => {
    let cancelled = false;

    const fetchDesignationsPage = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getPaginatedDesignations(
          currentPage,
          ITEMS_PER_PAGE,
          searchTerm
        );

        if (!cancelled) {
          const items = Array.isArray(response.data) ? response.data : [];
          setDesignations(items);

          // If search returns fewer items than page limit on page 1, reflect actual count
          const effectiveTotal =
            searchTerm.trim() &&
            items.length < ITEMS_PER_PAGE &&
            currentPage === 1
              ? items.length
              : response.total;

          setTotalRecords(effectiveTotal);
        }
      } catch (err) {
        console.error("Designations API Error:", err);
        if (!cancelled) {
          setError("Unable to load designations. Please try again.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void fetchDesignationsPage();
    return () => {
      cancelled = true;
    };
  }, [currentPage, searchTerm]);

  const totalPages = Math.ceil(totalRecords / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

  const activeDepartments = departments.filter(
    (item) => item?.status === "ACTIVE"
  );

  const handleAdd = () => {
    setAction("CREATE");
    setSelectedItem(null);
    setForm(emptyForm);
    setFieldErrors({});
    setShowForm(true);
  };

  const handleEdit = (item: Designation) => {
    setAction("UPDATE");
    setSelectedItem(item);
    setForm({
      designationName: safeText(item.designationName),
      department: safeText(item.department),
      status: item.status === "INACTIVE" ? "INACTIVE" : "ACTIVE",
    });
    setFieldErrors({});
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setSelectedItem(null);
    setForm(emptyForm);
    setFieldErrors({});
    setAction("CREATE");
  };

  const validateField = (field: keyof FieldErrors, value: string) => {
    if (!value.trim()) {
      return field === "designationName"
        ? "Designation Name is required."
        : "Please select a Department.";
    }
    return "";
  };

  const handleChange = (field: keyof DesignationForm, value: string) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    if (field === "designationName" || field === "department") {
      setFieldErrors((previous) => ({
        ...previous,
        [field]: validateField(field, value),
      }));
    }
  };

  const validateForm = () => {
    const errors: FieldErrors = {
      designationName: validateField("designationName", form.designationName),
      department: validateField("department", form.department),
    };
    setFieldErrors(errors);
    return !errors.designationName && !errors.department;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || !validateForm()) return;

    if (action === "UPDATE" && selectedItem) {
      const currentCode = safeText(selectedItem.designationCode).toLowerCase();
      const duplicate =
        currentCode !== "" &&
        designations.some(
          (item) =>
            safeText(item.designationCode).toLowerCase() === currentCode &&
            item.id !== selectedItem.id
        );
      if (duplicate) {
        toast.error("This Designation Code already exists.");
        return;
      }
    }

    try {
      setFormLoading(true);
      const payload = {
        module: "DESIGNATIONS",
        action,
        requestedBy: user.username,
        ...(action === "UPDATE" && selectedItem
          ? {
              recordId: selectedItem.id,
              oldData: {
                designationCode: selectedItem.designationCode,
                designationName: selectedItem.designationName,
                department: selectedItem.department,
                status: selectedItem.status,
              },
            }
          : {}),
        newData: {
          designationName: form.designationName.trim(),
          department: form.department.trim(),
          status: form.status,
          ...(action === "UPDATE" && selectedItem
            ? { designationCode: selectedItem.designationCode }
            : {}),
        },
      };

      await submitRequest(payload);
      toast.success(
        action === "CREATE"
          ? "Designation creation request submitted!"
          : "Designation update request submitted!"
      );
      closeForm();
    } catch (err) {
      console.error("Designation request error:", err);
      toast.error("Unable to submit request. Please try again.");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (item: Designation) => {
    if (!user) return;
    const confirmed = await confirmDelete(
      `Submit removal request for ${safeText(item.designationName)}?`
    );
    if (!confirmed) return;

    try {
      await submitRequest({
        module: "DESIGNATIONS",
        action: "DELETE",
        recordId: item.id,
        requestedBy: user.username,
        oldData: {
          designationCode: item.designationCode,
          designationName: item.designationName,
          department: item.department,
          status: item.status,
        },
      });
      toast.success("Designation removal request submitted!");
    } catch (err) {
      console.error("Designation deletion error:", err);
      toast.error("Unable to submit removal request.");
    }
  };

  if (!user) return <p>Please login to continue.</p>;

  return (
    <div className="employee-types-page">
      <div className="page-heading">
        <div>
          <h1>Designations</h1>
          <p>View and manage designations</p>
        </div>
        {isMaker && (
          <button
            className="employee-add-btn"
            onClick={handleAdd}
            disabled={loading}
          >
            <Plus size={18} /> Add Designation
          </button>
        )}
      </div>

      <div className="employee-types-toolbar">
        <div className="employee-types-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search designations..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>
        <div className="employee-types-count">
          <BriefcaseBusiness size={18} />
          <span>
            Total Designations: <strong>{totalRecords}</strong>
          </span>
        </div>
      </div>

      {loading && <div className="table-message">Loading designations...</div>}
      {!loading && error && <div className="table-error">{error}</div>}

      {!loading && !error && (
        <div className="employee-types-table-wrapper">
          <table className="employee-types-table">
            <thead>
              <tr>
                <th>Designation Code</th>
                <th>Designation Name</th>
                <th>Department</th>
                <th>Status</th>
                {isMaker && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {designations.map((item, index) => (
                <tr key={item.id ?? index}>
                  <td>{safeText(item.designationCode) || "—"}</td>
                  <td>{safeText(item.designationName) || "—"}</td>
                  <td>{safeText(item.department) || "—"}</td>
                  <td>
                    <span
                      className={
                        item.status === "ACTIVE"
                          ? "status-active"
                          : "status-inactive"
                      }
                    >
                      {safeText(item.status) || "—"}
                    </span>
                  </td>
                  {isMaker && (
                    <td>
                      <div className="employee-actions">
                        <button
                          className="employee-edit-btn"
                          title="Edit Designation"
                          onClick={() => handleEdit(item)}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          className="employee-delete-btn"
                          title="Delete Designation"
                          onClick={() => void handleDelete(item)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
              {designations.length === 0 && (
                <tr>
                  <td colSpan={isMaker ? 5 : 4} className="table-message">
                    No designations found.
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
            Showing {designations.length === 0 ? 0 : startIndex + 1}
            {" - "}
            {startIndex + designations.length}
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
                  {action === "CREATE" ? "Add Designation" : "Update Designation"}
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
              onSubmit={handleSubmit}
              noValidate
            >
              <div className="employee-modal-grid">
                <div className="employee-form-field">
                  <label>
                    Designation Name <span className="required-star">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.designationName}
                    aria-invalid={!!fieldErrors.designationName}
                    onChange={(e) =>
                      handleChange("designationName", e.target.value)
                    }
                    placeholder="Enter designation name"
                  />
                  {fieldErrors.designationName && (
                    <small className="field-error">
                      {fieldErrors.designationName}
                    </small>
                  )}
                </div>

                <div className="employee-form-field">
                  <label>
                    Department <span className="required-star">*</span>
                  </label>
                  <select
                    value={form.department}
                    aria-invalid={!!fieldErrors.department}
                    onChange={(e) => handleChange("department", e.target.value)}
                  >
                    <option value="">Select Department</option>
                    {activeDepartments.map((item, index) => (
                      <option
                        key={item.id ?? index}
                        value={safeText(item.departmentName)}
                      >
                        {safeText(item.departmentName)}
                      </option>
                    ))}
                    {form.department &&
                      !activeDepartments.some(
                        (item) =>
                          safeText(item.departmentName) === form.department
                      ) && (
                        <option value={form.department}>
                          {form.department}
                        </option>
                      )}
                  </select>
                  {fieldErrors.department && (
                    <small className="field-error">
                      {fieldErrors.department}
                    </small>
                  )}
                </div>

                <div className="employee-form-field">
                  <label>Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => handleChange("status", e.target.value)}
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

export default Designations;