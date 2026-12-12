const crypto = require('node:crypto');
const { Schema, model } = require('mongoose');

const userSchema = new Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, default: '', trim: true },
    passwordHash: { type: String, required: true },
  },
  { timestamps: true },
);

// The hash never leaves the server, and the app expects "id".
userSchema.set('toJSON', {
  versionKey: false,
  transform(doc, json) {
    json.id = json._id;
    delete json._id;
    delete json.passwordHash;
    return json;
  },
});

module.exports = model('User', userSchema);