/**
 * Turns a partial update into Mongo operators. A value of `null` means
 * "clear this optional field", so it becomes `$unset`; everything else is `$set`.
 */
function buildUpdateOps(data) {
  const set = {};
  const unset = {};

  for (const [key, value] of Object.entries(data)) {
    if (value === null) {
      unset[key] = 1;
    } else if (value !== undefined) {
      set[key] = value;
    }
  }

  const ops = {};
  if (Object.keys(set).length > 0) ops.$set = set;
  if (Object.keys(unset).length > 0) ops.$unset = unset;
  return ops;
}

module.exports = { buildUpdateOps };
