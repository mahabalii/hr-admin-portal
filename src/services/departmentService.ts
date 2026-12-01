import api from "./api";
import {
  fetchPaginated,
  clearModuleCache,
  type PaginatedResponse,
} from "./paginationHelper";

// Department ka data structure
export interface Department {
  id: number;
  departmentCode: string;
  departmentName: string;
  description: string;
  status: "ACTIVE" | "INACTIVE";
}

// API response ka structure
export interface DepartmentResponse {
  success: boolean;
  message: string;
  data: Department[];
}

// Clear cached pages for departments
export const clearDepartmentsCache = () => {
  clearModuleCache("/departments");
};

// Fetch all departments (for dropdowns in Designations / Employees)
export const getDepartments = async (): Promise<DepartmentResponse> => {
  const response = await api.get<Department[] | DepartmentResponse>(
    "/departments"
  );

  const list = Array.isArray(response.data)
    ? response.data
    : response.data?.data ?? [];

  return {
    success: true,
    message: "Departments fetched successfully",
    data: list,
  };
};

// Fetch paginated & cached departments from Mockoon CRUD route
export const getPaginatedDepartments = (
  page: number,
  limit: number,
  search?: string
): Promise<PaginatedResponse<Department>> => {
  return fetchPaginated<Department>("/departments", page, limit, { search });
};