import { useEffect, useRef, useState } from 'react'
import { LuArrowDownLeft, LuArrowUpRight, LuTrash2, LuX } from 'react-icons/lu'
import toast from 'react-hot-toast'
import api from '../../utils/axiosInstance'
import { Rupee } from '../Money'
import { categories } from '../../utils/ledger'

export default function Editor({ entry, close, saved, demo }) {
  const dialog = useRef(null)
  const [type, setType] = useState(entry.type || 'expense')
  const [busy, setBusy] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const options = [...new Set([...categories[type], entry.category].filter(Boolean))]
  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  async function submit(e) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    const form = new FormData(e.currentTarget)
    const body = {
      description: form.get('description').trim(), amount: form.get('amount'), date: form.get('date'),
      [type === 'income' ? 'source' : 'category']: form.get('category')
    }
    const url = '/' + type + '/' + (entry.id || 'add')
    try {
      if (deleting) await api.delete(url)
      else if (entry.id) await api.put(url, body)
      else await api.post(url, body)
      toast.success(deleting ? 'Transaction deleted' : entry.id ? 'Transaction updated' : 'Transaction added')
      saved(deleting ? null : body.date)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return <dialog ref={dialog} aria-labelledby="edit-title" onCancel={close}
    onClick={e => { if (e.target === dialog.current && !busy) close() }}>
    <form onSubmit={submit} className="stack">
      <div className="section-head"><h2 id="edit-title">{entry.id ? 'Edit' : 'Add'} transaction</h2>
        <button type="button" className="icon-btn" aria-label="Close" onClick={close}><LuX/></button>
      </div>
      {demo && <p className="demo-note">This demo expires after 7 days. <a className="link" href="/signup">Create an account</a> to start a permanent ledger.</p>}
      <div className="toggle">
        {['expense', 'income'].map(t => <button key={t} type="button" disabled={!!entry.id}
          aria-pressed={type === t} onClick={() => setType(t)}>
          {t === 'income' ? <LuArrowDownLeft/> : <LuArrowUpRight/>}{t}
        </button>)}
      </div>
      <label>Description<input name="description" required maxLength="100" pattern=".*\S.*" defaultValue={entry.description}
        placeholder={type === 'expense' ? 'e.g. Grocery shopping' : 'e.g. Monthly salary'}/></label>
      <label>Amount (NPR)
        <span className="amount-input"><span><Rupee/></span>
          <input type="number" name="amount" inputMode="decimal" step="0.01" min="0.01" max="999999999.99"
            required placeholder="0.00" defaultValue={entry.id ? (entry.paisa / 100).toFixed(2) : ''}/>
        </span>
      </label>
      <div className="pair">
        <label>Category<select name="category" key={type} defaultValue={entry.category || ''} required>
          <option disabled value="">Select category</option>
          {options.map(name => <option key={name}>{name}</option>)}</select></label>
        <label>Date<input type="date" name="date" defaultValue={entry.date} min="1900-01-01" max="9999-12-31" required/></label>
      </div>
      {error && <p role="alert">{error}</p>}
      {deleting ? <>
        <p>Delete this transaction permanently?</p>
        <div className="actions"><button className="secondary" type="button" onClick={() => setDeleting(false)}>Keep</button>
          <button className="primary danger" formNoValidate disabled={busy}>Confirm delete</button></div>
      </> : <div className="actions">
        {entry.id && <button className="remove" type="button" onClick={() => setDeleting(true)}><LuTrash2/>Delete</button>}
        <button className="secondary" type="button" onClick={close}>Cancel</button>
        <button className="primary" disabled={busy}>{busy ? 'Saving…' : entry.id ? 'Save changes' : 'Add transaction'}</button>
      </div>}
    </form>
  </dialog>
}
