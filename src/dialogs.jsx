import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { CheckButton, CurrencyIcon, Empty, Modal, ThemeChoices } from './components'
import { dateLabel, defaultHabits, defaultSports, getCollectiblePlan, getCountdown, getProjectPlan, getStagePlan, getSubjects, isWishExchangeEnabled, levels, showStudyProjects, subjectTitle, uid } from './model'
import { useTheme } from './themes'
import { BackupDialog } from './backup-dialog'

const fieldValue = (form, field) => form.get(field)?.toString().trim() || ''
const nullable = (form, field) => fieldValue(form, field) === '' ? null : Number(form.get(field))

function Field({ label, children }) {
  return <label className="field"><span>{label}</span>{children}</label>
}

function Submit({ children = '保存', onClose }) {
  return <div className="modal-actions">
    <button className="button quiet" type="button" onClick={onClose}>取消</button>
    <button className="button accent" type="submit">{children}</button>
  </div>
}

function TaskForm({ task, subject, subjects, today, dispatch, close, fromPlan }) {
  const { currency } = useTheme()
  const [level, setLevel] = useState(task?.level ?? '普通')
  const [reward, setReward] = useState(task?.reward ?? levels['普通'])
  if (!subjects.length) return <Empty>请先在学科设置中显示一个学科。</Empty>
  return <form onSubmit={async (event) => {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const title = fieldValue(fields, 'title')
    if (!title) return
    const input = { title, subject: fields.get('subject'), type: fieldValue(fields, 'type') || '日常任务',
      date: fields.get('date'), duration: nullable(fields, 'duration'), level, reward: Number(reward),
      inPlan: fields.has('inPlan'), description: fieldValue(fields, 'description') }
    if (await dispatch({ type: task ? 'edit-task' : 'add-task', id: task?.id, task: input })) close()
  }}>
    <Field label="任务名称"><input name="title" required maxLength="60" defaultValue={task?.title} placeholder="例如：二次函数综合练习" /></Field>
    <div className="form-grid">
      <Field label="学科"><select name="subject" defaultValue={task?.subject ?? subject}>{subjects.map((item) => <option key={item.id} value={item.id}>{subjectTitle(item)}</option>)}</select></Field>
      <Field label="安排日期"><input name="date" type="date" required defaultValue={task?.date ?? today} /></Field>
      <Field label="任务类型"><input name="type" defaultValue={task?.type} placeholder="例如：阅读训练" maxLength="30" /></Field>
      <Field label="预计用时（分钟）"><input name="duration" type="number" min="1" max="1440" defaultValue={task?.duration ?? ''} /></Field>
      <Field label="任务标签"><select name="level" value={level} onChange={(event) => {
        setLevel(event.target.value)
        setReward(levels[event.target.value])
      }}>{Object.keys(levels).map((item) => <option key={item}>{item}</option>)}</select></Field>
      <Field label={`奖励${currency}`}><input name="reward" type="number" required min="0" max="999" value={reward} onChange={(event) => setReward(event.target.value)} /></Field>
    </div>
    <Field label="任务说明"><textarea name="description" rows="2" defaultValue={task?.description} maxLength="400" /></Field>
    <label className="native-check"><input name="inPlan" type="checkbox" defaultChecked={task?.inPlan ?? true} /> 同时显示在首页周学习计划</label>
    <div className="modal-actions">
      {task && <button className="button quiet danger" type="button"
        onClick={async () => { if (await dispatch({ type: 'archive-task', id: task.id })) close() }}>{fromPlan ? '删除任务' : '归档任务'}</button>}
      <button className="button quiet" type="button" onClick={close}>取消</button>
      <button type="submit" className="button accent">{task ? '保存修改' : '发布任务'}</button>
    </div>
  </form>
}

function RecordForm({ task, subjectName, today, dispatch, close }) {
  const { todo } = useTheme()
  const [error, setError] = useState('')
  return <form onSubmit={async (event) => {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const correct = nullable(fields, 'correct')
    const total = nullable(fields, 'total')
    if ((correct === null) !== (total === null) || (total !== null && correct > total)) {
      setError('请同时填写答对数和作答数，答对数应小于或等于作答数。')
      return
    }
    const record = { ...task.record, date: task.record?.date ?? today, minutes: nullable(fields, 'minutes'), correct, total, note: fieldValue(fields, 'note') }
    const done = task.done || event.nativeEvent.submitter?.value === 'complete'
    if (await dispatch({ type: 'task', id: task.id, record, done })) close()
  }}>
    <p className="muted modal-summary">{task.title} · {subjectName} · {task.done ? '已完成' : todo}</p>
    <Field label="实际用时（分钟）"><input name="minutes" type="number" min="0" max="1440" defaultValue={task.record?.minutes ?? ''} /></Field>
    <div className="form-grid">
      <Field label="答对数"><input name="correct" type="number" min="0" max="9999" defaultValue={task.record?.correct ?? ''} /></Field>
      <Field label="作答数"><input name="total" type="number" min="1" max="9999" defaultValue={task.record?.total ?? ''} /></Field>
    </div>
    <Field label="学习笔记"><textarea name="note" rows="3" defaultValue={task.record?.note} maxLength="1500" /></Field>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="modal-actions">
      <button className="button quiet" type="button" onClick={close}>取消</button>
      {task.done ? <button className="button accent" type="submit">保存记录</button> : <>
        <button className="button" type="submit" value="draft">保存草稿</button>
        <button className="button accent" type="submit" value="complete">保存并完成</button>
      </>}
    </div>
  </form>
}

function WrongList({ data, subject, subjects, showModal }) {
  const names = new Map(subjects.map(({ id, name }) => [id, name]))
  const entries = data.wrong.filter((entry) => names.has(entry.subject) && (!subject || entry.subject === subject))
  return <>
    <div className="inline-split modal-summary"><span>共 {entries.length} 道 · {entries.filter((entry) => !entry.mastered).length} 道待复盘</span>
      {subjects.length > 0 && <button className="button small" onClick={() => showModal({ kind: 'wrong', subject })}><Plus size={15} />新增错题</button>}</div>
    {entries.length ? <div className="request-list">{entries.map((entry) =>
      <div key={entry.id}><div><strong>{entry.title}</strong><small>{names.get(entry.subject)} · {entry.mastered ? '已掌握' : '待复盘'} · 复盘 {entry.reviews.length} 次</small></div>
        <button className="button small" onClick={() => showModal({ kind: 'review', id: entry.id, subject })}>复盘</button></div>)}</div>
      : <Empty>还没有错题</Empty>}
  </>
}

function ScoreManager({ data, today, close, dispatch, subjects, notice }) {
  const newRow = () => ({
    key: uid(), original: null,
    values: { title: '', subject: subjects[0]?.id ?? '', date: today, score: '', full: '150' },
  })
  const [rows, setRows] = useState(() => data.scores.length
    ? [...data.scores].sort((a, b) => b.date.localeCompare(a.date)).map((original) => ({
      key: original.id, original,
      values: {
        title: original.title, subject: original.subject, date: original.date,
        score: String(original.score), full: String(original.full),
      },
    }))
    : subjects.length ? [newRow()] : [])
  const [busy, setBusy] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const activeSubjects = new Set(subjects.map(({ id }) => id))
  const allSubjects = new Map(getSubjects(data.settings).map((subject) => [subject.id, subject]))
  const update = (key, field, value) => setRows((current) => current.map((row) =>
    row.key === key ? { ...row, values: { ...row.values, [field]: value } } : row))
  const changes = rows.flatMap(({ original, values }, index) => {
    if (original && Object.entries(values).every(([key, value]) => value === String(original[key]))) return []
    return [{
      original, rowNumber: index + 1,
      entry: {
        ...values, title: values.title.trim(),
        score: values.score === '' ? NaN : Number(values.score),
        full: values.full === '' ? NaN : Number(values.full),
      },
    }]
  })

  return <form className="score-manager" noValidate onSubmit={async (event) => {
    event.preventDefault()
    if (busy || !changes.length) return
    setBusy(true)
    setSaveFailed(false)
    try {
      if (await dispatch({ type: 'save-scores', rows: changes })) close()
      else setSaveFailed(true)
    } finally {
      setBusy(false)
    }
  }}>
    <div className="inline-split modal-summary">
      <span className="muted">已录入 {data.scores.length} 条</span>
      <button className="button" type="button" disabled={busy || !subjects.length}
        onClick={() => setRows((current) => [newRow(), ...current])}><Plus size={15} />新增一行</button>
    </div>
    {!subjects.length && <p className="modal-summary muted">如需录入新成绩，请先在学科设置中启用一个学科。</p>}
    {rows.map(({ key, original, values }, index) => {
      const inactiveSubject = original && !activeSubjects.has(original.subject) && allSubjects.get(original.subject)
      return <fieldset className="score-row" key={key} disabled={busy}>
        <legend>第 {index + 1} 行{original ? '' : ' · 新增'}</legend>
        <div className="score-fields">
          <Field label="考试名称"><input value={values.title} required placeholder="例如：期中考试" maxLength={60}
            onChange={(event) => update(key, 'title', event.target.value)} /></Field>
          <Field label="学科"><select value={values.subject} onChange={(event) => update(key, 'subject', event.target.value)}>
            {inactiveSubject && <option value={inactiveSubject.id}>{inactiveSubject.name}（未显示）</option>}
            {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subjectTitle(subject)}</option>)}
          </select></Field>
          <Field label="考试日期"><input type="date" value={values.date} required max={today}
            onChange={(event) => update(key, 'date', event.target.value)} /></Field>
          <Field label="得分"><input type="number" inputMode="decimal" value={values.score} min="0" step="any" required
            onChange={(event) => update(key, 'score', event.target.value)} /></Field>
          <Field label="满分"><input type="number" inputMode="decimal" value={values.full} min="0" step="any" required
            onChange={(event) => update(key, 'full', event.target.value)} /></Field>
          {!original && <button className="button quiet" type="button" aria-label={`移除第 ${index + 1} 行新增成绩`}
            onClick={() => setRows((current) => current.filter((row) => row.key !== key))}><Trash2 size={16} /></button>}
        </div>
      </fieldset>
    })}
    <div className="score-footer">
      {saveFailed && notice && <p className="form-error" role="alert">{notice}</p>}
      <div className="inline-split">
        <span className="subtle">待保存 {changes.length} 条</span>
        <div className="row-actions">
          <button className="button quiet" type="button" disabled={busy} onClick={close}>取消</button>
          <button className="button accent" type="submit" disabled={busy || !changes.length}>{busy ? '保存中…' : '保存全部'}</button>
        </div>
      </div>
    </div>
  </form>
}

function MasteryForm({ data, today, close, dispatch, subjects }) {
  if (!subjects.length) return <Empty>请先在学科设置中显示一个学科。</Empty>
  return <form onSubmit={async (event) => {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const values = Object.fromEntries(subjects.filter(({ id }) => fieldValue(fields, id) !== '')
      .map(({ id }) => [id, { value: Number(fields.get(id)), date: today }]))
    if (await dispatch({ type: 'mastery', values })) close()
  }}>
    <div className="form-grid">
      {subjects.map((subject) => <Field key={subject.id} label={`${subjectTitle(subject)}（%）`}>
        <input name={subject.id} type="number" defaultValue={data.mastery[subject.id]?.value} min="0" max="100" placeholder="未评估" required={Boolean(data.mastery[subject.id])} />
      </Field>)}
    </div>
    <Submit onClose={close} />
  </form>
}

function SubjectSettings({ settings, dispatch, close }) {
  const saved = getSubjects(settings)
  const [rows, setRows] = useState(saved)
  const listed = rows.filter((row) => row.status !== 'archived')
  const archived = rows.filter((row) => row.status === 'archived')
  const update = (id, change) => setRows((current) => current.map((row) => row.id === id ? { ...row, ...change } : row))
  function remove(row) {
    const original = saved.find(({ id }) => id === row.id)
    if (original) update(row.id, { status: 'archived', name: row.name.trim() || original.name })
    else setRows((current) => current.filter(({ id }) => id !== row.id))
  }
  return <form onSubmit={async (event) => {
    event.preventDefault()
    if (await dispatch({ type: 'subject-settings', subjects: rows })) close()
    else event.currentTarget.closest('dialog')?.scrollTo(0, 0)
  }}>
    <p className="muted modal-summary">隐藏的学科可以随时显示。删除后仍保留学习记录，可从「已删除学科」恢复。</p>
    {!listed.length && <Empty>暂无学科</Empty>}
    {listed.map((row) => <div className="subject-editor-row" key={row.id} role="group" aria-label={row.name || '新学科'}>
      <Field label="学科名称">
        <input value={row.name} onChange={(event) => update(row.id, { name: event.target.value })} placeholder="例如：科学" required autoFocus={!row.name} />
      </Field>
      <div className="row-actions">
        <button type="button" className="button small" onClick={() => update(row.id, { status: row.status === 'hidden' ? 'active' : 'hidden' })}>
          {row.status === 'hidden' ? '显示' : '隐藏'}
        </button>
        <button type="button" className="button small quiet danger" onClick={() => remove(row)}><Trash2 size={14} />删除</button>
      </div>
    </div>)}
    <button type="button" className="button small" onClick={() => setRows((current) => [...current, {
      id: uid(), name: '', status: 'active', color: `hsl(${(current.length * 67 + 43) % 360} 48% 72%)`,
    }])}><Plus size={15} />新增学科</button>
    {archived.length > 0 && <details className="archived-subjects">
      <summary>已删除学科（{archived.length}）</summary>
      <div className="request-list">{archived.map((row) => <div key={row.id}>
        <strong>{row.name}</strong>
        <button type="button" className="button small" onClick={() => update(row.id, { status: 'active' })}>恢复</button>
      </div>)}</div>
    </details>}
    <Submit onClose={close} />
  </form>
}

function CountdownSettings({ settings, dispatch, close }) {
  const countdown = getCountdown(settings)
  const [enabled, setEnabled] = useState(countdown.enabled)
  return <form onSubmit={async (event) => {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const name = fieldValue(fields, 'name')
    const date = fieldValue(fields, 'date')
    if (await dispatch({ type: 'countdown-settings', countdown: { enabled, name, date } })) close()
  }}>
    <div className="visibility-setting">
      <label className="native-check visibility-toggle">
        <input type="checkbox" role="switch" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} />
        在首页显示倒计时
      </label>
      <p className="subtle">关闭后，已填写的目标和日期会保留。</p>
    </div>
    <Field label="目标名称">
      <input name="name" placeholder="例如：期末考试、阅读计划" defaultValue={countdown.name} required={enabled} maxLength="60" />
    </Field>
    <Field label="目标日期">
      <input name="date" type="date" defaultValue={countdown.date} required={enabled} max="9999-12-31" />
    </Field>
    <Submit onClose={close} />
  </form>
}

function StageSettings({ settings, dispatch, close }) {
  const plan = getStagePlan(settings)
  const [enabled, setEnabled] = useState(plan.enabled)
  const [rows, setRows] = useState(plan.stages)
  return <form onSubmit={async (event) => {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const stages = rows.map(({ id }) => ({
      id,
      name: fieldValue(fields, `name-${id}`),
      start: fieldValue(fields, `start-${id}`),
      end: fieldValue(fields, `end-${id}`),
      description: fieldValue(fields, `description-${id}`),
    }))
    if (await dispatch({ type: 'stage-settings', enabled, start: fieldValue(fields, 'start'), stages })) close()
    else event.currentTarget.closest('dialog')?.scrollTo(0, 0)
  }}>
    <div className="visibility-setting">
      <label className="native-check visibility-toggle">
        <input type="checkbox" role="switch" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} />
        在首页显示备考阶段
      </label>
      <p className="subtle">关闭后保留已设置的阶段。</p>
    </div>
    <Field label="备考起始日（可选）">
      <input name="start" type="date" defaultValue={settings.start} max="9999-12-31" aria-describedby="stage-start-hint" />
    </Field>
    <p id="stage-start-hint" className="subtle stage-start-hint">留空时，按首个阶段的开始日期计算进度。</p>
    {!rows.length && <Empty>暂无阶段</Empty>}
    {rows.map((stage, index) => <fieldset className="stage-editor" key={stage.id}>
      <legend>阶段 {index + 1}</legend>
      <div className="stage-editor-heading">
        <Field label="阶段名称">
          <input name={`name-${stage.id}`} defaultValue={stage.name} placeholder="例如：基础巩固" required />
        </Field>
        <button type="button" className="button small quiet danger" aria-label={`删除阶段 ${index + 1}`}
          onClick={() => setRows((current) => current.filter((row) => row.id !== stage.id))}>
          <Trash2 size={14} />删除
        </button>
      </div>
      <div className="form-grid">
        <Field label="开始日期"><input name={`start-${stage.id}`} type="date" defaultValue={stage.start} required max="9999-12-31" /></Field>
        <Field label="结束日期"><input name={`end-${stage.id}`} type="date" defaultValue={stage.end} required max="9999-12-31" /></Field>
      </div>
      <Field label="阶段说明（可选）"><input name={`description-${stage.id}`} defaultValue={stage.description} /></Field>
    </fieldset>)}
    <button type="button" className="button small" onClick={() => setRows((current) => [...current, { id: uid() }])}>
      <Plus size={15} />新增阶段
    </button>
    <Submit onClose={close} />
  </form>
}

function GridSettings({ kind, data, close, dispatch }) {
  const sport = kind === 'sports'
  const [rows, setRows] = useState(data.settings[kind] ?? (sport ? defaultSports : defaultHabits))
  const [error, setError] = useState('')
  return <form onSubmit={async (event) => {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const updated = rows.map((row) => ({
      ...row, title: fieldValue(fields, `title-${row.id}`), description: fieldValue(fields, `description-${row.id}`),
      enabled: fields.has(`enabled-${row.id}`),
      ...(sport ? { goal: Number(fields.get(`goal-${row.id}`)), duration: Number(fields.get(`duration-${row.id}`)) } : {}),
    }))
    if (updated.some((row) => !row.title) || new Set(updated.map((row) => row.title)).size !== updated.length) {
      setError('请填写每个项目的名称，名称需各不相同。')
      return
    }
    if (await dispatch({ type: 'edit-grid', kind, rows: updated })) close()
  }}>
    {rows.map((row, index) => <fieldset key={row.id}><legend>{sport ? '运动' : '习惯'} {index + 1}</legend>
      <div className="form-grid">
        <Field label="项目名称"><input name={`title-${row.id}`} defaultValue={row.title} maxLength="24" required /></Field>
        <label className="native-check"><input name={`enabled-${row.id}`} type="checkbox" defaultChecked={row.enabled} />启用打卡</label>
      </div>
      <Field label="说明"><input name={`description-${row.id}`} defaultValue={row.description} maxLength="100" /></Field>
      {sport && <div className="form-grid">
        <Field label="周目标次数"><input type="number" name={`goal-${row.id}`} defaultValue={row.goal} min="1" max="7" required /></Field>
        <Field label="预计用时（分钟）"><input type="number" name={`duration-${row.id}`} defaultValue={row.duration} min="1" max="1440" required /></Field>
      </div>}
    </fieldset>)}
    <button type="button" className="button small" onClick={() => setRows([...rows, { id: uid(), title: '', enabled: true, description: '', goal: 3, duration: 15, icon: '🏅' }])}>
      <Plus size={15} />新增项目
    </button>
    {error && <p className="form-error" role="alert">{error}</p>}
    <Submit onClose={close} />
  </form>
}

function ProjectSettings({ data, dispatch, close }) {
  const { navigation } = useTheme()
  const [initial] = useState(() => getProjectPlan(data))
  const [enabled, setEnabled] = useState(initial.enabled)
  const [rows, setRows] = useState(initial.projects)
  return <form onSubmit={async (event) => {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const originals = new Map(initial.projects.map((item) => [item.id, item]))
    const projects = []
    for (const { id } of rows) {
      const title = fieldValue(fields, `title-${id}`)
      const description = fieldValue(fields, `description-${id}`)
      const original = originals.get(id)
      if (!original || title !== original.title || description !== (original.description ?? '')) {
        projects.push({ id, title, description, isNew: !original })
      }
      originals.delete(id)
    }
    if (await dispatch({ type: 'project-settings', enabled: enabled === initial.enabled ? undefined : enabled, projects, removed: [...originals.keys()] })) close()
    else event.currentTarget.closest('dialog')?.scrollTo(0, 0)
  }}>
    <div className="visibility-setting">
      <label className="native-check visibility-toggle">
        <input type="checkbox" role="switch" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} />
        在{navigation.training}页显示研学项目
      </label>
      <p className="subtle">关闭后保留项目和成果。</p>
    </div>
    {!rows.length && <Empty>暂无项目</Empty>}
    {rows.map((project) => <fieldset className="project-editor" key={project.id} aria-label={project.title || '新项目'}>
      <div className="project-editor-heading">
        <Field label="项目名称">
          <input name={`title-${project.id}`} defaultValue={project.title} placeholder="例如：博物馆研学" required autoFocus={!project.title} />
        </Field>
        <button type="button" className="button small quiet danger" onClick={() => setRows((current) => current.filter(({ id }) => id !== project.id))}>
          <Trash2 size={14} />删除
        </button>
      </div>
      <Field label="项目说明或成果要求（可选）">
        <textarea name={`description-${project.id}`} defaultValue={project.description} rows="2" />
      </Field>
    </fieldset>)}
    <button type="button" className="button small" onClick={() => setRows((current) => [...current, { id: uid() }])}>
      <Plus size={15} />新增项目
    </button>
    <Submit onClose={close} />
  </form>
}

function ProjectForm({ parent, project, dispatch, close }) {
  const reviewing = parent && project.status === '待确认'
  const readOnly = ['待确认', '已完成'].includes(project.status)
  return <>
    {project.description && <p className="muted modal-summary project-description">{project.description}</p>}
    {project.feedback && <p className="muted modal-summary project-description">家长反馈 · {project.feedback}</p>}
    <form onSubmit={async (event) => {
      event.preventDefault()
      const fields = new FormData(event.currentTarget)
      const id = project.id
      const action = reviewing
        ? { type: 'project-review', id, feedback: fieldValue(fields, 'feedback'), approve: event.nativeEvent.submitter?.value === 'approve' }
        : { type: 'project-submit', id, text: fieldValue(fields, 'text') }
      if (await dispatch(action)) close()
    }}>
      <Field label="研学成果"><textarea name="text" rows="4" required readOnly={readOnly} defaultValue={project.text} /></Field>
      {reviewing ? <>
        <Field label="反馈"><textarea name="feedback" rows="2" /></Field>
        <div className="modal-actions"><button className="button" type="submit" value="return">退回补充</button>
          <button className="button accent" type="submit" value="approve">确认成果</button></div>
      </> : readOnly ? <p className="available">{project.status}</p> : <Submit onClose={close}>提交成果</Submit>}
    </form>
  </>
}

function CollectibleSettings({ plan, owned, dispatch, showModal }) {
  const { currency, navigation, collectibles } = useTheme()
  return <>
    <div className="visibility-setting">
      <label className="native-check visibility-toggle">
        <input type="checkbox" role="switch" checked={plan.enabled}
          onChange={(event) => dispatch({ type: 'collectible-visibility', enabled: event.target.checked })} />
        在{navigation.rewards}显示{collectibles}
      </label>
      <p className="subtle">开关即时生效。关闭后可在数据管理中重新开启。</p>
    </div>
    {plan.items.length ? <div className="request-list">{plan.items.map((item) => <div key={item.id}>
      <div className="flex-grow"><strong>{item.icon} {item.title}</strong>
        <small>{item.cost} 个{currency}{owned.includes(item.id) ? ' · 已收藏' : ''}</small>
        <small>{item.scope === 'shared' ? '两套主题共用' : '当前主题预置'}</small>
      </div>
      <button className="button small" onClick={() => showModal({ kind: 'collectible-edit', id: item.id })}>编辑</button>
      <button className="button small quiet danger" onClick={() => showModal({ kind: 'collectible-delete', id: item.id })}>删除</button>
    </div>)}</div> : <Empty>暂无藏品</Empty>}
    <div className="modal-actions"><button className="button accent" onClick={() => showModal({ kind: 'collectible-edit' })}><Plus size={15} />新增藏品</button></div>
  </>
}

function CollectibleForm({ item, dispatch, back }) {
  const { currency } = useTheme()
  return <form onSubmit={async (event) => {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const values = {
      id: item?.id, title: fieldValue(fields, 'title'), icon: fieldValue(fields, 'icon'),
      description: fieldValue(fields, 'description'), cost: nullable(fields, 'cost'),
    }
    if (await dispatch({ type: 'collectible-save', item: values })) back()
  }}>
    {(!item || item.scope === 'shared') && <p className="muted modal-summary">这个藏品会在两套主题中显示。</p>}
    <Field label="藏品名称"><input name="title" required defaultValue={item?.title} maxLength="60" /></Field>
    <div className="form-grid">
      <Field label="图标（表情符号）"><input name="icon" defaultValue={item?.icon} placeholder="🎁" maxLength="12" /></Field>
      <Field label={`所需${currency}`}><input name="cost" type="number" min="0" step="1" required defaultValue={item?.cost} /></Field>
    </div>
    <Field label="藏品说明（可选）"><textarea name="description" rows="2" defaultValue={item?.description} /></Field>
    <Submit onClose={back} />
  </form>
}

const titles = {
  parent: '进入家长模式', profile: '学生档案', plan: '整周学习计划', task: '安排学习任务', record: '学习记录', wrong: '新增错题',
  'wrong-list': '错题集', review: '错题复盘', collect: '兑换藏品', 'collectible-delete': '删除藏品', wishes: '管理心愿', wish: '编辑心愿',
  score: '成绩管理', mastery: '更新学科掌握度', countdown: '设置目标倒计时', stages: '设置备考阶段',
  project: '研学项目', projects: '设置研学项目', habits: '设置习惯打卡', sports: '设置运动项目', subjects: '学科设置', theme: '切换主题', backup: '数据备份',
}

function PinForm({ onUnlock, onClose }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return <form onSubmit={async (event) => {
    event.preventDefault()
    if (busy) return
    const pin = new FormData(event.currentTarget).get('pin')
    setBusy(true)
    setError('')
    try {
      if (!await onUnlock(pin)) setError('PIN 不正确，请重试。')
    } catch {
      setError('暂时无法校验 PIN，请重试。')
    } finally {
      setBusy(false)
    }
  }}>
    <Field label="家长 PIN"><input name="pin" type="password" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="off" required /></Field>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="modal-actions">
      <button className="button quiet" type="button" disabled={busy} onClick={onClose}>取消</button>
      <button className="button accent" disabled={busy}>进入家长模式</button>
    </div>
  </form>
}

export function Dialogs({ modal, data, today, week, parent, showModal, dispatch, notice, studentName, subjects, onThemeChange, onUnlock, snapshot, onRestore }) {
  const theme = useTheme()
  const { currency, navigation } = theme
  if (!modal || (modal.kind === 'theme' && !parent)) return null
  if (!showStudyProjects && ['project', 'projects'].includes(modal.kind)) return null
  const close = () => showModal(null)
  const task = data.tasks.find((item) => item.id === modal.id)
  const wrong = data.wrong.find((item) => item.id === modal.id)
  const wish = data.wishes.find((item) => item.id === modal.id)
  const subjectName = (id) => subjects.find((subject) => subject.id === id)?.name ?? '未分类'
  let content
  let title = titles[modal.kind]
  switch (modal.kind) {
    case 'theme':
      content = <ThemeChoices selected={theme.id} onChange={onThemeChange} />
      break
    case 'parent':
      content = <PinForm onUnlock={onUnlock} onClose={close} />
      break
    case 'backup':
      content = parent && <BackupDialog snapshot={snapshot} onRestore={onRestore} />
      break
    case 'profile':
      content = <form onSubmit={async (event) => {
        event.preventDefault()
        const fields = new FormData(event.currentTarget)
        if (await dispatch({ type: 'student-profile', studentName: fieldValue(fields, 'studentName') })) close()
      }}>
        <Field label="学生姓名"><input name="studentName" autoComplete="off" defaultValue={studentName} maxLength="40" required /></Field>
        <p className="muted modal-summary">姓名会显示在首页日志标题和侧栏学生档案中，支持 1 至 20 个字符。</p>
        <Submit onClose={close} />
      </form>
      break
    case 'plan': {
      const plan = week.tasks.filter((item) => item.inPlan)
      content = <>
        {parent && <div className="modal-summary">
          <button className="button accent" type="button" onClick={() => showModal({ kind: 'task', fromPlan: true })}>
            <Plus size={15} />新增任务
          </button>
        </div>}
        {plan.length ? <div className="request-list">{week.days.flatMap((date) => plan.filter((item) => item.date === date)).map((item) =>
          <div key={item.id}><CheckButton checked={item.done} label={`${item.done ? '撤销' : '完成'}${item.title}`}
            onClick={() => dispatch({ type: 'task', id: item.id, done: !item.done })} />
            <div className="flex-grow"><strong>{item.title}</strong><small>{dateLabel(item.date)} · {subjectName(item.subject)}</small></div>
            <span className="reward"><CurrencyIcon size={14} /> +{item.reward}</span>
            {parent && !item.done && <button className="button small" type="button" aria-label={`修改${item.title}`}
              onClick={() => showModal({ kind: 'task', id: item.id, fromPlan: true })}>修改</button>}
          </div>)}</div> : <Empty>本周暂无学习计划</Empty>}
      </>
      break
    }
    case 'task':
      content = <TaskForm task={task} subject={modal.subject} subjects={subjects} today={today} dispatch={dispatch}
        close={modal.fromPlan ? () => showModal({ kind: 'plan' }) : close} fromPlan={modal.fromPlan} />
      break
    case 'record':
      content = task && <RecordForm task={task} subjectName={subjectName(task.subject)} today={today} dispatch={dispatch} close={close} />
      break
    case 'wrong':
      content = subjects.length ? <form onSubmit={async (event) => {
        event.preventDefault()
        const fields = new FormData(event.currentTarget)
        const title = fieldValue(fields, 'title')
        if (title && await dispatch({ type: 'add-wrong', entry: { title, subject: fields.get('subject'), answer: fieldValue(fields, 'answer'), mistake: fieldValue(fields, 'mistake') } })) {
          showModal({ kind: 'wrong-list', subject: fields.get('subject') })
        }
      }}>
        <Field label="学科"><select name="subject" defaultValue={modal.subject}>{subjects.map((item) => <option key={item.id} value={item.id}>{subjectTitle(item)}</option>)}</select></Field>
        <Field label="题干或错词"><textarea name="title" rows="2" required maxLength="500" /></Field>
        <Field label="正确答案或订正"><textarea name="answer" rows="2" maxLength="800" /></Field>
        <Field label="错因"><textarea name="mistake" rows="2" maxLength="500" /></Field>
        <Submit onClose={close}>加入错题集</Submit>
      </form> : <Empty>请先在学科设置中显示一个学科。</Empty>
      break
    case 'wrong-list':
      content = <WrongList data={data} subject={modal.subject} subjects={subjects} showModal={showModal} />
      break
    case 'review':
      content = wrong && <form onSubmit={async (event) => {
        event.preventDefault()
        const fields = new FormData(event.currentTarget)
        if (await dispatch({ type: 'review', id: wrong.id, mastered: fields.get('mastered') === 'yes', note: fieldValue(fields, 'note') })) showModal({ kind: 'wrong-list', subject: modal.subject })
      }}>
        <h3 className="modal-summary">{wrong.title}</h3>
        <details className="reading-card"><summary>查看答案与错因</summary><p>{wrong.answer || '暂无答案'}</p>{wrong.mistake && <p className="muted">{wrong.mistake}</p>}</details>
        {wrong.reviews.length > 0 && <details className="reading-card"><summary>过往复盘（{wrong.reviews.length} 次）</summary>
          {wrong.reviews.map((review, index) => <p key={index}>{dateLabel(review.date)} · {review.mastered ? '已掌握' : '待复盘'} {review.note && ` · ${review.note}`}</p>)}
        </details>}
        <Field label="本次复盘笔记"><textarea name="note" rows="3" maxLength="1000" /></Field>
        <Field label="复盘结果"><select name="mastered" defaultValue={wrong.mastered ? 'yes' : 'no'}><option value="no">继续复盘</option><option value="yes">已掌握</option></select></Field>
        <Submit onClose={() => showModal({ kind: 'wrong-list', subject: modal.subject })}>保存复盘</Submit>
      </form>
      break
    case 'collect':
    case 'collectibles':
    case 'collectible-edit':
    case 'collectible-delete': {
      const plan = getCollectiblePlan(data.settings, theme.id)
      const item = plan.items.find((entry) => entry.id === modal.id)
      const back = () => showModal({ kind: 'collectibles' })
      if (modal.kind === 'collectibles') {
        title = theme.collectibleSettings
        content = <CollectibleSettings plan={plan} owned={data.collection} dispatch={dispatch} showModal={showModal} />
      } else if (modal.kind === 'collectible-edit') {
        title = modal.id ? '编辑藏品' : '新增藏品'
        content = modal.id && !item ? <Empty>该藏品已删除</Empty> : <CollectibleForm item={item} dispatch={dispatch} back={back} />
      } else if (modal.kind === 'collectible-delete') {
        content = item ? <><p className="modal-summary">删除「{item.title}」？</p>
          {item.scope === 'shared' && <p className="muted">这会从两套主题的目录中移除这个藏品。</p>}
          <div className="modal-actions"><button className="button" onClick={back}>取消</button>
            <button className="button danger" onClick={async () => { if (await dispatch({ type: 'collectible-delete', id: item.id })) back() }}>确认删除</button></div>
        </> : <Empty>该藏品已删除</Empty>
      } else {
        content = item && plan.enabled ? <><p className="modal-summary">用 {item.cost} 个{currency}兑换「{item.title}」？</p>
          <div className="modal-actions"><button className="button" onClick={close}>取消</button>
            <button className="button accent" onClick={async () => { if (await dispatch({ type: 'collect', id: item.id, cost: item.cost })) close() }}>确认兑换</button></div>
        </> : <Empty>该藏品当前不可兑换</Empty>
      }
      break
    }
    case 'wishes':
      content = <>
        <div className="visibility-setting">
          <label className="native-check visibility-toggle">
            <input type="checkbox" role="switch" checked={isWishExchangeEnabled(data.settings)}
              onChange={(event) => dispatch({ type: 'wish-visibility', enabled: event.target.checked })} />
            在{navigation.rewards}显示心愿兑换
          </label>
          <p className="subtle">开关即时生效。关闭后可以从数据管理重新开启。</p>
        </div>
        <div className="request-list">{data.wishes.map((item) => <div key={item.id}>
          <div className="flex-grow"><strong>{item.icon} {item.title}</strong><small>{item.cost} 个{currency} · {item.active ? '上架中' : '已下架'}</small></div>
          <button className="button small" onClick={() => showModal({ kind: 'wish', id: item.id })}>编辑</button>
          <button className="button small quiet" onClick={() => dispatch({ type: 'wish-status', id: item.id })}>{item.active ? '下架' : '上架'}</button>
        </div>)}</div>
        <div className="modal-actions"><button className="button accent" onClick={() => showModal({ kind: 'wish' })}><Plus size={15} />新增心愿</button></div>
      </>
      break
    case 'wish':
      content = <form onSubmit={async (event) => {
        event.preventDefault()
        const fields = new FormData(event.currentTarget)
        const title = fieldValue(fields, 'title')
        if (title && await dispatch({ type: 'wish-save', wish: { id: wish?.id, title, icon: fieldValue(fields, 'icon') || '🎁', cost: Number(fields.get('cost')) } })) showModal({ kind: 'wishes' })
      }}>
        <Field label="心愿名称"><input name="title" required defaultValue={wish?.title} maxLength="60" /></Field>
        <Field label="图标（表情符号）"><input name="icon" defaultValue={wish?.icon ?? '🎁'} maxLength="10" /></Field>
        <Field label={`所需${currency}`}><input name="cost" type="number" required defaultValue={wish?.cost} min="1" max="99999" /></Field>
        <Submit onClose={() => showModal({ kind: 'wishes' })} />
      </form>
      break
    case 'score':
      content = parent && <ScoreManager data={data} today={today} close={close} dispatch={dispatch} subjects={subjects} notice={notice} />
      break
    case 'mastery':
      content = <MasteryForm data={data} today={today} close={close} dispatch={dispatch} subjects={subjects} />
      break
    case 'subjects':
      content = <SubjectSettings settings={data.settings} dispatch={dispatch} close={close} />
      break
    case 'stages':
      content = <StageSettings settings={data.settings} dispatch={dispatch} close={close} />
      break
    case 'countdown':
      content = <CountdownSettings settings={data.settings} dispatch={dispatch} close={close} />
      break
    case 'habits':
    case 'sports':
      content = <GridSettings kind={modal.kind} data={data} close={close} dispatch={dispatch} />
      break
    case 'projects':
      content = <ProjectSettings data={data} dispatch={dispatch} close={close} />
      break
    case 'project': {
      const { enabled, projects } = getProjectPlan(data)
      const project = enabled && projects.find((item) => item.id === modal.id)
      if (project) title = project.title
      content = project ? <ProjectForm parent={parent} project={project} dispatch={dispatch} close={close} /> : <Empty>该项目当前不可用</Empty>
      break
    }
  }
  const managesScores = modal.kind === 'score'
  return <Modal key={`${modal.kind}-${modal.id ?? ''}`} title={title} onClose={close}
    className={managesScores ? 'score-dialog' : undefined} notice={managesScores ? undefined : notice}>{content}</Modal>
}
