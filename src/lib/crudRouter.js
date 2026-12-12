const express = require('express');
const { body } = require('express-validator');
const { requireMember } = require('../middleware/membership');
const checkValidation = require('../middleware/validate');
const { pickFields } = require('./fields');

// One router for a "list of things inside a house": list, retry-safe create,
// versioned update, soft delete. Issues, settlements and expenses are exactly
// this shape. Chores need an extra "done" action and a log, so they wrap this
// router in their own.
function crudRouter({ model, fields, createdField, rules = [], checkBody, filter }) {
  // router keeps house id param
  const router = express.Router({ mergeParams: true });

  // members only
  router.use(requireMember);

  // list records of the house
  router.get('/', async (req, res) => {
    const query = { houseId: req.houseId, deleted: false };
    if (filter) filter(req, query);

    const docs = await model.find(query).sort({ updatedAt: -1 });
    return res.json(docs);
  });

  // create record
  router.post('/', rules, checkValidation, async (req, res) => {
    // The phone makes the id. If we already have that id, this POST is a retry
    // after a lost response: answer 200 with the stored record, not a duplicate.
    const id = req.body.id;
    if (id) {
      const existing = await model.findOne({ _id: id, houseId: req.houseId });
      if (existing) return res.status(200).json(existing);
      if (await model.exists({ _id: id })) {
        return res.status(404).json({
          error: 'not_found',
          message: 'That id belongs to another house',
        });
      }
    }

    // extra body checks
    const problems = checkBody ? checkBody(req.body) : null;
    if (problems) {
      return res.status(400).json({
        error: 'validation_failed',
        message: 'Some fields need fixing',
        fields: problems,
      });
    }

    // save new record
    const doc = await model.create({
      ...pickFields(req.body, fields),
      _id: id, // undefined here lets the schema generate one
      houseId: req.houseId,
      [createdField]: req.userId,
    });
    return res.status(201).json(doc);
  });

  // update record with version
  router.put(
    '/:id',
    [...rules, body('version').isInt({ min: 1 }).withMessage('version is required')],
    checkValidation,
    async (req, res) => {
      // extra body checks
      const problems = checkBody ? checkBody(req.body) : null;
      if (problems) {
        return res.status(400).json({
          error: 'validation_failed',
          message: 'Some fields need fixing',
          fields: problems,
        });
      }

      // The version in the filter is the whole trick: if the stored version is
      // different, nothing matches and we can tell the caller why.
      const doc = await model.findOneAndUpdate(
        {
          _id: req.params.id,
          houseId: req.houseId,
          version: req.body.version,
          deleted: false,
        },
        { ...pickFields(req.body, fields), $inc: { version: 1 } },
        { returnDocument: 'after' },
      );
      if (doc) return res.json(doc);

      // not found or version conflict
      const current = await model.findOne({ _id: req.params.id, houseId: req.houseId });
      if (!current) {
        return res.status(404).json({
          error: 'not_found',
          message: 'No such record in this house',
        });
      }
      return res.status(409).json({
        error: 'version_conflict',
        message: 'This record changed somewhere else. Reload and try again.',
        server: current,
      });
    },
  );

  // soft delete record
  router.delete('/:id', async (req, res) => {
    const doc = await model.findOne({ _id: req.params.id, houseId: req.houseId });
    if (!doc) {
      return res.status(404).json({
        error: 'not_found',
        message: 'No such record in this house',
      });
    }
    if (doc.deleted) return res.status(204).end(); // deleting twice is fine

    // mark deleted and bump version
    doc.deleted = true;
    doc.version += 1;
    await doc.save();
    return res.status(204).end();
  });

  return router;
}

// export router factory
module.exports = crudRouter;