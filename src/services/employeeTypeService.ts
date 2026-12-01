import api from "./api";
import {
  fetchPaginated,
  clearModuleCache,
  type PaginatedResponse,
} from "./paginationHelper";

// Employee Type ka data structure
export interface EmployeeType {
  id: number;
  typeCode: string;
  typeName: string;
  description: string;
  status: "ACTIVE" | "INACTIVE";
}

// API response ka structure
export interface EmployeeTypeResponse {
  success: boolean;
  message: string;
  data: EmployeeType[];
}

// Clear cached pages for employee types
export const clearEmployeeTypesCache = () => {
  clearModuleCache("/employee-types");
};

// Fetch all employee types (for dropdowns in Employees & duplicate checks)
export const getEmployeeTypes = async (): Promise<EmployeeTypeResponse> => {
  const response = await api.get<EmployeeType[] | EmployeeTypeResponse>(
    "/employee-types"
  );

  const list = Array.isArray(response.data)
    ? response.data
    : response.data?.data ?? [];

  return {
    success: true,
    message: "Employee types fetched successfully",
    data: list,
  };
};

// Fetch paginated & cached employee types from Mockoon CRUD route
export const getPaginatedEmployeeTypes = (
  page: number,
  limit: number,
  search?: string
): Promise<PaginatedResponse<EmployeeType>> => {
  return fetchPaginated<EmployeeType>("/employee-types", page, limit, {
    search,
  });
};