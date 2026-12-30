import { useEffect, useState, useCallback, useRef } from 'react'
import api from '../utils/axiosInstance'

export default function useLedger(user) {
  const [rows, setRows] = useState(null)
  const [live, setLive] = useState(false)
  const [error, setError] = useState('')
  const sequence = useRef(0)

  const refresh = useCallback(async () => {
    const request = ++sequence.current
    try {
      const data = await api.get('/dashboard')
      if (request !== sequence.current) return
      if (user._id !== data.userId) return location.reload()
      setRows(data.transactions)
      setError('')
    } catch (err) {
      if (request !== sequence.current) return
      if (err.response?.status === 401) return location.assign('/login')
      setError(err.message)
    }
  }, [user])

  useEffect(() => {
    const stream = new EventSource('/api/v1/dashboard/events')
    stream.onmessage = () => {
      setLive(true)
      refresh()
    }
    stream.onerror = () => {
      setLive(false)
      refresh()
    }
    const sessionChanged = event => {
      if (event.key === 'session-change') location.reload()
    }
    window.addEventListener('storage', sessionChanged)
    window.addEventListener('focus', refresh)
    refresh()
    return () => {
      stream.close()
      window.removeEventListener('focus', refresh)
      window.removeEventListener('storage', sessionChanged)
    }
  }, [refresh])
  return { rows, live: live && !error, error, refresh }
}
