import { useRef } from 'react'
import { AnimatePresence, motion, useDragControls } from 'motion/react'
import { Minus, Plus, X } from 'lucide-react'
import { useBackClose } from '../lib/backstack'
import { PALETTE, cx, haptic, initials } from '../lib/utils'

export function Avatar({ player, size = 36, className, ring }) {
  const c = PALETTE[(player?.color ?? 0) % PALETTE.length]
  return (
    <div
      className={cx('grid shrink-0 place-items-center rounded-full font-extrabold', className)}
      style={{
        width: size,
        height: size,
        background: c.bg,
        color: c.fg,
        fontSize: Math.round(size * 0.4),
        boxShadow: ring ? `0 0 0 2px var(--color-ink), 0 0 0 4px ${c.bg}` : undefined,
      }}
    >
      {initials(player?.name)}
    </div>
  )
}

export function Sheet({ open, onClose, title, subtitle, children, footer, tall }) {
  useBackClose(open, onClose)
  const controls = useDragControls()
  const scrollRef = useRef(null)
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-40">
          <motion.div
            className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            className={cx(
              'absolute inset-x-0 bottom-0 mx-auto flex max-w-lg flex-col rounded-t-[28px] border-t border-line bg-[#0c1d17] shadow-[0_-20px_60px_rgba(0,0,0,.5)]',
              tall ? 'h-[94dvh]' : 'max-h-[92dvh]',
            )}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 34, stiffness: 380, mass: 0.8 }}
            drag="y"
            dragControls={controls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 110 || info.velocity.y > 650) onClose()
            }}
          >
            <div
              className="shrink-0 cursor-grab touch-none px-5 pt-2.5 pb-3"
              onPointerDown={(e) => controls.start(e)}
            >
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-white/20" />
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  {title && <h2 className="truncate text-xl font-bold tracking-tight">{title}</h2>}
                  {subtitle && <p className="mt-0.5 text-sm text-white/50">{subtitle}</p>}
                </div>
                <button
                  onClick={onClose}
                  aria-label="Đóng"
                  className="press -mr-1 grid size-9 place-items-center rounded-full bg-white/8 text-white/70"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4">
              {children}
            </div>
            {footer && <div className="pb-safe shrink-0 border-t border-line bg-[#0a1813] px-5 pt-3">{footer}</div>}
            {!footer && <div className="pb-safe" />}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

export function Button({ children, variant = 'primary', className, ...rest }) {
  const styles = {
    primary:
      'bg-gradient-to-b from-gold-2 to-gold text-ink shadow-[0_8px_24px_-8px_rgba(244,194,91,.6)] disabled:opacity-40 disabled:shadow-none',
    ghost: 'bg-white/7 text-cream',
    danger: 'bg-lose/12 text-lose',
  }
  return (
    <button
      {...rest}
      onClick={(e) => {
        haptic()
        rest.onClick?.(e)
      }}
      className={cx(
        'press flex h-13 items-center justify-center gap-2 rounded-2xl px-5 text-[15px] font-bold',
        styles[variant],
        className,
      )}
    >
      {children}
    </button>
  )
}

export function Segmented({ value, onChange, options, className }) {
  return (
    <div className={cx('relative flex rounded-2xl bg-black/30 p-1', className)}>
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            onClick={() => {
              haptic()
              onChange(o.value)
            }}
            className={cx(
              'relative z-10 flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl text-sm font-semibold transition-colors',
              active ? 'text-ink' : 'text-white/60',
            )}
          >
            {active && (
              <motion.span
                layoutId={`seg-${options.map((x) => x.value).join('')}`}
                className="absolute inset-0 -z-10 rounded-xl bg-cream"
                transition={{ type: 'spring', damping: 30, stiffness: 400 }}
              />
            )}
            {o.icon}
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

export function Stepper({ value, onChange, step = 5, min = 0, suffix = 'k' }) {
  const set = (v) => {
    haptic()
    onChange(Math.max(min, v))
  }
  return (
    <div className="flex items-center gap-1 rounded-2xl bg-black/30 p-1">
      <button className="press grid size-9 place-items-center rounded-xl bg-white/8" onClick={() => set(value - step)}>
        <Minus size={16} />
      </button>
      <label className="flex w-14 items-baseline justify-center">
        <input
          type="number"
          inputMode="numeric"
          value={value}
          onChange={(e) => onChange(Math.max(min, Number(e.target.value) || 0))}
          onFocus={(e) => e.target.select()}
          className="tnum w-9 bg-transparent text-right font-bold outline-none"
        />
        <span className="text-sm text-white/50">{suffix}</span>
      </label>
      <button className="press grid size-9 place-items-center rounded-xl bg-white/8" onClick={() => set(value + step)}>
        <Plus size={16} />
      </button>
    </div>
  )
}

export function Switch({ checked, onChange, label, hint }) {
  return (
    <button
      onClick={() => {
        haptic()
        onChange(!checked)
      }}
      className="flex w-full items-center gap-3 py-2 text-left"
    >
      <div className="flex-1">
        <div className="font-semibold">{label}</div>
        {hint && <div className="text-xs text-white/50">{hint}</div>}
      </div>
      <span
        className={cx(
          'relative h-7 w-12 shrink-0 rounded-full transition-colors',
          checked ? 'bg-gold' : 'bg-white/15',
        )}
      >
        <motion.span
          className="absolute top-1 size-5 rounded-full bg-white shadow"
          animate={{ left: checked ? 24 : 4 }}
          transition={{ type: 'spring', damping: 26, stiffness: 500 }}
        />
      </span>
    </button>
  )
}

export function Label({ children, right }) {
  return (
    <div className="mt-5 mb-2 flex items-center justify-between">
      <span className="text-[11px] font-bold tracking-[.14em] text-white/45 uppercase">{children}</span>
      {right}
    </div>
  )
}

export function Confirm({ open, onClose, title, message, confirmText = 'Xóa', onConfirm }) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <p className="text-white/70">{message}</p>
      <div className="mt-5 grid grid-cols-2 gap-3 pb-2">
        <Button variant="ghost" onClick={onClose}>
          Hủy
        </Button>
        <Button
          variant="danger"
          onClick={() => {
            onClose()
            onConfirm()
          }}
        >
          {confirmText}
        </Button>
      </div>
    </Sheet>
  )
}
