import { Component, useEffect } from 'react'
import { HashRouter, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import Home from './pages/Home'
import SessionPage from './pages/Session'
import Live from './pages/Live'
import Toast from './components/Toast'
import { useStore } from './store'
import { useCloudSync } from './lib/useCloudSync'

function Join() {
  const { sid } = useParams()
  const nav = useNavigate()
  useEffect(() => {
    useStore.getState().joinSession(sid)
    nav(`/s/${sid}`, { replace: true })
  }, [sid, nav])
  return null
}

function Sync() {
  useCloudSync()
  return null
}

class ErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) {
    return { error }
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="mx-auto grid min-h-dvh max-w-lg place-items-center p-6 text-center">
        <div>
          <div className="text-4xl">😵</div>
          <p className="mt-3 font-bold">Có lỗi xảy ra</p>
          <p className="mt-1 text-xs break-all text-white/40">{String(this.state.error?.message || this.state.error)}</p>
          <button
            className="mt-5 rounded-2xl bg-gold px-5 py-3 font-bold text-ink"
            onClick={() => {
              location.hash = '#/'
              location.reload()
            }}
          >
            Về trang chủ
          </button>
        </div>
      </div>
    )
  }
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
      <HashRouter>
        <Sync />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/s/:id" element={<SessionPage />} />
          <Route path="/j/:sid" element={<Join />} />
          <Route path="/xem/:sid" element={<Live />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </HashRouter>
      </ErrorBoundary>
      <Toast />
    </MotionConfig>
  )
}
