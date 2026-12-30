// MongoDB collection rules shared by setup, startup and the status check.
const expires = { key: { expiresAt: 1 }, expireAfterSeconds: 0 };
const timestamps = {
  createdAt: { bsonType: "date" },
  updatedAt: { bsonType: "date" },
  expiresAt: { bsonType: "date" }
};

const users = {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["fullName", "email", "password"],
      properties: {
        fullName: { bsonType: "string", minLength: 1, maxLength: 80 },
        email: { bsonType: "string", minLength: 3, maxLength: 254 },
        password: { bsonType: "string", minLength: 1 },
        profileImageUrl: { bsonType: ["string", "null"] },
        demo: { bsonType: "bool" },
        ...timestamps
      }
    }
  },
  indexes: [{ key: { email: 1 }, unique: true }, expires]
};

function transactions(field) {
  return {
    validator: {
      $jsonSchema: {
        bsonType: "object",
        required: ["userId", field, "amount", "date"],
        properties: {
          userId: { bsonType: "objectId" },
          [field]: { bsonType: "string", minLength: 1, maxLength: 60 },
          description: { bsonType: "string", maxLength: 100 },
          amount: { bsonType: ["double", "int", "long"], minimum: 0.01, maximum: 999999999.99 },
          date: { bsonType: "date" },
          ...timestamps
        }
      },
      $expr: {
        $cond: [
          { $isNumber: "$amount" },
          { $eq: ["$amount", { $round: ["$amount", 2] }] },
          false
        ]
      }
    },
    indexes: [{ key: { userId: 1, date: -1 } }, expires]
  };
}

module.exports = { users, incomes: transactions("source"), expenses: transactions("category") };
