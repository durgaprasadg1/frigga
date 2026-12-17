const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Dates are stored and compared in UTC so results never depend on the
 * server's time zone. The client sends date-only values (YYYY-MM-DD), which
 * JavaScript parses as UTC midnight.
 */
function startOfUtcDay(date = new Date()) {
  const start = new Date(date);
  start.setUTCHours(0, 0, 0, 0);
  return start;
}

function addUtcDays(date, days) {
  return new Date(date.getTime() + days * DAY_MS);
}

module.exports = { DAY_MS, startOfUtcDay, addUtcDays };
