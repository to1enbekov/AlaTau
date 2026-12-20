import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
export default function Sheet({ title, close, children, footer }) {
  const el = useRef(),
    start = useRef(0),
    { t } = useTranslation()
  useEffect(() => {
    const dialog = el.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return createPortal(
    <dialog
      className={'sheet glass' + (footer ? ' sheetFixed' : '')}
      ref={el}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === el.current && e.clientY < el.current.getBoundingClientRect().top) close()
      }}
      aria-label={title}
    >
      <header
        className="row spread"
        onPointerDown={(e) => {
          if (e.target.closest('button')) return
          start.current = e.clientY
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerUp={(e) => {
          if (!e.target.closest('button') && e.clientY - start.current > 80) close()
        }}
      >
        <h2>{title}</h2>
        <button className="icon" onClick={close} aria-label={t('close')}>
          <X />
        </button>
      </header>
      <div className="stack">{children}</div>
      {footer}
    </dialog>,
    document.body,
  )
}
