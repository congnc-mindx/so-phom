import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Crown, Plus, RotateCcw, Sparkles, Trash2, Trophy, X } from 'lucide-react'
import { Avatar, Button, Label, Segmented, Sheet, Stepper, Switch } from '../components/ui'
import {
  POS_LABEL,
  computeRound,
  emptyRound,
  gameOf,
  normalizeRates,
  getUType,
  positionKey,
  validateRound,
} from '../lib/scoring'
import { cx, haptic, money, playerCols, tone, uid } from '../lib/utils'
import GameBody, { initGameRound } from './GameBody'

const POS_STYLE = {
  nhat: 'bg-gold text-ink',
  nhi: 'bg-cream text-ink',
  ba: 'bg-white/25 text-cream',
  bet: 'bg-white/12 text-cream',
  mom: 'bg-lose text-ink',
}

function PlayerChip({ player, active, onClick, children, disabled, tone: t = 'gold' }) {
  return (
    <button
      disabled={disabled}
      onClick={() => {
        haptic()
        onClick()
      }}
      className={cx(
        'press flex min-w-0 items-center gap-2 rounded-2xl border p-2 pr-3 text-left transition-colors disabled:opacity-30',
        active
          ? t === 'red'
            ? 'border-lose/70 bg-lose/15'
            : 'border-gold/70 bg-gold/15'
          : 'border-line bg-white/4',
      )}
    >
      <Avatar player={player} size={32} />
      <span className="min-w-0 flex-1 truncate font-semibold">{player.name}</span>
      {children}
    </button>
  )
}

function CycleChip({ players, value, onChange, exclude }) {
  const list = players.filter((p) => p.id !== exclude)
  const p = players.find((x) => x.id === value) || list[0]
  return (
    <button
      onClick={() => {
        haptic()
        const i = list.findIndex((x) => x.id === p?.id)
        onChange(list[(i + 1) % list.length].id)
      }}
      className="press flex min-w-0 items-center gap-1.5 rounded-full bg-white/8 py-1 pr-3 pl-1"
    >
      <Avatar player={p} size={26} />
      <span className="max-w-[5.5rem] truncate text-sm font-semibold">{p?.name}</span>
    </button>
  )
}

export default function RoundSheet({ open, onClose, session, round, roundNo, onSave, onDelete }) {
  const { players } = session
  const rates = useMemo(() => normalizeRates(session.rates), [session.rates])
  const game = gameOf(session)
  const ids = players.map((p) => p.id)
  const [d, setD] = useState(emptyRound())

  useEffect(() => {
    if (open)
      setD(
        round
          ? { ...emptyRound(), ...structuredClone(round) }
          : { ...emptyRound(), ...(game !== 'phom' ? initGameRound(game, session) : {}), id: uid() },
      )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, round])

  const { deltas, lines } = useMemo(() => computeRound(d, players, rates), [d, players, rates])
  const error = validateRound(d, players)
  const name = (id) => players.find((p) => p.id === id)?.name

  // ---------- Thường ----------
  const unranked = ids.filter((x) => !d.order.includes(x) && !d.mom.includes(x))
  const complete = unranked.length === 0

  const tapRank = (id) =>
    setD((s) => {
      const had = s.order.includes(id)
      let order = had ? s.order.filter((x) => x !== id) : [...s.order, id]
      const mom = s.mom.filter((x) => x !== id)
      if (!had) {
        const rest = ids.filter((x) => !order.includes(x) && !mom.includes(x))
        if (rest.length === 1 && order.length >= 1) order = [...order, rest[0]]
      }
      return { ...s, order, mom }
    })

  const toggleMom = (id) =>
    setD((s) => {
      haptic()
      const isMom = s.mom.includes(id)
      return {
        ...s,
        mom: isMom ? s.mom.filter((x) => x !== id) : [...s.mom, id],
        order: s.order.filter((x) => x !== id),
      }
    })

  const posOf = (id) => {
    if (d.mom.includes(id)) return 'mom'
    const i = d.order.indexOf(id)
    if (i === -1) return null
    if (i === 0) return 'nhat'
    return positionKey(i - 1, d.order.length - 1, d.mom.length, rates, complete)
  }

  // ---------- Chốt & khác ----------
  const prevSeat = (id) => ids[(ids.indexOf(id) - 1 + ids.length) % ids.length]
  const addChot = (eater) => {
    haptic(12)
    setD((s) => ({
      ...s,
      chots: [...s.chots, { id: uid(), eater, victim: prevSeat(eater), level: Math.min(3, s.chots.length + 1) }],
    }))
  }
  const setChot = (cid, patch) =>
    setD((s) => ({
      ...s,
      chots: s.chots.map((c) => {
        if (c.id !== cid) return c
        const n = { ...c, ...patch }
        if (n.victim === n.eater) n.victim = ids.find((x) => x !== n.eater)
        return n
      }),
    }))
  const addExtra = () =>
    setD((s) => ({ ...s, extras: [...s.extras, { id: uid(), from: ids[1], to: ids[0], amount: 5, note: '' }] }))
  const setExtra = (eid, patch) =>
    setD((s) => ({
      ...s,
      extras: s.extras.map((e) => {
        if (e.id !== eid) return e
        const n = { ...e, ...patch }
        if (n.from === n.to) n.from = ids.find((x) => x !== n.to)
        return n
      }),
    }))

  const uType = getUType(rates, d)

  const save = () => {
    if (error) return
    haptic(15)
    const clean = { ...d }
    if (clean.kind === 'pot' || clean.kind === 'chuong') {
      // giữ nguyên
    } else if (clean.kind === 'u') {
      clean.order = []
      clean.mom = []
      if (!clean.den) clean.denBy = null
      clean.uName = uType.name
      clean.uAmount = uType.amount
    } else {
      clean.uBy = null
      clean.den = false
      clean.denBy = null
    }
    onSave(clean)
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      tall
      title={round ? `Sửa ván ${roundNo}` : `Ván ${roundNo}`}
      subtitle={session.name}
      footer={
        <div>
          <div className="mb-3 grid gap-1.5" style={playerCols(players.length)}>
            {players.map((p) => (
              <div key={p.id} className="flex min-w-0 flex-col items-center rounded-xl bg-white/4 py-1.5">
                <span className="w-full truncate px-1 text-center text-[11px] text-white/55">{p.name}</span>
                <motion.span
                  key={deltas[p.id]}
                  initial={{ scale: 1.25, opacity: 0.4 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={cx('tnum text-[15px] font-extrabold', tone(deltas[p.id]))}
                >
                  {money(deltas[p.id])}
                </motion.span>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            {round && (
              <Button variant="danger" className="w-14 px-0" onClick={onDelete} aria-label="Xóa ván">
                <Trash2 size={18} />
              </Button>
            )}
            <Button className="flex-1" disabled={!!error} onClick={save}>
              {error || (round ? 'Lưu ván' : 'Ghi ván')}
            </Button>
          </div>
        </div>
      }
    >
      {game !== 'phom' ? (
        <GameBody game={game} d={d} setD={setD} session={session} />
      ) : (
      <>
      <Segmented
        value={d.kind}
        onChange={(kind) => setD((s) => ({ ...s, kind }))}
        options={[
          { value: 'normal', label: 'Ván thường', icon: <Trophy size={15} /> },
          { value: 'u', label: 'Có người ù', icon: <Sparkles size={15} /> },
        ]}
      />

      <AnimatePresence mode="wait" initial={false}>
        {d.kind === 'normal' ? (
          <motion.div key="n" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }} transition={{ duration: 0.16 }}>
            <Label
              right={
                (d.order.length > 0 || d.mom.length > 0) && (
                  <button
                    onClick={() => setD((s) => ({ ...s, order: [], mom: [] }))}
                    className="press flex items-center gap-1 text-xs font-semibold text-white/55"
                  >
                    <RotateCcw size={13} /> Xếp lại
                  </button>
                )
              }
            >
              Chạm lần lượt: Nhất → Bét
            </Label>
            <div className="space-y-2">
              {players.map((p) => {
                const pos = posOf(p.id)
                const isMom = pos === 'mom'
                return (
                  <motion.div layout key={p.id} className="flex items-stretch gap-2">
                    <button
                      onClick={() => {
                        haptic()
                        tapRank(p.id)
                      }}
                      className={cx(
                        'press flex min-w-0 flex-1 items-center gap-3 rounded-2xl border p-2.5 text-left transition-colors',
                        pos === 'nhat'
                          ? 'border-gold/70 bg-gradient-to-r from-gold/20 to-gold/5'
                          : pos && !isMom
                            ? 'border-white/15 bg-white/7'
                            : 'border-line bg-white/3',
                      )}
                    >
                      <div className="relative">
                        <Avatar player={p} size={40} />
                        {pos === 'nhat' && (
                          <Crown size={18} className="absolute -top-2.5 -right-1.5 rotate-12 fill-gold text-gold" />
                        )}
                      </div>
                      <span className="min-w-0 flex-1 truncate text-[17px] font-semibold">{p.name}</span>
                      <AnimatePresence mode="popLayout">
                        {pos && (
                          <motion.span
                            key={pos}
                            initial={{ scale: 0.4, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.4, opacity: 0 }}
                            transition={{ type: 'spring', damping: 18, stiffness: 420 }}
                            className={cx('rounded-full px-3 py-1 text-sm font-extrabold', POS_STYLE[pos])}
                          >
                            {POS_LABEL[pos]}
                            {pos !== 'nhat' && <span className="ml-1 font-semibold opacity-70">{rates[pos]}k</span>}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </button>
                    <button
                      onClick={() => toggleMom(p.id)}
                      className={cx(
                        'press w-16 rounded-2xl border text-sm font-bold transition-colors',
                        isMom ? 'border-lose/70 bg-lose/20 text-lose' : 'border-line bg-white/3 text-white/45',
                      )}
                    >
                      Móm
                    </button>
                  </motion.div>
                )
              })}
            </div>
            {!complete && d.order.length > 0 && (
              <p className="mt-2 text-center text-xs text-white/45">Còn {unranked.length} người chưa xếp</p>
            )}
          </motion.div>
        ) : (
          <motion.div key="u" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.16 }}>
            <Label>Ai ù?</Label>
            <div className="grid grid-cols-2 gap-2">
              {players.map((p) => (
                <PlayerChip
                  key={p.id}
                  player={p}
                  active={d.uBy === p.id}
                  onClick={() => setD((s) => ({ ...s, uBy: p.id, denBy: s.denBy === p.id ? null : s.denBy }))}
                >
                  {d.uBy === p.id && <Sparkles size={16} className="text-gold" />}
                </PlayerChip>
              ))}
            </div>

            <Label>Kiểu ù</Label>
            <div className="flex flex-wrap gap-2">
              {rates.uTypes.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    haptic()
                    setD((s) => ({ ...s, uType: t.id }))
                  }}
                  className={cx(
                    'press rounded-full border px-4 py-2 text-sm font-semibold transition-colors',
                    d.uType === t.id ? 'border-gold bg-gold text-ink' : 'border-line bg-white/5',
                  )}
                >
                  {t.name} <span className="opacity-60">{t.amount}k</span>
                </button>
              ))}
            </div>
            {uType.desc && <p className="mt-2 text-xs text-white/50">{uType.desc}</p>}

            <div className="card mt-4 px-4 py-1">
              <Switch
                checked={d.den}
                onChange={(den) => setD((s) => ({ ...s, den }))}
                label="Ù đền"
                hint={`Một người trả thay cả làng: ${uType.amount * (players.length - 1)}k (chưa gồm chốt)`}
              />
              <AnimatePresence initial={false}>
                {d.den && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <div className="pb-3">
                      <div className="mb-2 text-xs font-semibold text-white/50">Ai phải đền?</div>
                      <div className="grid grid-cols-2 gap-2">
                        {players
                          .filter((p) => p.id !== d.uBy)
                          .map((p) => (
                            <PlayerChip
                              key={p.id}
                              player={p}
                              tone="red"
                              active={d.denBy === p.id}
                              onClick={() => setD((s) => ({ ...s, denBy: p.id }))}
                            />
                          ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Ăn chốt */}
      <Label right={d.chots.length > 0 && <span className="text-xs text-white/40">{d.chots.length} lần</span>}>
        Ăn chốt
      </Label>
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 pb-1">
        {players.map((p) => (
          <button
            key={p.id}
            onClick={() => addChot(p.id)}
            className="press flex shrink-0 items-center gap-1.5 rounded-full border border-dashed border-white/20 py-1 pr-3 pl-1 text-sm font-semibold text-white/75"
          >
            <Avatar player={p} size={26} />
            <Plus size={14} /> {p.name} ăn
          </button>
        ))}
      </div>
      <div className="mt-2 space-y-2">
        <AnimatePresence initial={false}>
          {d.chots.map((c) => (
            <motion.div
              key={c.id}
              layout
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: 40 }}
              className="card flex flex-wrap items-center gap-2 p-2.5"
            >
              <CycleChip players={players} value={c.eater} onChange={(v) => setChot(c.id, { eater: v })} />
              <span className="text-xs text-white/45">ăn của</span>
              <CycleChip players={players} value={c.victim} exclude={c.eater} onChange={(v) => setChot(c.id, { victim: v })} />
              <div className="ml-auto flex items-center gap-1">
                <div className="flex rounded-xl bg-black/30 p-0.5">
                  {[1, 2, 3].map((l) => (
                    <button
                      key={l}
                      onClick={() => {
                        haptic()
                        setChot(c.id, { level: l })
                      }}
                      className={cx(
                        'h-8 min-w-11 rounded-lg px-1.5 text-xs font-bold transition-colors',
                        c.level === l ? 'bg-cream text-ink' : 'text-white/55',
                      )}
                    >
                      {l === 1 ? 'Đầu' : `C${l}`}
                      <span className="block text-[10px] leading-none font-semibold opacity-70">{rates.chot[l - 1]}k</span>
                    </button>
                  ))}
                </div>
                <button
                  className="press grid size-8 place-items-center rounded-lg text-white/45"
                  onClick={() => setD((s) => ({ ...s, chots: s.chots.filter((x) => x.id !== c.id) }))}
                  aria-label="Bỏ"
                >
                  <X size={16} />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      </>
      )}

      {/* Khoản khác */}
      <Label
        right={
          <button onClick={addExtra} className="press flex items-center gap-1 rounded-full bg-white/8 px-3 py-1 text-xs font-semibold">
            <Plus size={14} /> Thêm
          </button>
        }
      >
        Khoản khác / phạt
      </Label>
      {d.extras.length === 0 && (
        <p className="text-xs text-white/35">Dùng cho luật riêng của nhóm: phạt báo sai, đền làng, thưởng…</p>
      )}
      <div className="space-y-2">
        <AnimatePresence initial={false}>
          {d.extras.map((e) => (
            <motion.div key={e.id} layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40 }} className="card space-y-2 p-2.5">
              <div className="flex items-center gap-2">
                <CycleChip players={players} value={e.from} onChange={(v) => setExtra(e.id, { from: v })} />
                <ArrowRight size={16} className="shrink-0 text-white/40" />
                <CycleChip players={players} value={e.to} onChange={(v) => setExtra(e.id, { to: v })} />
                <button
                  className="press ml-auto grid size-8 place-items-center rounded-lg text-white/45"
                  onClick={() => setD((s) => ({ ...s, extras: s.extras.filter((x) => x.id !== e.id) }))}
                  aria-label="Bỏ"
                >
                  <X size={16} />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  value={e.note}
                  onChange={(ev) => setExtra(e.id, { note: ev.target.value })}
                  placeholder="Lý do"
                  className="field min-w-0 flex-1 py-2"
                />
                <Stepper value={Number(e.amount) || 0} onChange={(v) => setExtra(e.id, { amount: v })} />
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <Label>Ghi chú</Label>
      <input
        value={d.note}
        onChange={(e) => setD((s) => ({ ...s, note: e.target.value }))}
        placeholder="Không bắt buộc"
        className="field"
      />

      {lines.length > 0 && (
        <>
          <Label>Chi tiết</Label>
          <div className="card divide-y divide-line px-4 text-sm">
            {lines.map((l, i) => (
              <div key={i} className="flex items-center gap-2 py-2">
                <span className="truncate font-semibold">{name(l.from)}</span>
                <ArrowRight size={14} className="shrink-0 text-white/35" />
                <span className="truncate font-semibold">{name(l.to)}</span>
                <span className="truncate text-white/45">· {l.label}</span>
                <span className="tnum ml-auto font-bold text-gold">{l.amount}k</span>
              </div>
            ))}
          </div>
        </>
      )}
      <div className="h-6" />
    </Sheet>
  )
}
