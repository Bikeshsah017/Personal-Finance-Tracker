# Personal-Finance-Tracker

Finora is a personal finance tracker for Nepali rupees (NPR) with live transaction updates, monthly reports and Excel exports. It uses React, Express and MongoDB.

## Getting started

Use Node.js 22 and start MongoDB on 127.0.0.1 port 27017. From the Personal-Finance-Tracker directory, install dependencies once and run the app.

```sh
npm run setup
npm start
```

Open [Finora](http://127.0.0.1:8080) using the port printed at startup. For frontend hot reload, use `npm run dev` instead of `npm start`. Stop the server with Ctrl+C before switching modes.

## Using the app

- Your first visit opens an isolated sample account. It and its transactions expire after seven days. Open the profile menu and choose **Create account** for a permanent, empty ledger. Sample transactions stay separate.
- Add an income or expense, then select its row to edit or delete it. Enter amounts in Nepali rupees (NPR), with up to two decimal places. The selected month's balance includes earlier months. Income and expenses cover only the selected month.
- Use Transactions to search by description, category, type and month. Reports includes monthly summaries and all-time Excel exports.
- To see live updates, open the same account in two tabs. Changes made through this server trigger a fresh dashboard read in connected tabs via server-sent events.

## Configuration

Both root start commands use the local `expense_tracker` MongoDB database. The [database module](database/README.md) creates the collections, validation rules and indexes at startup. Run `npm run db:status` to check them or `npm run db:setup` to initialize them separately. The API and React app run together on loopback. Set `PORT` in `backend/.env` to change the default 8080. Set `JWT_TOKEN` to a private random secret for sessions that survive restarts. Without one the server generates a temporary secret.

To use the existing `MONGO_URI` in `backend/.env`, run `npm run build` then `npm start --prefix backend`. This uses a separate database if the URI points elsewhere. No local data is copied. Older databases may have a unique index on fullName from the previous schema. Review existing indexes before using a shared database.

## Verification

```sh
npm test
npm run lint --prefix frontend
npm run build
```

Tests use a randomly named local MongoDB database and remove it afterwards. They check account isolation, transaction validation, cross-session updates, Excel downloads and monthly arithmetic.

This is a local, single-server app. Live notifications cover writes through that server. Direct database edits and writes through other server processes do not send notifications. Dashboard reads load the signed-in user's complete ledger.
