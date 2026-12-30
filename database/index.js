const { isDeepStrictEqual } = require("node:util");
const schema = require("./schema");

const localUri = "mongodb://127.0.0.1:27017/expense_tracker";

async function collections(db) {
  const rows = await db.listCollections({ name: { $in: Object.keys(schema) } }).toArray();
  return new Map(rows.map(row => [row.name, row.options]));
}

function validationMatches(options, validator) {
  return isDeepStrictEqual(options?.validator, validator)
    && (options.validationAction ?? "error") === "error"
    && (options.validationLevel ?? "strict") === "strict";
}

async function initialize(db) {
  const existing = await collections(db);
  for (const [name, { validator, indexes }] of Object.entries(schema)) {
    const options = existing.get(name);
    if (!options) {
      await db.createCollection(name, { validator });
    } else if (!validationMatches(options, validator)) {
      if (Object.keys(options.validator || {}).length) {
        throw new Error("Review the existing validator for " + name + " before changing it.");
      }
      await db.command({ collMod: name, validator, validationLevel: "strict", validationAction: "error" });
    }
    await db.collection(name).createIndexes(indexes);
  }
}

async function status(db) {
  const existing = await collections(db);
  const result = [];
  for (const [name, definition] of Object.entries(schema)) {
    const collection = db.collection(name);
    const present = existing.has(name);
    const indexes = present ? await collection.indexes() : [];
    const indexed = definition.indexes.every(expected => indexes.some(actual =>
      JSON.stringify(expected.key) === JSON.stringify(actual.key)
      && Boolean(expected.unique) === Boolean(actual.unique)
      && expected.expireAfterSeconds === actual.expireAfterSeconds
    ));
    result.push({
      collection: name,
      records: present ? await collection.countDocuments() : null,
      validation: validationMatches(existing.get(name), definition.validator),
      indexed
    });
  }
  return result;
}

module.exports = { localUri, initialize, status };
