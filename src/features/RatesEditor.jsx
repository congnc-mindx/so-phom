import { DEFAULT_RATES } from '../lib/scoring'
import { Plus, Trash2 } from 'lucide-react'
import { Label, Stepper } from '../components/ui'
import { uid } from '../lib/utils'

function Row({ label, hint, children }) {
  return (
    <div className="flex items-center gap-3 border-b border-line py-2.5 last:border-0">
      <div className="min-w-0 flex-1">
        <div className="font-semibold">{label}</div>
        {hint && <div className="text-xs text-white/45">{hint}</div>}
      </div>
      {children}
    </div>
  )
}

function GameRates({ rates, set, game }) {
  const r = { ...DEFAULT_RATES[game], ...(rates[game] || {}) }
  const setG = (patch) => set({ [game]: { ...r, ...patch } })
  if (game === 'bacay')
    return (
      <>
        <Label>Ba cây</Label>
        <div className="card px-4">
          <Row label="Tiền cược mặc định" hint="Mỗi người cược với chương / tiền gà">
            <Stepper value={r.bet} onChange={(v) => setG({ bet: v })} />
          </Row>
          <Row label="Hệ số bài đặc biệt" hint="Sáp, ba tiên… nhân tiền cược">
            <Stepper value={r.special} step={1} min={1} suffix="×" onChange={(v) => setG({ special: v })} />
          </Row>
          <Row label="Bước tăng/giảm cược">
            <Stepper value={r.step} step={1} min={1} onChange={(v) => setG({ step: v })} />
          </Row>
        </div>
      </>
    )
  return (
    <>
      <Label>Liêng</Label>
      <div className="card px-4">
        <Row label="Tiền gà mặc định" hint="Mỗi người bỏ vào đầu ván">
          <Stepper value={r.ante} onChange={(v) => setG({ ante: v })} />
        </Row>
        <Row label="Bước tố" hint="Mỗi lần bấm + / −">
          <Stepper value={r.step} step={1} min={1} onChange={(v) => setG({ step: v })} />
        </Row>
      </div>
    </>
  )
}

export default function RatesEditor({ rates, onChange, playerCount = 4, game }) {
  const set0 = (patch) => onChange({ ...rates, ...patch })
  if (game === 'bacay' || game === 'lieng') return <GameRates rates={rates} set={set0} game={game} />
  if (!game)
    return (
      <div>
        <RatesEditor rates={rates} onChange={onChange} playerCount={playerCount} game="phom" />
        <GameRates rates={rates} set={set0} game="bacay" />
        <GameRates rates={rates} set={set0} game="lieng" />
      </div>
    )

  const set = (patch) => onChange({ ...rates, ...patch })
  const setChot = (i, v) => set({ chot: rates.chot.map((x, j) => (j === i ? v : x)) })
  const setU = (id, patch) => set({ uTypes: rates.uTypes.map((t) => (t.id === id ? { ...t, ...patch } : t)) })
  const others = Math.max(1, playerCount - 1)

  return (
    <div>
      <Label>Phỏm · xếp hạng (trả cho người nhất)</Label>
      <div className="card px-4">
        <Row label="Về nhì">
          <Stepper value={rates.nhi} onChange={(v) => set({ nhi: v })} />
        </Row>
        <Row label="Về ba">
          <Stepper value={rates.ba} onChange={(v) => set({ ba: v })} />
        </Row>
        <Row label="Về bét">
          <Stepper value={rates.bet} onChange={(v) => set({ bet: v })} />
        </Row>
        <Row label="Móm" hint="Không có phỏm nào">
          <Stepper value={rates.mom} onChange={(v) => set({ mom: v })} />
        </Row>
      </div>

      <Label>Ăn chốt (người bị ăn trả)</Label>
      <div className="card px-4">
        {['Chốt đầu', 'Chốt 2', 'Chốt 3'].map((l, i) => (
          <Row key={l} label={l}>
            <Stepper value={rates.chot[i]} onChange={(v) => setChot(i, v)} />
          </Row>
        ))}
      </div>

      <Label
        right={
          <button
            className="press flex items-center gap-1 rounded-full bg-white/8 px-3 py-1 text-xs font-semibold"
            onClick={() => set({ uTypes: [...rates.uTypes, { id: uid(), name: 'Ù kiểu mới', amount: 20, desc: '' }] })}
          >
            <Plus size={14} /> Thêm kiểu ù
          </button>
        }
      >
        Các kiểu ù (mỗi người trả)
      </Label>
      <div className="card px-4">
        {rates.uTypes.map((t, i) => (
          <div key={t.id} className="border-b border-line py-2.5 last:border-0">
            <div className="flex items-center gap-2">
              <input
                value={t.name}
                onChange={(e) => setU(t.id, { name: e.target.value })}
                className="min-w-0 flex-1 bg-transparent font-semibold outline-none"
              />
              <Stepper value={t.amount} onChange={(v) => setU(t.id, { amount: v })} />
              {i > 0 && (
                <button
                  className="press grid size-9 place-items-center rounded-xl text-lose/80"
                  onClick={() => set({ uTypes: rates.uTypes.filter((x) => x.id !== t.id) })}
                  aria-label="Xóa"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
            {t.desc && <div className="mt-0.5 text-xs text-white/55">{t.desc}</div>}
            <div className="mt-0.5 text-xs text-white/35">
              Mỗi người trả {t.amount}k · Nếu đền: 1 người trả {t.amount * others}k
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-white/40">
        Ù đền: người bị ăn đủ 3 cây (hoặc theo luật nhóm) trả thay cả làng. Tiền ăn chốt tính riêng, cộng thêm.
      </p>
    </div>
  )
}
