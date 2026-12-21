import {
  getRequests,
  submitRequest,
  type MakerRequest,
  type SubmitRequestPayload,
} from "../services/requestService";

const STORAGE_KEY = "hr_maker_checker_requests";

// Check whether an object is a valid Maker-Checker request
const isMakerRequest = (value: unknown): value is MakerRequest => {
  if (!value || typeof value !== "object") return false;

  const request = value as Partial<MakerRequest>;

  return (
    typeof request.id === "string" &&
    typeof request.module === "string" &&
    (request.action === "CREATE" ||
      request.action === "UPDATE" ||
      request.action === "DELETE") &&
    typeof request.requestedBy === "string" &&
    typeof request.requestedAt === "string" &&
    (request.status === "PENDING" ||
      request.status === "APPROVED" ||
      request.status === "REJECTED")
  );
};

// Get requests from LocalStorage
export const getStoredRequests = (): MakerRequest[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];

    return Array.isArray(parsed) ? parsed.filter(isMakerRequest) : [];
  } catch (error) {
    console.error("Unable to read requests:", error);
    return [];
  }
};

// Save or update a request in LocalStorage
export const saveStoredRequest = (request: MakerRequest): void => {
  const requests = getStoredRequests();

  const updated = [
    request,
    ...requests.filter((item) => item.id !== request.id),
  ];

  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
};

// Generate a unique local request ID
const createLocalRequestId = (existingIds: Set<string>): string => {
  let id: string;

  do {
    const uniquePart =
      typeof globalThis.crypto?.randomUUID === "function"
        ? globalThis.crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    id = `REQ-${uniquePart}`;
  } while (existingIds.has(id));

  return id;
};

export interface SubmitStoredRequestResult {
  request: MakerRequest;
  apiSynced: boolean;
  apiAvailable: boolean;
}

// Message shown after submitting a request
export const getLocalRequestNotice = (apiAvailable: boolean): string =>
  apiAvailable
    ? "Mockoon returned a static response, so this change is saved in this browser only."
    : "API unavailable, so this change is saved in this browser only.";

// Submit request and save it locally
export const submitAndStoreRequest = async (
  payload: SubmitRequestPayload
): Promise<SubmitStoredRequestResult> => {
  const existingRequests = getStoredRequests();
  const existingIds = new Set(existingRequests.map((item) => item.id));

  let apiData: Partial<MakerRequest> | undefined;
  let apiSynced = true;
  let apiAvailable = true;

  try {
    const response = await submitRequest(payload);
    apiData = response.data;
  } catch (error) {
    apiSynced = false;
    apiAvailable = false;

    console.warn(
      "Request API unavailable; saving request locally:",
      error
    );
  }

  const returnedRequestIsComplete =
    apiData &&
    typeof apiData.id === "string" &&
    typeof apiData.module === "string" &&
    typeof apiData.action === "string" &&
    typeof apiData.requestedBy === "string" &&
    typeof apiData.requestedAt === "string";

  apiSynced = apiSynced && Boolean(returnedRequestIsComplete);

  const apiId =
    returnedRequestIsComplete && apiData ? apiData.id : undefined;

  const id =
    apiId && !existingIds.has(apiId)
      ? apiId
      : createLocalRequestId(existingIds);

  const request: MakerRequest = {
    ...payload,
    ...(apiData || {}),
    id,
    module: payload.module,
    action: payload.action,
    recordId: payload.recordId,
    oldData: payload.oldData,
    newData: payload.newData,
    requestedBy: payload.requestedBy,
    requestedAt:
      typeof apiData?.requestedAt === "string"
        ? apiData.requestedAt
        : new Date().toISOString(),
    status: "PENDING",
  };

  saveStoredRequest(request);

  return { request, apiSynced, apiAvailable };
};

// Load local and API requests together
export const loadAllRequests = async (): Promise<MakerRequest[]> => {
  const localRequests = getStoredRequests();

  try {
    const response = await getRequests();

    const apiRequests = Array.isArray(response.data)
      ? response.data.filter(isMakerRequest)
      : [];

    const requestsById = new Map(
      localRequests.map((request) => [request.id, request])
    );

    for (const request of apiRequests) {
      if (!requestsById.has(request.id)) {
        requestsById.set(request.id, request);
      }
    }

    return [...requestsById.values()];
  } catch (error) {
    if (localRequests.length > 0) return localRequests;
    throw error;
  }
};

// Update an existing request
export const updateStoredRequest = (
  id: string,
  changes: Partial<MakerRequest>,
  fallbackRequest?: MakerRequest
): MakerRequest | null => {
  const requests = getStoredRequests();
  const currentRequest = requests.find(
    (request) => request.id === id
  );

  if (!currentRequest && !fallbackRequest) return null;

  const updatedRequest: MakerRequest = {
    ...(currentRequest || fallbackRequest!),
    ...changes,
    id,
  };

  saveStoredRequest(updatedRequest);

  return updatedRequest;
};

// Business code configuration
const BUSINESS_CODE_CONFIG: Record<
  string,
  {
    field: string;
    prefix: string;
    pattern: RegExp;
  }
> = {
  EMPLOYEES: {
    field: "employeeId",
    prefix: "EMP",
    pattern: /^EMP[-_]?/i,
  },
  EMPLOYEE_TYPES: {
    field: "typeCode",
    prefix: "ET",
    pattern: /^ET[-_]?/i,
  },
  DEPARTMENTS: {
    field: "departmentCode",
    prefix: "D",
    pattern: /^D[-_]?/i,
  },
  DESIGNATIONS: {
    field: "designationCode",
    prefix: "DS",
    pattern: /^DS[-_]?/i,
  },
};

// Generate next business code using existing records
const generateBusinessCode = (
  module: string,
  records: Array<Record<string, unknown>>
): { field: string; code: string } | null => {
  const config = BUSINESS_CODE_CONFIG[module];

  if (!config) return null;

  const highestNumber = records.reduce((highest, record) => {
    const currentCode = record[config.field];

    if (typeof currentCode !== "string") {
      return highest;
    }

    const number = Number(
      currentCode.replace(config.pattern, "")
    );

    return Number.isNaN(number)
      ? highest
      : Math.max(highest, number);
  }, 0);

  return {
    field: config.field,
    code: `${config.prefix}${String(highestNumber + 1).padStart(3, "0")}`,
  };
};

// Apply only approved requests to module records
export const applyApprovedRequestToRecords = <T extends { id: number }>(
  module: string,
  records: T[]
): T[] => {
  const createIdentityKeys: Record<string, string[]> = {
    EMPLOYEES: ["employeeId"],
    EMPLOYEE_TYPES: ["typeCode"],
    DEPARTMENTS: ["departmentCode"],
    DESIGNATIONS: ["designationCode"],
    ATTENDANCE: ["employeeId", "date"],
  };

  // Get all stored requests
  const storedRequests = getStoredRequests();

  // Find employees whose DELETE request is approved
  const deletedEmployeeIds = new Set(
    storedRequests
      .filter(
        (request) =>
          request.module === "EMPLOYEES" &&
          request.action === "DELETE" &&
          request.status === "APPROVED"
      )
      .map((request) => request.oldData?.employeeId)
      .filter(
        (employeeId): employeeId is string =>
          typeof employeeId === "string" && employeeId.trim() !== ""
      )
  );

  // Get approved requests for the current module
  const approvedRequests = storedRequests
    .map((request, index) => ({ request, index }))
    .filter(
      ({ request }) =>
        request.module === module &&
        request.status === "APPROVED"
    )
    .sort((a, b) => {
      const timeDifference =
        new Date(a.request.requestedAt).getTime() -
        new Date(b.request.requestedAt).getTime();

      return timeDifference || a.index - b.index;
    })
    .map(({ request }) => request);

  // Remove attendance of employees whose deletion is approved
  let updatedRecords =
    module === "ATTENDANCE"
      ? records.filter((record) => {
          const employeeId = (
            record as Record<string, unknown>
          ).employeeId;

          return !deletedEmployeeIds.has(String(employeeId ?? ""));
        })
      : [...records];

  for (const request of approvedRequests) {
    const recordId = Number(request.recordId);

    // CREATE: generate and save code only after approval
    if (request.action === "CREATE" && request.newData) {
      const newRecordData: Record<string, unknown> = {
        ...request.newData,
      };

      const codeConfig = BUSINESS_CODE_CONFIG[module];

      if (codeConfig) {
        const savedCode = newRecordData[codeConfig.field];

        // Reuse previously generated code on future loads
        if (
          typeof savedCode !== "string" ||
          !savedCode.trim()
        ) {
          const generatedCode = generateBusinessCode(
            module,
            updatedRecords as Array<Record<string, unknown>>
          );

          if (generatedCode) {
            newRecordData[generatedCode.field] =
              generatedCode.code;
          }
        }
      }

      // Keep the generated numeric ID stable
      const requestedId = Number(newRecordData.id);

      const nextId =
        Number.isSafeInteger(requestedId) && requestedId > 0
          ? requestedId
          : Math.max(
              0,
              ...updatedRecords.map((item) => item.id)
            ) + 1;

      newRecordData.id = nextId;

      const identityKeys = createIdentityKeys[module] || [];

      const alreadyPresentByBusinessKey =
        identityKeys.length > 0 &&
        identityKeys.every((key) => {
          const value = newRecordData[key];

          return (
            value !== undefined &&
            value !== null &&
            value !== ""
          );
        }) &&
        updatedRecords.some((record) =>
          identityKeys.every((key) => {
            const recordValue = (
              record as Record<string, unknown>
            )[key];

            return (
              String(recordValue) ===
              String(newRecordData[key])
            );
          })
        );

      const alreadyPresentById = updatedRecords.some(
        (record) => record.id === nextId
      );

      // Save generated code and ID in the approved request
      const updatedRequest: MakerRequest = {
        ...request,
        newData: newRecordData,
      };

      saveStoredRequest(updatedRequest);

      // Add record only if it does not already exist
      if (!alreadyPresentByBusinessKey && !alreadyPresentById) {
        updatedRecords.push(newRecordData as T);
      }
    }

    // UPDATE: preserve the original business code
    if (
      request.action === "UPDATE" &&
      request.newData &&
      Number.isSafeInteger(recordId)
    ) {
      updatedRecords = updatedRecords.map((record) => {
        if (record.id !== recordId) return record;

        const updatedData: Record<string, unknown> = {
          ...record,
          ...request.newData,
        };

        const codeConfig = BUSINESS_CODE_CONFIG[module];

        if (codeConfig) {
          updatedData[codeConfig.field] =
            (record as Record<string, unknown>)[codeConfig.field];
        }

        return updatedData as T;
      });
    }

    // DELETE: remove record only after approval
    if (
      request.action === "DELETE" &&
      Number.isSafeInteger(recordId)
    ) {
      updatedRecords = updatedRecords.filter(
        (record) => record.id !== recordId
      );
    }
  }

  return updatedRecords;
};