import { useEffect, useRef, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, Check, ChevronLeft, ChevronRight, CircleHelp, X } from 'lucide-react'
import { dateDiff, dateLabel, shiftDay, weekdays } from './model'
import { themes, useTheme } from './themes'

export function CurrencyIcon({ size = 16 }) {
  const { currencyIcon: Icon } = useTheme()
  return <Icon aria-hidden="true" size={size} className="currency-icon" />
}

export function SectionTitle({ icon: Icon, title, action, description }) {
  return <div className="section-title">
    <div className="section-id">
      {Icon && <span className="section-icon"><Icon size={19} aria-hidden="true" /></span>}
      <div><h2>{title}</h2>{description && <p>{description}</p>}</div>
    </div>
    {action}
  </div>
}

export function Empty({ children }) {
  return <div className="empty"><CircleHelp size={19} aria-hidden="true" />{children}</div>
}

export function CheckButton({ checked, onClick, label, disabled, className = '' }) {
  return <button type="button" className={`check-button ${checked ? 'checked' : ''} ${className}`} aria-label={label}
    aria-pressed={checked} disabled={disabled} onClick={onClick}>{checked && <Check size={14} strokeWidth={2.5} aria-hidden="true" />}</button>
}

export function ThemeChoices({ selected, onChange, disabled }) {
  return <div className="theme-choices">{Object.values(themes).map(({ id, label }) => (
    <button key={id} type="button" className="theme-choice" aria-pressed={id === selected}
      disabled={disabled} onClick={() => onChange(id)}>
      <span className="theme-preview" data-preview={id} aria-hidden="true" />
      <span className="theme-choice-label">{label}{id === selected && <Check size={16} aria-hidden="true" />}</span>
    </button>
  ))}</div>
}

export function Progress({ value, color, label }) {
  return <div className="progress" role="progressbar" aria-valuenow={value} aria-label={label}>
    <span style={{ width: `${value}%`, background: color }} />
  </div>
}

export function WeekGrid({ rows, days, today, marks, kind, parent, dispatch }) {
  const [offset, setOffset] = useState(0)
  const current = days.map((day) => shiftDay(day, offset * 7))
  return <>
    <div className="grid-week">
      <span>{dateLabel(current[0])} – {dateLabel(current[6])}</span>
      <span className="week-controls">
        <button className="icon-button" aria-label="上一周" onClick={() => setOffset(offset - 1)}><ChevronLeft size={16} /></button>
        <button className="icon-button" aria-label="下一周" disabled={offset === 0} onClick={() => setOffset(offset + 1)}><ChevronRight size={16} /></button>
      </span>
    </div>
    <div className="week-grid" role="group" aria-label={kind === 'habit' ? '习惯打卡表' : '运动打卡表'}>
      <span />
      {current.map((day, i) => <div className={`day-heading ${day === today ? 'today' : ''}`} key={day}>
        <span>{weekdays[i].slice(1)}</span><small>{dateLabel(day)}</small>
      </div>)}
      {rows.map((row) => <div className="week-grid-row" key={row.id}>
        <span className="grid-label" title={row.description || undefined}>{row.title}</span>
        {current.map((day) => {
          const checked = marks.some((mark) => mark.kind === kind && mark.item === row.id && mark.date === day)
          return <CheckButton key={day} checked={checked} disabled={day > today || (!parent && day !== today)}
            className={day === today ? 'today-box' : ''} label={`${row.title} ${dateLabel(day)}`}
            onClick={() => dispatch({ type: 'mark', kind, item: row.id, title: row.title, date: day, checked: !checked })} />
        })}
      </div>)}
    </div>
  </>
}

export function ScoreChart({ scores, today, subjects }) {
  const [filter, setFilter] = useState('all')
  const chart = useRef(null)
  const start = shiftDay(today, -29)
  const subjectNames = new Map(subjects.map(({ id, name }) => [id, name]))
  const currentFilter = subjectNames.has(filter) ? filter : 'all'
  const selected = scores.filter((score) => subjectNames.has(score.subject) && score.date >= start && score.date <= today && (currentFilter === 'all' || score.subject === currentFilter))
  const sameMaximum = currentFilter !== 'all' && selected.length && selected.every((score) => score.full === selected[0].full)
  const maximum = sameMaximum ? selected[0].full : 100

  useEffect(() => {
    if (!chart.current) return
    const canvas = chart.current
    function draw() {
      const { width, height } = canvas.getBoundingClientRect()
      const ratio = window.devicePixelRatio || 1
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      const ctx = canvas.getContext('2d')
      const palette = getComputedStyle(canvas)
      ctx.scale(ratio, ratio)
      const pad = { top: 16, bottom: 30, left: 37, right: 17 }
      const x = (date) => pad.left + dateDiff(start, date) / 29 * (width - pad.left - pad.right)
      const y = (score) => pad.top + (1 - score / maximum) * (height - pad.top - pad.bottom)
      ctx.font = '11px system-ui'
      ctx.fillStyle = palette.getPropertyValue('--chart-label').trim()
      ctx.textBaseline = 'middle'
      for (const level of [0, .25, .5, .75, 1]) {
        const value = level * maximum
        const top = y(value)
        ctx.strokeStyle = palette.getPropertyValue('--chart-grid').trim()
        ctx.beginPath()
        ctx.moveTo(pad.left, top)
        ctx.lineTo(width - pad.right, top)
        ctx.stroke()
        ctx.textAlign = 'right'
        ctx.fillText(`${Math.round(value)}${sameMaximum ? '' : '%'}`, pad.left - 6, top)
      }
      for (const [index, offset] of [0, 7, 14, 21, 29].entries()) {
        const date = shiftDay(start, offset)
        ctx.textAlign = index === 4 ? 'right' : index === 0 ? 'left' : 'center'
        ctx.fillText(dateLabel(date), x(date), height - 12)
      }
      for (const subject of subjects) {
        const data = selected.filter((score) => score.subject === subject.id).sort((a, b) => a.date.localeCompare(b.date))
        if (!data.length) continue
        const points = data.map((entry) => [x(entry.date), y(sameMaximum ? entry.score : 100 * entry.score / entry.full)])
        ctx.strokeStyle = subject.color
        ctx.fillStyle = subject.color
        ctx.lineWidth = 1.55
        ctx.beginPath()
        points.forEach(([px, py], index) => index ? ctx.lineTo(px, py) : ctx.moveTo(px, py))
        ctx.stroke()
        points.forEach(([px, py]) => {
          ctx.beginPath()
          ctx.arc(px, py, 3, 0, Math.PI * 2)
          ctx.fill()
        })
      }
    }
    const observer = new ResizeObserver(draw)
    observer.observe(canvas)
    draw()
    return () => observer.disconnect()
  }, [selected, maximum, sameMaximum, start, subjects])

  return <>
    <div className="pill-row chart-filters" aria-label="成绩学科筛选">
      <button className={`pill-button ${currentFilter === 'all' ? 'selected' : ''}`} aria-pressed={currentFilter === 'all'} onClick={() => setFilter('all')}>全部</button>
      {subjects.map((subject) => <button key={subject.id} aria-pressed={currentFilter === subject.id}
        className={`pill-button ${currentFilter === subject.id ? 'selected' : ''}`} onClick={() => setFilter(subject.id)}>
        <i style={{ background: subject.color }} />{subject.name}
      </button>)}
    </div>
    {selected.length ? <canvas ref={chart} className="score-chart" role="img" aria-label={`近 30 天成绩趋势图，${selected.length} 条成绩`} /> : <Empty>近 30 天暂无成绩</Empty>}
    {Boolean(selected.length) && <details className="score-details">
      <summary>查看成绩明细</summary>
      <ul>{[...selected].sort((a, b) => b.date.localeCompare(a.date)).map((entry) =>
        <li key={entry.id}>{dateLabel(entry.date)}　{subjectNames.get(entry.subject)}　{entry.title}　{entry.score}/{entry.full}</li>)}</ul>
    </details>}
  </>
}

export function Ledger({ ledger }) {
  const { currency } = useTheme()
  return ledger.length ? <div className="ledger-scroll"><table className="ledger">
    <thead><tr><th scope="col">日期</th><th scope="col">任务 / 事项</th><th scope="col">变化</th><th scope="col">余额</th></tr></thead>
    <tbody>{[...ledger].reverse().map(({ id, date, title, amount, balance }) => <tr key={id}>
      <td>{dateLabel(date)}</td><td>{title}</td>
      <td className={amount > 0 ? 'money-in' : 'money-out'}>{amount > 0 ? <ArrowDownLeft size={13} /> : <ArrowUpRight size={13} />}
        {amount > 0 ? '+' : ''}{amount}</td><td>{balance}</td>
    </tr>)}</tbody>
  </table></div> : <Empty>暂无{currency}流水</Empty>
}

export function Modal({ title, children, onClose, notice, className }) {
  const element = useRef(null)
  useEffect(() => {
    const dialog = element.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={element} className={className} onCancel={onClose} aria-labelledby="modal-title" onClick={(event) => {
    if (event.target === event.currentTarget) onClose()
  }}>
    <div className="modal-inner">
      <div className="modal-heading"><h2 id="modal-title">{title}</h2><button className="icon-button" aria-label="关闭" onClick={onClose}><X size={20} /></button></div>
      {notice && <p className="dialog-notice" role="status">{notice}</p>}
      {children}
    </div>
  </dialog>
}
