// USD buying rate on 2026-12-30, https://www.nrb.org.np/forex/
// Keep the sample ledger stable across days. Compute in integer minor units.
const PAISA_PER_USD = 14942;

function dollarsToPaisa(dollars) {
  const cents = Math.round(dollars * 100);
  return Math.round(cents * PAISA_PER_USD / 100);
}

// Earlier versions stored USD without a currency field. Read the originals
// without modifying them. All new entries and edits explicitly store NPR.
function inRupees(row) {
  if (row.currency === "NPR") return row;
  if (row.currency && row.currency !== "USD") throw new Error("Unsupported ledger currency");
  return { ...row, currency: "NPR", amount: dollarsToPaisa(row.amount) / 100 };
}

module.exports = { dollarsToPaisa, inRupees };
