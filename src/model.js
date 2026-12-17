const dayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
})
const dayMs = 86_400_000
export const defaultStudentName = '学员'

export function todayKey() {
  const { year, month, day } = Object.fromEntries(dayFormat.formatToParts(new Date()).map(({ type, value }) => [type, value]))
  return `${year}-${month}-${day}`
}
export const shiftDay = (day, offset) => new Date(Date.parse(day) + offset * dayMs).toISOString().slice(0, 10)
export const dateDiff = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / dayMs)
export const weekStart = (day) => shiftDay(day, -((new Date(day).getUTCDay() + 6) % 7))
export const dateLabel = (day) => day ? day.slice(5).split('-').map(Number).join('/') : '—'
export const weekdays = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
export const uid = () => globalThis.crypto.randomUUID()

export function getCountdown(settings) {
  return settings.countdown ?? { enabled: Boolean(settings.exam), name: '中考', date: settings.exam ?? '' }
}

export function getStagePlan(settings) {
  return {
    enabled: settings.stagesEnabled ?? true,
    stages: (settings.stages ?? []).map((stage, index) => ({ ...stage, id: stage.id ?? `stage-${index + 1}` })),
  }
}

// Keep existing project records in backups, independently of this release's UI.
export const showStudyProjects = false
const defaultProject = {
  id: 'sanxingdui', title: '三星堆 · 青铜文明研学',
  description: '了解古蜀青铜器的铸造与祭祀含义，写一篇研学笔记。',
  status: '进行中',
}

export function getProjectPlan(state) {
  return {
    enabled: state.settings.projectsEnabled ?? true,
    projects: state.projects ?? [{ ...defaultProject, ...state.project }],
  }
}

export function isDateKey(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(value)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

const defaultSubjects = [
  { id: 'chinese', name: '国学', standard: '语文', color: '#a8bce0', mastery: 64 },
  { id: 'math', name: '算数', standard: '数学', color: '#79bde0', mastery: 59 },
  { id: 'english', name: '外语', standard: '英语', color: '#9cc9a5', mastery: 56 },
  { id: 'physics', name: '物理', standard: '物理', color: '#d79087', mastery: 51 },
  { id: 'chemistry', name: '炼丹', standard: '化学', color: '#e0bc77', mastery: 52 },
  { id: 'history', name: '政史', standard: '道法与历史', color: '#bc9ed8', mastery: 60 },
]
export const getSubjects = (settings) => settings.subjects ?? defaultSubjects
export const getActiveSubjects = (settings) => getSubjects(settings).filter(({ status }) => !status || status === 'active')
export const subjectTitle = (subject) => subject?.standard && subject.standard !== subject.name
  ? `${subject.name}（${subject.standard}）` : subject?.name ?? '未分类'
export const levels = { '普通': 2, '选做': 3, '挑战': 5 }
export const habits = ['每日学习', '专注学习', '错题复盘', '背诵积累', '早起学习', '睡前复盘', '运动锻炼']
export const defaultHabits = habits.map((title) => ({ id: title, title, enabled: true, description: '' }))
export const sports = [
  { id: 'volleyball', title: '垫排球', icon: '🏐', description: '每组 40 次，共 3 组', duration: 20, goal: 3 },
  { id: 'running', title: '800 米', icon: '⏱️', description: '记录个人配速和完成情况', duration: 15, goal: 3 },
  { id: 'pullup', title: '斜身引体', icon: '🤸', description: '每组 15 次，共 4 组', duration: 15, goal: 3 },
  { id: 'jump', title: '跳远', icon: '👟', description: '立定跳远练习', duration: 15, goal: 3 },
]
export const defaultSports = sports.map((item) => ({ ...item, enabled: true }))
const wuxiaCollectibles = [
  { id: 'dragon', title: '涯角枪·龙胆', icon: '🐉', description: '赵云 · 常山赵子龙', cost: 60 },
  { id: 'tiger', title: '虎头湛金枪', icon: '🐅', description: '秦琼 · 隋唐名将', cost: 55 },
  { id: 'flame', title: '方天画戟', icon: '🔥', description: '吕布 · 人中吕布，马中赤兔', cost: 80 },
  { id: 'moon', title: '青莲剑·诗仙', icon: '🌙', description: '李白 · 诗酒江湖', cost: 70 },
  { id: 'fan', title: '羽扇·八阵图', icon: '🪭', description: '诸葛亮 · 运筹帷幄', cost: 100 },
  { id: 'lightning', title: '丈八蛇矛', icon: '⚡', description: '张飞 · 燕人张翼德', cost: 75 },
]

const partyCollectibles = [
  { id: 'egg-party-hat', title: '派对帽', icon: '🥳', description: '缀着星星穗的奶油黄纸帽。', cost: 55 },
  { id: 'egg-badge', title: '彩蛋徽章', icon: '🥚', description: '一枚带薄荷色斑点的彩蛋徽章。', cost: 60 },
  { id: 'egg-star-balloon', title: '星星气球', icon: '🎈', description: '系着丝带的淡紫色星星气球。', cost: 70 },
  { id: 'egg-rainbow-sticker', title: '彩虹贴纸', icon: '🌈', description: '一张七彩贴纸，纪念一次学习进步。', cost: 75 },
  { id: 'egg-confetti', title: '彩纸礼花', icon: '🎉', description: '装满星形和彩色圆点的礼花筒。', cost: 80 },
  { id: 'egg-party-trophy', title: '派对奖杯', icon: '🏆', description: '留给自己最想纪念的学习里程碑。', cost: 100 },
]

const wuxiaCollectibleIds = new Set(wuxiaCollectibles.map(({ id }) => id))

function getCollectibleCatalog(settings) {
  return settings.collectibleCatalog ?? [
    ...(settings.collectibles ?? wuxiaCollectibles).map((item) => ({
      ...item, scope: wuxiaCollectibleIds.has(item.id) ? 'wuxia' : 'shared',
    })),
    ...partyCollectibles.map((item) => ({ ...item, scope: 'egg' })),
  ]
}

const isCollectibleInTheme = (item, themeId) => item.scope === 'shared' || item.scope === themeId

export function getCollectiblePlan(settings, themeId = 'wuxia') {
  const items = getCollectibleCatalog(settings).filter((item) => isCollectibleInTheme(item, themeId))
  return { enabled: settings.collectiblesEnabled ?? true, items }
}

function saveCollectibleCatalog(settings, collectibleCatalog) {
  const updated = { ...settings, collectibleCatalog }
  delete updated.collectibles
  return updated
}

export const isWishExchangeEnabled = (settings) => settings.wishesEnabled ?? true

const initialWishes = [
  { id: 'book', title: '一本喜欢的书', icon: '📚', cost: 60, active: true },
  { id: 'trip', title: '选择一次周末游玩', icon: '🚗', cost: 120, active: true },
  { id: 'tea', title: '一杯奶茶', icon: '🧋', cost: 25, active: true },
  { id: 'coupon', title: '一次免家务券', icon: '🎟️', cost: 30, active: true },
  { id: 'snack', title: '一包零食', icon: '🍿', cost: 20, active: true },
  { id: 'movie', title: '一场电影', icon: '🎬', cost: 70, active: true },
]

export function seedData(today = todayKey()) {
  const start = weekStart(today)
  const taskSpecs = [
    ['古诗文背诵', 'chinese', '背诵积累', 25, '普通', 0, true],
    ['计算练习', 'math', '计算专项', 20, '普通', 1, true],
    ['单词听写', 'english', '单词听写', 20, '普通', 3, true],
    ['数学套题训练', 'math', '综合训练', 35, '普通', 3, true],
    ['英语阅读训练', 'english', '阅读训练', 25, '普通', 4, true],
    ['物理网课与套题训练', 'physics', '套题训练', 35, '普通', 5, true],
    ['化学知识点总结', 'chemistry', '知识点整理', 20, '普通', 6, true],
    ['古诗文默写', 'chinese', '默写检测', 20, '普通', 5],
    ['文言虚词及翻译', 'chinese', '文言专项', 30, '选做', 6],
    ['阅读理解答题', 'chinese', '阅读训练', 35, '挑战', 6],
    ['方程应用题', 'math', '应用题', 30, '选做', 5],
    ['几何证明题', 'math', '几何证明', 35, '挑战', 6],
    ['错题练习', 'math', '错题复盘', 25, '普通', 2, true],
    ['公式背诵', 'math', '公式记忆', 15, '普通', 6],
    ['词形搭配专项', 'english', '词形搭配', 25, '选做', 5],
    ['话题作文一篇', 'english', '作文', 35, '挑战', 6],
    ['力学错题复盘', 'physics', '错题复盘', 20, '选做', 6],
    ['化学方程式配平', 'chemistry', '基础练习', 20, '普通', 6],
    ['背诵道法与历史考点', 'history', '背诵积累', 25, '普通', 6],
  ]
  const tasks = taskSpecs.map(([title, subject, type, duration, level, day, inPlan = false], index) => ({
    id: `task-${index}`, title, subject, type, duration, level, date: shiftDay(start, day),
    inPlan, reward: levels[level], done: false, record: null,
  }))
  return {
    tasks, marks: [], wrong: [], scores: [], wishes: initialWishes,
    requests: [], collection: [], ledger: [], projects: showStudyProjects ? [defaultProject] : [], mastery: {},
    settings: {
      studentName: defaultStudentName, start: '2026-09-01', habits: defaultHabits, sports: defaultSports,
      countdown: { enabled: true, name: '中考', date: '2027-06-13' },
      stagesEnabled: true,
      stages: [
        { name: '基础巩固', start: '2026-09-01', end: '2026-11-14', description: '夯实基础，系统学习' },
        { name: '强化提升', start: '2026-11-15', end: '2027-03-15', description: '专题突破，强化训练' },
        { name: '模拟冲刺', start: '2027-03-16', end: '2027-06-12', description: '全真模拟，查漏补缺' },
      ],
    },
  }
}

export const balanceOf = (state) => state.ledger.reduce((sum, entry) => sum + entry.amount, 0)

export function addLedger(state, { source, title, amount, date, kind }) {
  return {
    ...state,
    ledger: [...state.ledger, { id: uid(), source, title, amount, date, kind, balance: balanceOf(state) + amount }],
  }
}

export function getWeekly(state, today) {
  const start = weekStart(today)
  const days = Array.from({ length: 7 }, (_, index) => shiftDay(start, index))
  const inWeek = (date) => Boolean(date && date >= start && date <= days[6])
  const activeSubjectIds = new Set(getActiveSubjects(state.settings).map(({ id }) => id))
  const tasks = state.tasks.filter((task) => inWeek(task.date) && !task.archived && activeSubjectIds.has(task.subject))
  const required = tasks.filter((task) => task.level !== '选做')
  const done = required.filter((task) => task.done).length
  const habitDates = new Set(state.marks.filter((mark) => mark.kind === 'habit').map((mark) => mark.date))
  const checkDays = days.filter((date) => habitDates.has(date)).length
  let streak = 0
  let cursor = habitDates.has(today) ? today : shiftDay(today, -1)
  while (habitDates.has(cursor)) {
    streak += 1
    cursor = shiftDay(cursor, -1)
  }
  const earn = state.ledger.reduce((sum, entry) => {
    if (!inWeek(entry.date) || (entry.kind !== 'earn' && entry.kind !== 'reverse')) return sum
    return sum + entry.amount
  }, 0)
  return { days, start, inWeek, tasks, required, done, checkDays, streak, earn, activeSubjectIds }
}

export function applyChange(state, action, today, wording = {}) {
  const balance = balanceOf(state)
  const week = getWeekly(state, today)
  const { id: themeId = 'wuxia', currency = '宝葫芦', collectibles: collectiblesTitle = '江湖藏品' } = wording
  const rewardsPage = wording.navigation?.rewards ?? '兵器库'
  const trainingPage = wording.navigation?.training ?? '习武'
  const parentActions = ['add-task', 'edit-task', 'archive-task', 'approve', 'reject', 'wish-save', 'wish-status', 'wish-visibility', 'save-scores', 'mastery', 'stage-settings', 'edit-grid', 'student-profile', 'countdown-settings', 'subject-settings', 'project-settings', 'project-review', 'collectible-save', 'collectible-delete', 'collectible-visibility']
  if (parentActions.includes(action.type) && !action.parent) return { message: '请先进入家长模式。' }
  const success = (next, message) => ({ next, message })
  const fail = (message) => ({ message })
  const subjectUnavailable = () => fail('请先在学科设置中显示或恢复该学科。')
  switch (action.type) {
    case 'task': {
      const task = state.tasks.find((item) => item.id === action.id && !item.archived)
      if (!task) return fail('找不到这项任务。')
      if (!week.activeSubjectIds.has(task.subject)) return subjectUnavailable()
      if (!action.parent && !week.inWeek(task.date)) return fail('只有家长可以更正往期任务。')
      if (action.done === false && task.done && balance < task.reward) return fail('余额不足，无法扣回本次奖励。')
      const done = action.done ?? task.done
      const record = action.record ?? task.record ?? { date: today, minutes: null, total: null, correct: null, note: '' }
      const tasks = state.tasks.map((item) => item.id === task.id ? { ...item, done, record: done || action.record ? record : null } : item)
      let next = { ...state, tasks }
      if (done !== task.done) {
        next = addLedger(next, {
          source: task.id, title: done ? task.title : `撤销 · ${task.title}`,
          amount: done ? task.reward : -task.reward, date: done ? record.date : task.record.date, kind: done ? 'earn' : 'reverse',
        })
      }
      const message = done === task.done ? '学习记录已保存。' : done ? `任务完成，获得 ${task.reward} 个${currency}。` : '已撤销完成记录。'
      return success(next, message)
    }
    case 'add-task':
      if (!week.activeSubjectIds.has(action.task.subject)) return subjectUnavailable()
      return success({ ...state, tasks: [...state.tasks, { ...action.task, id: uid(), done: false, record: null }] }, '任务已发布。')
    case 'edit-task':
    case 'archive-task': {
      const task = state.tasks.find((item) => item.id === action.id)
      if (!task || task.done || task.archived) return fail('只能调整待完成任务。')
      if (action.type === 'edit-task' && (!week.activeSubjectIds.has(task.subject) || !week.activeSubjectIds.has(action.task.subject))) return subjectUnavailable()
      const saved = action.type === 'edit-task' ? { ...task, ...action.task } : { ...task, archived: true }
      return success({ ...state, tasks: state.tasks.map((item) => item.id === task.id ? saved : item) }, action.type === 'edit-task' ? '任务已更新。' : '任务已归档。')
    }
    case 'mark': {
      if (action.date > today || (!action.parent && action.date !== today)) return fail('孩子可以打今天的卡，往期请由家长补录。')
      const id = `${action.kind}:${action.item}:${action.date}`
      const existing = state.marks.some((mark) => mark.id === id)
      if (existing === action.checked) return fail(existing ? '已打卡。' : '已撤销打卡。')
      if (existing && balance < 1) return fail('余额不足，无法撤销打卡。')
      const marks = existing
        ? state.marks.filter((mark) => mark.id !== id)
        : [...state.marks, { id, kind: action.kind, item: action.item, date: action.date }]
      return success(addLedger({ ...state, marks }, {
        source: id, title: existing ? `撤销 · ${action.title}` : action.title,
        amount: existing ? -1 : 1, date: action.date, kind: existing ? 'reverse' : 'earn',
      }), existing ? '已撤销打卡。' : `打卡成功，${currency} +1。`)
    }
    case 'project-settings': {
      const plan = getProjectPlan(state)
      const current = new Map(plan.projects.map((project) => [project.id, project]))
      for (const id of action.removed) current.delete(id)
      for (const { id, title, description, isNew } of action.projects) {
        const original = current.get(id)
        if (!original && !isNew) return fail('有项目已删除，请重新打开项目设置。')
        const name = title.trim()
        if (!name) return fail('请填写项目名称。')
        current.set(id, { status: '进行中', ...original, id, title: name, description: description.trim() })
      }
      const enabled = action.enabled ?? plan.enabled
      return success({ ...state, projects: [...current.values()], settings: { ...state.settings, projectsEnabled: enabled } },
        enabled ? '研学项目已保存。' : `${trainingPage}页已隐藏研学项目。`)
    }
    case 'project-submit':
    case 'project-review': {
      const { enabled, projects } = getProjectPlan(state)
      if (!enabled) return fail('研学板块当前已关闭。')
      const project = projects.find(({ id }) => id === action.id)
      if (!project) return fail('该研学项目已删除。')
      const review = action.type === 'project-review'
      let updated
      let message
      if (review) {
        if (project.status !== '待确认') return fail('该成果当前无需审核。')
        updated = { ...project, feedback: action.feedback, status: action.approve ? '已完成' : '需补充' }
        message = action.approve ? '研学成果已确认。' : '成果已退回补充。'
      } else {
        if (!['进行中', '需补充'].includes(project.status)) return fail('当前成果状态无法重新提交。')
        const text = action.text.trim()
        if (!text) return fail('请填写研学成果。')
        updated = { ...project, text, status: '待确认' }
        message = '成果已提交，等待家长确认。'
      }
      return success({ ...state, projects: projects.map((item) => item.id === updated.id ? updated : item) }, message)
    }
    case 'add-wrong':
      if (!week.activeSubjectIds.has(action.entry.subject)) return subjectUnavailable()
      return success({ ...state, wrong: [{ ...action.entry, id: uid(), date: today, mastered: false, reviews: [] }, ...state.wrong] }, '错题已加入待复盘。')
    case 'review': {
      const entry = state.wrong.find((item) => item.id === action.id)
      if (!entry) return fail('找不到这道错题。')
      if (!week.activeSubjectIds.has(entry.subject)) return subjectUnavailable()
      return success({ ...state, wrong: state.wrong.map((entry) => entry.id === action.id ? {
        ...entry, mastered: action.mastered, reviews: [...entry.reviews, { date: today, note: action.note, mastered: action.mastered }],
      } : entry) }, action.mastered ? '复盘已保存，已标记掌握。' : '复盘已保存。')
    }
    case 'collect': {
      const { enabled, items } = getCollectiblePlan(state.settings, themeId)
      if (!enabled) return fail(`${collectiblesTitle}板块当前已关闭。`)
      const item = items.find((entry) => entry.id === action.id)
      if (!item) return fail('该藏品当前不可兑换。')
      if (state.collection.includes(item.id)) return fail('该藏品已经收录。')
      if (item.cost !== action.cost) return fail('兑换价格已更新，请确认当前价格。')
      if (balance < item.cost) return fail(`还差 ${item.cost - balance} 个${currency}。`)
      return success(addLedger({ ...state, collection: [...state.collection, item.id] }, {
        source: item.id, title: item.title, amount: -item.cost, date: today, kind: 'spend',
      }), `已收藏「${item.title}」。`)
    }
    case 'collectible-save': {
      const { id, description, icon, cost } = action.item
      const title = action.item.title.trim()
      if (!title) return fail('请填写藏品名称。')
      if (!Number.isSafeInteger(cost) || cost < 0) return fail('兑换价格须为 0 或正整数。')
      const catalog = getCollectibleCatalog(state.settings)
      const current = catalog.find((item) => item.id === id && isCollectibleInTheme(item, themeId))
      if (id && !current) return fail('该藏品当前不可编辑。')
      const item = { id: id ?? uid(), title, description, icon: icon || '🎁', cost, scope: current?.scope ?? 'shared' }
      const updated = id ? catalog.map((entry) => entry.id === id ? item : entry) : [...catalog, item]
      return success({ ...state, settings: saveCollectibleCatalog(state.settings, updated) }, '藏品已保存。')
    }
    case 'collectible-delete': {
      const catalog = getCollectibleCatalog(state.settings)
      const item = catalog.find(({ id }) => id === action.id)
      if (!item || !isCollectibleInTheme(item, themeId)) return fail('该藏品当前不可删除。')
      const updated = catalog.filter(({ id }) => id !== item.id)
      return success({ ...state, settings: saveCollectibleCatalog(state.settings, updated) }, '藏品已删除。')
    }
    case 'collectible-visibility':
      return success({ ...state, settings: { ...state.settings, collectiblesEnabled: action.enabled } },
        action.enabled ? `${collectiblesTitle}已开启。` : `${rewardsPage}已隐藏${collectiblesTitle}。`)
    case 'request': {
      if (!isWishExchangeEnabled(state.settings)) return fail('心愿兑换当前已关闭。')
      const item = state.wishes.find((entry) => entry.id === action.id && entry.active)
      if (!item) return fail('该心愿已下架。')
      if (state.requests.some((request) => request.wishId === item.id && request.status === 'pending')) return fail('这个心愿已有一条待确认申请。')
      if (balance < item.cost) return fail(`还差 ${item.cost - balance} 个${currency}。`)
      return success({ ...state, requests: [{ id: uid(), wishId: item.id, title: item.title, cost: item.cost, date: today, status: 'pending' }, ...state.requests] }, '申请已提交，等待家长确认。')
    }
    case 'approve':
    case 'reject':
    case 'cancel': {
      if (!isWishExchangeEnabled(state.settings)) return fail('心愿兑换当前已关闭。')
      const request = state.requests.find((item) => item.id === action.id)
      if (request?.status !== 'pending') return fail('申请已经处理。')
      if (action.type === 'approve' && balance < request.cost) return fail(`还差 ${request.cost - balance} 个${currency}，申请仍待确认。`)
      let next = { ...state, requests: state.requests.map((item) => item.id === request.id ? { ...item, status: action.type, resolved: today } : item) }
      if (action.type === 'approve') next = addLedger(next, { source: request.id, title: request.title, amount: -request.cost, date: today, kind: 'spend' })
      return success(next, { approve: '心愿已确认。', reject: '申请已驳回。', cancel: '申请已撤回。' }[action.type])
    }
    case 'wish-save': {
      const wishes = action.wish.id
        ? state.wishes.map((item) => item.id === action.wish.id ? { ...item, ...action.wish } : item)
        : [...state.wishes, { ...action.wish, id: uid(), active: true }]
      return success({ ...state, wishes }, '心愿设置已保存。')
    }
    case 'wish-status':
      return success({ ...state, wishes: state.wishes.map((item) => item.id === action.id ? { ...item, active: !item.active } : item) }, '心愿状态已更新。')
    case 'wish-visibility':
      return success({ ...state, settings: { ...state.settings, wishesEnabled: action.enabled } },
        action.enabled ? '心愿兑换已开启。' : `${rewardsPage}已隐藏心愿兑换。`)
    case 'save-scores': {
      if (!action.rows.length) return fail('没有待保存的成绩。')
      const scores = new Map(state.scores.map((entry) => [entry.id, entry]))
      const scoreFields = ['title', 'subject', 'date', 'score', 'full']
      for (const { entry, original, rowNumber } of action.rows) {
        const { subject, title, score, full, date } = entry
        const previous = original ? scores.get(original.id) : undefined
        const rowLabel = `第 ${rowNumber} 行`
        if (original && (!previous || scoreFields.some((field) => previous[field] !== original[field]))) {
          return fail(`${rowLabel}的成绩已在别处更新，请关闭并重新打开成绩管理。`)
        }
        if (subject !== previous?.subject && !week.activeSubjectIds.has(subject)) {
          return fail(`${rowLabel}请选择一个显示中的学科。`)
        }
        if (!title.trim()) return fail(`${rowLabel}请填写考试名称。`)
        if (!isDateKey(date) || date > today) return fail(`${rowLabel}请填写有效的考试日期，日期不能晚于今天。`)
        if (!Number.isFinite(score) || !Number.isFinite(full) || full <= 0 || score < 0 || score > full) {
          return fail(`${rowLabel}请填写得分和满分。满分须大于 0，得分须在 0 到满分之间。`)
        }
        const id = previous?.id ?? uid()
        scores.set(id, { ...previous, id, subject, title: title.trim(), date, score, full })
      }
      return success({ ...state, scores: [...scores.values()] }, `已保存 ${action.rows.length} 条成绩。`)
    }
    case 'mastery':
      if (Object.keys(action.values).some((id) => !week.activeSubjectIds.has(id))) return subjectUnavailable()
      return success({ ...state, mastery: { ...state.mastery, ...action.values } }, '掌握度已更新。')
    case 'subject-settings': {
      const rows = new Map(getSubjects(state.settings).map((item) => [item.id, item]))
      for (const item of action.subjects) rows.set(item.id, item)
      const names = new Set()
      const subjects = []
      for (const row of rows.values()) {
        const name = row.name.trim()
        if (!name) return fail('请填写学科名称。')
        if (row.status !== 'archived') {
          const comparableName = name.toLocaleLowerCase('zh-CN')
          if (names.has(comparableName)) return fail(`「${name}」已存在，请使用不同的学科名称。`)
          names.add(comparableName)
        }
        const preset = defaultSubjects.find((item) => item.id === row.id && item.name === name)
        subjects.push({ id: row.id, name, standard: preset?.standard, color: row.color, status: row.status ?? 'active' })
      }
      return success({ ...state, settings: { ...state.settings, subjects } }, '学科设置已保存。')
    }
    case 'stage-settings': {
      const { enabled, start } = action
      const stages = action.stages.map((stage) => ({ ...stage, name: stage.name.trim() }))
      for (const [index, stage] of stages.entries()) {
        if (!stage.name) return fail(`请输入阶段 ${index + 1} 的名称。`)
        if (!isDateKey(stage.start) || !isDateKey(stage.end)) return fail(`请填写「${stage.name}」的有效起止日期。`)
        if (stage.start > stage.end) return fail(`「${stage.name}」的开始日期应早于或等于结束日期。`)
      }
      if (start && !isDateKey(start)) return fail('请选择有效的备考起始日。')
      stages.sort((a, b) => a.start.localeCompare(b.start))
      const overlap = stages.find((stage, index) => index > 0 && stage.start <= stages[index - 1].end)
      if (overlap) return fail(`「${overlap.name}」与上一阶段的日期重叠，请调整后再保存。`)
      return success({ ...state, settings: { ...state.settings, start, stages, stagesEnabled: enabled } },
        enabled ? '备考阶段已保存。' : '首页已隐藏备考阶段。')
    }
    case 'countdown-settings': {
      const { enabled, date } = action.countdown
      const name = action.countdown.name.trim()
      if (enabled && !name) return fail('请输入目标名称。')
      if ([...name].length > 30) return fail('目标名称最多可填写 30 个字符。')
      if ((enabled || date) && !isDateKey(date)) return fail('请选择有效的目标日期。')
      return success({ ...state, settings: { ...state.settings, countdown: { enabled, name, date } } },
        enabled ? '目标倒计时已保存。' : '首页倒计时已关闭。')
    }
    case 'student-profile': {
      const studentName = action.studentName.trim()
      if (!studentName || [...studentName].length > 20) return fail('请输入 1 至 20 个字符作为学生姓名。')
      return success({ ...state, settings: { ...state.settings, studentName } }, '学生姓名已更新。')
    }
    case 'edit-grid':
      return success({ ...state, settings: { ...state.settings, [action.kind]: action.rows } }, '打卡项目已更新。')
    default:
      return fail('当前操作暂不可用。')
  }
}
