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
  getEmployeeTypes,
  getPaginatedEmployeeTypes,
  type EmployeeType,
} from "../services/employeeTypeService";
import { submitRequest } from "../services/requestService";
import { confirmDelete } from "../utils/confirmDelete";
import "../App.css";

type Action = "CREATE" | "UPDATE" | "DELETE";
type EmployeeTypeForm = Omit<EmployeeType, "id">;
type FieldErrors = Record<string, string>;

const ITEMS_PER_PAGE = 5;

const emptyForm: EmployeeTypeForm = {
  typeCode: "",
  typeName: "",
  description: "",
  status: "ACTIVE",
};

const safeText = (value: unknown): string =>
  typeof value === "string" ? value : value == null ? "" : String(value);

const validateField = (field: keyof EmployeeTypeForm, value: string) => {
  if (!value.trim() && field === "typeName")
    return "Employee type name is required.";
  if (!value.trim() && field === "description")
    return "Description is required.";
  return "";
};

function EmployeeTypes() {
  const user = useSelector((state: RootState) => state.auth.user);
  const isMaker = user?.role === "MAKER" || user?.role === "CHECKER";
 
  const [employeeTypes, setEmployeeTypes] = useState<EmployeeType[]>([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [showForm, setShowForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [action, setAction] = useState<Action>("CREATE");
  const [selectedItem, setSelectedItem] = useState<EmployeeType | null>(null);
  const [form, setForm] = useState<EmployeeTypeForm>(emptyForm);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  // Fetch server-side paginated + cached employee types
  useEffect(() => {
    let cancelled = false;

    const fetchData = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getPaginatedEmployeeTypes(
          currentPage,
          ITEMS_PER_PAGE,
          searchTerm
        );

        if (!cancelled) {
          const items = Array.isArray(response.data) ? response.data : [];
          setEmployeeTypes(items);

          const effectiveTotal =
            searchTerm.trim() &&
            items.length < ITEMS_PER_PAGE &&
            currentPage === 1
              ? items.length
              : response.total;

          setTotalRecords(effectiveTotal);
        }
      } catch (err) {
        console.error("Employee Types API Error:", err);
        if (!cancelled) {
          setError("Unable to load employee types. Please try again.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void fetchData();

    return () => {
      cancelled = true;
    };
  }, [currentPage, searchTerm]);

  const totalPages = Math.ceil(totalRecords / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

  const validateForm = () => {
    const errors: FieldErrors = {};
    (["typeName", "description"] as const).forEach((field) => {
      const message = validateField(field, form[field]);
      if (message) errors[field] = message;
    });
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAdd = () => {
    setAction("CREATE");
    setSelectedItem(null);
    setForm(emptyForm);
    setFieldErrors({});
    setShowForm(true);
  };

  const handleEdit = (item: EmployeeType) => {
    setAction("UPDATE");
    setSelectedItem(item);
    setForm({
      typeCode: safeText(item.typeCode),
      typeName: safeText(item.typeName),
      description: safeText(item.description),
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

  const handleChange = (field: keyof EmployeeTypeForm, value: string) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    setFieldErrors((previous) => ({
      ...previous,
      [field]: validateField(field, value),
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || !validateForm()) return;

    try {
      setFormLoading(true);

      if (action === "UPDATE" && selectedItem) {
        const currentCode = safeText(selectedItem.typeCode).toLowerCase();

        if (currentCode !== "") {
          const allTypesRes = await getEmployeeTypes();
          const allTypes = Array.isArray(allTypesRes?.data)
            ? allTypesRes.data
            : employeeTypes;

          const duplicate = allTypes.some(
            (item) =>
              safeText(item.typeCode).toLowerCase() === currentCode &&
              item.id !== selectedItem.id
          );

          if (duplicate) {
            toast.error("This Employee Type Code already exists.");
            return;
          }
        }
      }

      const payload = {
        module: "EMPLOYEE_TYPES",
        action,
        requestedBy: user.username,
        ...(action === "UPDATE" && selectedItem
          ? {
              recordId: selectedItem.id,
              oldData: {
                typeCode: selectedItem.typeCode,
                typeName: selectedItem.typeName,
                description: selectedItem.description,
                status: selectedItem.status,
              },
            }
          : {}),
        newData: {
          ...(action === "UPDATE" && selectedItem
            ? { typeCode: selectedItem.typeCode }
            : {}),
          typeName: form.typeName.trim(),
          description: form.description.trim(),
          status: form.status,
        },
      };

      await submitRequest(payload);
      toast.success(
        action === "CREATE"
          ? "Employee Type creation request submitted!"
          : "Employee Type update request submitted!"
      );
      closeForm();
    } catch (err) {
      console.error("Employee Type request error:", err);
      toast.error("Unable to submit request. Please try again.");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (item: EmployeeType) => {
    if (!user) return;
    const confirmed = await confirmDelete(
      `Submit removal request for ${safeText(item.typeName)}?`
    );
    if (!confirmed) return;

    try {
      await submitRequest({
        module: "EMPLOYEE_TYPES",
        action: "DELETE",
        recordId: item.id,
        requestedBy: user.username,
        oldData: {
          typeCode: item.typeCode,
          typeName: item.typeName,
          description: item.description,
          status: item.status,
        },
      });
      toast.success("Employee Type removal request submitted!");
    } catch (err) {
      console.error("Employee Type deletion error:", err);
      toast.error("Unable to submit removal request.");
    }
  };

  if (!user) return <p>Please login to continue.</p>;

  return (
    <div className="employee-types-page">
      <div className="page-heading">
        <div>
          <h1>Employee Types</h1>
          <p>View and manage employee types</p>
        </div>
        {isMaker && (
          <button
            className="employee-add-btn"
            onClick={handleAdd}
            disabled={loading}
          >
            <Plus size={18} /> Add Employee Type
          </button>
        )}
      </div>

      <div className="employee-types-toolbar">
        <div className="employee-types-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search employee types..."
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
            Total Types: <strong>{totalRecords}</strong>
          </span>
        </div>
      </div>

      {loading && (
        <div className="table-message">Loading employee types...</div>
      )}
      {!loading && error && <div className="table-error">{error}</div>}

      {!loading && !error && (
        <div className="employee-types-table-wrapper">
          <table className="employee-types-table">
            <thead>
              <tr>
                <th>Type Code</th>
                <th>Type Name</th>
                <th>Description</th>
                <th>Status</th>
                {isMaker && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {employeeTypes.map((item, index) => (
                <tr key={item.id ?? index}>
                  <td>{safeText(item.typeCode) || "—"}</td>
                  <td>{safeText(item.typeName) || "—"}</td>
                  <td>{safeText(item.description) || "—"}</td>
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
                          title="Edit Employee Type"
                          onClick={() => handleEdit(item)}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          className="employee-delete-btn"
                          title="Delete Employee Type"
                          onClick={() => void handleDelete(item)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
              {employeeTypes.length === 0 && (
                <tr>
                  <td colSpan={isMaker ? 5 : 4} className="table-message">
                    No employee types found.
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
            Showing {employeeTypes.length === 0 ? 0 : startIndex + 1}
            {" - "}
            {startIndex + employeeTypes.length}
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
                    ? "Add Employee Type"
                    : "Update Employee Type"}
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
                {action === "UPDATE" && (
                  <div className="employee-form-field">
                    <label>Type Code</label>
                    <input type="text" value={form.typeCode} readOnly />
                  </div>
                )}

                <div className="employee-form-field">
                  <label>
                    Type Name <span className="required-star">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.typeName}
                    onChange={(e) => handleChange("typeName", e.target.value)}
                    placeholder="Enter type name"
                    aria-invalid={Boolean(fieldErrors.typeName)}
                  />
                  {fieldErrors.typeName && (
                    <small className="field-error">
                      {fieldErrors.typeName}
                    </small>
                  )}
                </div>

                <div className="employee-form-field">
                  <label>
                    Description <span className="required-star">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.description}
                    onChange={(e) =>
                      handleChange("description", e.target.value)
                    }
                    placeholder="Enter description"
                    aria-invalid={Boolean(fieldErrors.description)}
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

export default EmployeeTypes;