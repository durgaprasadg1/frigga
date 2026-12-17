const { userService } = require('../container');
const { sendData } = require('../utils/responses');

async function updateName(req, res) {
  return sendData(
    res,
    await userService.updateName(req.user.userId, req.body.name),
  );
}

async function changePassword(req, res) {
  return sendData(
    res,
    await userService.changePassword(req.user.userId, req.body),
  );
}

module.exports = { updateName, changePassword };
