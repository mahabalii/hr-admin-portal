import api from "./api";
import { clearModuleCache } from "./paginationHelper";
import { clearRequestsCache, type MakerRequest } from "./requestService";

interface ModuleRecord {
  id: number;
  [key: string]: unknown;
}

interface ModuleResponse {
  success?: boolean;
  message?: string;
  data?: ModuleRecord[];
}

interface BusinessCodeConfig {
  endpoint: string;
  field: string;
  prefix: string;
  pattern: RegExp;
}

// Normalize module names
const normalizeModule = (module: string): string => {
  return module.toUpperCase().replace(/[^A-Z]/g, "");
};

// Module configuration
const MODULE_CONFIG: Record<string, BusinessCodeConfig> = {
  EMPLOYEES: {
    endpoint: "/employees",
    field: "employeeId",
    prefix: "EMP",
    pattern: /^EMP[-_]?/i,
  },

  EMPLOYEETYPES: {
    endpoint: "/employee-types",
    field: "typeCode",
    prefix: "ET",
    pattern: /^ET[-_]?/i,
  },

  EMPLOYEETYPE: {
    endpoint: "/employee-types",
    field: "typeCode",
    prefix: "ET",
    pattern: /^ET[-_]?/i,
  },

  DEPARTMENTS: {
    endpoint: "/departments",
    field: "departmentCode",
    prefix: "D",
    pattern: /^D[-_]?/i,
  },

  DEPARTMENT: {
    endpoint: "/departments",
    field: "departmentCode",
    prefix: "D",
    pattern: /^D[-_]?/i,
  },

  DESIGNATIONS: {
    endpoint: "/designations",
    field: "designationCode",
    prefix: "DS",
    pattern: /^DS[-_]?/i,
  },

  DESIGNATION: {
    endpoint: "/designations",
    field: "designationCode",
    prefix: "DS",
    pattern: /^DS[-_]?/i,
  },
};

// API endpoint mapping
const getModuleEndpoint = (module: string): string => {
  const normalizedModule = normalizeModule(module);

  if (normalizedModule === "ATTENDANCE") {
    return "/attendance";
  }

  const config = MODULE_CONFIG[normalizedModule];

  if (!config) {
    throw new Error(`CRUD API is not configured for ${module}`);
  }

  return config.endpoint;
};

// Generate next business code
const generateBusinessCode = async (
  module: string
): Promise<string | null> => {
  const normalizedModule = normalizeModule(module);
  const config = MODULE_CONFIG[normalizedModule];

  // Attendance does not need a business code
  if (!config) {
    return null;
  }

  const response = await api.get<ModuleResponse | ModuleRecord[]>(
    config.endpoint
  );

  // Support both array and { data: [] } API responses
  const records = Array.isArray(response.data)
    ? response.data
    : response.data.data || [];

  const highestNumber = records.reduce((highest, record) => {
    const currentCode = record[config.field];

    if (typeof currentCode !== "string") {
      return highest;
    }

    const match = currentCode.match(new RegExp(`^${config.prefix}(\\d+)$`, "i"));

    if (!match) {
      return highest;
    }

    return Math.max(highest, Number(match[1]));
  }, 0);

  return `${config.prefix}${String(highestNumber + 1).padStart(3, "0")}`;
};

// Apply approved Maker request
export const applyApprovedRequest = async (
  request: MakerRequest
): Promise<void> => {
  const module = normalizeModule(request.module);
  const endpoint = getModuleEndpoint(request.module);

  // CREATE
  if (request.action === "CREATE") {
    if (!request.newData) {
      throw new Error(`${request.module} data is missing.`);
    }

    let newData = {
      ...request.newData,
    };

    // Generate business code for configured modules
    const generatedCode = await generateBusinessCode(module);

    if (generatedCode) {
      const config = MODULE_CONFIG[module];

      newData = {
        ...newData,
        [config.field]: generatedCode,
      };
    }

    await api.post(endpoint, newData);
    clearModuleCache(endpoint);
    clearRequestsCache();
    return;
  }

  // UPDATE
  if (request.action === "UPDATE") {
    if (request.recordId === undefined || !request.newData) {
      throw new Error("Record ID or updated data is missing.");
    }

    await api.patch(`${endpoint}/${request.recordId}`, request.newData);
    clearModuleCache(endpoint);
    clearRequestsCache();
    return;
  }

  // DELETE
  if (request.action === "DELETE") {
    if (request.recordId === undefined) {
      throw new Error("Record ID is missing.");
    }

    await api.delete(`${endpoint}/${request.recordId}`);
    clearModuleCache(endpoint);
    clearRequestsCache();
    return;
  }

  throw new Error(`Unsupported action: ${request.action}`);
};