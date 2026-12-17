const { dashboardService } = require('../container');
const { sendData } = require('../utils/responses');

async function summary(req, res) {
  return sendData(res, await dashboardService.getSummary(req.user.userId));
}

module.exports = { summary };
