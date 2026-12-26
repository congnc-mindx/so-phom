import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEFAULT_RATES, normalizeRates, withBuiltinUTypes } from './lib/scoring'
import { uid } from './lib/utils'
import * as cloud from './lib/cloud'

const touch = (s) => ({ ...s, updatedAt: Date.now() })

function mergeRecent(names, recent) {
  const all = [...names.map((n) => n.trim()).filter(Boolean), ...recent]
  return [...new Map(all.map((n) => [n.toLowerCase(), n])).values()].slice(0, 16)
}

const byId = (get, id) => get().sessions.find((s) => s.id === id)

export const useStore = create(
  persist(
    (set, get) => ({
      sessions: [],
      defaultRates: structuredClone(DEFAULT_RATES),
      recentPlayers: [],

      createSession({ game = 'phom', name, date, players, rates }) {
        const s = {
          id: uid(),
          game,
          name: name.trim() || 'Phiên phỏm',
          date,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          players: players.map((p, i) => ({ id: uid(), name: p.name.trim(), color: i })),
          rates: normalizeRates(structuredClone(rates)),
          rounds: [],
          code: cloud.newCode(),
          owner: cloud.myUid() || null,
          uploaded: false, // useCloudSync sẽ đẩy lên
        }
        set((st) => ({
          sessions: [s, ...st.sessions],
          recentPlayers: mergeRecent(players.map((p) => p.name), st.recentPlayers),
        }))
        return s.id
      },

      updateSession(id, patch) {
        set((st) => ({
          sessions: st.sessions.map((s) => (s.id === id ? touch({ ...s, ...patch }) : s)),
          recentPlayers: patch.players
            ? mergeRecent(patch.players.map((p) => p.name), st.recentPlayers)
            : st.recentPlayers,
        }))
        const s = byId(get, id)
        if (s?.uploaded) cloud.pushMeta(s)
      },

      /** Xóa khỏi máy; nếu là chủ phiên thì xóa luôn trên mây */
      deleteSession(id) {
        const st = get()
        const index = st.sessions.findIndex((s) => s.id === id)
        const session = st.sessions[index]
        set({ sessions: st.sessions.filter((s) => s.id !== id) })
        const owner = session && (!session.owner || session.owner === cloud.myUid())
        if (owner && session.uploaded) cloud.deleteSessionCloud(id)
        return { session, index, owner }
      },

      restoreSession(session, index, owner) {
        const s = owner ? { ...session, uploaded: false } : session
        set((st) => {
          const arr = [...st.sessions]
          arr.splice(Math.min(index, arr.length), 0, s)
          return { sessions: arr }
        })
      },

      /** Thêm phiên của người khác (qua mã/link), dữ liệu sẽ được tải về */
      joinSession(sid) {
        if (byId(get, sid)) return
        const placeholder = {
          id: sid,
          name: 'Đang tải phiên…',
          date: '',
          createdAt: Date.now(),
          updatedAt: Date.now(),
          players: [],
          rates: normalizeRates(get().defaultRates),
          rounds: [],
          uploaded: true,
          loading: true,
          joined: true,
        }
        set((st) => ({ sessions: [placeholder, ...st.sessions] }))
      },

      /** Dữ liệu từ mây đổ về (không đẩy ngược lên) */
      applyRemote(sid, patch) {
        set((st) => ({ sessions: st.sessions.map((s) => (s.id === sid ? { ...s, ...patch } : s)) }))
      },

      removeLocal(sid) {
        set((st) => ({ sessions: st.sessions.filter((s) => s.id !== sid) }))
      },

      saveRound(sid, round) {
        let saved
        set((st) => ({
          sessions: st.sessions.map((s) => {
            if (s.id !== sid) return s
            const exists = s.rounds.some((r) => r.id === round.id)
            saved = exists
              ? { ...round, editedAt: Date.now() }
              : { ...round, id: round.id || uid(), createdAt: Date.now() }
            const rounds = exists ? s.rounds.map((r) => (r.id === round.id ? saved : r)) : [...s.rounds, saved]
            return touch({ ...s, rounds })
          }),
        }))
        if (byId(get, sid)?.uploaded) cloud.pushRound(sid, saved)
      },

      deleteRound(sid, rid) {
        const s = byId(get, sid)
        const index = s.rounds.findIndex((r) => r.id === rid)
        const round = s.rounds[index]
        set((st) => ({
          sessions: st.sessions.map((x) =>
            x.id === sid ? touch({ ...x, rounds: x.rounds.filter((r) => r.id !== rid) }) : x,
          ),
        }))
        if (s.uploaded) cloud.removeRound(sid, rid)
        return { round, index }
      },

      restoreRound(sid, round, index) {
        set((st) => ({
          sessions: st.sessions.map((x) => {
            if (x.id !== sid) return x
            const rounds = [...x.rounds]
            rounds.splice(Math.min(index, rounds.length), 0, round)
            return touch({ ...x, rounds })
          }),
        }))
        if (byId(get, sid)?.uploaded) cloud.pushRound(sid, round)
      },

      markUploaded(sid, patch = {}) {
        set((st) => ({ sessions: st.sessions.map((s) => (s.id === sid ? { ...s, ...patch, uploaded: true } : s)) }))
      },

      setDefaultRates(rates) {
        set({ defaultRates: normalizeRates(rates) })
      },

      importData(data) {
        if (!data || !Array.isArray(data.sessions)) throw new Error('File không hợp lệ')
        set((st) => {
          const map = new Map(st.sessions.map((s) => [s.id, s]))
          data.sessions.forEach((s) =>
            map.set(s.id, { ...s, rates: withBuiltinUTypes(s.rates), uploaded: false, loading: false }),
          )
          return {
            sessions: [...map.values()].sort((a, b) => b.createdAt - a.createdAt),
            defaultRates: data.defaultRates ? withBuiltinUTypes(data.defaultRates) : st.defaultRates,
          }
        })
      },
    }),
    {
      name: 'so-phom-v1',
      version: 3,
      migrate(state) {
        if (state) {
          state.defaultRates = withBuiltinUTypes(state.defaultRates)
          state.sessions = (state.sessions || []).map((s) => ({ ...s, rates: withBuiltinUTypes(s.rates) }))
        }
        return state
      },
      // luôn bổ sung khóa mức tiền mới (bacay, lieng…) khi nạp dữ liệu cũ
      merge(persisted, current) {
        const p = persisted || {}
        return {
          ...current,
          ...p,
          defaultRates: normalizeRates(p.defaultRates || current.defaultRates),
          sessions: (p.sessions || []).map((s) => ({ ...s, rates: normalizeRates(s.rates) })),
        }
      },
    },
  ),
)

export const useSession = (id) => useStore((s) => s.sessions.find((x) => x.id === id))

// Trạng thái đồng bộ (không lưu)
export const useSync = create((set) => ({
  online: typeof navigator === 'undefined' ? true : navigator.onLine,
  authed: false,
  pending: {},
  errors: {},
  setPending: (sid, v) => set((s) => (s.pending[sid] === v ? s : { pending: { ...s.pending, [sid]: v } })),
  setError: (sid, v) => set((s) => (s.errors[sid] === v ? s : { errors: { ...s.errors, [sid]: v } })),
}))
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => useSync.setState({ online: true }))
  window.addEventListener('offline', () => useSync.setState({ online: false }))
}

// Toast
export const useToast = create((set) => ({
  toast: null,
  show(message, action) {
    const id = Math.random()
    set({ toast: { id, message, action } })
    setTimeout(() => set((s) => (s.toast?.id === id ? { toast: null } : s)), action ? 5000 : 2600)
  },
  hide: () => set({ toast: null }),
}))
