import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { CalendarDays, Download, Plus, Settings2, Upload } from 'lucide-react'
import { useStore, useToast } from '../store'
import { Avatar, Button, Label, Sheet } from '../components/ui'
import SessionForm from '../features/SessionForm'
import RatesEditor from '../features/RatesEditor'
import { sessionTotals } from '../lib/scoring'
import { afterSheets } from '../lib/backstack'
import { cx, download, fmtDate, money, tone } from '../lib/utils'

function Logo() {
  return (
    <div className="relative h-11 w-12">
      {[
        ['-rotate-[18deg]', 'bg-cream', 'A', 'text-[#d6453d]'],
        ['rotate-0 -translate-y-0.5', 'bg-cream', 'K', 'text-ink'],
        ['rotate-[18deg]', 'bg-gold', '₫', 'text-ink'],
      ].map(([r, bg, t, c], i) => (
        <div
          key={i}
          className={cx(
            'absolute bottom-0 left-3 h-10 w-7 origin-bottom rounded-md border-2 border-ink pt-0.5 pl-1 font-serif text-xs font-bold shadow',
            r,
            bg,
            c,
          )}
        >
          {t}
        </div>
      ))}
    </div>
  )
}

function SessionCard({ s, onOpen, i }) {
  const { totals } = useMemo(() => sessionTotals(s), [s])
  const leader = [...s.players].sort((a, b) => totals[b.id] - totals[a.id])[0]
  return (
    <motion.button
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(i * 0.04, 0.3) }}
      onClick={onOpen}
      className="card press block w-full p-4 text-left"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="truncate text-[17px] font-bold">{s.name}</div>
          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-white/50">
            <CalendarDays size={13} /> {fmtDate(s.date)}
          </div>
        </div>
        <div className="rounded-full bg-white/7 px-2.5 py-1 text-xs font-bold text-white/70">
          {s.rounds.length} ván
        </div>
      </div>
      <div className="mt-3.5 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${s.players.length}, minmax(0,1fr))` }}>
        {s.players.map((p) => (
          <div key={p.id} className="flex min-w-0 flex-col items-center gap-1 rounded-xl bg-black/20 py-2">
            <Avatar player={p} size={28} ring={s.rounds.length > 0 && leader?.id === p.id && totals[p.id] > 0} />
            <span className="w-full truncate px-1 text-center text-[11px] text-white/60">{p.name}</span>
            <span className={cx('tnum text-sm font-extrabold', tone(totals[p.id]))}>{money(totals[p.id])}</span>
          </div>
        ))}
      </div>
    </motion.button>
  )
}

export default function Home() {
  const nav = useNavigate()
  const sessions = useStore((s) => s.sessions)
  const createSession = useStore((s) => s.createSession)
  const defaultRates = useStore((s) => s.defaultRates)
  const setDefaultRates = useStore((s) => s.setDefaultRates)
  const importData = useStore((s) => s.importData)
  const toast = useToast((s) => s.show)
  const [creating, setCreating] = useState(false)
  const [settings, setSettings] = useState(false)
  const fileRef = useRef(null)

  const totalRounds = sessions.reduce((a, s) => a + s.rounds.length, 0)

  const onImport = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      importData(JSON.parse(await f.text()))
      toast('Đã nhập dữ liệu')
    } catch (err) {
      toast(err.message || 'Không đọc được file')
    }
  }

  return (
    <div className="mx-auto min-h-dvh max-w-lg px-4 pt-safe pb-36">
      <header className="flex items-center gap-3 pt-3 pb-5">
        <Logo />
        <div className="flex-1">
          <h1 className="text-[26px] leading-none font-extrabold tracking-tight">
            Sổ <span className="text-gold">Phỏm</span>
          </h1>
          <p className="mt-1 text-xs text-white/45">
            {sessions.length} phiên · {totalRounds} ván đã ghi
          </p>
        </div>
        <button
          onClick={() => setSettings(true)}
          aria-label="Cài đặt"
          className="press grid size-11 place-items-center rounded-2xl bg-white/7"
        >
          <Settings2 size={20} />
        </button>
      </header>

      {sessions.length === 0 ? (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card mt-6 px-6 py-10 text-center">
          <div className="mx-auto mb-5 flex h-24 w-32 items-end justify-center">
            {['-rotate-12 translate-x-5', 'z-10', 'rotate-12 -translate-x-5'].map((r, i) => (
              <motion.div
                key={i}
                initial={{ y: 30, opacity: 0, rotate: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.1 + i * 0.08, type: 'spring', damping: 14 }}
                className={cx(
                  'h-24 w-16 rounded-xl border-2 border-ink shadow-xl',
                  r,
                  i === 1 ? 'bg-gold' : 'bg-cream',
                )}
              />
            ))}
          </div>
          <h2 className="text-lg font-bold">Chưa có phiên nào</h2>
          <p className="mx-auto mt-1 max-w-64 text-sm text-white/55">
            Tạo phiên, thêm người chơi rồi ghi từng ván. App tự cộng tiền, tự chia ai trả ai.
          </p>
        </motion.div>
      ) : (
        <div className="space-y-3">
          {sessions.map((s, i) => (
            <SessionCard key={s.id} s={s} i={i} onOpen={() => nav(`/s/${s.id}`)} />
          ))}
        </div>
      )}

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-ink via-ink/90 to-transparent pt-10">
        <div className="pointer-events-auto mx-auto max-w-lg px-4 pb-safe">
          <Button className="h-15 w-full text-base" onClick={() => setCreating(true)}>
            <Plus size={20} strokeWidth={2.6} /> Tạo phiên chơi mới
          </Button>
        </div>
      </div>

      <SessionForm
        open={creating}
        onClose={() => setCreating(false)}
        onSubmit={(data) => {
          const id = createSession(data)
          setCreating(false)
          afterSheets(() => nav(`/s/${id}`))
        }}
      />

      <Sheet open={settings} onClose={() => setSettings(false)} tall title="Cài đặt" subtitle="Mức tiền mặc định cho phiên mới">
        <RatesEditor rates={defaultRates} onChange={setDefaultRates} />
        <Label>Sao lưu dữ liệu</Label>
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="ghost"
            onClick={() => {
              download(
                `so-phom-${new Date().toISOString().slice(0, 10)}.json`,
                JSON.stringify({ app: 'so-phom', version: 1, sessions, defaultRates }, null, 2),
              )
            }}
          >
            <Download size={17} /> Xuất file
          </Button>
          <Button variant="ghost" onClick={() => fileRef.current?.click()}>
            <Upload size={17} /> Nhập file
          </Button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onImport} />
        </div>
        <p className="mt-3 text-xs text-white/40">
          Dữ liệu lưu ngay trên máy này, dùng được cả khi không có mạng. Thêm vào màn hình chính để dùng như app.
        </p>
        <div className="mt-6 text-center text-xs text-white/30">Sổ Phỏm v1.0</div>
      </Sheet>
    </div>
  )
}
