const { sendError } = require('../utils/responses');

module.exports = function notFound(req, res) {
  return sendError(
    res,
    404,
    'NOT_FOUND',
    'The requested resource was not found',
  );
};
