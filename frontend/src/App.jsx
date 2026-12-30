import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import api from './utils/axiosInstance'
import Home from './page/Dashboard/Home'
import Auth from './page/Auth/Auth'

let session
async function loadSession() {
  try {
    return await api.get('/auth/getUser')
  } catch (err) {
    if (err.response?.status !== 401) throw err
    if (localStorage.getItem('signed-in')) return null
    return api.post('/auth/demo')
  }
}

function Workspace() {
  const [user, setUser] = useState()
  const [error, setError] = useState('')
  useEffect(() => {
    session ??= loadSession()
    session.then(setUser).catch(err => setError(err.message))
  }, [])
  if (error) return <main className="center">{error}<button className="primary" onClick={() => location.reload()}>Retry</button></main>
  if (user === undefined) return <main className="center"><img width="48" src="/finora.svg" alt="Loading Finora" /></main>
  return user ? <Home user={user} /> : <Navigate to="/login" replace />
}

export default function App() {
  return <BrowserRouter>
    <Toaster position="bottom-center"/>
    <Routes>
      <Route path="/login" element={<Auth key="login" />} />
      <Route path="/signup" element={<Auth key="signup" signup />} />
      <Route path="*" element={<Workspace />} />
    </Routes>
  </BrowserRouter>
}
