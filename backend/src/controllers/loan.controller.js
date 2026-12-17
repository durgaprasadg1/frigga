const { loanService } = require('../container');
const { sendData } = require('../utils/responses');

async function create(req, res) {
  return sendData(
    res,
    await loanService.create(req.user.userId, req.body),
    201,
  );
}

async function list(req, res) {
  const result = await loanService.list(req.user.userId, req.query);
  return sendData(res, result.items, 200, result.meta);
}

async function get(req, res) {
  return sendData(res, await loanService.get(req.user.userId, req.params.id));
}

async function update(req, res) {
  return sendData(
    res,
    await loanService.update(req.user.userId, req.params.id, req.body),
  );
}

async function markReturned(req, res) {
  return sendData(
    res,
    await loanService.markReturned(req.user.userId, req.params.id),
  );
}

async function remove(req, res) {
  return sendData(
    res,
    await loanService.delete(req.user.userId, req.params.id),
  );
}

module.exports = { create, list, get, update, markReturned, remove };
