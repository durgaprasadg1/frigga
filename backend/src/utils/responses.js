function sendData(res, data, statusCode = 200) {
  return res.status(statusCode).json({ data });
}

function sendError(res, statusCode, code, message, details) {
  const error = { code, message };
  if (details !== undefined) {
    error.details = details;
  }
  return res.status(statusCode).json({ error });
}

module.exports = { sendData, sendError };
