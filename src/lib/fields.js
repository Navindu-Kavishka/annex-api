// copy allowed client fields
function pickFields(source, allowed) {
  const result = {};
  // copy allowed fields that are set
  for (const field of allowed) {
    if (source[field] !== undefined) result[field] = source[field];
  }
  return result;
}

// escape search text into regex
function escapeRegex(text) {
  // escape special regex characters
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// export helper
// export helper functions
module.exports = { pickFields, escapeRegex };