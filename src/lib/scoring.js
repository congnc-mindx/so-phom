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
  bacay: { bet: 10, special: 2, step: 5 },
  lieng: { ante: 5, step: 5 },
}

export const GAMES = {
  phom: { name: 'Phỏm', short: 'Phỏm', min: 4, max: 4 },
  bacay: { name: 'Ba cây', short: 'Ba cây', min: 2, max: 10 },
  lieng: { name: 'Liêng', short: 'Liêng', min: 2, max: 10 },
}
export const gameOf = (s) => (GAMES[s?.game] ? s.game : 'phom')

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
    bacay: { ...base.bacay, ...(r.bacay || {}) },
    lieng: { ...base.lieng, ...(r.lieng || {}) },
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

  if (round.kind === 'pot') {
    const stakes = round.stakes || {}
    const winners = (round.winners || []).filter((w) => w in deltas)
    if (winners.length) {
      for (const id of ids) {
        if (winners.includes(id)) continue
        const st = Number(stakes[id]) || 0
        if (!st) continue
        const share = st / winners.length
        winners.forEach((w) => pay(id, w, share, 'Thua gà'))
      }
      // phần góp của người thắng khác (khi chia gà nhiều người)
      if (winners.length > 1) {
        winners.forEach((a) => {
          const st = Number(stakes[a]) || 0
          if (!st) return
          winners.forEach((b) => b !== a && pay(a, b, st / winners.length, 'Chia gà'))
        })
      }
    }
  } else if (round.kind === 'chuong') {
    const d = round.dealer
    const sp = rates.bacay?.special || 2
    if (d && d in deltas) {
      for (const [id, b] of Object.entries(round.bets || {})) {
        if (id === d || !b || b.skip || !b.result || b.result === 'draw') continue
        const amt = (Number(b.amount) || 0) * (b.x2 ? sp : 1)
        if (b.result === 'win') pay(d, id, amt, `Thắng chương${b.x2 ? ` ×${sp}` : ''}`)
        else pay(id, d, amt, `Thua chương${b.x2 ? ` ×${sp}` : ''}`)
      }
    }
  } else if (round.kind === 'u') {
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
  if (round.kind === 'pot') {
    if (!Object.values(round.stakes || {}).some((v) => Number(v) > 0)) return 'Nhập tiền gà'
    if (!round.winners?.length) return 'Chạm chọn người thắng'
  } else if (round.kind === 'chuong') {
    if (!round.dealer) return 'Chọn người làm chương'
    const others = ids.filter((i) => i !== round.dealer && !round.bets?.[i]?.skip)
    if (!others.length) return 'Cần ít nhất 1 người đánh với chương'
    if (others.some((i) => !round.bets?.[i]?.result)) return 'Chọn thắng/hòa/thua cho từng người'
  } else if (round.kind === 'u') {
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
  if (round.kind === 'pot') return round.winners?.[0]
  if (round.kind === 'chuong') return null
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

export function genericStats(session) {
  const st = Object.fromEntries(session.players.map((p) => [p.id, { win: 0, lose: 0, best: 0, worst: 0, chuong: 0 }]))
  for (const r of session.rounds) {
    const { deltas } = computeRound(r, session.players, session.rates)
    for (const [id, v] of Object.entries(deltas)) {
      if (!st[id]) continue
      if (v > 0) st[id].win++
      if (v < 0) st[id].lose++
      st[id].best = Math.max(st[id].best, v)
      st[id].worst = Math.min(st[id].worst, v)
    }
    if (r.kind === 'chuong' && st[r.dealer]) st[r.dealer].chuong++
  }
  return st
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
  for (const [id, raw] of Object.entries(totals)) {
    const v = Math.round(raw * 10) / 10
    if (v > 0) cred.push({ id, v })
    else if (v < 0) debt.push({ id, v: -v })
  }
  cred.sort((a, b) => b.v - a.v)
  debt.sort((a, b) => b.v - a.v)
  const out = []
  let i = 0
  let j = 0
  while (i < debt.length && j < cred.length) {
    const amt = Math.round(Math.min(debt[i].v, cred[j].v) * 10) / 10
    if (amt > 0) out.push({ from: debt[i].id, to: cred[j].id, amount: amt })
    debt[i].v = Math.round((debt[i].v - amt) * 10) / 10
    cred[j].v = Math.round((cred[j].v - amt) * 10) / 10
    if (debt[i].v <= 0) i++
    if (cred[j].v <= 0) j++
  }
  return out
}

export function roundHeadline(round, players, rates) {
  const n = (id) => players.find((p) => p.id === id)?.name ?? '?'
  if (round.kind === 'pot') {
    const pot = Object.values(round.stakes || {}).reduce((a, v) => a + (Number(v) || 0), 0)
    const w = (round.winners || []).map(n).join(', ')
    return `${w || '?'} ăn gà ${pot}k`
  }
  if (round.kind === 'chuong') {
    const bets = Object.entries(round.bets || {}).filter(([id, b]) => id !== round.dealer && !b?.skip)
    const win = bets.filter(([, b]) => b.result === 'win').length
    const lose = bets.filter(([, b]) => b.result === 'lose').length
    return `${n(round.dealer)} làm chương · ăn ${lose}, đền ${win}`
  }
  if (round.kind === 'u') {
    if (!round.uBy) return 'Ù'
    const t = getUType(rates, round)
    return `${n(round.uBy)} ${t.name.toLowerCase()}${round.den && round.denBy ? ` · ${n(round.denBy)} đền` : ''}`
  }
  if (!round.order?.[0]) return 'Chưa xếp hạng'
  return `${n(round.order[0])} về nhất`
}
