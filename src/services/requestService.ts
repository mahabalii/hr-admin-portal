import api from "./api";

export type RequestAction = "CREATE" | "UPDATE" | "DELETE";

export type RequestStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface MakerRequest {
  id: string;
  module: string;
  action: RequestAction;
  recordId?: string | number;
  oldData?: Record<string, unknown> | null;
  newData?: Record<string, unknown> | null;
  requestedBy: string;
  requestedAt: string;
  status: RequestStatus;
  remarks?: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface RequestsResponse {
  success: boolean;
  message: string;
  data: MakerRequest[];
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

// In-memory cache for paginated requests
const paginatedRequestsCache = new Map<string, PaginatedRequestsResponse>();

export const clearRequestsCache = () => {
  paginatedRequestsCache.clear();
};

// Fetch all requests from Mockoon
export const getRequests = async (): Promise<RequestsResponse> => {
  const response = await api.get<MakerRequest[]>("/requests");

  return {
    success: true,
    message: "Requests fetched successfully",
    data: response.data,
  };
};

// Fetch paginated requests with caching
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

  const response = await api.get<MakerRequest[]>("/requests", {
    params: {
      page,
      limit,
      sort: "requestedAt",
      order: "desc",
      ...(normalizedSearch ? { search: normalizedSearch } : {}),
    },
  });

  const totalHeader = response.headers["x-total-count"];
  const total = totalHeader ? Number(totalHeader) : response.data.length;

  const result: PaginatedRequestsResponse = {
    success: true,
    message: "Paginated requests fetched successfully",
    data: response.data,
    total,
  };

  paginatedRequestsCache.set(cacheKey, result);

  return result;
};

// Submit request to Mockoon
export const submitRequest = async (
  payload: SubmitRequestPayload
): Promise<SingleRequestResponse> => {
  const requestData = {
    ...payload,
    requestedAt: new Date().toISOString(),
    status: "PENDING" as RequestStatus,
  };

  const response = await api.post<MakerRequest>("/requests", requestData);

  clearRequestsCache();

  return {
    success: true,
    message: "Request submitted successfully",
    data: response.data,
  };
};

// Approve request
export const approveRequest = async (
  id: string
): Promise<SingleRequestResponse> => {
  const response = await api.patch<SingleRequestResponse>(
    `/requests/${id}/approve`
  );

  clearRequestsCache();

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

  return response.data;
};

// Update request in Mockoon CRUD bucket
export const updateRequest = async (
  id: string,
  changes: Partial<MakerRequest>
): Promise<SingleRequestResponse> => {
  const response = await api.patch<MakerRequest>(`/requests/${id}`, changes);

  clearRequestsCache();

  return {
    success: true,
    message: "Request updated successfully",
    data: response.data,
  };
};

// Delete request from /requests after moving to /audit-requests
export const deleteRequest = async (id: string): Promise<void> => {
  await api.delete(`/requests/${id}`);
  clearRequestsCache();
};

// In-memory cache for paginated audit requests
const paginatedAuditCache = new Map<string, PaginatedRequestsResponse>();

export const clearAuditCache = () => {
  paginatedAuditCache.clear();
};

// Fetch all audit requests (for total Approved / Rejected counts)
export const getAuditRequests = async (): Promise<RequestsResponse> => {
  const response = await api.get<MakerRequest[]>("/audit-requests");

  return {
    success: true,
    message: "Audit requests fetched successfully",
    data: response.data,
  };
};

// Server-side paginated audit requests
export const getPaginatedAuditRequests = async (
  page: number,
  limit: number,
  search?: string
): Promise<PaginatedRequestsResponse> => {
  const normalizedSearch = search?.trim().toLowerCase() || "";
  const cacheKey = `${page}-${limit}-${normalizedSearch}`;

  if (paginatedAuditCache.has(cacheKey)) {
    return paginatedAuditCache.get(cacheKey)!;
  }

  const response = await api.get<MakerRequest[]>("/audit-requests", {
    params: {
      page,
      limit,
      sort: "requestedAt",
      order: "desc",
      ...(normalizedSearch ? { search: normalizedSearch } : {}),
    },
  });

  const totalHeader = response.headers["x-total-count"];
  const total = totalHeader ? Number(totalHeader) : response.data.length;

  const result: PaginatedRequestsResponse = {
    success: true,
    message: "Paginated audit requests fetched successfully",
    data: response.data,
    total,
  };

  paginatedAuditCache.set(cacheKey, result);

  return result;
};

// Save approved/rejected request to /audit-requests
export const createAuditRequest = async (
  record: MakerRequest
): Promise<SingleRequestResponse> => {
  const response = await api.post<MakerRequest>("/audit-requests", record);
  clearAuditCache();

  return {
    success: true,
    message: "Audit record created",
    data: response.data,
  };
};