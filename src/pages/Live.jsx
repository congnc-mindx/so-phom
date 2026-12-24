import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { CalendarDays, Crown, Layers, PenLine, Table2, Wallet } from 'lucide-react'
import { Avatar, Button, Segmented } from '../components/ui'
import LoadingSession from '../components/LoadingSession'
import ShareSheet from '../features/ShareSheet'
import { AnimatedMoney, Empty, RoundCard, SummaryView, TableView, shareText } from './Session'
import { watchSession } from '../lib/cloud'
import { GAMES, gameOf, normalizeRates, sessionTotals } from '../lib/scoring'
import { useStore } from '../store'
import { cx, fmtDate } from '../lib/utils'

/** Trang xem trực tiếp: chỉ đọc, không cần đăng nhập, không lưu vào máy */
export default function Live() {
  const { sid } = useParams()
  const nav = useNavigate()
  const [meta, setMeta] = useState(undefined)
  const [rounds, setRounds] = useState([])
  const [error, setError] = useState(null)
  const [tab, setTab] = useState('rounds')
  const [share, setShare] = useState(false)
  const [flash, setFlash] = useState(0)
  const mine = useStore((s) => s.sessions.some((x) => x.id === sid))

  useEffect(
    () =>
      watchSession(
        sid,
        (m, { fromCache }) => {
          if (!m && fromCache) return
          setMeta(m)
          setError(null)
        },
        (r, { fromCache }) => {
          if (fromCache && !r.length) return
          setRounds((old) => {
            if (r.length > old.length && old.length) setFlash((f) => f + 1)
            return r
          })
        },
        (e) => setError(e?.code || String(e)),
      ),
    [sid],
  )

  const session = useMemo(
    () => (meta ? { id: sid, ...meta, players: meta.players || [], rates: normalizeRates(meta.rates), rounds } : null),
    [meta, rounds, sid],
  )
  const calc = useMemo(() => (session ? sessionTotals(session) : null), [session])

  if (meta === null)
    return (
      <div className="mx-auto grid min-h-dvh max-w-lg place-items-center p-6 text-center">
        <div>
          <p className="font-semibold">Phiên không tồn tại hoặc đã bị xóa</p>
          <Button variant="ghost" className="mx-auto mt-5" onClick={() => nav('/', { replace: true })}>
            Về trang chủ
          </Button>
        </div>
      </div>
    )
  if (!session) return <LoadingSession sid={sid} error={error} onHome={() => nav('/', { replace: true })} />

  const { totals, history } = calc
  const { players } = session
  const ranked = [...players].sort((a, b) => totals[b.id] - totals[a.id])
  const leaderId = rounds.length && totals[ranked[0]?.id] > 0 ? ranked[0].id : null

  return (
    <div className="mx-auto min-h-dvh max-w-lg px-4 pb-32">
      <div className="sticky top-0 z-20 -mx-4 bg-ink/75 px-4 pt-safe pb-2 backdrop-blur-xl">
        <div className="flex items-center gap-2 pt-1">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-[.14em] text-lose uppercase">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-lose opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-lose" />
              </span>
              Trực tiếp
            </div>
            <h1 className="truncate text-lg leading-tight font-bold">{session.name}</h1>
          </div>
        </div>
      </div>

      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/50">
        <span className="flex items-center gap-1">
          <CalendarDays size={13} /> {fmtDate(session.date)}
        </span>
        <span>·</span>
        <span className="font-semibold text-gold/80">{GAMES[gameOf(session)].name}</span>
        <span>·</span>
        <span>{rounds.length} ván</span>
      </div>

      <motion.div key={flash} initial={flash ? { scale: 0.98 } : false} animate={{ scale: 1 }} className="mt-4 grid grid-cols-2 gap-2.5">
        {players.map((p) => (
          <motion.div
            layout
            key={p.id}
            className={cx(
              'rounded-[22px] border p-3.5',
              leaderId === p.id ? 'border-gold/50 bg-gradient-to-br from-gold/18 to-transparent' : 'border-line bg-white/4',
            )}
          >
            <div className="flex items-center gap-2">
              <Avatar player={p} size={30} />
              <span className="min-w-0 flex-1 truncate font-semibold">{p.name}</span>
              {leaderId === p.id && <Crown size={17} className="fill-gold text-gold" />}
            </div>
            <div className="mt-2 text-[28px] leading-none font-extrabold tracking-tight">
              <AnimatedMoney value={totals[p.id]} />
            </div>
          </motion.div>
        ))}
      </motion.div>

      <Segmented
        className="mt-5"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'rounds', label: `Ván (${rounds.length})`, icon: <Layers size={15} /> },
          { value: 'table', label: 'Bảng', icon: <Table2 size={15} /> },
          { value: 'sum', label: 'Tổng kết', icon: <Wallet size={15} /> },
        ]}
      />
      <div className="mt-3">
        {tab === 'rounds' &&
          (history.length === 0 ? (
            <Empty hint="Chủ phiên ghi ván nào, ván đó hiện ở đây ngay" />
          ) : (
            <div className="pointer-events-none space-y-2.5">
              {[...history].reverse().map((h, i) => (
                <RoundCard key={h.round.id} no={history.length - i} round={h.round} deltas={h.deltas} session={session} onOpen={() => {}} />
              ))}
            </div>
          ))}
        {tab === 'table' && <TableView session={session} history={history} totals={totals} />}
        {tab === 'sum' && <SummaryView session={session} totals={totals} onShare={() => setShare(true)} />}
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-ink via-ink/90 to-transparent pt-10">
        <div className="pointer-events-auto mx-auto max-w-lg px-4 pb-safe">
          <Button variant="ghost" className="h-13 w-full backdrop-blur" onClick={() => nav(mine ? `/s/${sid}` : `/j/${sid}`)}>
            <PenLine size={18} /> {mine ? 'Mở để ghi sổ' : 'Cùng ghi sổ (thêm vào máy)'}
          </Button>
        </div>
      </div>

      <ShareSheet open={share} onClose={() => setShare(false)} title={session.name} text={shareText(session, totals)} />
    </div>
  )
}
