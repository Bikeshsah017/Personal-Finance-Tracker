const { inRupees } = require("../../database/currency");
const xlsx = require("xlsx");
const errorHandler = require("../utils/errorHandler");
const live = require("../live");

function validate(body, field) {
  const { amount, date, description } = body;
  if (typeof body[field] !== "string" || !body[field].trim() || body[field].length > 60)
    throw errorHandler(400, "Choose a category.");
  if (typeof description !== "string" && description !== undefined || description?.length > 100)
    throw errorHandler(400, "Use a description of up to 100 characters.");
  if (!["number", "string"].includes(typeof amount) || !/^\d{1,9}(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0)
    throw errorHandler(400, "Enter a positive amount with up to two decimal places.");
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date)
    throw errorHandler(400, "Enter a valid date.");
  return { [field]: body[field].trim(), description: description?.trim() || body[field].trim(),
    currency: "NPR", amount: Number(amount), date: new Date(date) };
}

module.exports = function transactions(Model, field) {
  const list = req => Model.find({ userId: req.user.id }).sort({ date: -1, createdAt: -1 }).lean();
  async function write(req, res, next) {
    try {
      const userId = req.user.id;
      const { id } = req.params;
      if (id && !/^[0-9a-f]{24}$/i.test(id)) throw errorHandler(400, "Invalid ID.");
      const filter = { _id: id, userId };
      let item;
      if (req.method === "DELETE") {
        item = await Model.findOneAndDelete(filter).lean();
      } else {
        const values = validate(req.body, field);
        item = id ? await Model.findOneAndUpdate(filter, values, { new: true, runValidators: true })
          : await Model.create({ userId, ...values, expiresAt: req.user.expiresAt });
      }
      if (!item) throw errorHandler(404, "Transaction not found.");
      live.changed(userId);
      res.status(id ? 200 : 201).json(req.method === "DELETE" ? inRupees(item) : item);
    } catch (err) {
      next(err);
    }
  }

  async function read(req, res, next) {
    try {
      const items = (await list(req)).map(inRupees);
      if (req.path === "/get") return res.json(items);
      const rows = items.map(item => ({
        Description: item.description || item[field], Category: item[field],
        "Amount (NPR)": item.amount, Date: item.date.toISOString().slice(0, 10)
      }));
      const workbook = xlsx.utils.book_new();
      const sheet = xlsx.utils.json_to_sheet(rows, { header: ["Description", "Category", "Amount (NPR)", "Date"] });
      sheet["!cols"] = [34, 22, 23, 16].map(wch => ({ wch }));
      for (let i = 0; i < rows.length; i++) sheet["C" + (i + 2)].z = '"रू" #,##0.00';
      xlsx.utils.book_append_sheet(workbook, sheet, Model.modelName);
      res.attachment(Model.modelName + ".xlsx").send(xlsx.write(workbook, { type: "buffer", bookType: "xlsx" }));
    } catch (err) {
      next(err);
    }
  }
  return { read, write };
};
