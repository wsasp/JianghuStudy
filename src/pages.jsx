import { ArrowUpRight, BookOpen, CalendarDays, Check, ChevronRight, CircleUserRound, ClipboardList, Crosshair, Database, Dumbbell, Flag, Gift, Layers3, ListChecks, Plus, ScrollText, Sparkles, TrendingUp, Trophy } from 'lucide-react'
import { CheckButton, CurrencyIcon, Empty, Ledger, Progress, ScoreChart, SectionTitle, WeekGrid } from './components'
import { balanceOf, dateDiff, dateLabel, defaultHabits, defaultSports, getCollectiblePlan, getCountdown, getProjectPlan, getStagePlan, isWishExchangeEnabled, showStudyProjects, subjectTitle } from './model'
import { useTheme } from './themes'

const requestsLabels = { pending: '待确认', approve: '已确认', reject: '已驳回', cancel: '已撤回' }

function Count({ value, unit, className = '' }) {
  return <strong className={`big-count ${className}`}>{value}<small>{unit}</small></strong>
}

function TaskRow({ task, subject, dispatch, showModal, detailed, parent }) {
  return <div className={`task-row ${task.done ? 'task-done' : ''}`}>
    <CheckButton label={`${task.done ? '撤销' : '完成'}${task.title}`} checked={task.done}
      onClick={() => dispatch({ type: 'task', id: task.id, done: !task.done })} />
    <div className="task-info">
      <strong>{task.title}</strong>
      <div className="task-meta">
        {detailed ? <><span>{task.type}</span>{task.duration ? <span>{task.duration} 分钟</span> : null}
          <span className={`level level-${task.level}`}>{task.level}</span></> : <>
          <span className="subject-tag" style={{ '--subject': subject.color }}>{subject.name}</span>
          {task.duration ? <span>{task.duration} 分钟</span> : null}
        </>}
      </div>
      {detailed && task.description && <p className="task-description">{task.description}</p>}
    </div>
    <span className="reward"><CurrencyIcon size={14} /> +{task.reward}</span>
    {detailed && <div className="row-actions">
      <button className="button small" onClick={() => showModal({ kind: 'record', id: task.id })}>记录</button>
      {parent && !task.done && <button className="button small quiet" onClick={() => showModal({ kind: 'task', id: task.id, subject: task.subject })}>调整</button>}
    </div>}
  </div>
}

export function Home({ data, today, week, parent, dispatch, go, showModal, journalTitle, subjects }) {
  const { currency } = useTheme()
  const { enabled: showStages, stages } = getStagePlan(data.settings)
  const stageIndex = stages.findIndex((stage) => today >= stage.start && today <= stage.end)
  const start = data.settings.start || stages[0]?.start
  const end = stages.at(-1)?.end
  const total = start && end ? dateDiff(start, end) + 1 : 0
  const elapsed = start ? Math.max(0, Math.min(total, dateDiff(start, today))) : 0
  const countdown = getCountdown(data.settings)
  const left = countdown.enabled && countdown.date ? dateDiff(today, countdown.date) : null
  const percent = week.required.length ? Math.round(100 * week.done / week.required.length) : 0
  const plan = week.tasks.filter((task) => task.inPlan)
  const planDone = plan.filter((task) => task.done).length
  const daysWithPlan = week.days.filter((day) => plan.some((task) => task.date === day))
  const nearest = daysWithPlan.findIndex((day) => day >= today)
  const startIndex = nearest < 0 ? Math.max(0, daysWithPlan.length - 2) : nearest
  const shownDays = daysWithPlan.slice(startIndex, startIndex + 2)
  const habitCount = data.marks.filter((mark) => mark.kind === 'habit' && week.inWeek(mark.date)).length
  const habitRows = (data.settings.habits ?? defaultHabits).filter((row) => row.enabled)
  const subjectsById = new Map(subjects.map((subject) => [subject.id, subject]))
  const wrong = data.wrong.filter((item) => subjectsById.has(item.subject))
  const activeWrong = wrong.filter((item) => !item.mastered)
  const reviewed = wrong.filter((item) => item.reviews.some((review) => week.inWeek(review.date))).length
  const mastery = subjects.map(({ id }) => data.mastery[id]).filter(Boolean)
  return <>
    <section className="hero" aria-labelledby="journal-title">
      <div className="hero-content">
        <h1 id="journal-title">{journalTitle}</h1>
        {left !== null && <div className="hero-countdown" role="group" aria-label="目标倒计时">
          <div className="countdown-main"><span className="countdown-label">{countdown.name}倒计时</span>
            <div className="countdown-value">{Math.max(0, left)} <span>天</span></div>
          </div>
          <div className="countdown-note">
            <strong>目标日期 {countdown.date.replaceAll('-', '.')}</strong>
            {left <= 0 && <span>{left === 0 ? '今天是目标日' : '目标日期已过'}</span>}
          </div>
        </div>}
      </div>
    </section>

    <div className="stats-grid">
      <section className="stat">
        <span className="stat-icon"><ListChecks size={21} /></span>
        <div className="stat-content"><span className="stat-label">本周任务进度</span><Count value={week.required.length ? percent : '—'} unit="%" />
          <span className="stat-note">{week.required.length ? `已完成 ${week.done} / ${week.required.length} 项必做任务` : '本周暂无任务'}</span>
          <Progress label="本周任务进度" value={percent} /></div>
      </section>
      <section className="stat stat-gold">
        <span className="stat-icon"><CurrencyIcon size={21} /></span>
        <div className="stat-content"><span className="stat-label">本周新得{currency}</span><Count value={week.earn} unit="个" className="gold" />
          <button className="text-button stat-link" onClick={() => go('rewards')}>当前余额 {balanceOf(data)} <ArrowUpRight size={13} /></button></div>
      </section>
      <section className="stat">
        <span className="stat-icon"><Flag size={20} /></span>
        <div className="stat-content"><span className="stat-label">坚持天数</span><Count value={week.streak} unit="天" />
          <span className="stat-note">本周习惯打卡 {week.checkDays} / 7 天</span></div>
      </section>
    </div>

    <div className="dashboard-grid">
      <section className="panel plan-panel">
        <SectionTitle icon={CalendarDays} title="本周学习计划"
          action={<div className="row-actions">
            <span className="counter">{planDone}<span> / {plan.length} 项</span></span>
            <button className="button small" onClick={() => showModal(parent
              ? { kind: 'plan' }
              : { kind: 'parent', next: { kind: 'plan' } })}>管理计划</button>
          </div>} />
        {shownDays.length ? shownDays.map((day) => {
          const tasks = plan.filter((task) => task.date === day)
          return <div className="plan-group" key={day}>
            <div className="plan-date"><span className={day === today ? 'date-chip current' : 'date-chip'}>
              {day === today ? '今天' : ['周一', '周二', '周三', '周四', '周五', '周六', '周日'][week.days.indexOf(day)]}</span>
              <span>{dateLabel(day)}</span><span className="plan-day-count">{tasks.filter((task) => task.done).length}/{tasks.length}</span></div>
            {tasks.map((task) => <TaskRow key={task.id} task={task} subject={subjectsById.get(task.subject)} dispatch={dispatch} />)}
          </div>
        }) : <Empty>本周暂无学习计划</Empty>}
        <button className="text-button panel-footer-link" onClick={() => showModal({ kind: 'plan' })}>查看整周计划 <ChevronRight size={15} /></button>
      </section>
      <section className="panel habit-panel">
        <SectionTitle icon={ListChecks} title="习惯打卡"
          action={<span className="counter">{week.checkDays}<span> / 7 天</span></span>} />
        {habitRows.length ? <WeekGrid rows={habitRows} days={week.days} today={today} marks={data.marks} kind="habit" parent={parent} dispatch={dispatch} />
          : <Empty>家长可以在数据管理里启用习惯项目</Empty>}
        <div className="panel-foot">本周已打卡 {habitCount} 格 <span><CurrencyIcon size={14} /> 每格 +1</span></div>
      </section>
      <section className="panel">
        <SectionTitle icon={TrendingUp} title="成绩趋势" action={<span className="subtle">近 30 天</span>} />
        <ScoreChart scores={data.scores} today={today} subjects={subjects} />
      </section>
      <section className="panel">
        <SectionTitle icon={BookOpen} title="错题整理"
          action={<button className="text-button" onClick={() => showModal({ kind: 'wrong-list' })}>查看全部 <ChevronRight size={15} /></button>} />
        <div className="wrong-summary"><span><strong>{activeWrong.length}</strong>待复盘</span><span><strong>{wrong.filter((item) => week.inWeek(item.date)).length}</strong>本周新增</span><span><strong>{reviewed}</strong>本周复盘</span></div>
        <div className="short-list">{subjects.map((subject) => <div key={subject.id}>
          <i style={{ background: subject.color }} /><span>{subject.name}错题</span>
          <small>{wrong.filter((item) => item.subject === subject.id).length} 道</small>
          <button className="icon-button" aria-label={`新增${subject.name}错题`} onClick={() => showModal({ kind: 'wrong', subject: subject.id })}><Plus size={16} /></button>
          <button className="icon-button" aria-label={`查看${subject.name}错题`} onClick={() => showModal({ kind: 'wrong-list', subject: subject.id })}><ChevronRight size={16} /></button>
        </div>)}</div>
      </section>
      <section className="panel">
        <SectionTitle icon={Crosshair} title="成长进度" action={<span className="subtle">学科掌握度</span>} />
        <div className="mastery-top"><Count value={mastery.length ? Math.round(mastery.reduce((sum, entry) => sum + entry.value, 0) / mastery.length) : '—'} unit="%" /><span>平均掌握度 · {mastery.length} 科有记录</span></div>
        <div className="mastery-list">{subjects.map((subject) => <div key={subject.id}>
          <span>{subject.name}</span><Progress label={`${subject.name}掌握度`} value={data.mastery[subject.id]?.value ?? 0} color={subject.color} />
          <small>{data.mastery[subject.id] ? `${data.mastery[subject.id].value}%` : '—'}</small>
        </div>)}</div>
      </section>
      {showStages && <section className="panel" aria-label="备考阶段">
        <SectionTitle icon={Flag} title="备考阶段" action={total > 0 && <span className="subtle">备考进度 {elapsed} / {total} 天</span>} />
        {stages.length ? <div className="phases">{stages.map((item, index) => <div className={`phase ${index === stageIndex ? 'active-phase' : ''}`} key={item.id}>
          <span className="phase-dot" /><div><strong>{item.name}</strong>
            <span><time dateTime={item.start}>{item.start.replaceAll('-', '.')}</time> – <time dateTime={item.end}>{item.end.replaceAll('-', '.')}</time></span>
            {item.description && <span>{item.description}</span>}
          </div>
          <span className="pill">{index === stageIndex ? '进行中' : today > item.end ? '已结束' : '未开始'}</span>
        </div>)}</div> : <Empty>暂无阶段，可在数据管理中添加</Empty>}
      </section>}
    </div>
  </>
}

export function Study({ data, week, subject: selectedSubject, setSubject, parent, dispatch, showModal, subjects }) {
  const theme = useTheme()
  const current = subjects.find(({ id }) => id === selectedSubject) ?? subjects[0]
  const heading = <PageHeading icon={BookOpen} title={theme.navigation.study} description="分科学习、训练记录和错题复盘"
    action={<button className="button" onClick={() => showModal(parent ? { kind: 'subjects' } : { kind: 'parent', next: { kind: 'subjects' } })}>学科设置</button>} />
  if (!current) return <>{heading}<section className="panel"><Empty>暂无显示中的学科。可以在学科设置中新增或显示学科。</Empty></section></>
  const subject = current.id
  const tasks = week.tasks.filter((task) => task.subject === subject)
  const done = tasks.filter((task) => task.done).length
  const records = data.tasks.filter((task) => task.subject === subject && task.done && task.record)
    .sort((a, b) => b.record.date.localeCompare(a.record.date))
  const latest = records.filter((task) => week.inWeek(task.record.date))
  const totalQuestions = latest.reduce((sum, task) => sum + (task.record.total ?? 0), 0)
  const correct = latest.reduce((sum, task) => sum + (task.record.correct ?? 0), 0)
  const pendingWrong = data.wrong.filter((item) => item.subject === subject && !item.mastered).length
  return <>
    {heading}
    <div className="subject-tabs" aria-label="选择学科">{subjects.map((entry) => {
      const list = week.tasks.filter((task) => task.subject === entry.id)
      return <button key={entry.id} className={entry.id === subject ? 'selected' : ''} aria-pressed={subject === entry.id}
        onClick={() => setSubject(entry.id)} style={{ '--subject': entry.color }}>
        <i />{entry.name}<small>{list.filter((task) => task.done).length}/{list.length}</small>
      </button>
    })}</div>
    <div className="stats-grid study-stats">
      <div className="stat compact"><span className="stat-label">{subjectTitle(current)}本周任务</span><Count value={done} unit={`/ ${tasks.length} 项`} /></div>
      <div className="stat compact"><span className="stat-label">掌握度</span><Count value={data.mastery[subject]?.value ?? '—'} unit="%" /></div>
      <div className="stat compact"><span className="stat-label">本周专注</span><Count value={latest.reduce((sum, task) => sum + (task.record.minutes ?? 0), 0)} unit="分钟" />
        <span className="stat-note">正确率 {totalQuestions ? `${Math.round(100 * correct / totalQuestions)}%` : '—'}</span></div>
    </div>
    <div className="dashboard-grid">
      <section className="panel">
        <SectionTitle icon={ClipboardList} title={`本周${current.name}任务`}
          action={<button className="button accent" onClick={() => showModal(parent ? { kind: 'task', subject } : { kind: 'parent', next: { kind: 'task', subject } })}><Plus size={16} />家长新增</button>} />
        {tasks.length ? <div className="detail-tasks">{tasks.map((task) => <TaskRow key={task.id} task={task} subject={current} detailed
          dispatch={dispatch} showModal={showModal} parent={parent} />)}</div> : <Empty>本科目本周暂无任务</Empty>}
      </section>
      <div className="side-stack">
        <section className="panel">
          <SectionTitle icon={ScrollText} title="最近学习记录" action={<span className="subtle">{records.length} 条</span>} />
          {records.length ? <div className="short-list">{records.slice(0, 8).map((task) => <div key={task.id}>
            <i style={{ background: current.color }} /><span>{task.title}</span><small>{dateLabel(task.record.date)}{task.record.minutes !== null && ` · ${task.record.minutes} 分钟`}</small>
            <button className="icon-button" aria-label={`查看${task.title}记录`} onClick={() => showModal({ kind: 'record', id: task.id })}><ChevronRight size={16} /></button>
          </div>)}</div> : <Empty>完成任务后会自动生成记录</Empty>}
        </section>
        <section className="panel">
          <SectionTitle icon={BookOpen} title={`${current.name}错题`}
            action={<button className="button small" onClick={() => showModal({ kind: 'wrong', subject })}><Plus size={15} />新增</button>} />
          <div className="inline-split"><span>{pendingWrong} 道待复盘</span>
            <button className="text-button" onClick={() => showModal({ kind: 'wrong-list', subject })}>打开错题集 <ChevronRight size={15} /></button></div>
        </section>
      </div>
    </div>
  </>
}

export function Training({ data, today, week, parent, dispatch, showModal }) {
  const theme = useTheme()
  const sports = (data.settings.sports ?? defaultSports).filter((sport) => sport.enabled)
  const sportMarks = data.marks.filter((mark) => mark.kind === 'sport' && week.inWeek(mark.date))
  const active = sports.filter((sport) => sportMarks.some((mark) => mark.item === sport.id)).length
  const { enabled, projects } = showStudyProjects ? getProjectPlan(data) : { enabled: false }
  return <>
    <PageHeading icon={Dumbbell} title={theme.navigation.training} description={enabled ? '体能打卡和研学项目' : '运动打卡与每周目标'} />
    <div className="dashboard-grid">
      <section className="panel">
        <SectionTitle icon={CalendarDays} title="运动打卡" action={<span className="counter">{active}<span> / {sports.length} 项已练</span></span>} />
        {sports.length ? <WeekGrid rows={sports} days={week.days} today={today} marks={data.marks} kind="sport" parent={parent} dispatch={dispatch} />
          : <Empty>家长可以在数据管理里启用运动项目</Empty>}
        <div className="panel-foot">同日同项计一次 <span><CurrencyIcon size={14} /> 每次 +1</span></div>
      </section>
      <section className="panel">
        <SectionTitle icon={Flag} title="本周运动目标" />
        <div className="sport-list">{sports.map((sport) => {
          const count = sportMarks.filter((mark) => mark.item === sport.id).length
          return <div key={sport.id} className="sport-row"><span className="item-icon">{sport.icon}</span><div>
            <strong>{sport.title}</strong><span>{sport.description} · {sport.duration} 分钟</span>
            <Progress label={sport.title} value={Math.min(100, 100 * count / sport.goal)} />
          </div><span className={`pill ${count >= sport.goal ? 'selected' : ''}`}>{count >= sport.goal ? '已达标' : `${count} / ${sport.goal} 次`}</span></div>
        })}</div>
      </section>
    </div>
    {enabled && <section className="panel standalone" aria-label="研学项目">
      <SectionTitle icon={Layers3} title="研学项目"
        action={<button className="button" onClick={() => showModal(parent ? { kind: 'projects' } : { kind: 'parent', next: { kind: 'projects' } })}>项目设置</button>} />
      {projects.length ? projects.map((project) => <article className="project-row" key={project.id}>
        <div><h3>{project.title}</h3>{project.description && <p>{project.description}</p>}</div>
        <div className="row-actions"><span className="pill">{project.status}</span>
          <button className="button" onClick={() => showModal({ kind: 'project', id: project.id })}>查看项目 <ChevronRight size={15} /></button>
        </div>
      </article>) : <Empty>暂无研学项目，可在项目设置中添加</Empty>}
    </section>}
  </>
}

export function Rewards({ data, parent, dispatch, showModal }) {
  const theme = useTheme()
  const { currency, collectibles: collectiblesTitle, collectibleSettings } = theme
  const balance = balanceOf(data)
  const { enabled: showCollectibles, items: collectibles } = getCollectiblePlan(data.settings, theme.id)
  const showWishes = isWishExchangeEnabled(data.settings)
  const rewardTypes = [showCollectibles && '藏品', showWishes && '家庭心愿'].filter(Boolean)
  const description = rewardTypes.length ? `用积累的${currency}兑换${rewardTypes.join('和')}` : `查看${currency}收支记录`
  const ownedCount = collectibles.filter((item) => data.collection.includes(item.id)).length
  return <>
    <PageHeading icon={Trophy} title={theme.navigation.rewards} description={description}
      action={<span className="wallet-count"><CurrencyIcon size={21} />{balance} <small>个{currency}</small></span>} />
    {showCollectibles && <section className="panel" aria-label={collectiblesTitle}>
      <SectionTitle icon={Sparkles} title={collectiblesTitle} action={<div className="row-actions">
        {collectibles.length > 0 && <span className="subtle">已收藏 {ownedCount} / {collectibles.length} 件</span>}
        <button className="button" onClick={() => showModal(parent ? { kind: 'collectibles' } : { kind: 'parent', next: { kind: 'collectibles' } })}>{collectibleSettings}</button>
      </div>} />
      {collectibles.length ? <div className="item-grid">{collectibles.map((item) => {
        const owned = data.collection.includes(item.id)
        return <article className="item-card" key={item.id}>
          <span className="item-icon">{item.icon}</span><h3>{item.title}</h3><p>{item.description}</p>
          <div className="item-bottom"><span className="reward"><CurrencyIcon />{item.cost}</span>
            {owned ? <span className="available"><Check size={15} />已收藏</span>
              : balance >= item.cost ? <button className="button small accent" onClick={() => showModal({ kind: 'collect', id: item.id })}>兑换</button>
                : <span className="subtle">还差 {item.cost - balance} 个</span>}
          </div>
        </article>
      })}</div> : <Empty>暂无藏品，可在{collectibleSettings}中添加</Empty>}
    </section>}
    {showWishes && <section className="panel standalone" aria-label="心愿兑换">
      <SectionTitle icon={Gift} title="心愿兑换"
        action={<button className="button" onClick={() => showModal(parent ? { kind: 'wishes' } : { kind: 'parent', next: { kind: 'wishes' } })}>家长设置</button>} />
      <div className="item-grid">{data.wishes.filter((item) => item.active).map((item) => {
        const pending = data.requests.some((request) => request.wishId === item.id && request.status === 'pending')
        return <article className="item-card wish" key={item.id}><span className="item-icon">{item.icon}</span>
          <h3>{item.title}</h3><p>家长确认后生效</p><div className="item-bottom">
            <span className="reward"><CurrencyIcon />{item.cost}</span>
            {pending ? <span className="subtle">待确认</span> : balance >= item.cost ?
              <button className="button small" onClick={() => dispatch({ type: 'request', id: item.id })}>申请</button> :
              <span className="subtle">还差 {item.cost - balance} 个</span>}
          </div>
        </article>
      })}</div>
      {!data.wishes.some((item) => item.active) && <Empty>暂无上架心愿</Empty>}
    </section>}
    <div className={showWishes ? 'dashboard-grid standalone' : 'standalone'}>
      {showWishes && <section className="panel" aria-label="心愿申请">
        <SectionTitle icon={ClipboardList} title="心愿申请" />
        {data.requests.length ? <div className="request-list">{data.requests.map((item) => <div key={item.id}>
          <div><strong>{item.title}</strong><small>{dateLabel(item.date)} · {item.cost} 个{currency}</small></div>
          {item.status === 'pending' ? <div className="row-actions">{parent ? <>
            <button className="button small accent" onClick={() => dispatch({ type: 'approve', id: item.id })}>确认</button>
            <button className="button small" onClick={() => dispatch({ type: 'reject', id: item.id })}>驳回</button>
          </> : <><span className="pill">待确认</span><button className="button small quiet" onClick={() => dispatch({ type: 'cancel', id: item.id })}>撤回</button></>}</div>
            : <span className="pill">{requestsLabels[item.status]}</span>}
        </div>)}</div> : <Empty>暂无心愿申请</Empty>}
      </section>}
      <section className="panel"><SectionTitle icon={ScrollText} title={`${currency}记录`} action={<span className="subtle">最新入账优先</span>} />
        <Ledger ledger={data.ledger} /></section>
    </div>
  </>
}

function PageHeading({ icon: Icon, title, description, action }) {
  return <div className="page-heading"><div className="page-heading-main">
    <span className="page-emblem"><Icon size={24} /></span><div><h1>{title}</h1><p>{description}</p></div>
  </div>{action}</div>
}

export function Manage({ data, parent, showModal, studentName, subjects }) {
  const { id: themeId, navigation, collectibles: collectiblesTitle } = useTheme()
  const open = (kind) => showModal(parent ? { kind } : { kind: 'parent', next: { kind } })
  const countdown = getCountdown(data.settings)
  const stagePlan = getStagePlan(data.settings)
  const projectPlan = showStudyProjects && getProjectPlan(data)
  const collectiblePlan = getCollectiblePlan(data.settings, themeId)
  return <>
    <PageHeading icon={ClipboardList} title="数据管理" description="维护学生档案、学习计划、成绩和心愿" />
    <div className="dashboard-grid">
      {[
        { icon: Database, kind: 'backup', title: '数据备份', text: '导入或导出 JSON 文件，备份及迁移本机记录。' },
        { icon: CircleUserRound, kind: 'profile', title: '学生档案', text: studentName },
        { icon: BookOpen, kind: 'subjects', title: '学科设置', text: `${navigation.study}显示 ${subjects.length} 个学科` },
        { icon: CalendarDays, kind: 'countdown', title: '目标倒计时', text: countdown.enabled ? `${countdown.name} · ${countdown.date}` : '首页已关闭倒计时' },
        { icon: Flag, kind: 'stages', title: '备考阶段', text: stagePlan.enabled ? `已设置 ${stagePlan.stages.length} 个阶段` : '首页已隐藏备考阶段' },
        { icon: TrendingUp, kind: 'score', title: '成绩管理', text: '批量新增和修改各科考试成绩。' },
        { icon: Crosshair, kind: 'mastery', title: '学科掌握度', text: '更新各科评估，汇总到首页成长进度。' },
        { icon: Sparkles, kind: 'collectibles', title: collectiblesTitle, text: collectiblePlan.enabled ? `已设置 ${collectiblePlan.items.length} 件藏品` : `${navigation.rewards}已隐藏${collectiblesTitle}` },
        { icon: Gift, kind: 'wishes', title: '心愿设置', text: isWishExchangeEnabled(data.settings) ? `当前上架 ${data.wishes.filter((item) => item.active).length} 个心愿。` : `${navigation.rewards}已隐藏心愿兑换` },
        { icon: CalendarDays, kind: 'habits', title: '习惯打卡', text: '设置习惯名称、说明与启停。' },
        { icon: Dumbbell, kind: 'sports', title: '运动项目', text: '设置运动项目、训练说明和周目标。' },
        ...(projectPlan ? [{ icon: Layers3, kind: 'projects', title: '研学项目', text: projectPlan.enabled ? `已设置 ${projectPlan.projects.length} 个项目` : `${navigation.training}页已隐藏研学项目` }] : []),
      ].map((card) => <section className="panel manage-panel" key={card.kind}>
        <SectionTitle icon={card.icon} title={card.title} description={card.text}
          action={<button className="button" onClick={() => open(card.kind)}>管理 <ChevronRight size={15} /></button>} />
      </section>)}
    </div>
  </>
}
