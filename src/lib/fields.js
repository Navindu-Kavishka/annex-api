// Copy only the fields a client is allowed to set. Everything else
// (houseId, version, createdAt, deleted) belongs to the server.
function pickFields(source, allowed) {
  const result = {};
  // copy allowed fields that are set
  for (const field of allowed) {
    if (source[field] !== undefined) result[field] = source[field];
  }
  return result;
}

// Turn user text into a safe regular expression for search.
function escapeRegex(text) {
  // escape special regex characters
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// export helper
// export helper functions
module.exports = { pickFields, escapeRegex };