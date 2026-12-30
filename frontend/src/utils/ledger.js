// Use the lakh/crore grouping convention with Latin digits.
const rupees = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const amountText = paisa => rupees.format(Math.abs(paisa) / 100)
export const money = paisa => (paisa < 0 ? '−' : '') + 'रू\u00a0' + amountText(paisa)
export function axisMoney(paisa) {
  const value = paisa / 100
  for (const [scale, label] of [[1e7, 'Cr'], [1e5, 'L'], [1e3, 'K']]) {
    if (value >= scale) return +(value / scale).toFixed(2) + label
  }
  return String(+value.toFixed(2))
}

export const today = () => {
  const d = new Date()
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
export const monthOf = date => date.slice(0, 7)
export function offset(month, n) {
  const d = new Date(month + '-01T00:00:00Z')
  d.setUTCMonth(d.getUTCMonth() + n)
  return monthOf(d.toISOString())
}
export const formatDate = (date, options = { month: 'short', year: 'numeric', day: 'numeric' }) =>
  new Date(date.length === 7 ? date + '-01' : date).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' })
export const monthName = month => formatDate(month, { month: 'long', year: 'numeric' })

export const categories = {
  expense: ['Housing', 'Food & Dining', 'Shopping', 'Transport', 'Entertainment', 'Health', 'Education', 'Utilities', 'Other'],
  income: ['Salary', 'Freelance', 'Business', 'Investments', 'Gift', 'Other']
}

export function summarize(rows, month) {
  const months = new Map()
  const groups = new Map()
  const start = offset(month, -11)
  let opening = 0
  for (const { date, type, category, paisa } of rows) {
    const key = monthOf(date)
    if (key > month) continue
    if (key < start) {
      opening += type === 'income' ? paisa : -paisa
      continue
    }
    if (!months.has(key)) months.set(key, { income: 0, expense: 0 })
    months.get(key)[type] += paisa
    if (key === month && type === 'expense') groups.set(category, (groups.get(category) || 0) + paisa)
  }

  const series = Array.from({ length: 12 }, (_, i) => {
    const key = offset(month, i - 11)
    const { income = 0, expense = 0 } = months.get(key) || {}
    opening += income - expense
    return { key, month: formatDate(key, { month: 'short' }), income, expense, balance: opening }
  })
  return { series, groups: Array.from(groups).sort((a, b) => b[1] - a[1]) }
}
