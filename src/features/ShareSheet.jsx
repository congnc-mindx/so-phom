import { Check, Copy, MessageCircle, Send, Share2 } from 'lucide-react'
import { useState } from 'react'
import { Sheet } from '../components/ui'
import { useToast } from '../store'
import { cx, haptic } from '../lib/utils'

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0'
    document.body.appendChild(ta)
    ta.select()
    ta.setSelectionRange(0, text.length)
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  }
}

export default function ShareSheet({ open, onClose, title, text }) {
  const toast = useToast((s) => s.show)
  const [copied, setCopied] = useState(false)
  const canShare = typeof navigator !== 'undefined' && !!navigator.share

  const doCopy = async () => {
    haptic()
    if (await copyText(text)) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
      return true
    }
    toast('Không sao chép được, hãy bôi đen đoạn chữ để copy')
    return false
  }

  const nativeShare = async () => {
    haptic()
    try {
      await navigator.share({ title, text })
    } catch (e) {
      if (e?.name !== 'AbortError') doCopy()
    }
  }

  // Zalo/Messenger không nhận nội dung chữ qua đường link → sao chép rồi mở app, chỉ việc dán
  const copyAndOpen = async (url, name) => {
    if (await doCopy()) {
      toast(`Đã sao chép, mở ${name} rồi dán vào cuộc trò chuyện`)
      setTimeout(() => (window.location.href = url), 600)
    }
  }

  const apps = [
    { name: 'Zalo', color: '#0068FF', label: 'Za', run: () => copyAndOpen('https://zalo.me/', 'Zalo') },
    { name: 'Messenger', color: '#A033FF', label: <MessageCircle size={22} />, run: () => copyAndOpen('fb-messenger://', 'Messenger') },
    {
      name: 'Telegram',
      color: '#229ED9',
      label: <Send size={20} />,
      run: () => window.open(`https://t.me/share/url?url=${encodeURIComponent(' ')}&text=${encodeURIComponent(text)}`, '_blank'),
    },
    { name: 'Tin nhắn', color: '#34C759', label: <MessageCircle size={22} />, run: () => (window.location.href = `sms:?&body=${encodeURIComponent(text)}`) },
  ]

  return (
    <Sheet open={open} onClose={onClose} title="Chia sẻ kết quả" subtitle={title}>
      <pre className="card max-h-[34dvh] overflow-auto p-4 font-sans text-sm leading-relaxed whitespace-pre-wrap select-text">{text}</pre>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <button
          onClick={doCopy}
          className={cx(
            'press flex h-14 items-center justify-center gap-2 rounded-2xl text-[15px] font-bold transition-colors',
            copied ? 'bg-win text-ink' : 'bg-white/8',
          )}
        >
          {copied ? <Check size={19} /> : <Copy size={18} />} {copied ? 'Đã sao chép' : 'Sao chép'}
        </button>
        <button
          onClick={canShare ? nativeShare : doCopy}
          className="press flex h-14 items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-gold-2 to-gold text-[15px] font-bold text-ink"
        >
          <Share2 size={18} /> Gửi qua app…
        </button>
      </div>

      <div className="mt-4 grid grid-cols-4 gap-2 pb-2">
        {apps.map((a) => (
          <button key={a.name} onClick={() => { haptic(); a.run() }} className="press flex flex-col items-center gap-1.5">
            <span className="grid size-13 place-items-center rounded-2xl text-base font-extrabold text-white" style={{ background: a.color }}>
              {a.label}
            </span>
            <span className="text-xs text-white/65">{a.name}</span>
          </button>
        ))}
      </div>
      <p className="pb-2 text-center text-[11px] text-white/35">
        “Gửi qua app…” mở danh sách ứng dụng của điện thoại (Zalo, Messenger, Telegram…)
      </p>
    </Sheet>
  )
}
