// Cho phép nút Back của điện thoại đóng sheet/hộp thoại thay vì rời trang.
import { useEffect, useRef } from 'react'

const stack = []
let ignore = 0
let pending = []

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    if (ignore > 0) {
      ignore--
      if (ignore === 0) {
        const fns = pending
        pending = []
        fns.forEach((f) => f())
      }
      return
    }
    const top = stack.pop()
    if (top) top.close()
  })
}

export function useBackClose(open, onClose) {
  const ref = useRef(onClose)
  ref.current = onClose
  useEffect(() => {
    if (!open) return
    const entry = { close: () => ref.current?.() }
    stack.push(entry)
    history.pushState({ ...(history.state || {}), __sheet: Math.random() }, '')
    return () => {
      const i = stack.indexOf(entry)
      if (i !== -1) {
        // đóng bằng giao diện → tự lùi lịch sử
        stack.splice(i, 1)
        ignore++
        history.back()
      }
    }
  }, [open])
}

/** Chạy fn sau khi các lệnh history.back() do đóng sheet đã xong (tránh đè điều hướng) */
export function afterSheets(fn) {
  setTimeout(() => {
    if (ignore > 0) pending.push(fn)
    else fn()
  }, 0)
}
