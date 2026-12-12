import { useEffect } from 'react'
import { HashRouter, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import Home from './pages/Home'
import SessionPage from './pages/Session'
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

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <HashRouter>
        <Sync />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/s/:id" element={<SessionPage />} />
          <Route path="/j/:sid" element={<Join />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </HashRouter>
      <Toast />
    </MotionConfig>
  )
}
