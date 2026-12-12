import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEFAULT_RATES, normalizeRates, withBuiltinUTypes } from './lib/scoring'
import { uid } from './lib/utils'

const touch = (s) => ({ ...s, updatedAt: Date.now() })

function mergeRecent(names, recent) {
  const all = [...names.map((n) => n.trim()).filter(Boolean), ...recent]
  return [...new Map(all.map((n) => [n.toLowerCase(), n])).values()].slice(0, 16)
}

export const useStore = create(
  persist(
    (set, get) => ({
      sessions: [],
      defaultRates: structuredClone(DEFAULT_RATES),
      recentPlayers: [],

      createSession({ name, date, players, rates }) {
        const s = {
          id: uid(),
          name: name.trim() || 'Phiên phỏm',
          date,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          players: players.map((p, i) => ({ id: uid(), name: p.name.trim(), color: i })),
          rates: normalizeRates(structuredClone(rates)),
          rounds: [],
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
      },

      deleteSession(id) {
        const st = get()
        const index = st.sessions.findIndex((s) => s.id === id)
        const session = st.sessions[index]
        set({ sessions: st.sessions.filter((s) => s.id !== id) })
        return { session, index }
      },

      restoreSession(session, index) {
        set((st) => {
          const arr = [...st.sessions]
          arr.splice(Math.min(index, arr.length), 0, session)
          return { sessions: arr }
        })
      },

      saveRound(sid, round) {
        set((st) => ({
          sessions: st.sessions.map((s) => {
            if (s.id !== sid) return s
            const exists = s.rounds.some((r) => r.id === round.id)
            const rounds = exists
              ? s.rounds.map((r) => (r.id === round.id ? { ...round, editedAt: Date.now() } : r))
              : [...s.rounds, { ...round, id: round.id || uid(), createdAt: Date.now() }]
            return touch({ ...s, rounds })
          }),
        }))
      },

      deleteRound(sid, rid) {
        const s = get().sessions.find((x) => x.id === sid)
        const index = s.rounds.findIndex((r) => r.id === rid)
        const round = s.rounds[index]
        set((st) => ({
          sessions: st.sessions.map((x) =>
            x.id === sid ? touch({ ...x, rounds: x.rounds.filter((r) => r.id !== rid) }) : x,
          ),
        }))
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
      },

      setDefaultRates(rates) {
        set({ defaultRates: normalizeRates(rates) })
      },

      importData(data) {
        if (!data || !Array.isArray(data.sessions)) throw new Error('File không hợp lệ')
        set((st) => {
          const map = new Map(st.sessions.map((s) => [s.id, s]))
          data.sessions.forEach((s) => map.set(s.id, { ...s, rates: normalizeRates(s.rates) }))
          return {
            sessions: [...map.values()].sort((a, b) => b.createdAt - a.createdAt),
            defaultRates: data.defaultRates ? normalizeRates(data.defaultRates) : st.defaultRates,
          }
        })
      },
    }),
    {
      name: 'so-phom-v1',
      version: 2,
      migrate(state, version) {
        if (version < 2 && state) {
          state.defaultRates = withBuiltinUTypes(state.defaultRates)
          state.sessions = (state.sessions || []).map((s) => ({ ...s, rates: withBuiltinUTypes(s.rates) }))
        }
        return state
      },
    },
  ),
)

export const useSession = (id) => useStore((s) => s.sessions.find((x) => x.id === id))

// Toast
export const useToast = create((set) => ({
  toast: null,
  show(message, action) {
    const id = Math.random()
    set({ toast: { id, message, action } })
    setTimeout(() => set((s) => (s.toast?.id === id ? { toast: null } : s)), action ? 5000 : 2200)
  },
  hide: () => set({ toast: null }),
}))
