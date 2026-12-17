import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

async function setup(page, name, pin, theme = '武侠风') {
  await page.goto('/')
  await page.getByLabel('学生姓名').fill(name)
  await page.getByLabel('家长 PIN', { exact: true }).fill(pin)
  await page.getByLabel('确认家长 PIN').fill(pin)
  await expect(page.getByRole('button', { name: '武侠风' })).toHaveAttribute('aria-pressed', 'true')
  if (theme === '彩蛋乐园') await page.getByRole('button', { name: theme }).click()
  await page.getByRole('button', { name: '开始使用' }).click()
  const suffix = theme === '彩蛋乐园' ? '的彩蛋手账' : '的江湖日志'
  await expect(page.getByRole('heading', { name: name + suffix })).toBeVisible()
  await expect(page).toHaveTitle(`${name}${suffix} · 成长手账`)
}

async function openSettings(page, name) {
  await page.getByRole('link', { name: '数据管理' }).first().click()
  await page.locator('.manage-panel').filter({ hasText: name }).getByRole('button', { name: '管理' }).click()
}

async function unlock(page, pin) {
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('家长 PIN').fill(pin)
  await dialog.getByRole('button', { name: '进入家长模式' }).click()
}

test('keeps desktop installation in the sidebar and opens name editing from data management', async ({ page }) => {
  await setup(page, '侧栏学员', '012345')
  const sidebar = page.locator('.sidebar')
  const offlineStatus = sidebar.getByText('离线资源已就绪。', { exact: true })
  await expect(page.locator('.topbar .page-label')).toHaveText('首页')
  await expect(sidebar.getByRole('navigation', { name: '主导航' }).getByRole('link')).toHaveCount(4)
  await expect(sidebar.locator('.sidebar-bottom').getByRole('link', { name: '数据管理' })).toBeVisible()
  await expect(sidebar.locator('.profile')).toContainText('侧栏学员')
  await expect(sidebar.locator('.profile').getByRole('button')).toHaveCount(0)
  await expect(offlineStatus).toBeVisible()
  await expect(page.locator('.mobile-pwa-status')).toBeHidden()

  await page.evaluate(() => {
    const event = new Event('beforeinstallprompt', { cancelable: true })
    event.prompt = async () => { document.body.dataset.installPrompt = 'opened' }
    window.dispatchEvent(event)
  })
  await sidebar.getByRole('button', { name: '安装应用' }).click()
  await expect(page.locator('body')).toHaveAttribute('data-install-prompt', 'opened')

  await openSettings(page, '学生档案')
  await unlock(page, '012345')
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('学生姓名').fill('更新后的姓名')
  await dialog.getByRole('button', { name: '保存' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.locator('.topbar .page-label')).toHaveText('数据管理')
  await expect(sidebar.locator('.profile')).toContainText('更新后的姓名')
  await expect(sidebar.locator('.profile')).toHaveAttribute('aria-current', 'page')
  await page.reload()
  await expect(page.getByRole('heading', { name: '数据管理' })).toBeVisible()

  await page.setViewportSize({ width: 800, height: 800 })
  await expect(offlineStatus).toBeVisible()
  await expect(sidebar.locator('.profile-seal')).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.locator('.mobile-pwa-status').getByText('离线资源已就绪。', { exact: true })).toBeVisible()
  await expect(sidebar).toBeHidden()
})

test('sports and profile navigation work in both themes and hide study projects', async ({ page }) => {
  await setup(page, '运动学员', '012345')
  const manage = page.getByRole('link', { name: '数据管理' })
  const hiddenText = /研学|三星堆|练武/
  for (const width of [1280, 390]) {
    const sportsLabel = width === 1280 ? '习武' : '运动'
    await page.setViewportSize({ width, height: 844 })
    await expect(page.getByRole('navigation').getByRole('link')).toHaveCount(4)
    await page.getByRole('link', { name: sportsLabel, exact: true }).click()
    await expect(page.getByRole('heading', { name: sportsLabel, exact: true })).toBeVisible()
    await expect(page.getByText('本周运动目标')).toBeVisible()
    await expect(page.locator('body')).not.toContainText(hiddenText)
    await expect(page.getByRole('button', { name: /^(查看项目|项目设置)$/ })).toHaveCount(0)
    const today = page.getByRole('group', { name: '运动打卡表' }).locator('.today-box').first()
    if (width === 1280) await today.click()
    await expect(today).toHaveAttribute('aria-pressed', 'true')
    await manage.click()
    await expect(page.getByRole('heading', { name: '运动项目' })).toBeVisible()
    await expect(page.locator('body')).not.toContainText(hiddenText)
    if (width === 1280) {
      await page.getByRole('button', { name: '家长模式' }).click()
      await unlock(page, '012345')
      await page.getByRole('button', { name: '切换主题' }).click()
      await page.getByRole('button', { name: '彩蛋乐园' }).click()
      await expect(page.getByRole('dialog')).toBeHidden()
    } else {
      await expect(page.locator('.topbar').getByRole('link', { name: '数据管理' })).toBeVisible()
      await expect(page.getByRole('button', { name: /彩蛋币余额 1/ })).toBeVisible()
      await page.setViewportSize({ width: 320, height: 680 })
      await expect(manage).toBeInViewport({ ratio: 1 })
    }
  }
})

test('saves the theme picked during setup and shows the prototype planning examples', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await setup(page, '新学员', '012345', '彩蛋乐园')
  await expect(page.getByRole('button', { name: '切换主题' })).toHaveCount(0)
  await expect(page.getByRole('group', { name: '目标倒计时' })).toContainText('中考倒计时')
  await expect(page.getByRole('group', { name: '目标倒计时' })).toContainText('2027.06.13')
  const planCard = page.locator('.plan-panel')
  const planDialog = page.getByRole('dialog', { name: '整周学习计划' })
  await expect(planCard.locator('.counter')).toHaveText(/0\s*\/\s*8 项/)
  await planCard.getByRole('button', { name: '查看整周计划' }).click()
  await expect(planDialog.getByText('错题练习')).toBeVisible()
  await expect(planDialog.getByRole('button', { name: '修改古诗文背诵' })).toHaveCount(0)
  await planDialog.getByRole('button', { name: '关闭' }).click()
  await planCard.getByRole('button', { name: '管理计划' }).click()
  await unlock(page, '012345')
  await planDialog.getByRole('button', { name: '修改古诗文背诵' }).click()
  const task = page.getByRole('dialog', { name: '安排学习任务' })
  await task.getByLabel('任务名称').fill('复习本周古诗')
  await task.getByRole('button', { name: '保存修改' }).click()
  await expect(planDialog.getByText('复习本周古诗')).toBeVisible()
  await planDialog.getByRole('button', { name: '修改错题练习' }).click()
  await task.getByRole('button', { name: '删除任务' }).click()
  await expect(planDialog.getByText('错题练习')).toHaveCount(0)
  await planDialog.getByRole('button', { name: '新增任务' }).click()
  await task.getByLabel('任务名称').fill('整理阅读笔记')
  await task.getByRole('button', { name: '发布任务' }).click()
  await expect(planDialog.getByText('整理阅读笔记')).toBeVisible()
  await planDialog.getByRole('button', { name: '关闭' }).click()
  const stages = page.getByRole('region', { name: '备考阶段' })
  for (const [name, start, end] of [
    ['基础巩固', '2026-09-01', '2026-11-14'],
    ['强化提升', '2026-11-15', '2027-03-15'],
    ['模拟冲刺', '2027-03-16', '2027-06-12'],
  ]) {
    const stage = stages.locator('.phase').filter({ hasText: name })
    await expect(stage.locator('time').first()).toHaveAttribute('datetime', start)
    await expect(stage.locator('time').last()).toHaveAttribute('datetime', end)
  }
  await page.reload()
  await expect(page.getByRole('heading', { name: '新学员的彩蛋手账' })).toBeVisible()
  await planCard.getByRole('button', { name: '查看整周计划' }).click()
  await expect(planDialog.getByText('复习本周古诗')).toBeVisible()
  await expect(planDialog.getByText('整理阅读笔记')).toBeVisible()
  await expect(planDialog.getByText('错题练习')).toHaveCount(0)
  await planDialog.getByRole('button', { name: '关闭' }).click()
  await expect(page.getByRole('button', { name: '切换主题' })).toHaveCount(0)

  await page.setViewportSize({ width: 1280, height: 900 })
  await openSettings(page, '目标倒计时')
  await unlock(page, '012345')
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('switch', { name: '在首页显示倒计时' }).uncheck()
  await dialog.getByRole('button', { name: '保存' }).click()
  await expect(dialog).toBeHidden()
  await openSettings(page, '备考阶段')
  await dialog.getByRole('switch', { name: '在首页显示备考阶段' }).uncheck()
  await dialog.getByRole('button', { name: '保存' }).click()
  await expect(dialog).toBeHidden()
  await page.getByRole('link', { name: '首页' }).first().click()
  await page.reload()
  await expect(page.getByRole('heading', { name: '新学员的彩蛋手账' })).toBeVisible()
  await expect(page.getByRole('group', { name: '目标倒计时' })).toHaveCount(0)
  await expect(stages).toHaveCount(0)
})

test('offline reopen, protected backup, and import into a fresh installation', async ({ page, context, browser }) => {
  await setup(page, '测试学员', '012345')
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
  await expect(page.locator('.sidebar').getByText('离线资源已就绪。', { exact: true })).toBeVisible()
  await context.setOffline(true)
  await page.close()
  const offline = await context.newPage()
  await offline.goto('/')
  await expect(offline.getByRole('heading', { name: '测试学员的江湖日志' })).toBeVisible()
  await expect(offline.getByRole('button', { name: '切换主题' })).toHaveCount(0)
  await offline.getByRole('link', { name: '习文' }).first().click()
  await offline.getByRole('button', { name: '完成古诗文背诵' }).click()
  await expect(offline.getByRole('button', { name: /宝葫芦余额 2/ })).toBeVisible()
  await openSettings(offline, '成绩管理')
  await unlock(offline, '000000')
  await expect(offline.getByRole('alert')).toHaveText('PIN 不正确，请重试。')
  await expect(offline.getByRole('button', { name: '切换主题' })).toHaveCount(0)
  await unlock(offline, '012345')
  const score = offline.getByRole('dialog')
  await score.getByLabel('考试名称').fill('离线测验')
  await score.getByLabel('得分').fill('128')
  await score.getByRole('button', { name: '新增一行' }).click()
  const newRow = score.getByRole('group', { name: '第 1 行 · 新增' })
  await newRow.getByLabel('考试名称').fill('数学测验')
  await newRow.getByLabel('学科').selectOption('math')
  await newRow.getByLabel('得分').fill('101')
  await newRow.getByLabel('满分').fill('100')
  await score.getByRole('button', { name: '保存全部' }).click()
  await expect(score.getByRole('alert')).toContainText('第 1 行')
  await newRow.getByLabel('得分').fill('98')
  await score.getByRole('button', { name: '保存全部' }).click()
  await expect(score).toBeHidden()
  await offline.setViewportSize({ width: 390, height: 844 })
  await openSettings(offline, '成绩管理')
  await expect(score.getByLabel('考试名称').nth(0)).toHaveValue('数学测验')
  await score.getByLabel('得分').nth(0).fill('99')
  await score.getByLabel('得分').nth(1).fill('129.5')
  await score.getByRole('button', { name: '保存全部' }).click()
  await expect(score).toBeHidden()
  await offline.getByRole('link', { name: '首页' }).click()
  await offline.getByText('查看成绩明细').click()
  await expect(offline.getByText(/数学测验.*99\/100/)).toBeVisible()
  await expect(offline.getByText(/离线测验.*129\.5\/150/)).toBeVisible()
  await offline.getByRole('button', { name: '切换主题' }).click()
  await offline.getByRole('button', { name: '彩蛋乐园' }).click()
  await expect(offline.getByRole('dialog')).toBeHidden()
  await offline.getByRole('button', { name: '退出家长模式' }).click()
  await expect(offline.getByRole('button', { name: '切换主题' })).toHaveCount(0)
  await expect(offline.getByRole('button', { name: /彩蛋币余额 2/ })).toBeVisible()
  await openSettings(offline, '数据备份')
  await unlock(offline, '012345')
  const downloadPromise = offline.waitForEvent('download')
  await offline.getByRole('button', { name: '导出 JSON 备份' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/^成长手账-备份-/)
  const contents = await readFile(await download.path())
  const backup = JSON.parse(contents)
  expect(backup.data.scores.map(({ score }) => score)).toEqual([99, 129.5])
  expect(backup.data.ledger).toHaveLength(1)
  expect(backup.themeId).toBe('egg')
  expect(backup.parentPin).toBeUndefined()
  const legacyBackup = Buffer.from(JSON.stringify({
    ...backup, data: {
      ...backup.data,
      settings: { ...backup.data.settings, projectsEnabled: true },
      projects: [{ id: 'legacy', title: '三星堆', status: '待确认', description: '', text: '旧版笔记' }],
    },
  }))

  const secondContext = await browser.newContext({ baseURL: 'http://127.0.0.1:4174' })
  try {
    const second = await secondContext.newPage()
    await setup(second, '新设备', '222222')
    await second.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
    await secondContext.setOffline(true)
    await openSettings(second, '数据备份')
    await unlock(second, '222222')
    const picker = second.getByLabel('选择 JSON 备份')
    const select = (buffer) => picker.setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer })
    await select(Buffer.from('bad'))
    await expect(second.getByText('无法读取 JSON 文件，请选择学习工作台导出的备份。')).toBeVisible()
    await select(Buffer.from(JSON.stringify({ ...backup, version: 999 })))
    await expect(second.getByText('此备份版本暂不支持，请使用兼容版本打开。')).toBeVisible()
    await select(contents)
    await second.getByRole('button', { name: '取消导入' }).click()
    await expect(second.getByRole('button', { name: '确认替换' })).toBeHidden()
    await expect(second.getByRole('button', { name: /宝葫芦余额 0/ })).toBeVisible()

    await select(legacyBackup)
    await second.evaluate(() => {
      const put = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = function (...args) {
        IDBObjectStore.prototype.put = put
        if (args[1] === 'current') throw new DOMException('Test storage failure', 'QuotaExceededError')
        return put.apply(this, args)
      }
    })
    await second.getByRole('button', { name: '确认替换' }).click()
    await expect(second.getByText('恢复失败，本机记录未改动。')).toBeVisible()
    await expect(second.getByRole('button', { name: /宝葫芦余额 0/ })).toBeVisible()
    await second.getByRole('button', { name: '确认替换' }).click()
    await expect(second.getByText('备份已恢复。').last()).toBeVisible()
    await second.reload()
    await expect(second.getByRole('button', { name: /彩蛋币余额 2/ })).toBeVisible()
    await expect(second.getByRole('button', { name: '切换主题' })).toHaveCount(0)
    await second.getByRole('link', { name: '运动', exact: true }).click()
    await expect(second.getByText('本周运动目标')).toBeVisible()
    await expect(second.locator('main')).not.toContainText(/研学|三星堆/)
    await openSettings(second, '数据备份')
    await unlock(second, '012345')
    await expect(second.getByRole('alert')).toHaveText('PIN 不正确，请重试。')
    await unlock(second, '222222')
    await expect(second.getByRole('button', { name: '导出 JSON 备份' })).toBeVisible()
  } finally {
    await secondContext.close()
  }
})
