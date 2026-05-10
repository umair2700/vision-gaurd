import { useState, useCallback, useRef } from 'react'

export function useToast() {
  const [msg, setMsg]   = useState('')
  const [show, setShow] = useState(false)
  const timer = useRef(null)

  const toast = useCallback((m) => {
    setMsg(m); setShow(true)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setShow(false), 2600)
  }, [])

  return { msg, show, toast }
}

export function Toast({ msg, show }) {
  return <div className={`toast ${show ? 'show' : ''}`}>{msg}</div>
}
