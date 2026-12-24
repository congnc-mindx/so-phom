import { useEffect, useState } from 'react'
import { RefreshCw, TriangleAlert } from 'lucide-react'
import { Button } from './ui'
import { useSync } from '../store'
import { inAppBrowser } from '../lib/cloud'

const MSG = {
  'permission-denied': 'Firebase từ chối quyền đọc. Chủ app cần cập nhật Firestore Rules.',
  unavailable: 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.',
}

export default function LoadingSession({ sid, onHome, error: errProp }) {
  const online = useSync((s) => s.online)
  const errStore = useSync((s) => s.errors[sid])
  const error = errProp || errStore
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 8000)
    return () => clearTimeout(t)
  }, [])

  return (
    <div className="mx-auto grid min-h-dvh max-w-lg place-items-center p-6 text-center">
      <div>
        {error ? (
          <TriangleAlert size={30} className="mx-auto text-lose" />
        ) : (
          <RefreshCw size={28} className="mx-auto animate-spin text-gold" />
        )}
        <p className="mt-4 font-semibold">{error ? 'Không tải được phiên' : 'Đang tải phiên…'}</p>
        <p className="mx-auto mt-1 max-w-72 text-sm text-white/55">
          {error
            ? MSG[error] || `Lỗi: ${error}`
            : !online
              ? 'Bạn đang offline, cần có mạng để tải lần đầu.'
              : slow
                ? inAppBrowser
                  ? 'Trình duyệt trong Zalo/Messenger đôi khi chặn. Bấm ⋯ ở góc trên → “Mở bằng trình duyệt” (Safari/Chrome).'
                  : 'Mạng chậm hoặc link sai. Thử tải lại trang.'
                : 'Chờ chút nhé'}
        </p>
        <div className="mt-6 flex justify-center gap-2">
          {(slow || error) && (
            <Button variant="ghost" onClick={() => location.reload()}>
              Tải lại
            </Button>
          )}
          <Button variant="ghost" onClick={onHome}>
            Về trang chủ
          </Button>
        </div>
      </div>
    </div>
  )
}
