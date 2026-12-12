import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Check, Copy, Share2 } from 'lucide-react'
import { Sheet } from '../components/ui'
import { inviteLink } from '../lib/cloud'
import { cx, haptic } from '../lib/utils'

export default function InviteSheet({ open, onClose, session }) {
  const [qr, setQr] = useState('')
  const [copied, setCopied] = useState('')
  const link = inviteLink(session.id)

  useEffect(() => {
    if (!open) return
    QRCode.toDataURL(link, { margin: 1, width: 480, color: { dark: '#07130f', light: '#f7f1e3' } }).then(setQr)
  }, [open, link])

  const copy = async (what, value) => {
    haptic()
    try {
      await navigator.clipboard.writeText(value)
      setCopied(what)
      setTimeout(() => setCopied(''), 1600)
    } catch {
      /* noop */
    }
  }

  const share = async () => {
    haptic()
    const text = `Vào xem/ghi điểm phỏm “${session.name}” cùng mình nhé! Mã phiên: ${session.code}`
    try {
      if (navigator.share) await navigator.share({ title: session.name, text, url: link })
      else copy('link', `${text}\n${link}`)
    } catch {
      /* hủy */
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title="Mời người chơi" subtitle="Ai có mã/link đều xem và ghi ván được, cập nhật ngay lập tức">
      <div className="flex flex-col items-center">
        <div className="rounded-3xl bg-cream p-3 shadow-[0_10px_40px_-10px_rgba(244,194,91,.4)]">
          {qr ? <img src={qr} alt="QR mời" className="size-52 rounded-xl" /> : <div className="size-52" />}
        </div>
        <p className="mt-2 text-xs text-white/45">Quét bằng camera điện thoại</p>

        <button onClick={() => copy('code', session.code)} className="press mt-4 text-center">
          <div className="text-[11px] font-bold tracking-[.14em] text-white/45 uppercase">Mã phiên</div>
          <div className="tnum mt-1 flex items-center gap-2 text-4xl font-extrabold tracking-[.25em] text-gold">
            {session.code || '······'}
            {copied === 'code' ? <Check size={20} className="text-win" /> : <Copy size={18} className="text-white/40" />}
          </div>
        </button>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2.5 pb-2">
        <button
          onClick={() => copy('link', link)}
          className={cx(
            'press flex h-14 items-center justify-center gap-2 rounded-2xl font-bold transition-colors',
            copied === 'link' ? 'bg-win text-ink' : 'bg-white/8',
          )}
        >
          {copied === 'link' ? <Check size={18} /> : <Copy size={18} />} {copied === 'link' ? 'Đã chép link' : 'Chép link'}
        </button>
        <button
          onClick={share}
          className="press flex h-14 items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-gold-2 to-gold font-bold text-ink"
        >
          <Share2 size={18} /> Gửi lời mời
        </button>
      </div>
    </Sheet>
  )
}
