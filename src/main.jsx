import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BookOpen, CalendarDays, ChevronRight, CircleUserRound, Dumbbell, House, Palette, ShieldCheck, Trophy } from 'lucide-react'
import { CurrencyIcon, ThemeChoices } from './components'
import { Dialogs } from './dialogs'
import { applyChange, balanceOf, defaultStudentName, getActiveSubjects, getWeekly, seedData, todayKey } from './model'
import { Home, Manage, Rewards, Study, Training } from './pages'
import { appName, getTheme, ThemeContext } from './themes'
import { createPin, isPin, verifyPin } from './pin'
import { loadSnapshot, onSnapshotChange, updateSnapshot } from './storage'
import { PwaStatus } from './pwa'
import '@fontsource-variable/noto-sans-sc'
import './styles.css'
import './theme-egg.css'

const navigation = [
  { id: 'home', icon: House },
  { id: 'study', icon: BookOpen },
  { id: 'training', icon: Dumbbell },
  { id: 'rewards', icon: Trophy },
]

function route() {
  const candidate = window.location.hash.slice(1)
  return candidate === 'manage' || navigation.some(({ id }) => id === candidate) ? candidate : 'home'
}

function App({ snapshot, setSnapshot }) {
  const [page, setPage] = useState(route)
  const [subject, setSubject] = useState('chinese')
  const [parent, setParent] = useState(false)
  const { data, themeId } = snapshot
  const [today, setToday] = useState(todayKey)
  const [modal, showModal] = useState(null)
  const [notice, setNotice] = useState('')
  const saving = useRef(false)
  const week = getWeekly(data, today)
  const theme = getTheme(themeId)
  const { brandIcon: BrandIcon, currency } = theme
  const subjects = getActiveSubjects(data.settings).map((subject) => ({
    ...subject,
    name: theme.standardSubjects ? subject.standard ?? subject.name : subject.name,
    color: theme.subjectColors?.[subject.id] ?? subject.color,
  }))
  const studentName = data.settings.studentName ?? defaultStudentName
  const journalTitle = `${studentName}${theme.journalSuffix}`
  const dateDisplay = new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', month: 'long', day: 'numeric', weekday: 'long' }).format(new Date(`${today}T12:00:00+08:00`))

  useEffect(() => {
    const updateRoute = () => {
      setPage(route())
      showModal(null)
      window.scrollTo(0, 0)
    }
    const updateDay = () => setToday(todayKey())
    window.addEventListener('hashchange', updateRoute)
    window.addEventListener('focus', updateDay)
    const clock = window.setInterval(updateDay, 30_000)
    return () => {
      window.removeEventListener('hashchange', updateRoute)
      window.removeEventListener('focus', updateDay)
      window.clearInterval(clock)
    }
  }, [])

  useEffect(() => {
    if (!notice) return
    const timeout = window.setTimeout(() => setNotice(''), 5000)
    return () => window.clearTimeout(timeout)
  }, [notice])

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme.id
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.browserColor)
    document.title = `${journalTitle} · ${appName}`
  }, [journalTitle, theme])

  async function dispatch(action) {
    if (saving.current) return false
    saving.current = true
    try {
      const result = await updateSnapshot((current) => {
        const change = applyChange(current.data, { ...action, parent }, todayKey(), getTheme(current.themeId))
        return { next: change.next && { ...current, data: change.next }, message: change.message }
      })
      setSnapshot(result.snapshot)
      setNotice(result.message)
      return result.saved
    } catch {
      setNotice('暂时无法保存，本机记录未改动。请检查设备存储后重试。')
      return false
    } finally {
      saving.current = false
    }
  }

  async function chooseTheme(id) {
    if (!parent) return
    try {
      const result = await updateSnapshot((current) => ({ next: { ...current, themeId: getTheme(id).id } }))
      setSnapshot(result.snapshot)
      showModal(null)
    } catch {
      setNotice('暂时无法保存主题选择，请重试。')
    }
  }

  async function restoreBackup(backup) {
    if (!parent || saving.current) return false
    saving.current = true
    try {
      const result = await updateSnapshot((current) => ({
        next: { ...current, data: backup.data, themeId: backup.themeId },
      }))
      setSnapshot(result.snapshot)
      setSubject('chinese')
      setNotice('备份已恢复。')
      return true
    } catch {
      setNotice('恢复失败，本机记录未改动。')
      return false
    } finally {
      saving.current = false
    }
  }

  function go(id) {
    if (id === route()) window.scrollTo({ top: 0, behavior: 'smooth' })
    else window.location.hash = id
  }

  const shared = { data, today, week, parent, dispatch, showModal, studentName, subjects }
  const profileLink = <a className="profile" href="#manage" title={`${studentName} · 数据管理`}
    aria-label="数据管理" aria-current={page === 'manage' ? 'page' : undefined}
    onClick={(event) => { event.preventDefault(); go('manage') }}>
    <span className="profile-seal" aria-hidden="true">{Array.from(studentName)[0]}</span>
    <span className="profile-identity"><strong>{studentName}</strong><small>数据管理</small></span>
    <ChevronRight className="nav-arrow" size={16} />
  </a>
  return <ThemeContext.Provider value={theme}><div className="app-shell">
    <aside className="sidebar">
      <a href="#home" className="brand" aria-label={appName} onClick={(event) => { event.preventDefault(); go('home') }}>
        <span className="brand-seal"><BrandIcon size={25} strokeWidth={1.8} /></span>
        <span><strong>{appName}</strong></span>
      </a>
      <nav aria-label="主导航">
        {navigation.map(({ id, icon: Icon }) => <a key={id} href={`#${id}`}
          className={`nav-link ${page === id ? 'active' : ''}`} aria-label={theme.navigation[id]} aria-current={page === id ? 'page' : undefined}
          onClick={(event) => { event.preventDefault(); go(id) }}><Icon size={19} strokeWidth={1.8} /><span>{theme.navigation[id]}</span>
          {page === id && <ChevronRight size={16} className="nav-arrow" />}</a>)}
      </nav>
      <div className="sidebar-bottom">
        <PwaStatus />
        {profileLink}
      </div>
    </aside>
    <div className="workspace">
      <header className="topbar">
        <a href="#home" className="mobile-brand" onClick={(event) => { event.preventDefault(); go('home') }}>
          <BrandIcon size={19} /><span>{appName}</span>
        </a>
        <span className="page-label">{theme.navigation[page]}</span>
        <div className="top-controls">
          <span className="header-date"><CalendarDays size={15} />{dateDisplay}</span>
          <button className="wallet" onClick={() => go('rewards')} aria-label={`${currency}余额 ${balanceOf(data)}，打开${theme.navigation.rewards}`}>
            <CurrencyIcon size={16} /><strong>{balanceOf(data)}</strong><span>{currency}</span></button>
          {parent && <button className="button theme-button" aria-label="切换主题" aria-haspopup="dialog" title={`当前主题：${theme.label}`}
            onClick={() => { setNotice(''); showModal({ kind: 'theme' }) }}><Palette size={16} /><span>主题</span></button>}
          <button className={`button parent-button ${parent ? 'accent' : ''}`} onClick={() => {
            if (parent) { setParent(false); showModal(null); setNotice('已回到学员模式。') }
            else showModal({ kind: 'parent' })
          }} aria-label={parent ? '退出家长模式' : '家长模式'} title={parent ? '退出家长模式' : '进入家长模式'}>
            {parent ? <ShieldCheck size={16} /> : <CircleUserRound size={16} />}
            <span>{parent ? '退出家长模式' : '家长模式'}</span>
          </button>
          {profileLink}
        </div>
      </header>
      <div className="mobile-pwa-status"><PwaStatus /></div>
      <main className="main-content" id="main-content">
        {page === 'home' && <Home {...shared} go={go} journalTitle={journalTitle} />}
        {page === 'study' && <Study {...shared} subject={subject} setSubject={setSubject} />}
        {page === 'training' && <Training {...shared} />}
        {page === 'rewards' && <Rewards {...shared} />}
        {page === 'manage' && <Manage {...shared} />}
      </main>
    </div>
    <nav className="mobile-nav" aria-label="移动端主导航">
      {navigation.map(({ id, icon: Icon }) => <a key={id} href={`#${id}`} aria-current={id === page ? 'page' : undefined}
          className={page === id ? 'active' : ''} onClick={(event) => { event.preventDefault(); go(id) }}><Icon size={19} /><span>{theme.navigation[id]}</span></a>)}
    </nav>
    <Dialogs {...shared} modal={modal} notice={notice} snapshot={snapshot} onRestore={restoreBackup}
      onThemeChange={chooseTheme} onUnlock={async (pin) => {
        if (!await verifyPin(pin, snapshot.parentPin)) return false
        setParent(true)
        showModal(modal.next ?? null)
        setNotice('已进入家长模式。')
        return true
      }} />
    {!modal && <div className={`toast ${notice ? 'visible' : ''}`} role="status">{notice}</div>}
  </div></ThemeContext.Provider>
}

function Setup({ onReady }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [themeId, setThemeId] = useState(() => getTheme().id)

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const fields = new FormData(event.currentTarget)
    const name = fields.get('name').trim()
    const pin = fields.get('pin')
    if (!name || [...name].length > 20) return setError('请输入 1 至 20 个字符作为学生姓名。')
    if (!isPin(pin) || pin !== fields.get('confirmation')) return setError('请输入两次相同的 6 位数字 PIN。')
    setBusy(true)
    setError('')
    try {
      const parentPin = await createPin(pin)
      const result = await updateSnapshot((current) => {
        if (current) return {}
        const data = seedData()
        data.settings.studentName = name
        return { next: { schemaVersion: 1, data, parentPin, themeId } }
      })
      onReady(result.snapshot)
    } catch {
      setError('初始化失败。请通过安装后的应用打开，并检查本机存储。')
    } finally {
      setBusy(false)
    }
  }

  return <main className="startup"><form className="panel startup-card" onSubmit={submit}>
    <h1>{appName}</h1>
    <p>请家长先设置学生档案和家长 PIN。开始使用后，可在首页修改预置的本周学习计划。</p>
    <label>学生姓名<input name="name" autoComplete="off" maxLength={40} required /></label>
    <label>家长 PIN<input name="pin" type="password" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="new-password" required /></label>
    <label>确认家长 PIN<input name="confirmation" type="password" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="off" required /></label>
    <p className="muted">请记住 PIN。它保存在本机，备份文件中没有 PIN。</p>
    <fieldset className="setup-theme">
      <legend>选择主题</legend>
      <ThemeChoices selected={themeId} onChange={setThemeId} disabled={busy} />
    </fieldset>
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="button accent" disabled={busy}>{busy ? '正在保存…' : '开始使用'}</button>
    <PwaStatus />
  </form></main>
}

function Root() {
  const [snapshot, setSnapshot] = useState(undefined)
  const [error, setError] = useState(false)

  async function refresh() {
    try {
      setSnapshot(await loadSnapshot())
      setError(false)
    } catch {
      setError(true)
    }
  }

  useEffect(() => {
    refresh()
    const unsubscribe = onSnapshotChange(refresh)
    const onVisible = () => { if (document.visibilityState === 'visible') refresh() }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      unsubscribe()
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  if (error || snapshot === undefined) return <main className="startup"><section className="panel startup-card">
    <h1>{appName}</h1>
    <p role="status">{error ? '暂时无法读取本机数据。' : '正在读取本机数据…'}</p>
    {error && <button className="button accent" onClick={refresh}>重试</button>}
  </section></main>
  if (snapshot === null) return <Setup onReady={setSnapshot} />
  return <App snapshot={snapshot} setSnapshot={setSnapshot} />
}

createRoot(document.getElementById('root')).render(<Root />)
