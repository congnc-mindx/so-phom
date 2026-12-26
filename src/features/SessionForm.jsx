import { useEffect, useState } from 'react'
import { ChevronDown, Plus, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { Avatar, Button, Label, Segmented, Sheet } from '../components/ui'
import RatesEditor from './RatesEditor'
import { useStore } from '../store'
import { GAMES, gameOf, normalizeRates } from '../lib/scoring'
import { cx, haptic, todayISO } from '../lib/utils'

function defaultName(game = 'phom') {
  const h = new Date().getHours()
  const part = h < 11 ? 'sáng' : h < 14 ? 'trưa' : h < 18 ? 'chiều' : 'tối'
  const day = new Date().toLocaleDateString('vi-VN', { weekday: 'long' })
  return `${GAMES[game].name} ${part} ${day.toLowerCase()}`
}

const slots = (n) => Array.from({ length: n }, (_, i) => ({ name: '', color: i }))

function usedIds(session) {
  const used = new Set()
  session?.rounds.forEach((r) => {
    ;[...(r.order || []), ...(r.mom || []), ...(r.winners || []), r.uBy, r.denBy, r.dealer].forEach((x) => x && used.add(x))
    Object.entries(r.stakes || {}).forEach(([id, v]) => Number(v) > 0 && used.add(id))
    Object.entries(r.bets || {}).forEach(([id, b]) => b && !b.skip && used.add(id))
    r.chots?.forEach((c) => (used.add(c.eater), used.add(c.victim)))
    r.extras?.forEach((e) => (used.add(e.from), used.add(e.to)))
  })
  return used
}

export default function SessionForm({ open, onClose, session, onSubmit }) {
  const defaultRates = useStore((s) => s.defaultRates)
  const recent = useStore((s) => s.recentPlayers)
  const isEdit = !!session
  const [game, setGame] = useState('phom')
  const [name, setName] = useState('')
  const [nameTouched, setNameTouched] = useState(false)
  const [date, setDate] = useState(todayISO())
  const [players, setPlayers] = useState([])
  const [rates, setRates] = useState(defaultRates)
  const [showRates, setShowRates] = useState(false)

  useEffect(() => {
    if (!open) return
    if (session) {
      const g = gameOf(session)
      setGame(g)
      setName(session.name)
      setDate(session.date)
      const ps = session.players.map((p) => ({ ...p }))
      for (let c = 0; ps.length < GAMES[g].min; c++) if (!ps.some((p) => p.color === c)) ps.push({ name: '', color: c })
      setPlayers(ps)
      setRates(normalizeRates(session.rates))
    } else {
      setGame('phom')
      setName(defaultName('phom'))
      setNameTouched(false)
      setDate(todayISO())
      setPlayers(slots(4))
      setRates(normalizeRates(structuredClone(defaultRates)))
    }
    setShowRates(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const G = GAMES[game]
  const used = usedIds(session)
  const filled = players.filter((p) => p.name.trim())
  const names = filled.map((p) => p.name.trim().toLowerCase())
  const dup = names.length !== new Set(names).size
  const fixed = G.min === G.max
  const valid = !dup && filled.length >= G.min && filled.length <= G.max && players.every((p) => p.name.trim() || !p.id)

  const changeGame = (g) => {
    setGame(g)
    if (!nameTouched) setName(defaultName(g))
    setPlayers((ps) => {
      const n = GAMES[g].min === GAMES[g].max ? GAMES[g].min : Math.max(ps.length, 4)
      const kept = ps.slice(0, n)
      return [...kept, ...slots(n).slice(kept.length)]
    })
  }

  const setP = (i, v) => setPlayers((ps) => ps.map((p, j) => (j === i ? { ...p, name: v } : p)))
  const freeColor = () => [...Array(10).keys()].find((c) => !players.some((p) => p.color === c)) ?? players.length
  const fillRecent = (n) => {
    haptic()
    const i = players.findIndex((p) => !p.name.trim())
    if (i >= 0) setP(i, n)
    else if (players.length < G.max) setPlayers([...players, { name: n, color: freeColor() }])
  }
  const available = recent.filter((n) => !names.includes(n.toLowerCase()))

  const submit = () => {
    const ps = players.filter((p) => p.name.trim()).map((p) => ({ ...p, name: p.name.trim() }))
    onSubmit({ game, name: name.trim() || defaultName(game), date, players: ps, rates })
  }

  const footerText = dup
    ? 'Tên người chơi bị trùng'
    : filled.length < G.min
      ? fixed
        ? `Nhập đủ ${G.min} người chơi (${filled.length}/${G.min})`
        : `Cần ít nhất ${G.min} người chơi`
      : isEdit
        ? 'Lưu thay đổi'
        : 'Bắt đầu chơi'

  const summary =
    game === 'phom'
      ? `Nhì ${rates.nhi}k · Ba ${rates.ba}k · Bét ${rates.bet}k · Móm ${rates.mom}k · Ù ${rates.uTypes[0]?.amount}k`
      : game === 'bacay'
        ? `Cược ${rates.bacay.bet}k · Bài đặc biệt ×${rates.bacay.special} · Bước ${rates.bacay.step}k`
        : `Gà ${rates.lieng.ante}k · Bước tố ${rates.lieng.step}k`

  return (
    <Sheet
      open={open}
      onClose={onClose}
      tall
      title={isEdit ? 'Sửa phiên chơi' : 'Phiên chơi mới'}
      subtitle={isEdit ? `${G.name} · đổi tên, ngày, người chơi, mức tiền` : 'Chọn trò, đặt tên, nhập người chơi'}
      footer={
        <Button className="w-full" disabled={!valid} onClick={submit}>
          {footerText}
        </Button>
      }
    >
      {!isEdit && (
        <>
          <Label>Trò chơi</Label>
          <Segmented
            value={game}
            onChange={changeGame}
            options={Object.entries(GAMES).map(([k, g]) => ({ value: k, label: g.name }))}
          />
        </>
      )}

      <Label>Tên phiên</Label>
      <input
        className="field font-semibold"
        value={name}
        onChange={(e) => {
          setName(e.target.value)
          setNameTouched(true)
        }}
        placeholder="VD: Tết nhà ông Bảy"
      />

      <Label>Ngày chơi</Label>
      <input type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} />

      <Label right={<span className="text-xs text-white/40">{fixed ? `${filled.length}/${G.min}` : `${filled.length} người · ${G.min}–${G.max}`}</span>}>
        Người chơi
      </Label>
      <p className="-mt-1 mb-2.5 text-xs text-white/45">
        {game === 'phom'
          ? 'Nhập theo thứ tự đánh: người sau ăn bài của người trước (người 1 ăn của người 4).'
          : 'Ván nào ai nghỉ thì để 0k hoặc bấm Nghỉ khi ghi ván.'}
      </p>
      <div className="space-y-2">
        <AnimatePresence initial={false}>
          {players.map((p, i) => {
            const removable = !fixed && players.length > G.min && !(p.id && used.has(p.id))
            return (
              <motion.div
                key={p.id || `n${p.color}`}
                layout
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="flex items-center gap-2.5"
              >
                <Avatar player={{ ...p, name: p.name || String(i + 1) }} size={40} />
                <input
                  className="field flex-1"
                  value={p.name}
                  onChange={(e) => setP(i, e.target.value)}
                  placeholder={`Người chơi ${i + 1}`}
                  enterKeyHint={i < players.length - 1 ? 'next' : 'done'}
                />
                {removable && (
                  <button
                    className="press grid size-10 place-items-center rounded-xl bg-white/6 text-white/50"
                    onClick={() => setPlayers(players.filter((_, j) => j !== i))}
                    aria-label="Bỏ người chơi"
                  >
                    <X size={18} />
                  </button>
                )}
              </motion.div>
            )
          })}
        </AnimatePresence>
        {!fixed && players.length < G.max && (
          <button
            className="press flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-white/15 text-sm font-semibold text-white/60"
            onClick={() => setPlayers([...players, { name: '', color: freeColor() }])}
          >
            <Plus size={16} /> Thêm người chơi
          </button>
        )}
      </div>

      {available.length > 0 && (
        <>
          <Label>Chọn nhanh</Label>
          <div className="flex flex-wrap gap-2">
            {available.map((n) => (
              <button
                key={n}
                onClick={() => fillRecent(n)}
                className="press rounded-full border border-line bg-white/5 px-3.5 py-2 text-sm font-medium"
              >
                {n}
              </button>
            ))}
          </div>
        </>
      )}

      <button
        className="press mt-6 flex w-full items-center justify-between rounded-2xl bg-white/5 px-4 py-3.5"
        onClick={() => setShowRates((v) => !v)}
      >
        <span className="text-left">
          <span className="block font-semibold">Mức tiền</span>
          <span className="text-xs text-white/50">{summary}</span>
        </span>
        <ChevronDown size={18} className={cx('transition-transform', showRates && 'rotate-180')} />
      </button>
      <AnimatePresence initial={false}>
        {showRates && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <RatesEditor rates={rates} onChange={setRates} playerCount={4} game={game} />
            {isEdit && <p className="mt-2 text-xs text-gold/80">Đổi mức tiền sẽ tính lại các ván dùng mức này.</p>}
          </motion.div>
        )}
      </AnimatePresence>
      <div className="h-4" />
    </Sheet>
  )
}
