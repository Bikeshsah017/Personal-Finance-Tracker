const { dollarsToPaisa } = require("./currency");
const Income = require("../backend/model/income.model");
const Expense = require("../backend/model/expense.model");

// A private sample ledger for the first visit. Registered accounts start empty.
module.exports = async function seedDemo(user) {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const owner = { userId: user.id, expiresAt: user.expiresAt };
  const incomes = [], expenses = [];
  const historical = [
    [3450, 1810], [4780, 2300], [4160, 2050], [5800, 3020], [4600, 2640],
    [6100, 3190], [5250, 2270], [6980, 3580], [5940, 2800], [7850, 4160], [7340, 3810]
  ];
  historical.forEach(([income, expense], index) => {
    const date = day => new Date(Date.UTC(year, month - 11 + index, day));
    incomes.push({ ...owner, source: "Salary", description: "Monthly salary", amount: income, date: date(1) });
    ["Housing", "Food & Dining", "Shopping", "Transport", "Other"].forEach((category, i) =>
      expenses.push({ ...owner, category, description: ["Apartment rent", "Groceries", "Amazon", "Travel pass", "Utilities"][i],
        amount: expense * [40, 25, 15, 12, 8][i] / 100, date: date(3 + i * 5) }));
  });
  const date = daysAgo => new Date(Date.UTC(year, month, Math.max(1, today.getDate() - daysAgo)));
  function add(category, description, amount, daysAgo, income = false) {
    const rows = income ? incomes : expenses;
    rows.push({ ...owner, [income ? "source" : "category"]: category, description, amount, date: date(daysAgo),
      createdAt: new Date(Date.now() - (daysAgo * 100 + 20 - rows.length) * 1000) });
  }
  add("Salary", "Monthly salary", 6450, 27, true);
  add("Housing", "Apartment rent", 1380, 26);
  add("Shopping", "Home essentials", 470, 23);
  add("Food & Dining", "Groceries", 384, 21);
  add("Transport", "Travel pass", 350, 19);
  add("Other", "Utilities", 254.50, 15);
  add("Freelance", "Brand identity design", 850, 12, true);
  add("Food & Dining", "Whole Foods", 326.25, 9);
  add("Transport", "Uber ride", 32.75, 4);
  add("Food & Dining", "Starbucks", 8.50, 3);
  add("Shopping", "Amazon", 129.99, 2);
  add("Freelance", "Freelance payment", 1250, 1, true);
  add("Other", "Spotify Premium", 12.99, 0);
  for (const entry of [...incomes, ...expenses]) {
    entry.amount = dollarsToPaisa(entry.amount) / 100;
    entry.currency = "NPR";
  }
  await Promise.all([Income.insertMany(incomes), Expense.insertMany(expenses)]);
};
