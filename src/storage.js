import { Capacitor, registerPlugin } from '@capacitor/core'

export const nativeApp = Capacitor.getPlatform() === 'android'
export const nativeFiles = registerPlugin('StudyFiles')

const storeName = 'snapshots'
const snapshotKey = 'current'
let database
let nativeQueue = Promise.resolve()
const changes = !nativeApp && typeof BroadcastChannel === 'function'
  ? new BroadcastChannel('jianghu-study-app') : null

function openDatabase() {
  if (!database) database = new Promise((resolve, reject) => {
    const request = indexedDB.open('jianghu-study-app', 1)
    request.onupgradeneeded = () => request.result.createObjectStore(storeName)
    request.onerror = () => {
      database = undefined
      reject(request.error)
    }
    request.onsuccess = () => resolve(request.result)
  })
  return database
}

async function transactWeb(change) {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, change ? 'readwrite' : 'readonly')
    const store = transaction.objectStore(storeName)
    const request = store.get(snapshotKey)
    let result
    let changeError
    request.onsuccess = () => {
      try {
        result = applySnapshotChange(request.result ?? null, change)
        if (result.saved) store.put(result.snapshot, snapshotKey)
      } catch (error) {
        changeError = error
        transaction.abort()
      }
    }
    transaction.oncomplete = () => resolve(result)
    transaction.onabort = () => reject(changeError ?? transaction.error ?? new Error('保存被中止'))
  })
}

function applySnapshotChange(previous, change) {
  if (previous !== null && (previous?.schemaVersion !== 1 || !previous.data || !previous.parentPin)) {
    throw new Error('本机数据版本无法读取')
  }
  const result = change?.(previous)
  return { snapshot: result?.next ?? previous, message: result?.message, saved: Boolean(result?.next) }
}

function transactNative(change) {
  const operation = nativeQueue.then(async () => {
    const { contents } = await nativeFiles.load()
    const result = applySnapshotChange(contents ? JSON.parse(contents) : null, change)
    if (result.saved) await nativeFiles.save({ contents: JSON.stringify(result.snapshot) })
    return result
  })
  nativeQueue = operation.catch(() => {})
  return operation
}

export async function updateSnapshot(change) {
  const result = await (nativeApp ? transactNative(change) : transactWeb(change))
  if (result.saved) changes?.postMessage('saved')
  return result
}

export async function loadSnapshot() {
  return (await updateSnapshot()).snapshot
}

export function onSnapshotChange(listener) {
  changes?.addEventListener('message', listener)
  return () => changes?.removeEventListener('message', listener)
}
