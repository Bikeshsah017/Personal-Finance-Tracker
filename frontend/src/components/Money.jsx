import { amountText } from '../utils/ledger'

// Keep the text selectable even when the custom glyph is used.
export function Rupee() {
  return <i className="rupee" lang="ne">रू</i>
}

export function Money({ paisa, positive = false }) {
  return <>{paisa < 0 ? '−' : positive ? '+' : ''}<Rupee/>{'\u00a0'}{amountText(paisa)}</>
}
