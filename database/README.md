# Expense tracker database

The app uses MongoDB on this computer. The database name is `expense_tracker`. The database service stores the records on disk. This directory holds the code for creating and checking the database.

From the project root, run the following commands with MongoDB running.

```sh
npm run db:setup
npm run db:status
```

The local app also runs setup at startup. Setup creates missing collections and indexes and enables validation on collections without existing rules. Running it again keeps the records. If it finds different validation rules, it stops so you can review them. The status command prints counts and checks the rules and indexes without displaying account details.

## Collections

| Collection | Required fields | Indexes beyond the document ID |
| --- | --- | --- |
| users | fullName, email, password (bcrypt hash) | Unique email, expiration |
| incomes | userId, source, amount, date | Owner and descending date, expiration |
| expenses | userId, category, amount, date | Owner and descending date, expiration |

Each transaction refers to a user by MongoDB ObjectId. Its optional description provides the label in the transaction list. The API checks ownership before reading or changing a transaction. New transactions use Nepali rupees (NPR). The dashboard calculates totals in integer paisa. The app treats legacy entries without a currency field as USD and converts them on read using the [Nepal Rastra Bank buying rate](https://www.nrb.org.np/forex/) of NPR 149.42 per USD on 30 December 2026. Each transaction is rounded to the nearest paisa. Editing an older entry saves it in NPR. The demo uses this same fixed rate.

The `expiresAt` date applies to demo users and their sample transactions. MongoDB removes expired documents automatically. Registered users and their transactions have no expiration date.

## Files

- [schema.js](schema.js) defines the MongoDB validation rules and indexes.
- [index.js](index.js) initializes collections and checks their configuration.
- [cli.js](cli.js) runs the local setup and status commands.
- [seed.js](seed.js) generates a private set of records for a new demo session.
- [connection.js](../backend/connection.js) opens the connection for the backend and command line.

To browse the collections in MongoDB Compass, connect to `mongodb://127.0.0.1:27017` and select `expense_tracker`. Use the app for changes that should update open dashboards in real time.
