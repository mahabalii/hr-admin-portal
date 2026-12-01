import api from "./api";

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  total: number;
}

const cacheStore = new Map<string, PaginatedResponse<unknown>>();

export const clearModuleCache = (endpoint: string) => {
  for (const key of cacheStore.keys()) {
    if (key.startsWith(`${endpoint}|`)) {
      cacheStore.delete(key);
    }
  }
};

export const fetchPaginated = async <T>(
  endpoint: string,
  page: number,
  limit: number,
  options?: {
    search?: string;
    sort?: string;
    order?: "asc" | "desc";
  }
): Promise<PaginatedResponse<T>> => {
  const search = options?.search?.trim().toLowerCase() || "";
  const sort = options?.sort || "";
  const order = options?.order || "desc";

  const cacheKey = `${endpoint}|${page}|${limit}|${search}|${sort}|${order}`;

  if (cacheStore.has(cacheKey)) {
    return cacheStore.get(cacheKey) as PaginatedResponse<T>;
  }

  const response = await api.get<T[] | { data?: T[] }>(endpoint, {
    params: {
      page,
      limit,
      ...(search ? { search } : {}),
      ...(sort ? { sort, order } : {}),
    },
  });

  const items: T[] = Array.isArray(response.data)
    ? response.data
    : Array.isArray(response.data?.data)
      ? response.data.data
      : [];

  const totalHeader = response.headers["x-total-count"];
  const parsedTotal = Number(totalHeader);
  const total =
    totalHeader !== undefined && Number.isFinite(parsedTotal)
      ? parsedTotal
      : items.length;

  const result: PaginatedResponse<T> = {
    success: true,
    data: items,
    total,
  };

  cacheStore.set(cacheKey, result);
  return result;
};