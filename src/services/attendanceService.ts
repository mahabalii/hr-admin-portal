import api from "./api";
import {
  fetchPaginated,
  clearModuleCache,
  type PaginatedResponse,
} from "./paginationHelper";

// Attendance data structure
export interface Attendance {
  id: number;
  employeeId: string;
  employeeName: string;
  date: string;
  checkIn: string;
  checkOut: string;
  status: "PRESENT" | "ABSENT" | "HALF_DAY";
}

// API response structure
export interface AttendanceResponse {
  success: boolean;
  message: string;
  data: Attendance[];
}

// Clear cached pages for attendance
export const clearAttendanceCache = () => {
  clearModuleCache("/attendance");
};

// Fetch all attendance records from Mockoon CRUD route
export const getAttendance = async (): Promise<AttendanceResponse> => {
  const response = await api.get<Attendance[] | AttendanceResponse>(
    "/attendance"
  );

  const list = Array.isArray(response.data)
    ? response.data
    : response.data?.data ?? [];

  return {
    success: true,
    message: "Attendance fetched successfully",
    data: list,
  };
};

// Fetch paginated & cached attendance records
export const getPaginatedAttendance = (
  page: number,
  limit: number,
  search?: string
): Promise<PaginatedResponse<Attendance>> => {
  return fetchPaginated<Attendance>("/attendance", page, limit, {
    search,
    sort: "date",
    order: "desc",
  });
};