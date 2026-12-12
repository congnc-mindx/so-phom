import { useEffect, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { Avatar, Button, Label, Sheet } from '../components/ui'
import RatesEditor from './RatesEditor'
import { useStore } from '../store'
import { cx, haptic, todayISO } from '../lib/utils'

function defaultName() {
  const h = new Date().getHours()
  const part = h < 11 ? 'sáng' : h < 14 ? 'trưa' : h < 18 ? 'chiều' : 'tối'
  const day = new Date().toLocaleDateString('vi-VN', { weekday: 'long' })
  return `Phỏm ${part} ${day.toLowerCase()}`
}

/** mode: 'create' | 'edit' */
export default function SessionForm({ open, onClose, session, onSubmit }) {
  const defaultRates = useStore((s) => s.defaultRates)
  const recent = useStore((s) => s.recentPlayers)
  const isEdit = !!session
  const [name, setName] = useState('')
  const [date, setDate] = useState(todayISO())
  const [players, setPlayers] = useState([])
  const [rates, setRates] = useState(defaultRates)
  const [showRates, setShowRates] = useState(false)

  useEffect(() => {
    if (!open) return
    if (session) {
      setName(session.name)
      setDate(session.date)
      const ps = session.players.map((p) => ({ ...p }))
      for (let c = 0; ps.length < 4; c++) if (!ps.some((p) => p.color === c)) ps.push({ name: '', color: c })
      setPlayers(ps)
      setRates(session.rates)
    } else {
      setName(defaultName())
      setDate(todayISO())
      setPlayers([0, 1, 2, 3].map((i) => ({ name: '', color: i })))
      setRates(structuredClone(defaultRates))
    }
    setShowRates(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const filled = players.filter((p) => p.name.trim())
  const names = filled.map((p) => p.name.trim().toLowerCase())
  const dup = names.length !== new Set(names).size
  const valid = filled.length === 4 && !dup

  const setP = (i, v) => setPlayers((ps) => ps.map((p, j) => (j === i ? { ...p, name: v } : p)))
  const fillRecent = (n) => {
    haptic()
    const i = players.findIndex((p) => !p.name.trim())
    if (i >= 0) setP(i, n)
  }
  const available = recent.filter((n) => !names.includes(n.toLowerCase()))

  const submit = () => {
    const ps = players.filter((p) => p.name.trim()).map((p) => ({ ...p, name: p.name.trim() }))
    onSubmit({ name: name.trim() || defaultName(), date, players: ps, rates })
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      tall
      title={isEdit ? 'Sửa phiên chơi' : 'Phiên chơi mới'}
      subtitle={isEdit ? 'Đổi tên, ngày, người chơi, mức tiền' : 'Đặt tên, chọn ngày và người chơi'}
      footer={
        <Button className="w-full" disabled={!valid} onClick={submit}>
          {filled.length < 4 ? `Nhập đủ 4 người chơi (${filled.length}/4)` : isEdit ? 'Lưu thay đổi' : 'Bắt đầu chơi'}
        </Button>
      }
    >
      <Label>Tên phiên</Label>
      <input className="field font-semibold" value={name} onChange={(e) => setName(e.target.value)} placeholder="VD: Phỏm Tết nhà ông Bảy" />

      <Label>Ngày chơi</Label>
      <input type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} />

      <Label right={<span className="text-xs text-white/40">{filled.length}/4</span>}>Người chơi</Label>
      <p className="-mt-1 mb-2.5 text-xs text-white/45">
        Nhập theo thứ tự đánh: người sau ăn bài của người trước (người 1 ăn của người 4).
      </p>
      <div className="space-y-2">
        {players.map((p, i) => (
          <div key={p.id || `n${i}`} className="flex items-center gap-2.5">
            <Avatar player={{ ...p, name: p.name || String(i + 1) }} size={40} />
            <input
              className="field flex-1"
              value={p.name}
              onChange={(e) => setP(i, e.target.value)}
              placeholder={`Người chơi ${i + 1}`}
              enterKeyHint={i < 3 ? 'next' : 'done'}
            />
          </div>
        ))}
      </div>
      {dup && <p className="mt-2 text-sm text-lose">Tên người chơi bị trùng</p>}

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
          <span className="text-xs text-white/50">
            Nhì {rates.nhi}k · Ba {rates.ba}k · Bét {rates.bet}k · Móm {rates.mom}k · Ù {rates.uTypes[0]?.amount}k
          </span>
        </span>
        <ChevronDown size={18} className={cx('transition-transform', showRates && 'rotate-180')} />
      </button>
      <AnimatePresence initial={false}>
        {showRates && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <RatesEditor rates={rates} onChange={setRates} playerCount={4} />
            {isEdit && <p className="mt-2 text-xs text-gold/80">Đổi mức tiền sẽ tính lại toàn bộ các ván của phiên này.</p>}
          </motion.div>
        )}
      </AnimatePresence>
      <div className="h-4" />
    </Sheet>
  )
}
