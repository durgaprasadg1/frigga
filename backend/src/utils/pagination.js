const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

function getPagination(page = DEFAULT_PAGE, limit = DEFAULT_LIMIT) {
  const parsedPage = Number(page);
  const parsedLimit = Number(limit);

  if (!Number.isSafeInteger(parsedPage) || parsedPage < 1) {
    throw new RangeError('page must be a positive integer');
  }
  if (
    !Number.isInteger(parsedLimit) ||
    parsedLimit < 1 ||
    parsedLimit > MAX_LIMIT
  ) {
    throw new RangeError(`limit must be an integer between 1 and ${MAX_LIMIT}`);
  }

  return {
    page: parsedPage,
    limit: parsedLimit,
    skip: (parsedPage - 1) * parsedLimit,
  };
}

function getPaginationMeta(page, limit, total) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
}

module.exports = {
  DEFAULT_PAGE,
  DEFAULT_LIMIT,
  MAX_LIMIT,
  getPagination,
  getPaginationMeta,
};
