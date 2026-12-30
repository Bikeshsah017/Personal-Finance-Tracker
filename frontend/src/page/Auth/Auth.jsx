import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../utils/axiosInstance'

export default function Auth({ signup }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    try {
      const form = new FormData(event.currentTarget)
      const values = { email: form.get('email'), password: form.get('password') }
      if (signup) {
        values.fullName = form.get('name')
        if (form.get('image').size) {
          const upload = new FormData()
          upload.append('image', form.get('image'))
          const { imageUrl } = await api.post('/auth/upload-image', upload)
          values.profileImageUrl = imageUrl
        }
      }
      await api.post(signup ? '/auth/register' : '/auth/login', values)
      localStorage.setItem('signed-in', '1')
      localStorage.setItem('session-change', Date.now())
      location.assign('/dashboard')
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }
  async function demo() {
    setBusy(true)
    try {
      await api.post('/auth/demo')
      localStorage.removeItem('signed-in')
      localStorage.setItem('session-change', Date.now())
      location.assign('/')
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }
  return <main className="center auth">
    <Link to="/" className="brand"><img src="/finora.svg" alt="" />Finora</Link>
    <form className="panel stack" onSubmit={submit}>
      <h1>{signup ? 'Create account' : 'Welcome back'}</h1>
      {signup && <label>Full name<input name="name" autoComplete="name" required maxLength="80" /></label>}
      <label>Email<input name="email" type="email" required autoComplete="email" /></label>
      <label>Password<input name="password" type="password" minLength={signup ? 6 : 1} required
        autoComplete={signup ? 'new-password' : 'current-password'} placeholder={signup ? 'At least 6 characters' : ''}/></label>
      {signup && <label>Profile photo (optional)<input name="image" type="file" accept="image/png,image/jpeg"/></label>}
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={busy}>{signup ? 'Create account' : 'Sign in'}</button>
      <Link className="link" to={signup ? '/login' : '/signup'}>{signup ? 'Already have an account? Sign in' : 'Create a new account'}</Link>
      <button className="secondary" type="button" disabled={busy} onClick={demo}>Open a new demo</button>
    </form>
  </main>
}
