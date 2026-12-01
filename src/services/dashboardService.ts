import api from "./api";

export interface DashboardSummary {
  totalEmployees: number;
  employeeTypes: number;
  departments: number;
  myPendingRequests: number;
  pendingRequests: number;
}

export const getDashboardSummary = (requestedBy?: string) => {
  return api.get<DashboardSummary>("/dashboard/summary", {
    params: requestedBy ? { requestedBy } : {},
  });
};