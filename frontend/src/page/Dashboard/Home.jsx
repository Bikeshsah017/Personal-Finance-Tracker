import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { LuCalendarDays, LuChevronDown, LuPlus, LuDownload } from 'react-icons/lu'
import Navbar from '../../components/layout/Navbar'
import useLedger from '../../hooks/useLedger'
import { Money } from '../../components/Money'
import { monthName, monthOf, offset, summarize, today } from '../../utils/ledger'
import Overview from '../../components/dashboard/Overview'
import Transactions from '../../components/dashboard/Transactions'
import Editor from '../../components/dashboard/Editor'

const pages = { '/dashboard': 'Dashboard', '/transactions': 'Transactions', '/reports': 'Reports' }

export default function Home({ user }) {
  const { pathname, search } = useLocation()
  const { rows, live, error, refresh } = useLedger(user)
  const [month, setMonth] = useState(() => monthOf(today()))
  const [hidden, setHidden] = useState(false)
  const [editor, setEditor] = useState(null)
  if (!pages[pathname]) {
    const type = ['/income', '/expense'].includes(pathname) ? pathname.slice(1) : ''
    return <Navigate replace to={type ? '/transactions?type=' + type : '/dashboard'}/>
  }
  const dashboard = pathname === '/dashboard'
  const reports = pathname === '/reports'
  const current = monthOf(today())
  const months = [...new Set([month, ...Array.from({ length: 12 }, (_, i) => offset(current, -i)),
    ...(rows ?? []).map(r => monthOf(r.date))])].sort().reverse()
  const selected = rows?.filter(row => monthOf(row.date) === month)
  const summary = rows && summarize(rows, month)
  const { income, expense } = summary?.series.at(-1) || {}
  const saving = income > 0 && income >= expense ? ((1 - expense / income) * 100).toFixed(1) : null
  const subtitle = saving && !hidden
    ? <>You saved <strong>{saving}%</strong> of your income in {monthName(month)}.</>
    : <>Your financial overview for {monthName(month)}.</>
  return <>
    <Navbar user={user} live={live} />
    <main className="wrap content">
      <div className="page-head">
        <div>
          <h1>{pages[pathname]}</h1>
          <p>{dashboard ? subtitle :
            reports ? 'Review your cash flow and spending over time.' : 'Manage your income and expenses.'}</p>
        </div>
        <div className="actions">
          {(dashboard || reports) && <div className="selectbox secondary">
            <LuCalendarDays /><select aria-label="Select month" value={month} onChange={e => setMonth(e.target.value)}>
              {months.map(m => <option value={m} key={m}>{monthName(m)}</option>)}
            </select><LuChevronDown size={15}/>
          </div>}
          <button className="primary" onClick={() => setEditor({ date: !dashboard && !reports || month === current ? today() : month + '-01' })}>
            <LuPlus size={19}/>Add transaction
          </button>
        </div>
      </div>
      {error && <p role="alert">{error} <button className="link" onClick={refresh}>Retry</button></p>}
      {!rows && !error && <p className="empty">Loading transactions…</p>}
      {rows && <>
        {(dashboard || reports) && <Overview key={pathname} {...summary} reports={reports} hidden={hidden} setHidden={setHidden}/>}
        {reports ? <section className="panel report">
          <div className="section-head"><h2>Monthly summary</h2><div className="actions">
            {['income','expense'].map(type => <a key={type} className="secondary" href={'/api/v1/' + type + '/downloads'}><LuDownload/>All {type} (.xlsx)</a>)}
          </div></div>
          <div className="scroll"><table><thead><tr><th>Month</th><th>Income</th><th>Expenses</th><th>Net cash flow</th><th>Closing balance</th></tr></thead>
            <tbody>{summary.series.slice().reverse().map(item => <ReportRow key={item.key} item={item} hidden={hidden}/>)}</tbody>
          </table></div>
        </section> : <Transactions key={pathname + search} rows={dashboard ? selected : rows} hidden={dashboard && hidden} dashboard={dashboard} edit={setEditor} />}
      </>}
      {editor && <Editor entry={editor} demo={user.demo} close={() => setEditor(null)} saved={date => {
        if (date) setMonth(monthOf(date))
        setEditor(null)
        refresh()
      }}/>}
    </main>
  </>
}

function ReportRow({ item, hidden }) {
  return <tr><td>{monthName(item.key)}</td>
    {[item.income, item.expense, item.income - item.expense, item.balance].map((n, i) => <td key={i}>{hidden ? '••••' : <Money paisa={n}/>}</td>)}</tr>
}
