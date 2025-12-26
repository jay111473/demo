const validatePagination = (page, limit, maxLimit = 100) => {
  const validatedPage = Math.max(1, parseInt(page) || 1);
  const requestedLimit = parseInt(limit) || 10;
  const validatedLimit = Math.min(requestedLimit, maxLimit);

  return {
    page: validatedPage,
    limit: validatedLimit,
    offset: (validatedPage - 1) * validatedLimit
  };
};

const buildPaginationResponse = (data, page, limit, total) => {
  const totalPages = Math.ceil(total / limit);

  return {
    data,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: parseInt(total),
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1
    }
  };
};

const cursorPagination = (results, limit) => {
  const hasMore = results.length > limit;
  const items = hasMore ? results.slice(0, limit) : results;
  const nextCursor = hasMore ? items[items.length - 1].id : null;

  return {
    data: items,
    cursor: {
      next: nextCursor,
      hasMore
    }
  };
};

module.exports = {
  validatePagination,
  buildPaginationResponse,
  cursorPagination
};
