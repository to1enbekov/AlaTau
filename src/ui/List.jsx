import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
export function List({ title, note, children }) {
  return (
    <section className="listGroup">
      {title && <h2 className="listTitle">{title}</h2>}
      <div className="list">{children}</div>
      {note && <small className="listNote">{note}</small>}
    </section>
  )
}
function Content({ icon: Icon, tone = '', title, detail, value, chevron }) {
  return (
    <>
      {Icon && (
        <span className={'rowIcon ' + tone}>
          <Icon size={18} strokeWidth={2} />
        </span>
      )}
      <span className="rowText">
        {title}
        {detail && <small>{detail}</small>}
      </span>
      {value != null && <span className="rowValue">{value}</span>}
      {chevron && <ChevronRight className="chevron" size={18} />}
    </>
  )
}
// A row is a link, a button or plain text, depending on what it is given.
export function Row({ to, state, href, onClick, danger, disabled, ...content }) {
  const style = 'listRow' + (danger ? ' dangerRow' : '')
  if (to)
    return (
      <Link className={style} to={to} state={state}>
        <Content chevron {...content} />
      </Link>
    )
  if (href)
    return (
      <a className={style} href={href} target="_blank" rel="noreferrer">
        <Content chevron {...content} />
      </a>
    )
  if (onClick)
    return (
      <button type="button" className={style} onClick={onClick} disabled={disabled}>
        <Content {...content} />
      </button>
    )
  return (
    <div className={style}>
      <Content {...content} />
    </div>
  )
}
export function Fold({ icon, tone, title, value, children, ...props }) {
  return (
    <details {...props}>
      <summary className="listRow disclosure">
        <Content icon={icon} tone={tone} title={title} value={value} />
      </summary>
      <div className="rowBody">{children}</div>
    </details>
  )
}
