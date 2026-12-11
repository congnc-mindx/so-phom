import { AnimatePresence, motion } from 'motion/react'
import { useToast } from '../store'

export default function Toast() {
  const { toast, hide } = useToast()
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center px-4 pt-safe">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ y: -40, opacity: 0, scale: 0.95 }}
            animate={{ y: 8, opacity: 1, scale: 1 }}
            exit={{ y: -40, opacity: 0 }}
            transition={{ type: 'spring', damping: 26, stiffness: 380 }}
            className="pointer-events-auto flex max-w-sm items-center gap-3 rounded-2xl border border-line bg-[#173a2c]/95 py-2.5 pr-2 pl-4 text-sm font-medium shadow-2xl backdrop-blur"
          >
            <span className="py-1">{toast.message}</span>
            {toast.action && (
              <button
                className="press rounded-xl bg-gold px-3 py-1.5 font-bold text-ink"
                onClick={() => {
                  toast.action.run()
                  hide()
                }}
              >
                {toast.action.label}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
