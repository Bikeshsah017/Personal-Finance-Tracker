import { Link, NavLink } from 'react-router-dom'
import { LuArrowLeftRight, LuLayoutDashboard, LuChartColumn } from 'react-icons/lu'
import SideMenu from './SideMenu'

export default function Navbar({ user, live }) {
  return <header>
    <div className="wrap navrow">
      <Link to="/dashboard" className="brand"><img src="/finora.svg" alt="" />Finora</Link>
      <nav>
        <NavLink to="/dashboard"><LuLayoutDashboard/>Dashboard</NavLink>
        <NavLink to="/transactions"><LuArrowLeftRight/>Transactions</NavLink>
        <NavLink to="/reports"><LuChartColumn/>Reports</NavLink>
      </nav>
      <div className={'status' + (live ? ' connected' : '')} role="status">{live ? 'Live' : 'Connecting'}</div>
      <span className="currency" title="Nepali rupee">
        <svg viewBox="0 0 24 30" width="17" height="21" aria-hidden="true">
          <path fill="#d81847" stroke="#18448e" strokeWidth="1.6" d="M2 2l19 13H9l12 13H2Z"/>
          <path fill="white" d="M4 10q3.5 3.5 7 0a3.5 3.5 0 0 1-7 0M7.5 8l.8 1.1 1.4-.2-.3 1.6.9 1.1H5l1-1.2-.4-1.5 1.2.3ZM8 17l.9 1.9 1.9-.7-.4 2 2 .8-1.8 1.1.8 1.9-2.1-.4L8 25.5l-1-1.9-2 .4.7-1.9L4 21l2-.8-.4-2 1.7.7Z"/>
        </svg>NPR
      </span>
      <SideMenu user={user} />
    </div>
  </header>
}
