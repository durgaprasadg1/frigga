const { borrowerService } = require('../container');
const { sendData } = require('../utils/responses');

async function create(req, res) {
  return sendData(
    res,
    await borrowerService.create(req.user.userId, req.body),
    201,
  );
}

async function list(req, res) {
  const result = await borrowerService.list(req.user.userId, req.query);
  return sendData(res, result.items, 200, result.meta);
}

async function get(req, res) {
  return sendData(
    res,
    await borrowerService.get(req.user.userId, req.params.id),
  );
}

async function update(req, res) {
  return sendData(
    res,
    await borrowerService.update(req.user.userId, req.params.id, req.body),
  );
}

async function remove(req, res) {
  return sendData(
    res,
    await borrowerService.delete(req.user.userId, req.params.id),
  );
}

module.exports = { create, list, get, update, remove };
