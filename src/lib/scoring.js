// Đơn vị tiền: nghìn đồng (k)

export const DEFAULT_RATES = {
  nhi: 5,
  ba: 10,
  bet: 15,
  mom: 20,
  lastIsBet: true, // bàn < 4 người & không ai móm: người về cuối tính là Bét
  chot: [5, 10, 15],
  uTypes: [
    { id: 'thuong', name: 'Ù thường', amount: 20, desc: '9 lá trên tay xếp đủ 3 phỏm, không còn rác' },
    { id: 'khan', name: 'Ù khan', amount: 40, desc: 'Bài chia ra không có đôi, cạ nào, hạ luôn' },
    { id: 'tron', name: 'Ù tròn (10 lá)', amount: 40, desc: 'Ù khi trên tay có 10 lá, tất cả đều vào phỏm' },
    { id: 'xuong', name: 'Ù xuông', amount: 40, desc: 'Ù mà không ăn cây nào của ai, tự bốc đủ 3 phỏm (luật nhiều nhóm)' },
  ],
}

/** Bổ sung các kiểu ù mặc định còn thiếu (giữ nguyên giá người dùng đã đặt) */
export function withBuiltinUTypes(rates) {
  const r = normalizeRates(rates)
  const have = new Set(r.uTypes.map((t) => t.id))
  const uTypes = r.uTypes.map((t) => {
    const b = DEFAULT_RATES.uTypes.find((x) => x.id === t.id)
    return b && !t.desc ? { ...t, desc: b.desc } : t
  })
  DEFAULT_RATES.uTypes.forEach((b) => !have.has(b.id) && uTypes.push(structuredClone(b)))
  return { ...r, uTypes }
}

export const POS_LABEL = { nhat: 'Nhất', nhi: 'Nhì', ba: 'Ba', bet: 'Bét', mom: 'Móm' }

export function normalizeRates(r) {
  const base = structuredClone(DEFAULT_RATES)
  if (!r) return base
  return {
    ...base,
    ...r,
    chot: Array.isArray(r.chot) && r.chot.length === 3 ? r.chot : base.chot,
    uTypes: Array.isArray(r.uTypes) && r.uTypes.length ? r.uTypes : base.uTypes,
  }
}

/** j: vị trí trong nhóm người không nhất, không móm (0 = nhì) */
export function positionKey(j, rankedOthers, momCount, rates, complete = true) {
  const keys = ['nhi', 'ba', 'bet']
  if (complete && rates.lastIsBet && momCount === 0 && j === rankedOthers - 1) return 'bet'
  return keys[Math.min(j, 2)]
}

export function getUType(rates, round) {
  return (
    rates.uTypes.find((t) => t.id === round.uType) || {
      id: round.uType,
      name: round.uName || 'Ù',
      amount: round.uAmount ?? rates.uTypes[0]?.amount ?? 20,
    }
  )
}

export function emptyRound() {
  return {
    kind: 'normal',
    order: [],
    mom: [],
    uBy: null,
    uType: 'thuong',
    den: false,
    denBy: null,
    chots: [],
    extras: [],
    note: '',
  }
}

export function computeRound(round, players, rates) {
  const ids = players.map((p) => p.id)
  const deltas = Object.fromEntries(ids.map((i) => [i, 0]))
  const lines = []
  const pay = (from, to, amount, label) => {
    amount = Number(amount) || 0
    if (!amount || !from || !to || from === to) return
    if (!(from in deltas) || !(to in deltas)) return
    deltas[from] -= amount
    deltas[to] += amount
    lines.push({ from, to, amount, label })
  }

  if (round.kind === 'u') {
    if (round.uBy) {
      const t = getUType(rates, round)
      const others = ids.filter((i) => i !== round.uBy)
      if (round.den && round.denBy && others.includes(round.denBy)) {
        pay(round.denBy, round.uBy, t.amount * others.length, `Đền ${t.name.toLowerCase()}`)
      } else {
        others.forEach((o) => pay(o, round.uBy, t.amount, t.name))
      }
    }
  } else {
    const order = round.order || []
    const mom = round.mom || []
    const winner = order[0]
    if (winner) {
      const rest = order.slice(1)
      rest.forEach((id, j) => {
        const k = positionKey(j, rest.length, mom.length, rates)
        pay(id, winner, rates[k], `Về ${POS_LABEL[k].toLowerCase()}`)
      })
      mom.forEach((id) => pay(id, winner, rates.mom, 'Móm'))
    }
  }

  ;(round.chots || []).forEach((c) => pay(c.victim, c.eater, rates.chot[c.level - 1] ?? 0, `Ăn chốt ${c.level}`))
  ;(round.extras || []).forEach((e) => pay(e.from, e.to, e.amount, e.note?.trim() || 'Khoản khác'))

  return { deltas, lines }
}

export function validateRound(round, players) {
  const ids = players.map((p) => p.id)
  if (round.kind === 'u') {
    if (!round.uBy) return 'Chọn người ù'
    if (round.den && !round.denBy) return 'Chọn người phải đền'
  } else {
    if (!round.order?.length) return 'Chạm vào người về nhất'
    const done = ids.every((i) => round.order.includes(i) || round.mom.includes(i))
    if (!done) return 'Xếp hạng nốt những người còn lại'
  }
  for (const c of round.chots || []) if (c.eater === c.victim) return 'Người ăn chốt trùng người bị ăn'
  for (const e of round.extras || []) {
    if (e.from === e.to) return 'Khoản khác: người trả trùng người nhận'
    if (!(Number(e.amount) > 0)) return 'Khoản khác: nhập số tiền'
  }
  return null
}

export function roundWinner(round) {
  return round.kind === 'u' ? round.uBy : round.order?.[0]
}

export function sessionTotals(session) {
  const totals = Object.fromEntries(session.players.map((p) => [p.id, 0]))
  const history = []
  for (const r of session.rounds) {
    const { deltas } = computeRound(r, session.players, session.rates)
    for (const id in deltas) totals[id] += deltas[id]
    history.push({ round: r, deltas, cumulative: { ...totals } })
  }
  return { totals, history }
}

export function sessionStats(session) {
  const st = Object.fromEntries(
    session.players.map((p) => [p.id, { nhat: 0, u: 0, den: 0, mom: 0, bet: 0, chotAn: 0, chotBi: 0 }]),
  )
  for (const r of session.rounds) {
    if (r.kind === 'u') {
      if (st[r.uBy]) st[r.uBy].u++
      if (r.den && st[r.denBy]) st[r.denBy].den++
    } else {
      if (st[r.order?.[0]]) st[r.order[0]].nhat++
      ;(r.mom || []).forEach((id) => st[id] && st[id].mom++)
      const rest = (r.order || []).slice(1)
      rest.forEach((id, j) => {
        if (positionKey(j, rest.length, (r.mom || []).length, session.rates) === 'bet' && st[id]) st[id].bet++
      })
    }
    ;(r.chots || []).forEach((c) => {
      if (st[c.eater]) st[c.eater].chotAn++
      if (st[c.victim]) st[c.victim].chotBi++
    })
  }
  return st
}

/** Tối giản số lần chuyển tiền */
export function settle(totals) {
  const cred = []
  const debt = []
  for (const [id, v] of Object.entries(totals)) {
    if (v > 0) cred.push({ id, v })
    else if (v < 0) debt.push({ id, v: -v })
  }
  cred.sort((a, b) => b.v - a.v)
  debt.sort((a, b) => b.v - a.v)
  const out = []
  let i = 0
  let j = 0
  while (i < debt.length && j < cred.length) {
    const amt = Math.min(debt[i].v, cred[j].v)
    out.push({ from: debt[i].id, to: cred[j].id, amount: amt })
    debt[i].v -= amt
    cred[j].v -= amt
    if (!debt[i].v) i++
    if (!cred[j].v) j++
  }
  return out
}

export function roundHeadline(round, players, rates) {
  const n = (id) => players.find((p) => p.id === id)?.name ?? '?'
  if (round.kind === 'u') {
    if (!round.uBy) return 'Ù'
    const t = getUType(rates, round)
    return `${n(round.uBy)} ${t.name.toLowerCase()}${round.den && round.denBy ? ` · ${n(round.denBy)} đền` : ''}`
  }
  if (!round.order?.[0]) return 'Chưa xếp hạng'
  return `${n(round.order[0])} về nhất`
}
