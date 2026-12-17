import { useState } from 'react'
import { makeBackup, parseBackup } from './backup'
import { nativeApp, nativeFiles } from './storage'
import { appName } from './themes'

export function BackupDialog({ snapshot, onRestore }) {
  const [restore, setRestore] = useState(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function exportBackup() {
    const backup = makeBackup(snapshot)
    const contents = JSON.stringify(backup, null, 2)
    const name = `${appName}-备份-${backup.exportedAt.replace(/[:.]/g, '-')}.json`
    setBusy(true)
    setMessage('')
    try {
      if (nativeApp) {
        const { saved } = await nativeFiles.exportBackup({ name, contents })
        if (!saved) return
      } else {
        const file = new File([contents], name, { type: 'application/json' })
        if (/iPhone|iPad|iPod/.test(navigator.userAgent)
          || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
          if (navigator.canShare?.({ files: [file] })) {
            await navigator.share({ files: [file] })
            setMessage('备份已交给所选应用。')
            return
          }
        }
        const url = URL.createObjectURL(file)
        const link = document.createElement('a')
        link.href = url
        link.download = name
        document.body.append(link)
        link.click()
        link.remove()
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
      }
      setMessage('已导出备份，请保留 JSON 文件。')
    } catch (error) {
      if (error.name !== 'AbortError') setMessage('导出失败，请检查设备存储后重试。')
    } finally {
      setBusy(false)
    }
  }

  async function selectFile(event) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    setBusy(true)
    setRestore(null)
    setMessage('')
    let contents
    try {
      contents = await file.text()
      setRestore({ backup: parseBackup(contents), name: file.name })
    } catch (error) {
      setMessage(contents === undefined ? '无法打开所选文件。' : error.message)
    } finally {
      setBusy(false)
    }
  }

  async function confirmRestore() {
    setBusy(true)
    try {
      if (await onRestore(restore.backup)) {
        setRestore(null)
        setMessage('备份已恢复。')
      }
    } finally {
      setBusy(false)
    }
  }

  return <>
    <p className="muted modal-summary">备份包含学习记录、积分、主题和家长设置，可在 PWA 与安卓应用之间迁移。</p>
    <div className="backup-actions">
      <button className="button accent" type="button" disabled={busy} onClick={exportBackup}>导出 JSON 备份</button>
      <label className="field backup-picker"><span>选择 JSON 备份</span>
        <input type="file" accept=".json,application/json" disabled={busy} onChange={selectFile} />
      </label>
    </div>
    {restore && <section className="reading-card backup-confirm">
      <h3>确认恢复备份</h3>
      <p>{restore.name} · {restore.backup.data.settings.studentName}</p>
      <p>导出于 {new Date(restore.backup.exportedAt).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}</p>
      <p>恢复会替换本机学习记录及设置。你可以先导出当前记录。</p>
      <div className="modal-actions">
        <button className="button" type="button" disabled={busy} onClick={() => setRestore(null)}>取消导入</button>
        <button className="button danger" type="button" disabled={busy} onClick={confirmRestore}>确认替换</button>
      </div>
    </section>}
    {message && <p className="muted" role="status">{message}</p>}
  </>
}
