// Copy only the fields a client is allowed to set. Everything else
// (houseId, version, createdAt, deleted) belongs to the server.
function pickFields(source, allowed) {
  const result = {};
  for (const field of allowed) {
    if (source[field] !== undefined) result[field] = source[field];
  }
  return result;
}

module.exports = { pickFields };
