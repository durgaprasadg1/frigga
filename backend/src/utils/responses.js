function sendData(res, data, statusCode = 200, meta) {
  const response = { data };
  if (meta !== undefined) {
    response.meta = meta;
  }
  return res.status(statusCode).json(response);
}

function sendError(res, statusCode, code, message, details) {
  const error = { code, message };
  if (details !== undefined) {
    error.details = details;
  }
  return res.status(statusCode).json({ error });
}

module.exports = { sendData, sendError };
