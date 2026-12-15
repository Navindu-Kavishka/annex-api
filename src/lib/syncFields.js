const crypto = require('node:crypto');

// expose id instead of _id
function idInsteadOfUnderscore(doc, json) {
  json.id = json._id;
  delete json._id;
  return json;
}

// add sync fields to record
function applySyncFields(schema) {
  schema.add({
    _id: { type: String, default: () => crypto.randomUUID() },
    version: { type: Number, default: 1 },
    deleted: { type: Boolean, default: false },
  });
  schema.set('timestamps', true);
  schema.set('toJSON', { versionKey: false, transform: idInsteadOfUnderscore });
  return schema;
}

module.exports = { applySyncFields };