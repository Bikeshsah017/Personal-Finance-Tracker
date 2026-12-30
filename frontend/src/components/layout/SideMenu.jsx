import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { LuChevronDown, LuLogOut } from 'react-icons/lu'
import toast from 'react-hot-toast'
import api from '../../utils/axiosInstance'

export default function SideMenu({ user }) {
  const [open, setOpen] = useState(false)
  const menu = useRef(null)
  useEffect(() => {
    function dismiss(e) {
      if (e.key === 'Escape' || (e.type === 'pointerdown' && !menu.current.contains(e.target))) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', dismiss)
    }
  }, [])

  async function logout() {
    try {
      await api.post('/auth/logout')
      localStorage.setItem('signed-in', '1')
      localStorage.setItem('session-change', Date.now())
      location.assign('/login')
    } catch (err) { toast.error(err.message) }
  }
  const photo = user.demo ? '/alex.svg' : user.profileImageUrl
  return <div className="profile" ref={menu}>
    <button className="account" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Account menu">
      {photo ? <img src={photo} alt="" /> : <b>{user.fullName[0].toUpperCase()}</b>}
      <span>{user.fullName}</span>{user.demo && <small>Demo</small>}<LuChevronDown size={16}/>
    </button>
    {open && <div className="dropdown panel">
      <strong>{user.fullName || ""}</strong>
      {user.demo ? <>
        <p>Demo account · Sample data expires after 7 days. Create an account for your own records.</p>
        <Link className="primary" to="/signup">Create account</Link>
        <Link className="secondary" to="/login">Sign in</Link>
      </> : <><p>{user.email}</p><button className="secondary" onClick={logout}><LuLogOut/>Sign out</button></>}
    </div>}
  </div>
}
