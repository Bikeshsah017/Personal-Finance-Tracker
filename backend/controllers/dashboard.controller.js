const { inRupees } = require("../../database/currency");
const Income = require("../model/income.model");
const Expense = require("../model/expense.model");

async function entries(Model, userId, type) {
  const rows = await Model.find({ userId }).lean();
  return rows.map(inRupees).map(row => ({
    id: String(row._id), type, category: row.category || row.source,
    description: row.description || row.category || row.source,
    paisa: Math.round(row.amount * 100), date: row.date.toISOString().slice(0, 10),
    createdAt: row.createdAt?.getTime() || 0
  }));
}

exports.getdashboardData = async (req, res, next) => {
  try {
    const [income, expense] = await Promise.all([
      entries(Income, req.user.id, "income"), entries(Expense, req.user.id, "expense")
    ]);
    const transactions = [...income, ...expense].sort((a, b) =>
      b.date.localeCompare(a.date) || b.createdAt - a.createdAt || b.id.localeCompare(a.id));
    res.json({ transactions, currency: "NPR", userId: req.user.id });
  } catch (err) {
    next(err);
  }
};
