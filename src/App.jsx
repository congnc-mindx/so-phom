import { HashRouter, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import Home from './pages/Home'
import SessionPage from './pages/Session'
import Toast from './components/Toast'

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <HashRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/s/:id" element={<SessionPage />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </HashRouter>
      <Toast />
    </MotionConfig>
  )
}
