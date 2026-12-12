const crypto = require('node:crypto');

// The app speaks "id", never "_id". Same for every synced record.
function idInsteadOfUnderscore(doc, json) {
  json.id = json._id;
  delete json._id;
  return json;
}

// Every synced record gets the same four sync fields, so the phone can
// create records offline, detect conflicts and learn about deletions.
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