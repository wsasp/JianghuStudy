import { getSubjects, isDateKey, levels } from './model.js'

const backupFormat = 'jianghu-study-backup'
const text = (value) => typeof value === 'string'
const nonempty = (value) => text(value) && Boolean(value.trim())
const flag = (value) => typeof value === 'boolean'
const finite = Number.isFinite
const nonnegative = (value) => Number.isSafeInteger(value) && value >= 0
const nullableNumber = (value) => value === null || nonnegative(value)
const day = (value) => text(value) && isDateKey(value)
const dayOrEmpty = (value) => value === '' || day(value)
const oneOf = (...values) => (value) => values.includes(value)
const optional = (validate) => (value) => value === undefined || validate(value)
const object = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value)
const shape = (fields) => (value) => object(value)
  && Object.entries(fields).every(([key, validate]) => validate(value[key]))
const list = (validate) => (value) => Array.isArray(value) && value.every(validate)
const rows = (fields) => (value) => list(shape({ id: nonempty, ...fields }))(value)
  && new Set(value.map(({ id }) => id)).size === value.length

const record = shape({ date: day, minutes: nullableNumber, total: nullableNumber, correct: nullableNumber, note: text })
const gridRow = { title: nonempty, description: text, enabled: flag }
const collectible = { title: nonempty, icon: text, description: text, cost: nonnegative }
const settings = shape({
  studentName: (value) => nonempty(value) && [...value].length <= 20,
  start: dayOrEmpty,
  habits: rows(gridRow),
  sports: rows({ ...gridRow, icon: text, duration: nonnegative, goal: nonnegative }),
  subjects: optional(rows({ name: nonempty, color: text, standard: optional(text), status: optional(oneOf('active', 'hidden', 'archived')) })),
  countdown: (value) => shape({ enabled: flag, name: text, date: dayOrEmpty })(value)
    && (!value.enabled || (nonempty(value.name) && day(value.date))),
  stages: list((value) => shape({ id: optional(nonempty), name: nonempty, start: day, end: day, description: text })(value)
    && value.start <= value.end),
  stagesEnabled: flag,
  projectsEnabled: optional(flag),
  collectiblesEnabled: optional(flag),
  wishesEnabled: optional(flag),
  collectibles: optional(rows(collectible)),
  collectibleCatalog: optional(rows({ ...collectible, scope: oneOf('wuxia', 'egg', 'shared') })),
})

const dataSchema = shape({
  settings,
  tasks: rows({
    title: nonempty, subject: nonempty, type: text, duration: nullableNumber,
    date: day, level: oneOf(...Object.keys(levels)), inPlan: flag, reward: nonnegative,
    done: flag, archived: optional(flag), description: optional(text),
    record: (value) => value === null || (record(value) && (value.correct === null || value.total === null || value.correct <= value.total)),
  }),
  marks: rows({ kind: oneOf('habit', 'sport'), item: nonempty, date: day }),
  wrong: rows({
    title: nonempty, subject: nonempty, answer: text, mistake: text,
    date: day, mastered: flag, reviews: list(shape({ date: day, note: text, mastered: flag })),
  }),
  scores: rows({ title: nonempty, subject: nonempty, date: day, score: finite, full: finite }),
  mastery: (value) => object(value) && Object.values(value).every((entry) => shape({
    date: day, value: (score) => finite(score) && score >= 0 && score <= 100,
  })(entry)),
  projects: rows({
    title: nonempty, description: text, status: oneOf('进行中', '待确认', '需补充', '已完成'),
    text: optional(text), feedback: optional(text),
  }),
  wishes: rows({ title: nonempty, icon: text, cost: nonnegative, active: flag }),
  requests: rows({
    wishId: nonempty, title: nonempty, cost: nonnegative, date: day, resolved: optional(day),
    status: oneOf('pending', 'approve', 'reject', 'cancel'),
  }),
  collection: (value) => list(nonempty)(value) && new Set(value).size === value.length,
  ledger: rows({
    source: nonempty, title: nonempty, amount: Number.isSafeInteger, date: day,
    kind: oneOf('earn', 'reverse', 'spend'), balance: nonnegative,
  }),
})

function isConsistent(data) {
  let runningBalance = 0
  const subjects = new Set(getSubjects(data.settings).map(({ id }) => id))
  const wishes = new Set(data.wishes.map(({ id }) => id))
  return data.tasks.every((task) => !task.done || task.record)
    && [...data.tasks, ...data.wrong, ...data.scores].every(({ subject }) => subjects.has(subject))
    && Object.keys(data.mastery).every((id) => subjects.has(id))
    && data.requests.every(({ wishId }) => wishes.has(wishId))
    && data.marks.every((mark) => mark.id === `${mark.kind}:${mark.item}:${mark.date}`)
    && data.scores.every(({ score, full }) => score >= 0 && score <= full && full > 0)
    && data.ledger.every((entry) => {
      runningBalance += entry.amount
      return Number.isSafeInteger(runningBalance) && runningBalance === entry.balance
    })
}

export function makeBackup(snapshot, now = new Date()) {
  return {
    format: backupFormat,
    version: 1,
    exportedAt: now.toISOString(),
    themeId: snapshot.themeId,
    data: snapshot.data,
  }
}

export function parseBackup(contents) {
  let backup
  try {
    backup = JSON.parse(contents.replace(/^\uFEFF/, ''))
  } catch {
    throw new Error('无法读取 JSON 文件，请选择学习工作台导出的备份。')
  }
  if (backup?.format !== backupFormat) throw new Error('这不是学习工作台的备份文件。')
  if (backup.version !== 1) throw new Error('此备份版本暂不支持，请使用兼容版本打开。')
  if (!text(backup.exportedAt) || !Number.isFinite(Date.parse(backup.exportedAt))
    || !['wuxia', 'egg'].includes(backup.themeId)
    || !dataSchema(backup.data) || !isConsistent(backup.data)) {
    throw new Error('备份数据不完整或存在错误，本机记录未改动。')
  }
  return backup
}
