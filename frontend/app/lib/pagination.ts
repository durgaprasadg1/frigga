export const PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 50;

export type PageMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};
