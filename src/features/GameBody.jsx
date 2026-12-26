import { Crown, Minus, Plus } from 'lucide-react'
import { motion } from 'motion/react'
import { Avatar, Label, Segmented } from '../components/ui'
import { cx, haptic, money } from '../lib/utils'
import { normalizeRates } from '../lib/scoring'

/** Ván mới cho Ba cây / Liêng: kế thừa ván trước cho nhanh */
export function initGameRound(game, session) {
  const { players } = session
  const rates = normalizeRates(session.rates)
  const last = [...session.rounds].reverse().find((r) => r.kind === 'pot' || r.kind === 'chuong')
  if (game === 'bacay' && (!last || last.kind === 'chuong')) {
    const bets = {}
    players.forEach((p) => {
      const prev = last?.bets?.[p.id]
      bets[p.id] = { amount: prev?.amount ?? rates.bacay.bet, skip: prev?.skip ?? false, result: null, x2: false }
    })
    return { kind: 'chuong', dealer: last?.dealer ?? players[0]?.id ?? null, bets }
  }
  const ante = game === 'bacay' ? rates.bacay.bet : rates.lieng.ante
  return { kind: 'pot', stakes: Object.fromEntries(players.map((p) => [p.id, ante])), winners: [] }
}

function MiniStepper({ value, onChange, step, disabled }) {
  const set = (v) => {
    haptic()
    onChange(Math.max(0, v))
  }
  return (
    <div className={cx('flex items-center rounded-xl bg-black/30 p-0.5', disabled && 'opacity-30')}>
      <button disabled={disabled} className="press grid size-8 place-items-center rounded-lg bg-white/8" onClick={() => set(value - step)}>
        <Minus size={14} />
      </button>
      <label className="flex w-12 items-baseline justify-center">
        <input
          disabled={disabled}
          type="number"
          inputMode="numeric"
          value={value}
          onFocus={(e) => e.target.select()}
          onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
          className="tnum w-8 bg-transparent text-right text-sm font-bold outline-none"
        />
        <span className="text-xs text-white/45">k</span>
      </label>
      <button disabled={disabled} className="press grid size-8 place-items-center rounded-lg bg-white/8" onClick={() => set(value + step)}>
        <Plus size={14} />
      </button>
    </div>
  )
}

/* ---------------- Góp gà (Liêng, Ba cây ăn gà) ---------------- */
function PotBody({ d: raw, setD, session, step, game }) {
  const { players } = session
  const d = { ...raw, stakes: raw.stakes || {}, winners: raw.winners || [] }
  const pot = Object.values(d.stakes || {}).reduce((a, v) => a + (Number(v) || 0), 0)
  const toggleWin = (id) => {
    haptic()
    setD((s) => {
      const w = s.winners || []
      return { ...s, winners: w.includes(id) ? w.filter((x) => x !== id) : [...w, id] }
    })
  }
  const setStake = (id, v) => setD((s) => ({ ...s, stakes: { ...(s.stakes || {}), [id]: v } }))
  const addAll = (v) => {
    haptic()
    setD((s) => ({
      ...s,
      stakes: Object.fromEntries(players.map((p) => [p.id, Math.max(0, (Number(s.stakes?.[p.id]) || 0) + v)])),
    }))
  }

  return (
    <div>
      <div className="card mt-4 flex items-center justify-between px-4 py-3">
        <div>
          <div className="text-[11px] font-bold tracking-[.14em] text-white/45 uppercase">Tổng gà</div>
          <div className="tnum text-3xl font-extrabold text-gold">{money(pot, { sign: false })}</div>
        </div>
        <div className="flex gap-1.5">
          <button onClick={() => addAll(-step)} className="press rounded-xl bg-white/8 px-3 py-2 text-xs font-bold">
            −{step}k tất cả
          </button>
          <button onClick={() => addAll(step)} className="press rounded-xl bg-white/8 px-3 py-2 text-xs font-bold">
            +{step}k tất cả
          </button>
        </div>
      </div>

      <Label right={<span className="text-xs text-white/40">{d.winners.length ? `${d.winners.length} người thắng` : ''}</span>}>
        {game === 'lieng' ? 'Tiền mỗi người bỏ vào · chạm tên để chọn người thắng' : 'Tiền gà mỗi người · chạm tên để chọn người thắng'}
      </Label>
      <div className="space-y-2">
        {players.map((p) => {
          const win = d.winners.includes(p.id)
          const st = Number(d.stakes[p.id]) || 0
          return (
            <motion.div
              layout
              key={p.id}
              className={cx(
                'flex items-center gap-2 rounded-2xl border p-2 transition-colors',
                win ? 'border-gold/70 bg-gradient-to-r from-gold/20 to-gold/5' : 'border-line bg-white/3',
              )}
            >
              <button onClick={() => toggleWin(p.id)} className="press flex min-w-0 flex-1 items-center gap-2.5 text-left">
                <div className="relative">
                  <Avatar player={p} size={36} />
                  {win && <Crown size={16} className="absolute -top-2 -right-1 rotate-12 fill-gold text-gold" />}
                </div>
                <div className="min-w-0">
                  <div className="truncate font-semibold">{p.name}</div>
                  <div className={cx('text-[11px] font-bold', win ? 'text-gold' : 'text-white/35')}>
                    {win ? 'Thắng' : st ? 'Bỏ vào' : 'Không chơi'}
                  </div>
                </div>
              </button>
              <MiniStepper value={st} step={step} onChange={(v) => setStake(p.id, v)} />
            </motion.div>
          )
        })}
      </div>
      <p className="mt-2 text-xs text-white/40">
        Người thắng ăn cả gà. Nhiều người thắng (bằng điểm) thì chia đều. Ai không chơi ván này để 0k.
      </p>
    </div>
  )
}

/* ---------------- Ba cây có chương ---------------- */
const RESULTS = [
  { v: 'win', l: 'Thắng', c: 'bg-win text-ink' },
  { v: 'draw', l: 'Hòa', c: 'bg-cream text-ink' },
  { v: 'lose', l: 'Thua', c: 'bg-lose text-ink' },
]

function ChuongBody({ d: raw, setD, session }) {
  const { players, rates } = session
  const d = { ...raw, bets: raw.bets || {} }
  const step = rates.bacay.step
  const sp = rates.bacay.special
  const setBet = (id, patch) =>
    setD((s) => ({ ...s, bets: { ...(s.bets || {}), [id]: { ...(s.bets?.[id] || { amount: rates.bacay.bet }), ...patch } } }))
  const others = players.filter((p) => p.id !== d.dealer)
  const allResult = (v) => {
    haptic()
    setD((s) => {
      const bets = { ...(s.bets || {}) }
      others.forEach((p) => !bets[p.id]?.skip && (bets[p.id] = { ...bets[p.id], result: v }))
      return { ...s, bets }
    })
  }

  return (
    <div>
      <Label>Ai làm chương?</Label>
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 pb-1">
        {players.map((p) => (
          <button
            key={p.id}
            onClick={() => {
              haptic()
              setD((s) => ({ ...s, dealer: p.id }))
            }}
            className={cx(
              'press flex shrink-0 items-center gap-1.5 rounded-full border py-1 pr-3 pl-1 text-sm font-semibold transition-colors',
              d.dealer === p.id ? 'border-gold bg-gold/20' : 'border-line bg-white/5',
            )}
          >
            <Avatar player={p} size={28} />
            {p.name}
            {d.dealer === p.id && <Crown size={14} className="fill-gold text-gold" />}
          </button>
        ))}
      </div>

      <Label
        right={
          <div className="flex gap-1">
            {RESULTS.map((r) => (
              <button key={r.v} onClick={() => allResult(r.v)} className="press rounded-lg bg-white/8 px-2 py-1 text-[11px] font-bold">
                Tất cả {r.l.toLowerCase()}
              </button>
            ))}
          </div>
        }
      >
        Kết quả với chương
      </Label>
      <div className="space-y-2">
        {others.map((p) => {
          const b = d.bets[p.id] || { amount: rates.bacay.bet }
          return (
            <motion.div layout key={p.id} className={cx('card space-y-2 p-2.5', b.skip && 'opacity-50')}>
              <div className="flex items-center gap-2">
                <Avatar player={p} size={32} />
                <span className="min-w-0 flex-1 truncate font-semibold">{p.name}</span>
                <MiniStepper value={Number(b.amount) || 0} step={step} disabled={b.skip} onChange={(v) => setBet(p.id, { amount: v })} />
              </div>
              <div className="flex items-center gap-1.5">
                {b.skip ? (
                  <div className="flex-1 text-center text-xs text-white/45">Nghỉ ván này</div>
                ) : (
                  <div className="flex flex-1 rounded-xl bg-black/30 p-0.5">
                    {RESULTS.map((r) => (
                      <button
                        key={r.v}
                        onClick={() => {
                          haptic()
                          setBet(p.id, { result: r.v })
                        }}
                        className={cx(
                          'h-9 flex-1 rounded-lg text-sm font-bold transition-colors',
                          b.result === r.v ? r.c : 'text-white/55',
                        )}
                      >
                        {r.l}
                      </button>
                    ))}
                  </div>
                )}
                {!b.skip && (
                  <button
                    onClick={() => {
                      haptic()
                      setBet(p.id, { x2: !b.x2 })
                    }}
                    title="Sáp / Ba tiên / Liêng"
                    className={cx(
                      'press h-10 rounded-xl px-2.5 text-xs font-extrabold transition-colors',
                      b.x2 ? 'bg-gold text-ink' : 'bg-white/8 text-white/55',
                    )}
                  >
                    ×{sp}
                  </button>
                )}
                <button
                  onClick={() => {
                    haptic()
                    setBet(p.id, { skip: !b.skip, result: null })
                  }}
                  className="press h-10 rounded-xl bg-white/6 px-2.5 text-xs font-bold text-white/55"
                >
                  {b.skip ? 'Vào' : 'Nghỉ'}
                </button>
              </div>
            </motion.div>
          )
        })}
      </div>
      <p className="mt-2 text-xs text-white/40">
        ×{sp}: ván có bài đặc biệt (sáp, ba tiên…) — tiền cược nhân {sp}. Hệ số đổi trong mức tiền của phiên.
      </p>
    </div>
  )
}

export default function GameBody({ game, d, setD, session: raw }) {
  const session = { ...raw, rates: normalizeRates(raw.rates) }
  const { rates } = session
  if (game === 'lieng') return <PotBody d={d} setD={setD} session={session} step={rates.lieng.step} game="lieng" />
  return (
    <div>
      <Segmented
        value={d.kind}
        onChange={(kind) =>
          setD((s) => {
            if (kind === s.kind) return s
            const base = initGameRound('bacay', { ...session, rounds: [] })
            const fresh =
              kind === 'pot'
                ? { kind: 'pot', stakes: Object.fromEntries(session.players.map((p) => [p.id, rates.bacay.bet])), winners: [] }
                : base
            return { ...s, ...fresh, kind }
          })
        }
        options={[
          { value: 'chuong', label: 'Có chương' },
          { value: 'pot', label: 'Ăn gà (góp chung)' },
        ]}
      />
      {d.kind === 'pot' ? (
        <PotBody d={d} setD={setD} session={session} step={rates.bacay.step} game="bacay" />
      ) : (
        <ChuongBody d={d} setD={setD} session={session} />
      )}
    </div>
  )
}
