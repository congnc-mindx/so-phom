// Đồng bộ Firebase: đăng nhập ẩn danh + Firestore (có cache offline)
import { initializeApp } from 'firebase/app'
import { getAuth, onAuthStateChanged, signInAnonymously } from 'firebase/auth'
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  initializeFirestore,
  memoryLocalCache,
  onSnapshot,
  persistentLocalCache,
  persistentMultipleTabManager,
  setDoc,
  writeBatch,
} from 'firebase/firestore'

const firebaseConfig = {
  apiKey: 'AIzaSyAO0oSNPLO5Pc8tcg_DuvlZAmN7ww5azWU',
  authDomain: 'so-phom.firebaseapp.com',
  projectId: 'so-phom',
  storageBucket: 'so-phom.firebasestorage.app',
  messagingSenderId: '1093340377510',
  appId: '1:1093340377510:web:807ae75ba8f5262521df67',
}

const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)

// Trình duyệt trong app (Zalo, Messenger, Facebook…) hay lỗi IndexedDB → dùng cache bộ nhớ
export const inAppBrowser = /Zalo|FBAN|FBAV|FB_IAB|Messenger|Instagram|Line\/|TikTok|musical_ly/i.test(navigator.userAgent)

let db
try {
  db = initializeFirestore(app, {
    ignoreUndefinedProperties: true,
    localCache: inAppBrowser
      ? memoryLocalCache()
      : persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  })
} catch {
  db = initializeFirestore(app, { ignoreUndefinedProperties: true, localCache: memoryLocalCache() })
}

let resolveAuth
const authReady = new Promise((r) => (resolveAuth = r))
onAuthStateChanged(auth, (u) => {
  if (u) resolveAuth(u)
  else signInAnonymously(auth).catch(() => setTimeout(() => signInAnonymously(auth).catch(() => {}), 5000))
})
window.addEventListener('online', () => !auth.currentUser && signInAnonymously(auth).catch(() => {}))

export const whenAuthed = () => authReady
export const myUid = () => auth.currentUser?.uid

const sessionRef = (sid) => doc(db, 'sessions', sid)
const roundsCol = (sid) => collection(db, 'sessions', sid, 'rounds')
const clean = (o) => JSON.parse(JSON.stringify(o))

export function sessionMeta(s) {
  return clean({
    game: s.game || 'phom',
    name: s.name,
    date: s.date,
    players: s.players,
    rates: s.rates,
    owner: s.owner,
    code: s.code,
    createdAt: s.createdAt,
    updatedAt: Date.now(),
  })
}

const log = (e) => console.warn('[cloud]', e?.code || e)

export async function pushMeta(s) {
  await whenAuthed()
  setDoc(sessionRef(s.id), sessionMeta(s), { merge: true }).catch(log)
}

export async function pushRound(sid, r) {
  await whenAuthed()
  setDoc(doc(roundsCol(sid), r.id), clean(r)).catch(log)
}

export async function removeRound(sid, rid) {
  await whenAuthed()
  deleteDoc(doc(roundsCol(sid), rid)).catch(log)
}

/** Đưa cả phiên (kèm các ván) lên mây */
const deleting = new Map()

export async function uploadSession(s) {
  await whenAuthed()
  await deleting.get(s.id)
  const batch = writeBatch(db)
  batch.set(sessionRef(s.id), sessionMeta(s), { merge: true })
  s.rounds.slice(0, 450).forEach((r) => batch.set(doc(roundsCol(s.id), r.id), clean(r)))
  batch.commit().catch(log)
  // mã mời: ghi riêng (đã tồn tại thì luật không cho ghi đè → bỏ qua lỗi)
  if (s.code) setDoc(doc(db, 'codes', s.code), { sid: s.id, createdAt: Date.now() }).catch(() => {})
}

export function deleteSessionCloud(sid) {
  const p = doDelete(sid).finally(() => deleting.delete(sid))
  deleting.set(sid, p)
  return p
}

async function doDelete(sid) {
  await whenAuthed()
  try {
    const snap = await getDocs(roundsCol(sid))
    const batch = writeBatch(db)
    snap.forEach((d) => batch.delete(d.ref))
    batch.delete(sessionRef(sid))
    await batch.commit()
  } catch (e) {
    log(e)
  }
}

export async function lookupCode(code) {
  const snap = await getDoc(doc(db, 'codes', code.toUpperCase()))
  return snap.exists() ? snap.data().sid : null
}

/** Theo dõi 1 phiên (đọc công khai, không cần chờ đăng nhập).
 *  onMeta(data|null, {fromCache, pending}), onRounds(rounds, {pending}), onError(err) */
export function watchSession(sid, onMeta, onRounds, onError = log) {
  let unsubs = []
  let stopped = false
  let retried = false
  const stopAll = () => {
    unsubs.forEach((u) => u())
    unsubs = []
  }
  const fail = (e) => {
    log(e)
    // luật cũ yêu cầu đăng nhập → đợi đăng nhập ẩn danh rồi thử lại 1 lần
    if (e?.code === 'permission-denied' && !retried) {
      retried = true
      stopAll()
      whenAuthed().then(() => !stopped && start())
      return
    }
    onError(e)
  }
  const start = () => {
    unsubs.push(
      onSnapshot(
        sessionRef(sid),
        { includeMetadataChanges: true },
        (snap) =>
          onMeta(snap.exists() ? snap.data() : null, {
            fromCache: snap.metadata.fromCache,
            pending: snap.metadata.hasPendingWrites,
          }),
        fail,
      ),
      onSnapshot(
        roundsCol(sid),
        { includeMetadataChanges: true },
        (qs) => {
          const rounds = qs.docs.map((d) => d.data()).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))
          onRounds(rounds, { pending: qs.metadata.hasPendingWrites, fromCache: qs.metadata.fromCache })
        },
        fail,
      ),
    )
  }
  start()
  return () => {
    stopped = true
    stopAll()
  }
}

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const newCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => ALPHABET[b % ALPHABET.length]).join('')

export const inviteLink = (sid) => `${location.origin}${location.pathname}#/j/${sid}`
export const viewLink = (sid) => `${location.origin}${location.pathname}#/xem/${sid}`
