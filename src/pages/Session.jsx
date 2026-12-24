import { useMemo, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  Cloud,
  CloudOff,
  Copy,
  LogOut,
  RefreshCw,
  UserPlus,
  Crown,
  Layers,
  MoreHorizontal,
  Pencil,
  Plus,
  Share2,
  Sparkles,
  Table2,
  Trash2,
  Wallet,
} from 'lucide-react'
import { useSession, useStore, useSync, useToast } from '../store'
import { Avatar, Button, Confirm, Label, Segmented, Sheet } from '../components/ui'
import RoundSheet from '../features/RoundSheet'
import SessionForm from '../features/SessionForm'
import ShareSheet from '../features/ShareSheet'
import InviteSheet from '../features/InviteSheet'
import { myUid } from '../lib/cloud'
import { GAMES, POS_LABEL, gameOf, genericStats, positionKey, roundHeadline, sessionStats, sessionTotals, settle } from '../lib/scoring'
import LoadingSession from '../components/LoadingSession'
import { afterSheets } from '../lib/backstack'
import { cx, fmtDate, fmtTime, haptic, money, playerCols, todayISO, tone, uid, vnd } from '../lib/utils'

export function AnimatedMoney({ value, className }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={value}
        initial={{ y: value > 0 ? 14 : -14, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ type: 'spring', damping: 22, stiffness: 380 }}
        className={cx('tnum inline-block', className, tone(value))}
      >
        {money(value)}
      </motion.span>
    </AnimatePresence>
  )
}

export function RoundCard({ no, round, deltas, session, onOpen }) {
  const { players, rates } = session
  const isU = round.kind === 'u'
  const isPot = round.kind === 'pot'
  const isChuong = round.kind === 'chuong'
  const tags = []
  if (isPot) tags.push(`gà ${Object.values(round.stakes || {}).reduce((a, v) => a + (Number(v) || 0), 0)}k`)
  if (isChuong) {
    const x = Object.entries(round.bets || {}).filter(([id, b]) => id !== round.dealer && b?.x2 && !b.skip).length
    if (x) tags.push(`${x} bài ×${rates.bacay?.special || 2}`)
  }
  if (isU && round.den) tags.push('Đền')
  if (round.chots?.length) tags.push(`${round.chots.length} chốt`)
  if (round.mom?.length) tags.push(`${round.mom.length} móm`)
  if (round.extras?.length) tags.push(`${round.extras.length} khoản khác`)

  const badge = (pid) => {
    if (isPot) return round.winners?.includes(pid) ? 'Thắng' : Number(round.stakes?.[pid]) ? null : 'Nghỉ'
    if (isChuong) {
      if (pid === round.dealer) return 'Chương'
      const b = round.bets?.[pid]
      if (!b || b.skip) return 'Nghỉ'
      return b.result === 'win' ? 'Thắng' : b.result === 'lose' ? 'Thua' : 'Hòa'
    }
    if (isU) return pid === round.uBy ? 'Ù' : pid === round.denBy && round.den ? 'Đền' : null
    if (round.mom?.includes(pid)) return 'Móm'
    const i = (round.order || []).indexOf(pid)
    if (i === 0) return 'Nhất'
    if (i > 0) return POS_LABEL[positionKey(i - 1, round.order.length - 1, round.mom.length, rates)]
    return null
  }

  return (
    <motion.button
      layout
      initial={{ opacity: 0, y: -12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: -60 }}
      transition={{ type: 'spring', damping: 28, stiffness: 340 }}
      onClick={onOpen}
      className="card press block w-full p-3.5 text-left"
    >
      <div className="flex items-center gap-2.5">
        <div
          className={cx(
            'grid size-9 shrink-0 place-items-center rounded-xl text-sm font-extrabold',
            isU || isPot ? 'bg-gold text-ink' : 'bg-white/8 text-cream',
          )}
        >
          {no}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 truncate font-semibold">
            {isU && <Sparkles size={14} className="shrink-0 text-gold" />}
            <span className="truncate">{roundHeadline(round, players, rates)}</span>
          </div>
          <div className="truncate text-[11px] text-white/45">
            {fmtTime(round.createdAt)}
            {tags.length > 0 && ` · ${tags.join(' · ')}`}
            {round.note && ` · ${round.note}`}
          </div>
        </div>
      </div>
      <div className="mt-2.5 grid gap-1.5" style={playerCols(players.length)}>
        {players.map((p) => {
          const b = badge(p.id)
          return (
            <div key={p.id} className="flex min-w-0 flex-col items-center rounded-xl bg-black/20 px-1 py-1.5">
              <span className="w-full truncate text-center text-[10.5px] text-white/50">{p.name}</span>
              <span className={cx('tnum text-[15px] font-extrabold', tone(deltas[p.id]))}>{money(deltas[p.id])}</span>
              <span
                className={cx(
                  'mt-0.5 h-4 text-[10px] font-bold',
                  b === 'Nhất' || b === 'Ù' || b === 'Thắng' || b === 'Chương' ? 'text-gold' : b === 'Móm' || b === 'Đền' || b === 'Thua' ? 'text-lose' : 'text-white/40',
                )}
              >
                {b || ''}
              </span>
            </div>
          )
        })}
      </div>
    </motion.button>
  )
}

export function TableView({ session, history, totals }) {
  const { players } = session
  if (!history.length) return <Empty />
  return (
    <div className="card overflow-hidden">
      <div className="max-h-[60dvh] overflow-auto">
        <table className="w-full border-collapse text-sm">
          <thead className="sticky top-0 z-10 bg-[#11281f]">
            <tr>
              <th className="w-10 py-2 pl-3 text-left text-[11px] font-bold text-white/40">Ván</th>
              {players.map((p) => (
                <th key={p.id} className="px-1 py-2">
                  <div className="flex flex-col items-center gap-1">
                    <Avatar player={p} size={24} />
                    <span className="max-w-16 truncate text-[11px] font-semibold text-white/70">{p.name}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {history.map((h, i) => (
              <tr key={h.round.id} className="border-t border-line">
                <td className="py-2 pl-3 text-xs font-bold text-white/45">
                  {i + 1}
                  {h.round.kind === 'u' && <Sparkles size={10} className="ml-0.5 inline text-gold" />}
                </td>
                {players.map((p) => (
                  <td key={p.id} className="px-1 py-1.5 text-center">
                    <div className={cx('tnum text-[11px] font-semibold', tone(h.deltas[p.id]))}>{money(h.deltas[p.id])}</div>
                    <div className="tnum text-[13px] font-bold text-white/85">{money(h.cumulative[p.id])}</div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot className="sticky bottom-0 bg-[#11281f]">
            <tr className="border-t border-white/15">
              <td className="py-2.5 pl-3 text-[11px] font-bold text-gold">Tổng</td>
              {players.map((p) => (
                <td key={p.id} className={cx('tnum px-1 text-center font-extrabold', tone(totals[p.id]))}>
                  {money(totals[p.id])}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="border-t border-line px-3 py-2 text-[11px] text-white/40">Dòng trên: tiền của ván · Dòng dưới: cộng dồn</p>
    </div>
  )
}

export function Empty({ hint = 'Bấm “Ghi ván 1” khi xong ván đầu tiên' } = {}) {
  return (
    <div className="card mt-2 px-6 py-10 text-center">
      <div className="text-4xl">🃏</div>
      <div className="mt-2 font-bold">Chưa có ván nào</div>
      <div className="mt-1 text-sm text-white/50">{hint}</div>
    </div>
  )
}

export function shareText(session, totals) {
  const p = session.players
  const n = (id) => p.find((x) => x.id === id)?.name
  const rank = [...p].sort((a, b) => totals[b.id] - totals[a.id])
  const lines = [
    `🃏 ${session.name}`,
    `📅 ${fmtDate(session.date)} · ${session.rounds.length} ván`,
    '',
    ...rank.map((x, i) => `${i === 0 ? '👑' : `${i + 1}.`} ${x.name}: ${money(totals[x.id])} (${vnd(totals[x.id])})`),
  ]
  const tx = settle(totals)
  if (tx.length) {
    lines.push('', '💸 Thanh toán:')
    tx.forEach((t) => lines.push(`• ${n(t.from)} → ${n(t.to)}: ${vnd(t.amount)}`))
  }
  lines.push('', '— Sổ Phỏm')
  return lines.join('\n')
}

export function SummaryView({ session, totals, onShare }) {
  const { players } = session
  const game = gameOf(session)
  const stats = useMemo(() => (game === 'phom' ? sessionStats(session) : genericStats(session)), [session, game])
  const tx = settle(totals)
  const n = (id) => players.find((p) => p.id === id)
  const rows = game !== 'phom' ? [
    ['win', 'Ván thắng'],
    ['lose', 'Ván thua'],
    ...(game === 'bacay' ? [['chuong', 'Làm chương']] : []),
    ['best', 'Thắng đậm nhất'],
    ['worst', 'Thua đậm nhất'],
  ] : [
    ['nhat', 'Về nhất'],
    ['u', 'Ù'],
    ['bet', 'Về bét'],
    ['mom', 'Móm'],
    ['den', 'Đền'],
    ['chotAn', 'Ăn chốt'],
    ['chotBi', 'Bị ăn chốt'],
  ]
  return (
    <div>
      <Label>Thanh toán ({tx.length} lượt chuyển)</Label>
      {tx.length === 0 ? (
        <div className="card p-4 text-center text-sm text-white/50">Chưa ai nợ ai</div>
      ) : (
        <div className="space-y-2">
          {tx.map((t, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="card flex items-center gap-2.5 p-3"
            >
              <Avatar player={n(t.from)} size={34} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 truncate text-sm font-semibold">
                  <span className="truncate">{n(t.from)?.name}</span>
                  <ArrowRight size={14} className="shrink-0 text-gold" />
                  <span className="truncate">{n(t.to)?.name}</span>
                </div>
                <div className="tnum text-xs text-white/45">{vnd(t.amount)}</div>
              </div>
              <span className="tnum text-lg font-extrabold text-gold">{t.amount}k</span>
              <Avatar player={n(t.to)} size={34} />
            </motion.div>
          ))}
        </div>
      )}

      <Label>Thống kê</Label>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-white/4">
              <th />
              {players.map((p) => (
                <th key={p.id} className="px-1 py-2">
                  <div className="mx-auto max-w-16 truncate text-[11px] font-semibold text-white/70">{p.name}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([k, l]) => {
              const vals = players.map((p) => stats[p.id][k])
              const max = k === 'worst' ? Math.min(...vals) : Math.max(...vals)
              const isMoney = k === 'best' || k === 'worst'
              return (
                <tr key={k} className="border-t border-line">
                  <td className="py-2 pl-3 text-xs text-white/55">{l}</td>
                  {players.map((p) => (
                    <td
                      key={p.id}
                      className={cx(
                        'tnum text-center font-bold',
                        stats[p.id][k] === 0 ? 'text-white/25' : stats[p.id][k] === max ? (k === 'worst' ? 'text-lose' : 'text-gold') : 'text-cream',
                      )}
                    >
                      {isMoney ? money(stats[p.id][k]) : stats[p.id][k]}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <Button className="mt-5 w-full" variant="ghost" onClick={onShare}>
        <Share2 size={17} /> Chia sẻ kết quả
      </Button>
    </div>
  )
}

export default function SessionPage() {
  const { id } = useParams()
  const nav = useNavigate()
  const loc = useLocation()
  const session = useSession(id)
  const { saveRound, deleteRound, restoreRound, updateSession, deleteSession, restoreSession } = useStore.getState()
  const toast = useToast((s) => s.show)

  const [tab, setTab] = useState('rounds')
  const [editing, setEditing] = useState(null) // {round|null}
  const [menu, setMenu] = useState(false)
  const [editSession, setEditSession] = useState(false)
  const [confirmDel, setConfirmDel] = useState(false)
  const [share, setShare] = useState(false)
  const [invite, setInvite] = useState(false)
  const online = useSync((s) => s.online)
  const pending = useSync((s) => s.pending[id])
  const authed = useSync((s) => s.authed)

  const calc = useMemo(() => (session ? sessionTotals(session) : null), [session])

  if (!session) {
    return (
      <div className="mx-auto grid min-h-dvh max-w-lg place-items-center p-6 text-center">
        <div>
          <p className="text-white/60">Không tìm thấy phiên chơi.</p>
          <Button className="mt-4" onClick={() => nav('/', { replace: true })}>
            Về trang chủ
          </Button>
        </div>
      </div>
    )
  }

  if (session.loading) return <LoadingSession sid={id} onHome={() => nav('/', { replace: true })} />

  const isOwner = !session.owner || session.owner === myUid()
  const { totals, history } = calc
  const { players } = session
  const ranked = [...players].sort((a, b) => totals[b.id] - totals[a.id])
  const leaderId = session.rounds.length && totals[ranked[0].id] > 0 ? ranked[0].id : null
  const winsBy = Object.fromEntries(players.map((p) => [p.id, 0]))
  history.forEach(({ round: r, deltas }) => {
    if (r.kind === 'pot' || r.kind === 'chuong') {
      Object.entries(deltas).forEach(([id, v]) => v > 0 && id in winsBy && winsBy[id]++)
      return
    }
    const w = r.kind === 'u' ? r.uBy : r.order?.[0]
    if (w in winsBy) winsBy[w]++
  })
  const editingNo = editing?.round ? session.rounds.findIndex((r) => r.id === editing.round.id) + 1 : session.rounds.length + 1

  const doShare = () => setShare(true)

  return (
    <div className="mx-auto min-h-dvh max-w-lg px-4 pb-36">
      {/* Top bar */}
      <div className="sticky top-0 z-20 -mx-4 bg-ink/75 px-4 pt-safe pb-2 backdrop-blur-xl">
        <div className="flex items-center gap-2 pt-1">
          <button onClick={() => (loc.key !== 'default' ? nav(-1) : nav('/', { replace: true }))} aria-label="Quay lại" className="press -ml-1 grid size-10 place-items-center rounded-xl">
            <ChevronLeft size={24} />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg leading-tight font-bold">{session.name}</h1>
          </div>
 <span
            title={!online ? 'Offline – sẽ tự đồng bộ khi có mạng' : !authed || pending ? 'Đang đồng bộ…' : 'Đã đồng bộ'}
            className={cx('grid size-8 place-items-center', !online ? 'text-lose' : !authed || pending ? 'text-gold' : 'text-win/80')}
          >
            {!online ? <CloudOff size={18} /> : !authed || pending ? <RefreshCw size={16} className="animate-spin" /> : <Cloud size={18} />}
          </span>
          <button onClick={() => setInvite(true)} aria-label="Mời" className="press grid size-10 place-items-center rounded-xl bg-white/7">
            <UserPlus size={19} />
          </button>
          <button onClick={() => setMenu(true)} aria-label="Tùy chọn" className="press grid size-10 place-items-center rounded-xl bg-white/7">
            <MoreHorizontal size={20} />
          </button>
        </div>
      </div>

      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/50">
        <span className="flex items-center gap-1">
          <CalendarDays size={13} /> {fmtDate(session.date)}
        </span>
        <span>·</span>
        <span className="font-semibold text-gold/80">{GAMES[gameOf(session)].name}</span>
        <span>·</span>
        <span>{session.players.map((p) => p.name).join(', ')}</span>
      </div>

      {/* Scoreboard */}
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        {players.map((p) => {
          const rank = ranked.findIndex((x) => x.id === p.id)
          return (
            <motion.div
              layout
              key={p.id}
              className={cx(
                'relative overflow-hidden rounded-[22px] border p-3.5',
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
              <div className="mt-1.5 text-[11px] text-white/45">
                Hạng {rank + 1} · {gameOf(session) === 'phom' ? `Nhất/ù ${winsBy[p.id]} ván` : `Thắng ${winsBy[p.id]} ván`}
              </div>
            </motion.div>
          )
        })}
      </div>

      <Segmented
        className="mt-5"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'rounds', label: `Ván (${session.rounds.length})`, icon: <Layers size={15} /> },
          { value: 'table', label: 'Bảng', icon: <Table2 size={15} /> },
          { value: 'sum', label: 'Tổng kết', icon: <Wallet size={15} /> },
        ]}
      />

      <div className="mt-3">
        {tab === 'rounds' &&
          (history.length === 0 ? (
            <Empty />
          ) : (
            <div className="space-y-2.5">
              <AnimatePresence initial={false}>
                {[...history].reverse().map((h, i) => (
                  <RoundCard
                    key={h.round.id}
                    no={history.length - i}
                    round={h.round}
                    deltas={h.deltas}
                    session={session}
                    onOpen={() => setEditing({ round: h.round })}
                  />
                ))}
              </AnimatePresence>
            </div>
          ))}
        {tab === 'table' && <TableView session={session} history={history} totals={totals} />}
        {tab === 'sum' && <SummaryView session={session} totals={totals} onShare={doShare} />}
      </div>

      {/* Bottom action */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-ink via-ink/90 to-transparent pt-10">
        <div className="pointer-events-auto mx-auto max-w-lg px-4 pb-safe">
          <Button className="h-15 w-full text-base" onClick={() => setEditing({ round: null })}>
            <Plus size={20} strokeWidth={2.6} /> Ghi ván {session.rounds.length + 1}
          </Button>
        </div>
      </div>

      <RoundSheet
        open={!!editing}
        onClose={() => setEditing(null)}
        session={session}
        round={editing?.round || null}
        roundNo={editingNo}
        onSave={(r) => {
          const isNew = !editing?.round
          saveRound(session.id, r)
          setEditing(null)
          if (tab !== 'rounds' && isNew) setTab('rounds')
          toast(isNew ? `Đã ghi ván ${editingNo}` : `Đã sửa ván ${editingNo}`)
        }}
        onDelete={() => {
          const { round, index } = deleteRound(session.id, editing.round.id)
          setEditing(null)
          haptic(20)
          toast(`Đã xóa ván ${index + 1}`, { label: 'Hoàn tác', run: () => restoreRound(session.id, round, index) })
        }}
      />

      <Sheet open={menu} onClose={() => setMenu(false)} title="Tùy chọn phiên">
        <div className="space-y-2 pb-2">
          {[
            [UserPlus, `Chia sẻ / mời · mã ${session.code || ''}`, () => afterSheets(() => setInvite(true))],
            [Pencil, 'Sửa tên, ngày, người chơi, mức tiền', () => afterSheets(() => setEditSession(true))],
            [Share2, 'Chia sẻ kết quả', () => afterSheets(doShare)],
            [
              Copy,
              'Tạo phiên mới cùng người chơi',
              () => {
                const nid = useStore.getState().createSession({
                  game: gameOf(session),
                  name: session.name,
                  date: todayISO(),
                  players: session.players,
                  rates: session.rates,
                })
                afterSheets(() => {
                  nav(`/s/${nid}`, { replace: true })
                  setTab('rounds')
                  toast('Đã tạo phiên mới')
                })
              },
            ],
            isOwner
              ? [Trash2, 'Xóa phiên này (xóa với mọi người)', () => afterSheets(() => setConfirmDel(true)), true]
              : [LogOut, 'Rời phiên (chỉ xóa trên máy này)', () => afterSheets(() => setConfirmDel(true)), true],
          ].map(([Icon, label, fn, danger]) => (
            <button
              key={label}
              onClick={() => {
                haptic()
                setMenu(false)
                fn()
              }}
              className={cx('press flex w-full items-center gap-3 rounded-2xl bg-white/5 px-4 py-3.5 text-left font-semibold', danger && 'text-lose')}
            >
              <Icon size={19} /> {label}
            </button>
          ))}
        </div>
      </Sheet>

      <SessionForm
        open={editSession}
        session={session}
        onClose={() => setEditSession(false)}
        onSubmit={(data) => {
          updateSession(session.id, {
            ...data,
            players: data.players.map((p) => (p.id ? p : { ...p, id: uid() })),
          })
          setEditSession(false)
          toast('Đã lưu')
        }}
      />

      <InviteSheet open={invite} onClose={() => setInvite(false)} session={session} />
      <ShareSheet open={share} onClose={() => setShare(false)} title={session.name} text={shareText(session, totals)} />

      <Confirm
        open={confirmDel}
        onClose={() => setConfirmDel(false)}
        title={isOwner ? 'Xóa phiên chơi?' : 'Rời phiên chơi?'}
        confirmText={isOwner ? 'Xóa' : 'Rời phiên'}
        message={
          isOwner
            ? `“${session.name}” cùng ${session.rounds.length} ván sẽ bị xóa, kể cả trên máy những người được mời.`
            : `Phiên sẽ biến mất khỏi máy này. Muốn vào lại thì nhập mã ${session.code}.`
        }
        onConfirm={() => {
          afterSheets(() => {
            const { session: s, index, owner } = deleteSession(session.id)
            nav('/', { replace: true })
            toast(owner ? 'Đã xóa phiên' : 'Đã rời phiên', { label: 'Hoàn tác', run: () => restoreSession(s, index, owner) })
          })
        }}
      />
    </div>
  )
}
