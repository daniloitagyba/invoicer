export interface PaginationParams {
  page?: number;
  pageSize?: number;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  pageCount: number;
  total: number;
}

export function getPaginationParams(params: PaginationParams) {
  const page = params.page && params.page > 0 ? params.page : 1;
  const pageSize = params.pageSize && params.pageSize > 0 ? params.pageSize : 10;
  const skip = (page - 1) * pageSize;

  return { page, pageSize, skip, take: pageSize };
}

export function createPaginationMeta(
  total: number,
  page: number,
  pageSize: number
): PaginationMeta {
  const pageCount = Math.ceil(total / pageSize);

  return {
    page,
    pageSize,
    pageCount,
    total,
  };
}
