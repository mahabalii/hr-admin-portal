import api from "./api";
import { submitRequest } from "./requestService";
import {
  fetchPaginated,
  clearModuleCache,
  type PaginatedResponse,
} from "./paginationHelper";

// Employee data structure
export interface Employee {
  id: number;
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  employeeType: string;
  joiningDate: string;
  status: "ACTIVE" | "INACTIVE";
}

// API response structure
export interface EmployeeResponse {
  success: boolean;
  message: string;
  data: Employee[];
}

// Single employee response
export interface SingleEmployeeResponse {
  success: boolean;
  message: string;
  data: Employee;
}

// Clear cached pages for employees
export const clearEmployeesCache = () => {
  clearModuleCache("/employees");
};

// Get all employees (for Attendance dropdown & duplicate checks)
export const getEmployees = async (): Promise<EmployeeResponse> => {
  const response = await api.get<Employee[] | EmployeeResponse>("/employees");

  const list = Array.isArray(response.data)
    ? response.data
    : response.data?.data ?? [];

  return {
    success: true,
    message: "Employees fetched successfully",
    data: list,
  };
};

// Fetch paginated & cached employees from Mockoon CRUD route
export const getPaginatedEmployees = (
  page: number,
  limit: number,
  search?: string
): Promise<PaginatedResponse<Employee>> => {
  return fetchPaginated<Employee>("/employees", page, limit, { search });
};

// Get employee by ID
export const getEmployeeById = async (
  id: number
): Promise<SingleEmployeeResponse> => {
  const response = await api.get<Employee | SingleEmployeeResponse>(
    `/employees/${id}`
  );

  const item =
    "data" in response.data && response.data.data
      ? response.data.data
      : (response.data as Employee);

  return {
    success: true,
    message: "Employee fetched successfully",
    data: item,
  };
};

// Submit create employee request
export const createEmployee = async (
  employeeData: Omit<Employee, "id">
) => {
  return submitRequest({
    module: "EMPLOYEES",
    action: "CREATE",
    newData: employeeData,
    requestedBy: "Maker",
  });
};

// Submit update employee request
export const updateEmployee = async (
  id: number,
  employeeData: Partial<Omit<Employee, "id">>
) => {
  return submitRequest({
    module: "EMPLOYEES",
    action: "UPDATE",
    recordId: id,
    newData: employeeData,
    requestedBy: "Maker",
  });
};

// Submit delete employee request
export const deleteEmployee = async (id: number) => {
  return submitRequest({
    module: "EMPLOYEES",
    action: "DELETE",
    recordId: id,
    requestedBy: "Maker",
  });
};