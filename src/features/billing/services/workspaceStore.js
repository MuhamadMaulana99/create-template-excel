const DB_NAME = 'optik-ready-workspace'
const DB_VERSION = 1
const SESSION_STORE = 'session'
const DATA_STORE = 'data'
const FILE_STORE = 'files'
const KEY = 'current'

export const WORKSPACE_VERSION = 1

let dbPromise = null

function openDb() {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB tidak tersedia di browser ini.'))
  }
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION)
      request.onupgradeneeded = () => {
        const db = request.result
        if (!db.objectStoreNames.contains(SESSION_STORE)) db.createObjectStore(SESSION_STORE)
        if (!db.objectStoreNames.contains(DATA_STORE)) db.createObjectStore(DATA_STORE)
        if (!db.objectStoreNames.contains(FILE_STORE)) db.createObjectStore(FILE_STORE)
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
      request.onblocked = () => reject(new Error('IndexedDB sedang diblokir oleh tab lain.'))
    })
  }
  return dbPromise
}

function run(storeName, mode, operation) {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        let request
        try {
          const transaction = db.transaction(storeName, mode)
          const store = transaction.objectStore(storeName)
          request = operation(store)
          transaction.onerror = () => reject(transaction.error)
          transaction.onabort = () => reject(transaction.error || new Error('Transaksi IndexedDB dibatalkan.'))
        } catch (error) {
          reject(error)
          return
        }
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      }),
  )
}

export async function loadWorkspace() {
  try {
    const [data, state, file] = await Promise.all([
      run(DATA_STORE, 'readonly', (store) => store.get(KEY)),
      run(SESSION_STORE, 'readonly', (store) => store.get(KEY)),
      run(FILE_STORE, 'readonly', (store) => store.get(KEY)),
    ])

    if (!data || data.version !== WORKSPACE_VERSION || !data.parsed) {
      return { data: null, state: null, file: null }
    }

    return {
      data,
      state: state && state.version === WORKSPACE_VERSION ? state : null,
      file: file || null,
    }
  } catch {
    return { data: null, state: null, file: null }
  }
}

export async function saveParsedData(data) {
  await run(DATA_STORE, 'readwrite', (store) => store.put(data, KEY))
}

export async function saveSessionState(state) {
  await run(SESSION_STORE, 'readwrite', (store) => store.put(state, KEY))
}

export async function saveFileRecord(file) {
  await run(FILE_STORE, 'readwrite', (store) => store.put(file, KEY))
}
