import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { IconX } from '@/components/icons'
import { cn } from '@/lib/utils'

export function Dialog({ open, onClose, title, description, tag, children, className }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [open, onClose])

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center">
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-[color:rgba(51,45,45,0.25)] backdrop-blur-[2px]"
          />
          <motion.div
            key="panel"
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className={cn(
              'relative w-full sm:max-w-xl mx-0 sm:mx-4 bg-surface-container-lowest border border-[color:var(--color-border-strong)] rounded-t-xl sm:rounded-xl overflow-hidden',
              className,
            )}
          >
            <header className="flex items-start justify-between gap-4 px-5 pt-5 pb-3 border-b border-outline-variant">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-headline-md text-on-surface tracking-tight">{title}</h2>
                  {tag ? (
                    <span className="px-2 py-0.5 rounded bg-surface-container text-on-surface-variant font-label-sm uppercase tracking-wider">
                      {tag}
                    </span>
                  ) : null}
                </div>
                {description ? (
                  <p className="mt-1 font-body-sm text-outline">{description}</p>
                ) : null}
              </div>
              <button
                onClick={onClose}
                aria-label="Close"
                className="text-outline hover:text-on-surface transition-colors -mr-1 -mt-1 p-1"
              >
                <IconX className="h-5 w-5" />
              </button>
            </header>
            <div className="p-5 max-h-[calc(85vh-96px)] sm:max-h-[70vh] overflow-y-auto">
              {children}
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  )
}
