import assert from 'node:assert/strict'
import test from 'node:test'
import { makeBackup, parseBackup } from '../src/backup.js'
import { applyChange, balanceOf, getActiveSubjects, getCollectiblePlan, getWeekly, seedData } from '../src/model.js'
import { createPin, verifyPin } from '../src/pin.js'

const today = '2026-12-11'

test('includes actual learning and reward records in a portable backup, excluding the PIN', () => {
  let data = seedData(today)
  assert.equal(balanceOf(data), 0)
  const change = (action) => { data = applyChange(data, action, today).next }
  change({ type: 'task', id: data.tasks[0].id, done: true })
  change({ type: 'save-scores', parent: true, rows: [
    { rowNumber: 1, entry: { title: '阶段测验', subject: 'math', date: today, score: 48, full: 50 } },
  ] })
  change({ type: 'collectible-save', parent: true, item: { title: '家庭收藏', icon: '🏆', description: '', cost: 1 } })
  change({ type: 'collect', id: data.settings.collectibleCatalog.at(-1).id, cost: 1 })
  const backup = makeBackup({ data, themeId: 'egg', parentPin: { salt: 'secret', hash: 'secret' } })
  const restored = parseBackup(JSON.stringify(backup))
  assert.equal(restored.data.tasks[0].record.date, today)
  assert.equal(restored.data.scores[0].score, 48)
  assert.equal(restored.data.collection.length, 1)
  assert.equal(balanceOf(restored.data), 1)
  assert.equal(restored.themeId, 'egg')
  assert.equal(restored.parentPin, undefined)
})

test('rejects corrupted files, incompatible versions, and inconsistent nested records', () => {
  const backup = makeBackup({ data: seedData(today), themeId: 'wuxia' })
  assert.throws(() => parseBackup('invalid JSON'), /无法读取/)
  assert.throws(() => parseBackup(JSON.stringify({ ...backup, version: 9 })), /版本/)
  backup.data.tasks[0].done = true
  assert.throws(() => parseBackup(JSON.stringify(backup)), /不完整/)
})

test('saves score batches atomically and refuses to overwrite a record changed elsewhere', () => {
  const data = seedData(today)
  const original = { id: 'first', title: '期中考试', subject: 'math', date: today, score: 92, full: 100 }
  data.scores = [original]
  const edit = { original, rowNumber: 1, entry: { ...original, score: 93.5 } }
  const add = { rowNumber: 2, entry: { ...original, subject: 'english', score: 103 } }
  const change = (target, rows, parent = true) => applyChange(target, { type: 'save-scores', rows, parent }, today)
  const invalid = change(data, [edit, add])
  assert.equal(invalid.next, undefined)
  assert.match(invalid.message, /第 2 行/)
  assert.equal(data.scores[0].score, 92)
  const validAdd = { ...add, entry: { ...add.entry, score: 97 } }
  assert.equal(change(data, [edit, validAdd], false).next, undefined)
  const saved = change(data, [edit, validAdd]).next
  assert.deepEqual(saved.scores.map(({ score }) => score), [93.5, 97])
  assert.equal(saved.scores[0].id, original.id)
  assert.notEqual(saved.scores[1].id, original.id)
  assert.match(change(saved, [edit, validAdd]).message, /已在别处更新/)
})

test('marking and unmarking a check-in is idempotent', () => {
  const mark = { type: 'mark', kind: 'habit', item: '每日学习', title: '每日学习', date: today, checked: true }
  const first = applyChange(seedData(today), mark, today).next
  assert.equal(balanceOf(first), 1)
  assert.equal(applyChange(first, mark, today).next, undefined)
  const reverse = { ...mark, checked: false }
  const second = applyChange(first, reverse, today).next
  assert.equal(balanceOf(second), 0)
  assert.equal(applyChange(second, reverse, today).next, undefined)
})

test('verifies only the correct local PIN and salts PINs independently', async () => {
  const stored = await createPin('012345')
  assert.notEqual(stored.hash, (await createPin('012345')).hash)
  assert.equal(await verifyPin('012345', stored), true)
  assert.equal(await verifyPin('012346', stored), false)
  assert.equal(await verifyPin('12345', stored), false)
})

test('keeps task, subject, project, and themed reward changes consistent', () => {
  let data = seedData(today)
  const change = (action, theme) => {
    const result = applyChange(data, { ...action, parent: true }, today, theme)
    assert.ok(result.next, result.message)
    data = result.next
  }
  const task = data.tasks[0]
  change({ type: 'task', id: task.id, done: true })
  change({ type: 'task', id: task.id, done: false })
  change({ type: 'task', id: task.id, done: true })
  assert.equal(getWeekly(data, today).done, 1)
  assert.equal(balanceOf(data), task.reward)

  const subject = getActiveSubjects(data.settings)[0]
  change({ type: 'subject-settings', subjects: [{ ...subject, name: '语文', status: 'hidden' }] })
  assert.equal(getWeekly(data, today).done, 0)
  change({ type: 'subject-settings', subjects: [{ ...subject, name: '语文', status: 'active' }] })
  assert.equal(getWeekly(data, today).done, 1)

  assert.deepEqual(data.projects, [])
  const id = 'legacy-project'
  data.projects = [{ id, title: '旧版研学项目', description: '', status: '进行中' }]
  change({ type: 'project-submit', id, text: '第一次研学笔记' })
  change({ type: 'project-review', id, approve: false, feedback: '补充观察' })
  change({ type: 'project-submit', id, text: '补充后的笔记' })
  change({ type: 'project-review', id, approve: true, feedback: '' })
  assert.equal(data.projects[0].status, '已完成')

  assert.notEqual(getCollectiblePlan(data.settings, 'egg').items[0].id, getCollectiblePlan(data.settings).items[0].id)
  change({ type: 'collectible-save', item: { title: '家长藏品', icon: '🎁', description: '', cost: 1 } })
  const collectible = getCollectiblePlan(data.settings, 'egg').items.at(-1)
  change({ type: 'collect', id: collectible.id, cost: 1 }, { id: 'egg' })
  assert.equal(applyChange(data, { type: 'collect', id: collectible.id, cost: 1 }, today).next, undefined)
  change({ type: 'collectible-delete', id: collectible.id })
  const restored = parseBackup(JSON.stringify(makeBackup({ data, themeId: 'egg' }))).data
  assert.deepEqual(restored.collection, [collectible.id])
  assert.deepEqual(restored.projects, data.projects)
  assert.equal(balanceOf(data), task.reward - 1)
})
