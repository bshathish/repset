import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { cn } from '@/lib/utils'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const idRef = useRef(0)

  const push = useCallback((t) => {
    const id = ++idRef.current
    setItems((prev) => [...prev, { id, ...t }])
    setTimeout(() => {
      setItems((prev) => prev.filter((x) => x.id !== id))
    }, 3800)
  }, [])

  const value = {
    toast: push,
    success: (title, description) => push({ kind: 'success', title, description }),
    error: (title, description) => push({ kind: 'error', title, description }),
  }

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        <AnimatePresence initial={false}>
          {items.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              transition={{ type: 'spring', stiffness: 400, damping: 32 }}
              className={cn(
                'pointer-events-auto rounded-md border bg-surface shadow-md px-4 py-3 min-w-[260px] max-w-[360px]',
                t.kind === 'success' && 'border-secondary-300',
                t.kind === 'error' && 'border-tertiary-300',
                t.kind === 'info' && 'border-[color:var(--color-border-strong)]',
              )}
            >
              <div className="text-sm font-medium text-ink">{t.title}</div>
              {t.description ? (
                <div className="mt-0.5 text-xs text-[color:var(--color-muted)]">{t.description}</div>
              ) : null}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
