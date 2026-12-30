import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { LuArrowRight, LuBriefcaseBusiness, LuCarFront, LuEllipsis, LuHouse, LuReceiptText, LuSearch, LuShoppingBag, LuUtensils } from 'react-icons/lu'
import { SiSpotify, SiStarbucks } from 'react-icons/si'
import { Money } from '../Money'
import { formatDate, monthName, monthOf } from '../../utils/ledger'

const icons = {
  Housing: LuHouse, Shopping: LuShoppingBag, 'Food & Dining': LuUtensils,
  Transport: LuCarFront, Salary: LuBriefcaseBusiness, Freelance: LuBriefcaseBusiness
}

function Mark({ row }) {
  if (row.description === 'Spotify Premium') return <SiSpotify size={35} color="#16bd60"/>
  if (row.description === 'Starbucks') return <SiStarbucks size={35} color="#067553"/>
  const Icon = icons[row.category] || LuReceiptText
  return <span className="mark" data-category={row.category}><Icon size={18}/></span>
}

export default function Transactions({ rows, dashboard, edit, hidden }) {
  const [query] = useSearchParams()
  const [term, setTerm] = useState('')
  const [type, setType] = useState(query.get('type') || '')
  const [category, setCategory] = useState('')
  const [period, setPeriod] = useState('')
  const [limit, setLimit] = useState(15)
  const filtered = dashboard ? rows : rows.filter(r =>
    (!type || r.type === type) && (!category || r.category === category) &&
    (!period || monthOf(r.date) === period) &&
    (r.description + ' ' + r.category).toLowerCase().includes(term.toLowerCase().trim()))
  return <section className="panel transactions">
    <div className="section-head">
      <h2>{dashboard ? 'Recent transactions' : 'All transactions'}</h2>
      {dashboard ? <Link className="link" to="/transactions">View all <LuArrowRight/></Link> :
        <span className="count">{filtered.length} records</span>}
    </div>
    {!dashboard && <div className="filters">
      <div className="search"><LuSearch/><input aria-label="Search" placeholder="Search transactions" value={term} onChange={e => setTerm(e.target.value)}/></div>
      <select aria-label="Filter by type" value={type} onChange={e => setType(e.target.value)}>
        <option value="">All types</option><option value="income">Income</option><option value="expense">Expenses</option>
      </select>
      <select aria-label="Filter by category" value={category} onChange={e => setCategory(e.target.value)}>
        <option value="">All categories</option>
        {[...new Set(rows.map(r => r.category))].sort().map(c => <option key={c}>{c}</option>)}
      </select>
      <select aria-label="Filter by month" value={period} onChange={e => setPeriod(e.target.value)}>
        <option value="">All months</option>
        {[...new Set(rows.map(r => monthOf(r.date)))].map(m => <option value={m} key={m}>{monthName(m)}</option>)}
      </select>
    </div>}
    <table>
      <thead><tr><th>Transaction</th><th>Category</th><th>Date</th><th>Amount</th><th aria-label="Actions"/></tr></thead>
      <tbody>{filtered.slice(0, dashboard ? 5 : limit).map(row =>
        <tr key={row.id} onClick={() => edit(row)}>
          <td><div className="description"><Mark row={row}/><span>{row.description}<small>{formatDate(row.date)}</small></span></div></td>
          <td><span className="tag" data-category={row.category}>{row.category}</span></td>
          <td>{formatDate(row.date)}</td>
          <td className={row.type}>{hidden ? '••••' : <Money paisa={row.type === 'income' ? row.paisa : -row.paisa} positive/>}</td>
          <td><button className="icon-btn" aria-label={'Edit ' + row.description}><LuEllipsis size={19}/></button></td>
        </tr>)}</tbody>
    </table>
    {!filtered.length && <p className="empty">{!rows.length ? 'No transactions yet. Add one to get started.' : 'No matching transactions.'}</p>}
    {!dashboard && filtered.length > limit && <button className="link more" onClick={() => setLimit(n => n + 15)}>Show more</button>}
  </section>
}
