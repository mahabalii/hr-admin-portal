import { useEffect, useState, type FormEvent } from "react";
import { useSelector } from "react-redux";
import {
  Search,
  CalendarCheck,
  Plus,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "react-toastify";

import type { RootState } from "../store/store";
import {
  getAttendance,
  getPaginatedAttendance,
  type Attendance,
} from "../services/attendanceService";
import { getEmployees, type Employee } from "../services/employeeService";
import { submitRequest } from "../services/requestService";
import { confirmDelete } from "../utils/confirmDelete";
import "../App.css";

type AttendanceStatus = "PRESENT" | "ABSENT" | "HALF_DAY";
type AttendanceAction = "CREATE" | "UPDATE";

interface AttendanceForm {
  employeeId: string;
  date: string;
  checkIn: string;
  checkOut: string;
  status: AttendanceStatus;
}

interface FieldErrors {
  employeeId?: string;
  date?: string;
  checkIn?: string;
}

const emptyForm: AttendanceForm = {
  employeeId: "",
  date: "",
  checkIn: "",
  checkOut: "",
  status: "PRESENT",
};

const ITEMS_PER_PAGE = 5;

const safeText = (value: unknown): string =>
  typeof value === "string" ? value : value == null ? "" : String(value);

const getTodayDate = () => {
  const today = new Date();

  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(today.getDate()).padStart(2, "0")}`;
};

// Convert existing time values into HH:mm for input type="time"
const normalizeTime = (value: unknown): string => {
  const time = safeText(value).trim();

  if (!time) return "";

  const twentyFourHour = time.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (twentyFourHour) {
    return `${twentyFourHour[1].padStart(2, "0")}:${twentyFourHour[2]}`;
  }

  const twelveHour = time.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)$/i);
  if (twelveHour) {
    let hours = Number(twelveHour[1]);
    const minutes = twelveHour[2];
    const period = twelveHour[3].toUpperCase();

    if (period === "PM" && hours !== 12) hours += 12;
    if (period === "AM" && hours === 12) hours = 0;

    return `${String(hours).padStart(2, "0")}:${minutes}`;
  }

  const isoTime = time.match(/T(\d{2}):(\d{2})/);
  if (isoTime) {
    return `${isoTime[1]}:${isoTime[2]}`;
  }

  return "";
};

// Format 24-hour or 12-hour time consistently into hh:mm AM/PM
const formatDisplayTime = (value: unknown): string => {
  const time = safeText(value).trim();

  if (!time) return "-";

  const twelveHour = time.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)$/i);
  if (twelveHour) {
    return `${twelveHour[1].padStart(2, "0")}:${
      twelveHour[2]
    } ${twelveHour[3].toUpperCase()}`;
  }

  const twentyFourHour = time.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (twentyFourHour) {
    const rawHours = Number(twentyFourHour[1]);
    const minutes = twentyFourHour[2];
    const period = rawHours >= 12 ? "PM" : "AM";
    const hours12 = rawHours % 12 === 0 ? 12 : rawHours % 12;

    return `${String(hours12).padStart(2, "0")}:${minutes} ${period}`;
  }

  return time;
};

function AttendancePage() {
  const user = useSelector((state: RootState) => state.auth.user);
  const isMaker = user?.role === "MAKER" || user?.role === "CHECKER";
  const canAddAttendance = isMaker;

  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [showForm, setShowForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [action, setAction] = useState<AttendanceAction>("CREATE");
  const [selectedAttendance, setSelectedAttendance] =
    useState<Attendance | null>(null);
  const [form, setForm] = useState<AttendanceForm>(emptyForm);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  // Fetch employees once for modal dropdown
  useEffect(() => {
    let cancelled = false;

    const fetchEmployeesList = async () => {
      try {
        const employeeResponse = await getEmployees();
        if (!cancelled) {
          setEmployees(
            Array.isArray(employeeResponse?.data) ? employeeResponse.data : []
          );
        }
      } catch (err) {
        console.error("Employees fetch error:", err);
      }
    };

    void fetchEmployeesList();

    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch server-side paginated + cached attendance
  useEffect(() => {
    let cancelled = false;

    const fetchAttendancePage = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getPaginatedAttendance(
          currentPage,
          ITEMS_PER_PAGE,
          searchTerm
        );

        if (!cancelled) {
          const items = Array.isArray(response.data) ? response.data : [];
          setAttendance(items);

          const effectiveTotal =
            searchTerm.trim() &&
            items.length < ITEMS_PER_PAGE &&
            currentPage === 1
              ? items.length
              : response.total;

          setTotalRecords(effectiveTotal);
        }
      } catch (err) {
        console.error("Attendance API Error:", err);

        if (!cancelled) {
          setError("Unable to load attendance records. Please try again.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void fetchAttendancePage();

    return () => {
      cancelled = true;
    };
  }, [currentPage, searchTerm]);

  const totalPages = Math.ceil(totalRecords / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

  const handleAdd = () => {
    setAction("CREATE");
    setSelectedAttendance(null);

    setForm({
      ...emptyForm,
      date: getTodayDate(),
    });

    setFieldErrors({});
    setShowForm(true);
  };

  const handleEdit = (record: Attendance) => {
    setAction("UPDATE");
    setSelectedAttendance(record);

    setForm({
      employeeId: safeText(record.employeeId),
      date: safeText(record.date).slice(0, 10),
      checkIn: normalizeTime(record.checkIn),
      checkOut: normalizeTime(record.checkOut),
      status:
        record.status === "ABSENT" || record.status === "HALF_DAY"
          ? record.status
          : "PRESENT",
    });

    setFieldErrors({});
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setSelectedAttendance(null);
    setAction("CREATE");
    setForm(emptyForm);
    setFieldErrors({});
  };

  const validateField = (field: keyof FieldErrors, value: string) => {
    if (field === "employeeId" && !value.trim()) {
      return "Please select an employee.";
    }

    if (field === "date") {
      if (!value.trim()) {
        return "Attendance date is required.";
      }

      if (value > getTodayDate()) {
        return "Future date attendance is not allowed.";
      }

      if (action === "CREATE" && value !== getTodayDate()) {
        return "Attendance can only be added for today.";
      }
    }

    if (field === "checkIn" && form.status !== "ABSENT" && !value) {
      return "Check In time is required.";
    }

    return "";
  };

  const handleChange = (field: keyof AttendanceForm, value: string) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    if (field === "employeeId" || field === "date" || field === "checkIn") {
      setFieldErrors((previous) => ({
        ...previous,
        [field]: validateField(field, value),
      }));
    }

    if (field === "status" && value === "ABSENT") {
      setFieldErrors((previous) => ({
        ...previous,
        checkIn: "",
      }));
    }

    if (field === "status" && value !== "ABSENT") {
      setFieldErrors((previous) => ({
        ...previous,
        checkIn: form.checkIn ? "" : "Check In time is required.",
      }));
    }
  };

  const validateForm = () => {
    const errors: FieldErrors = {
      employeeId: validateField("employeeId", form.employeeId),
      date: validateField("date", form.date),
      checkIn: validateField("checkIn", form.checkIn),
    };

    if (form.status === "ABSENT") {
      errors.checkIn = "";
    }

    setFieldErrors(errors);

    return !Object.values(errors).some(Boolean);
  };

  const handleDelete = async (record: Attendance) => {
    if (!user || !isMaker) return;

    const confirmed = await confirmDelete(
      `Submit a removal request for ${safeText(
        record.employeeName
      )}'s attendance on ${safeText(record.date)}?`
    );

    if (!confirmed) return;

    try {
      await submitRequest({
        module: "ATTENDANCE",
        action: "DELETE",
        recordId: record.id,
        requestedBy: user.username,
        oldData: {
          employeeId: record.employeeId,
          employeeName: record.employeeName,
          date: record.date,
          checkIn: record.checkIn,
          checkOut: record.checkOut,
          status: record.status,
        },
      });

      toast.success("Delete request submitted");
    } catch (err) {
      console.error("Attendance removal request error:", err);
      toast.error("Unable to submit attendance removal request.");
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!user || !validateForm()) return;

    if (action === "CREATE" && form.date !== getTodayDate()) {
      toast.error("Attendance can only be added for today.");
      return;
    }

    if (form.date > getTodayDate()) {
      toast.error("Future date attendance is not allowed.");
      return;
    }

    const selectedEmployee = employees.find(
      (employee) => safeText(employee.employeeId) === form.employeeId
    );

    if (!selectedEmployee) {
      toast.error("Please select a valid employee.");
      return;
    }

    if (
      form.status !== "ABSENT" &&
      form.checkIn &&
      form.checkOut &&
      form.checkOut <= form.checkIn
    ) {
      toast.error("Check-out time must be after check-in time.");
      return;
    }

    if (!canAddAttendance || (action === "UPDATE" && !isMaker)) return;

    try {
      setFormLoading(true);

      // Check duplicates across all attendance records (not just current page)
      const allAttendanceRes = await getAttendance();
      const allRecords = Array.isArray(allAttendanceRes?.data)
        ? allAttendanceRes.data
        : attendance;

      const duplicate = allRecords.some(
        (item) =>
          safeText(item.employeeId) === form.employeeId &&
          safeText(item.date).slice(0, 10) === form.date &&
          item.id !== selectedAttendance?.id
      );

      if (duplicate) {
        toast.error("Attendance already exists for this employee and date.");
        return;
      }

      const employeeName = [
        safeText(selectedEmployee.firstName),
        safeText(selectedEmployee.lastName),
      ]
        .filter(Boolean)
        .join(" ");

      const newData = {
        employeeId: form.employeeId,
        employeeName,
        date: form.date,
        checkIn:
          form.status === "ABSENT" || !form.checkIn
            ? ""
            : formatDisplayTime(form.checkIn),
        checkOut:
          form.status === "ABSENT" || !form.checkOut
            ? ""
            : formatDisplayTime(form.checkOut),
        status: form.status,
      };

      await submitRequest({
        module: "ATTENDANCE",
        action,
        requestedBy: user.username,
        ...(action === "UPDATE" && selectedAttendance
          ? {
              recordId: selectedAttendance.id,
              oldData: {
                employeeId: selectedAttendance.employeeId,
                employeeName: selectedAttendance.employeeName,
                date: selectedAttendance.date,
                checkIn: selectedAttendance.checkIn,
                checkOut: selectedAttendance.checkOut,
                status: selectedAttendance.status,
              },
            }
          : {}),
        newData,
      });

      toast.success(
        action === "CREATE"
          ? "Attendance submitted"
          : "Update request submitted"
      );

      closeForm();
    } catch (err) {
      console.error("Attendance request error:", err);
      toast.error("Unable to submit attendance request.");
    } finally {
      setFormLoading(false);
    }
  };

  if (!user) return <p>Please login to continue.</p>;

  return (
    <div className="employee-types-page">
      <div className="page-heading">
        <div>
          <h1>Attendance</h1>
          <p>View and manage employee attendance records</p>
        </div>

        {canAddAttendance && (
          <button
            className="employee-add-btn"
            onClick={handleAdd}
            disabled={loading}
          >
            <Plus size={18} /> Add Attendance
          </button>
        )}
      </div>

      <div className="employee-types-toolbar">
        <div className="employee-types-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search attendance..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>

        <div className="employee-types-count">
          <CalendarCheck size={18} />
          <span>
            Total Records: <strong>{totalRecords}</strong>
          </span>
        </div>
      </div>

      {loading && <div className="table-message">Loading attendance...</div>}

      {!loading && error && <div className="table-error">{error}</div>}

      {!loading && !error && (
        <div className="employee-types-table-wrapper">
          <table className="employee-types-table">
            <thead>
              <tr>
                <th>Employee ID</th>
                <th>Employee Name</th>
                <th>Date</th>
                <th>Check In</th>
                <th>Check Out</th>
                <th>Status</th>
                {isMaker && <th>Actions</th>}
              </tr>
            </thead>

            <tbody>
              {attendance.map((item, index) => (
                <tr key={item.id ?? index}>
                  <td>{safeText(item.employeeId) || "—"}</td>
                  <td>{safeText(item.employeeName) || "—"}</td>
                  <td>{safeText(item.date) || "—"}</td>
                  <td>{formatDisplayTime(item.checkIn)}</td>
                  <td>{formatDisplayTime(item.checkOut)}</td>

                  <td>
                    <span
                      className={
                        item.status === "PRESENT"
                          ? "status-active"
                          : "status-inactive"
                      }
                    >
                      {safeText(item.status).replace(/_/g, " ") || "—"}
                    </span>
                  </td>

                  {isMaker && (
                    <td>
                      <div className="employee-actions">
                        <button
                          type="button"
                          className="employee-edit-btn"
                          title="Submit attendance update for approval"
                          onClick={() => handleEdit(item)}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          className="employee-delete-btn"
                          title="Submit attendance removal for approval"
                          onClick={() => void handleDelete(item)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}

              {attendance.length === 0 && (
                <tr>
                  <td colSpan={isMaker ? 7 : 6} className="table-message">
                    No attendance records found.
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
            Showing {attendance.length === 0 ? 0 : startIndex + 1}
            {" - "}
            {startIndex + attendance.length}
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
                    ? "Add Attendance"
                    : "Update Attendance"}
                </h2>

                <p>
                  This attendance change will be sent to Checker for approval.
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
                    Employee <span className="required-star">*</span>
                  </label>

                  <select
                    value={form.employeeId}
                    aria-invalid={!!fieldErrors.employeeId}
                    onChange={(e) => handleChange("employeeId", e.target.value)}
                  >
                    <option value="">Select Employee</option>

                    {employees.map((employee, index) => (
                      <option
                        key={employee.id ?? index}
                        value={safeText(employee.employeeId)}
                      >
                        {safeText(employee.employeeId)} -{" "}
                        {safeText(employee.firstName)}{" "}
                        {safeText(employee.lastName)}
                      </option>
                    ))}
                  </select>

                  {fieldErrors.employeeId && (
                    <small className="field-error">
                      {fieldErrors.employeeId}
                    </small>
                  )}
                </div>

                <div className="employee-form-field">
                  <label>
                    Date <span className="required-star">*</span>
                  </label>

                  <input
                    type="date"
                    min={action === "CREATE" ? getTodayDate() : undefined}
                    max={getTodayDate()}
                    value={form.date}
                    aria-invalid={!!fieldErrors.date}
                    onChange={(e) => handleChange("date", e.target.value)}
                  />

                  {fieldErrors.date && (
                    <small className="field-error">{fieldErrors.date}</small>
                  )}

                  {action === "CREATE" && (
                    <small>
                      Attendance can only be added for today's date.
                    </small>
                  )}
                </div>

                <div className="employee-form-field">
                  <label>
                    Check In{" "}
                    {form.status !== "ABSENT" && (
                      <span className="required-star">*</span>
                    )}
                  </label>

                  <input
                    type="time"
                    disabled={form.status === "ABSENT"}
                    value={form.checkIn}
                    aria-invalid={!!fieldErrors.checkIn}
                    onChange={(e) => handleChange("checkIn", e.target.value)}
                  />

                  {fieldErrors.checkIn && (
                    <small className="field-error">{fieldErrors.checkIn}</small>
                  )}
                </div>

                <div className="employee-form-field">
                  <label>Check Out</label>

                  <input
                    type="time"
                    disabled={form.status === "ABSENT"}
                    value={form.checkOut}
                    onChange={(e) => handleChange("checkOut", e.target.value)}
                  />
                </div>

                <div className="employee-form-field">
                  <label>Status</label>

                  <select
                    value={form.status}
                    onChange={(e) =>
                      handleChange(
                        "status",
                        e.target.value as AttendanceStatus
                      )
                    }
                  >
                    <option value="PRESENT">Present</option>
                    <option value="ABSENT">Absent</option>
                    <option value="HALF_DAY">Half Day</option>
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

export default AttendancePage;