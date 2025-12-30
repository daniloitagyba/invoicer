import type { PaginationMeta } from './pagination.js';

export function formatStrapiResponse<T>(data: T) {
  return {
    data,
    meta: {},
  };
}

export function formatStrapiListResponse<T>(data: T[], meta: PaginationMeta) {
  return {
    data,
    meta: {
      pagination: meta,
    },
  };
}

export function formatStrapiError(message: string, id: string = 'error') {
  return {
    data: null,
    error: {
      status: 400,
      name: 'ValidationError',
      message,
      details: {
        errors: [
          {
            path: [],
            message,
            name: id,
          },
        ],
      },
    },
  };
}
