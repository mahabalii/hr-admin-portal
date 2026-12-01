import api from "./api";
import {
  fetchPaginated,
  clearModuleCache,
  type PaginatedResponse,
} from "./paginationHelper";

// Designation data structure
export interface Designation {
  id: number;
  designationCode: string;
  designationName: string;
  department: string;
  status: "ACTIVE" | "INACTIVE";
}

// API response structure
export interface DesignationResponse {
  success: boolean;
  message: string;
  data: Designation[];
}

// Clear cached pages for designations
export const clearDesignationsCache = () => {
  clearModuleCache("/designations");
};

// Fetch all designations (for dropdowns in other modules like Employees)
export const getDesignations = async (): Promise<DesignationResponse> => {
  const response = await api.get<Designation[] | DesignationResponse>(
    "/designations"
  );

  const list = Array.isArray(response.data)
    ? response.data
    : response.data?.data ?? [];

  return {
    success: true,
    message: "Designations fetched successfully",
    data: list,
  };
};

// Fetch paginated & cached designations from Mockoon CRUD route
export const getPaginatedDesignations = (
  page: number,
  limit: number,
  search?: string
): Promise<PaginatedResponse<Designation>> => {
  return fetchPaginated<Designation>("/designations", page, limit, { search });
};