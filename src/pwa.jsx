import { useEffect, useState } from 'react'

let ready = false
let update = null
let installEvent = null
let hideReady = false
const listeners = new Set()
const publish = () => listeners.forEach((listener) => listener())

if (import.meta.env.PROD && import.meta.env.MODE !== 'android' && 'serviceWorker' in navigator) {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    installEvent = event
    publish()
  })
  window.addEventListener('appinstalled', () => {
    installEvent = null
    publish()
  })
  import('virtual:pwa-register').then(({ registerSW }) => {
    const applyUpdate = registerSW({
      immediate: true,
      onOfflineReady() {
        ready = true
        publish()
      },
      onNeedRefresh() {
        update = () => applyUpdate(true)
        publish()
      },
    })
    navigator.serviceWorker.ready.then(() => {
      ready = true
      publish()
    })
  })
}

export function PwaStatus() {
  const [, redraw] = useState(0)
  useEffect(() => {
    const refresh = () => redraw((value) => value + 1)
    listeners.add(refresh)
    refresh()
    return () => listeners.delete(refresh)
  }, [])

  if (update) return <div className="pwa-status" role="status">
    <span>新版本可用。</span><button className="button" type="button" onClick={update}>重新打开应用</button>
  </div>
  if (import.meta.env.MODE === 'android' || !import.meta.env.PROD) return null
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone
  if (standalone) {
    if (hideReady) return null
    return <div className="pwa-status" role="status">
      <span>{ready ? '离线资源已就绪。' : '正在准备离线资源…'}</span>
      {ready && <button className="button" type="button" onClick={() => {
        hideReady = true
        publish()
      }}>知道了</button>}
    </div>
  }
  if (!ready) return null
  return <div className="pwa-status" role="status">
    <span>离线资源已就绪。</span>
    {installEvent ? <button className="button" type="button" onClick={async () => {
      const event = installEvent
      installEvent = null
      publish()
      await event.prompt()
    }}>安装应用</button> : <span>可从浏览器菜单安装或添加到主屏幕。</span>}
  </div>
}
