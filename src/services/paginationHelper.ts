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

const getField = (item: unknown, key: string): unknown => {
  if (!item || typeof item !== "object") return undefined;
  return (item as Record<string, unknown>)[key];
};

const matchesSearch = (item: unknown, query: string): boolean => {
  if (!query) return true;
  if (!item || typeof item !== "object") {
    return String(item ?? "").toLowerCase().includes(query);
  }

  return Object.values(item as Record<string, unknown>).some((value) => {
    if (value === null || value === undefined) return false;
    return String(value).toLowerCase().includes(query);
  });
};

const compareValues = (a: unknown, b: unknown): number => {
  if (a === b) return 0;
  if (a === null || a === undefined) return 1;
  if (b === null || b === undefined) return -1;

  if (typeof a === "number" && typeof b === "number") {
    return a - b;
  }

  return String(a).localeCompare(String(b), undefined, {
    numeric: true,
    sensitivity: "base",
  });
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

  const response = await api.get<T[] | { data?: T[]; total?: number }>(
    endpoint,
    {
      params: {
        page,
        limit,
        ...(search ? { search } : {}),
        ...(sort ? { sort, order } : {}),
      },
    }
  );

  const rawItems: T[] = Array.isArray(response.data)
    ? response.data
    : Array.isArray(response.data?.data)
      ? response.data.data
      : [];

  const totalHeader = response.headers["x-total-count"];
  const parsedHeaderTotal = Number(totalHeader);
  const hasHeaderTotal =
    totalHeader !== undefined && Number.isFinite(parsedHeaderTotal);
  const bodyTotal =
    !Array.isArray(response.data) && typeof response.data?.total === "number"
      ? response.data.total
      : undefined;

  let finalItems = rawItems;
  let total = hasHeaderTotal
    ? parsedHeaderTotal
    : bodyTotal !== undefined
      ? bodyTotal
      : rawItems.length;

  // Apply search, sorting, and slicing client-side when backend returns the full list
  if (!hasHeaderTotal && bodyTotal === undefined) {
    const processed = search
      ? rawItems.filter((item) => matchesSearch(item, search))
      : [...rawItems];

    if (sort) {
      processed.sort((left, right) => {
        const diff = compareValues(getField(left, sort), getField(right, sort));
        return order === "asc" ? diff : -diff;
      });
    }

    total = processed.length;
    const safePage = Math.max(1, page);
    const start = (safePage - 1) * limit;
    finalItems = processed.slice(start, start + limit);
  }

  const result: PaginatedResponse<T> = {
    success: true,
    data: finalItems,
    total,
  };

  cacheStore.set(cacheKey, result);
  return result;
};