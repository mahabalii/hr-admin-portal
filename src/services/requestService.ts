import api from "./api";

export type RequestAction = "CREATE" | "UPDATE" | "DELETE";

export type RequestStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface MakerRequest {
  id: string;
  requestCode?: string;
  module: string;
  action: RequestAction;
  recordId?: string | number;
  title?: string;
  description?: string;
  oldData?: Record<string, unknown> | null;
  newData?: Record<string, unknown> | null;
  requestedBy: string;
  requestedByName?: string;
  createdById?: string | null;
  requestedAt: string;
  status: RequestStatus;
  remarks?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewedById?: string | null;
}

export interface RequestsResponse {
  success: boolean;
  message: string;
  data: MakerRequest[];
  total?: number;
}

export interface PaginatedRequestsResponse {
  success: boolean;
  message: string;
  data: MakerRequest[];
  total: number;
}

export interface SingleRequestResponse {
  success: boolean;
  message: string;
  data: MakerRequest;
}

export interface SubmitRequestPayload {
  module: string;
  action: RequestAction;
  recordId?: string | number;
  oldData?: Record<string, unknown> | null;
  newData?: Record<string, unknown> | null;
  requestedBy: string;
}

export interface ReviewRequestPayload {
  remarks: string;
}

const paginatedRequestsCache = new Map<string, PaginatedRequestsResponse>();
const paginatedAuditCache = new Map<string, PaginatedRequestsResponse>();

export const clearRequestsCache = () => {
  paginatedRequestsCache.clear();
};

export const clearAuditCache = () => {
  paginatedAuditCache.clear();
};

// Fetch all pending requests from Quarkus/PostgreSQL
export const getRequests = async (): Promise<RequestsResponse> => {
  const response = await api.get<RequestsResponse>("/requests", {
    params: { status: "PENDING" },
  });

  return {
    success: response.data.success,
    message: response.data.message,
    data: response.data.data ?? [],
    total: response.data.total ?? response.data.data?.length ?? 0,
  };
};

// Fetch paginated pending requests
export const getPaginatedRequests = async (
  page: number,
  limit: number,
  search?: string
): Promise<PaginatedRequestsResponse> => {
  const normalizedSearch = search?.trim().toLowerCase() || "";
  const cacheKey = `${page}-${limit}-${normalizedSearch}`;

  if (paginatedRequestsCache.has(cacheKey)) {
    return paginatedRequestsCache.get(cacheKey)!;
  }

  const response = await api.get<PaginatedRequestsResponse>("/requests", {
    params: {
      status: "PENDING",
      page,
      limit,
      ...(normalizedSearch ? { search: normalizedSearch } : {}),
    },
  });

  const data = response.data.data ?? [];
  const result: PaginatedRequestsResponse = {
    success: true,
    message: response.data.message || "Paginated requests fetched successfully",
    data,
    total: response.data.total ?? data.length,
  };

  paginatedRequestsCache.set(cacheKey, result);
  return result;
};

// Submit new request (backend auto-fills createdById, requestCode & oldData)
export const submitRequest = async (
  payload: SubmitRequestPayload
): Promise<SingleRequestResponse> => {
  const response = await api.post<SingleRequestResponse>("/requests", payload);
  clearRequestsCache();
  return response.data;
};

// Approve request (backend applies CRUD change & moves status to APPROVED atomically)
export const approveRequest = async (
  id: string,
  remarks?: string
): Promise<SingleRequestResponse> => {
  const response = await api.patch<SingleRequestResponse>(
    `/requests/${id}/approve`,
    { remarks: remarks?.trim() || "" }
  );

  clearRequestsCache();
  clearAuditCache();
  return response.data;
};

// Reject request
export const rejectRequest = async (
  id: string,
  payload: ReviewRequestPayload
): Promise<SingleRequestResponse> => {
  const response = await api.patch<SingleRequestResponse>(
    `/requests/${id}/reject`,
    payload
  );

  clearRequestsCache();
  clearAuditCache();
  return response.data;
};

// Fetch all approved/rejected requests for summary counts
export const getAuditRequests = async (): Promise<RequestsResponse> => {
  const response = await api.get<RequestsResponse>("/requests", {
    params: { status: "AUDIT" },
  });

  return {
    success: response.data.success,
    message: response.data.message,
    data: response.data.data ?? [],
    total: response.data.total ?? response.data.data?.length ?? 0,
  };
};

// Fetch paginated audit requests with server-side status & search filtering
export const getPaginatedAuditRequests = async (
  page: number,
  limit: number,
  search?: string,
  status: "ALL" | "APPROVED" | "REJECTED" = "ALL"
): Promise<PaginatedRequestsResponse> => {
  const normalizedSearch = search?.trim().toLowerCase() || "";
  const apiStatus =
    status === "APPROVED" || status === "REJECTED" ? status : "AUDIT";
  const cacheKey = `${page}-${limit}-${normalizedSearch}-${apiStatus}`;

  if (paginatedAuditCache.has(cacheKey)) {
    return paginatedAuditCache.get(cacheKey)!;
  }

  const response = await api.get<PaginatedRequestsResponse>("/requests", {
    params: {
      status: apiStatus,
      page,
      limit,
      ...(normalizedSearch ? { search: normalizedSearch } : {}),
    },
  });

  const data = response.data.data ?? [];
  const result: PaginatedRequestsResponse = {
    success: true,
    message:
      response.data.message || "Paginated audit requests fetched successfully",
    data,
    total: response.data.total ?? data.length,
  };

  paginatedAuditCache.set(cacheKey, result);
  return result;
};