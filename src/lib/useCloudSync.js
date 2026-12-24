import { useEffect, useRef } from 'react'
import { useStore, useSync, useToast } from '../store'
import { normalizeRates } from './scoring'
import * as cloud from './cloud'

const healed = new Set()

/** Lắng nghe realtime mọi phiên trong máy (không cần chờ đăng nhập) + đẩy phiên chưa lên mây */
export function useCloudSync() {
  const ids = useStore((s) => s.sessions.map((x) => `${x.id}:${x.uploaded ? 1 : 0}`).join(','))
  const watchers = useRef(new Map())

  // 1. Lắng nghe
  useEffect(() => {
    const st = useStore.getState()
    const want = new Set(st.sessions.map((s) => s.id))

    for (const s of st.sessions) {
      if (watchers.current.has(s.id)) continue
      const sid = s.id
      const unsub = cloud.watchSession(
        sid,
        (meta, { fromCache, pending }) => {
          useSync.getState().setPending(sid, pending)
          useSync.getState().setError(sid, null)
          const cur = useStore.getState().sessions.find((x) => x.id === sid)
          if (!cur) return
          if (!meta) {
            if (fromCache) return
            const mine = !cur.joined && (!cur.owner || cur.owner === cloud.myUid())
            if (mine && !healed.has(sid)) {
              // phiên của mình mà trên mây chưa có (lần đẩy trước bị lỗi) → đẩy lại
              healed.add(sid)
              useStore.getState().applyRemote(sid, { uploaded: false })
              return
            }
            if (mine) return
            useStore.getState().removeLocal(sid)
            useToast
              .getState()
              .show(cur.loading ? 'Không tìm thấy phiên này, kiểm tra lại link/mã' : `“${cur.name}” đã bị chủ phiên xóa`)
            return
          }
          useStore.getState().applyRemote(sid, {
            game: meta.game || 'phom',
            name: meta.name,
            date: meta.date,
            players: meta.players || [],
            rates: normalizeRates(meta.rates),
            owner: meta.owner,
            code: meta.code,
            createdAt: meta.createdAt ?? cur.createdAt,
            updatedAt: meta.updatedAt ?? cur.updatedAt,
            loading: false,
          })
        },
        (rounds, { fromCache }) => {
          const cur = useStore.getState().sessions.find((x) => x.id === sid)
          if (!cur) return
          if (fromCache && !rounds.length && cur.rounds.length) return
          useStore.getState().applyRemote(sid, { rounds })
        },
        (err) => useSync.getState().setError(sid, err?.code || String(err)),
      )
      watchers.current.set(sid, unsub)
    }

    for (const [sid, unsub] of watchers.current) {
      if (!want.has(sid)) {
        unsub()
        watchers.current.delete(sid)
      }
    }
  }, [ids])

  // 2. Đẩy phiên mới / phiên cũ lên mây (cần đăng nhập ẩn danh)
  useEffect(() => {
    let cancelled = false
    cloud.whenAuthed().then((user) => {
      if (cancelled) return
      const st = useStore.getState()
      for (const s of st.sessions) {
        if (s.uploaded || s.joined) continue
        const patch = { code: s.code || cloud.newCode(), owner: s.owner || user.uid }
        cloud.uploadSession({ ...s, ...patch })
        st.markUploaded(s.id, patch)
      }
    })
    return () => {
      cancelled = true
    }
  }, [ids])

  useEffect(() => {
    cloud.whenAuthed().then(() => useSync.setState({ authed: true }))
  }, [])

  useEffect(
    () => () => {
      watchers.current.forEach((u) => u())
      watchers.current.clear()
    },
    [],
  )
}
