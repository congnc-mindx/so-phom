import { useEffect, useRef } from 'react'
import { useStore, useSync, useToast } from '../store'
import { normalizeRates } from './scoring'
import * as cloud from './cloud'

/** Đẩy phiên chưa lên mây + lắng nghe thay đổi realtime của mọi phiên trong máy */
export function useCloudSync() {
  const ids = useStore((s) => s.sessions.map((x) => `${x.id}:${x.uploaded ? 1 : 0}`).join(','))
  const watchers = useRef(new Map())

  useEffect(() => {
    let cancelled = false
    cloud.whenAuthed().then((user) => {
      if (cancelled) return
      const st = useStore.getState()
      const want = new Set()

      for (const s of st.sessions) {
        // 1. phiên mới / phiên cũ trước khi có Firebase → đẩy lên
        if (!s.uploaded) {
          const patch = { code: s.code || cloud.newCode(), owner: s.owner || user.uid }
          cloud.uploadSession({ ...s, ...patch })
          st.markUploaded(s.id, patch)
        }
        want.add(s.id)

        // 2. lắng nghe
        if (!watchers.current.has(s.id)) {
          const sid = s.id
          const unsub = cloud.watchSession(
            sid,
            (meta, { fromCache, pending }) => {
              useSync.getState().setPending(sid, pending)
              const cur = useStore.getState().sessions.find((x) => x.id === sid)
              if (!cur) return
              if (!meta) {
                if (fromCache) return
                useStore.getState().removeLocal(sid)
                useToast
                  .getState()
                  .show(cur.joined && cur.loading ? 'Không tìm thấy phiên này' : `“${cur.name}” đã bị chủ phiên xóa`)
                return
              }
              useStore.getState().applyRemote(sid, {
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
              // cache rỗng lúc mới mở phiên được mời → đợi server
              if (fromCache && !rounds.length && cur.rounds.length) return
              useStore.getState().applyRemote(sid, { rounds })
            },
          )
          watchers.current.set(sid, unsub)
        }
      }

      // 3. bỏ lắng nghe phiên đã xóa/rời
      for (const [sid, unsub] of watchers.current) {
        if (!want.has(sid)) {
          unsub()
          watchers.current.delete(sid)
        }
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
