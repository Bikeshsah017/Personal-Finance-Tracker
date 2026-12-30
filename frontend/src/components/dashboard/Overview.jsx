import { useState } from 'react'
import { Money, Rupee } from '../Money'
import { LuArrowDownLeft, LuArrowUpRight, LuChevronDown, LuEye, LuEyeOff,
  LuTrendingDown, LuTrendingUp, LuWallet } from 'react-icons/lu'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { amountText, axisMoney, money, monthName } from '../../utils/ledger'

const colors = ['#079987', '#8775e7', '#ffb557', '#ff796e', '#62acec', '#db7cb1', '#7cb761', '#ab8669', '#7788a5']
const metrics = [
  ['balance', 'Total balance', LuWallet],
  ['income', 'Total income', LuArrowDownLeft, '#079d83'],
  ['expense', 'Total expenses', LuArrowUpRight, '#ff795e']
]

function Amount({ value, hidden }) {
  if (hidden) return <strong>••••••</strong>
  const [whole, fraction] = amountText(value).split('.')
  return <strong className="figure" style={{ '--digits': whole.length + 3 + (value < 0 ? 1 : 0) }}>
    <small>{value < 0 && '−'}<Rupee/></small> {whole}<span>.{fraction}</span>
  </strong>
}

function Metric({ metric, series, hidden, toggle }) {
  const [key, label, Icon, color] = metric
  const current = series.at(-1)[key]
  const previous = series.at(-2)[key]
  const increase = current >= previous
  const good = key === 'expense' ? !increase : increase
  const Trend = increase ? LuTrendingUp : LuTrendingDown
  return <section className={'panel metric ' + key}>
    {!color && <img className="peaks" src="/himalaya.svg" alt=""/>}
    <div className="metric-label">
      <span className="symbol"><Icon size={20}/></span>{label}
      {!color && <button className="eye" aria-label={hidden ? 'Show amounts' : 'Hide amounts'} onClick={toggle}>
        {hidden ? <LuEyeOff/> : <LuEye/>}
      </button>}
    </div>
    <Amount value={current} hidden={hidden}/>
    <div className="compare">
      {current === previous ? 'No change this month' : previous !== 0 ? <><span className={'change ' + (good ? 'good' : 'bad')}><Trend size={14}/>
        {(Math.abs((current - previous) / previous) * 100).toFixed(1)}%</span>vs last month</> :
        'No previous month data'}
    </div>
    {color && <div className="spark" title="Last 12 months">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={series} margin={{ left: 1, right: 1, bottom: 0, top: 2 }}>
          <defs><linearGradient id={key + 'spark'} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity=".26"/><stop offset="1" stopColor={color} stopOpacity="0"/>
          </linearGradient></defs>
          <YAxis hide domain={['dataMin', 'dataMax']}/>
          <Area type="monotone" dataKey={key} isAnimationActive={false} stroke={color} strokeWidth={2.1}
            fill={'url(#' + key + 'spark)'} fillOpacity={1}/>
        </AreaChart>
      </ResponsiveContainer>
    </div>}
  </section>
}

function Detail({ active, payload, hidden }) {
  if (!active || !payload?.length) return null
  const item = payload[0].payload
  return <div className="tip panel"><b>{monthName(item.key)}</b>
    <div>Income <strong>{hidden ? '••••' : <Money paisa={item.income}/>}</strong></div>
    <div>Expenses <strong>{hidden ? '••••' : <Money paisa={item.expense}/>}</strong></div>
  </div>
}

function CashFlow({ series, hidden }) {
  const [period, setPeriod] = useState(12)
  const data = series.slice(-period)
  const peak = Math.max(...data.map(d => Math.max(d.expense, d.income)))
  const step = Math.pow(10, Math.floor(Math.log10((peak || 500000) / 5)))
  const unit = Math.max(1, Math.ceil((peak || 500000) / 5 / step) * step)
  const ticks = Array.from({ length: 6 }, (_, i) => i * unit)

  return <section className="panel graph">
    <div className="section-head">
      <h2>Cash flow <small className="unit">NPR</small></h2>
      <div className="selectbox secondary small">
        <select aria-label="Cash flow period" value={period} onChange={e => setPeriod(Number(e.target.value))}>
          {[12, 6, 3].map(n => <option key={n} value={n}>Last {n} months</option>)}
        </select><LuChevronDown size={14}/>
      </div>
    </div>
    <div className="legend"><span><i/>Income</span><span><i/>Expenses</span></div>
    <div className="chart">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, left: 0, right: 12, bottom: 0 }}>
          <defs>{metrics.slice(1).map(([key,,,color]) =>
            <linearGradient key={key} id={key} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={color} stopOpacity=".21"/><stop offset="1" stopColor={color} stopOpacity=".012"/>
            </linearGradient>)}</defs>
          <CartesianGrid vertical={false} stroke="#e2e8e9" strokeDasharray="4 4"/>
          <XAxis dataKey="month" axisLine={false} tickLine={false} tickMargin={11} minTickGap={10} interval="preserveStartEnd"/>
          <YAxis ticks={ticks} domain={[0, unit * 5]} width={peak >= 10000000 ? 63 : 48} axisLine={false} tickLine={false}
            tickMargin={10} tickFormatter={n => hidden ? '••' : axisMoney(n)}/>
          <Tooltip content={<Detail hidden={hidden}/>} cursor={{ stroke: '#9aafb3', strokeDasharray: '4 4' }}/>
          {metrics.slice(1).map(([key,,,color]) => <Area key={key} dataKey={key} type="monotone"
            isAnimationActive={false} stroke={color} strokeWidth={2.7} fillOpacity={1} fill={'url(#' + key + ')'}
            activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }}/>)}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  </section>
}

function Spending({ groups, hidden, reports }) {
  const [active, setActive] = useState(null)
  const [values, setValues] = useState(reports)
  const total = groups.reduce((n, [, value]) => n + value, 0)
  const items = groups.map(([name, value], i) => ({
    name, value, pct: value * 100 / total, color: colors[i % colors.length],
    start: groups.slice(0, i).reduce((n, [, v]) => n + v, 0) * 100 / total
  }))
  const hover = items[active]
  return <section className="panel spending">
    <div className="section-head">
      <h2>Spending by category</h2>
      {!hidden && total > 0 && <div className="units" role="group" aria-label="Category display">
        <button aria-pressed={!values} onClick={() => setValues(false)} aria-label="Percentage">%</button>
        <button aria-pressed={values} onClick={() => setValues(true)} aria-label="Nepali rupees"><Rupee/></button>
      </div>}
    </div>
    {!total ? <p className="empty">No expenses this month</p> : <div className="spend-body">
      <div className="ring" onMouseLeave={() => setActive(null)}>
        <svg viewBox="0 0 120 120" aria-label="Expense breakdown" role="img">
          {items.map(({ pct, color, start, name }, i) => {
            const gap = items.length > 1 ? Math.min(.65, pct * .2) : 0
            return <circle key={name} cx="60" cy="60" r="51" pathLength="100" fill="none"
              stroke={color} strokeWidth={active === i ? 17 : 14} transform="rotate(-90 60 60)"
              strokeDasharray={(pct - gap) + ' ' + (100 - pct + gap)} strokeDashoffset={-start}
              onMouseEnter={() => setActive(i)}/>
          })}
        </svg>
        <div><span>{hover?.name || 'Total spent'}</span><Amount value={hover?.value ?? total} hidden={hidden}/></div>
      </div>
      <div className={'breakdown' + (values && !hidden ? ' detailed' : '')} onMouseLeave={() => setActive(null)}>
        {items.map(({ name, pct, value, color }, i) =>
          <div key={name} onMouseEnter={() => setActive(i)} title={hidden ? name : money(value)}>
            <i style={{ background: color }}/><span>{name}</span>
            <b>{values && !hidden ? <Money paisa={value}/> : pct < 1 ? '<1%' : Math.round(pct) + '%'}</b>
          </div>)}
      </div>
    </div>}
  </section>
}

export default function Overview({ series, groups, reports, hidden, setHidden }) {
  return <>
    <div className="metrics">
      {metrics.map(metric => <Metric key={metric[0]} metric={metric} series={series} hidden={hidden} toggle={() => setHidden(!hidden)}/>)}
    </div>
    <div className="charts">
      <CashFlow series={series} hidden={hidden}/>
      <Spending groups={groups} reports={reports} hidden={hidden}/>
    </div>
  </>
}
