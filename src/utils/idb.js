// src/utils/idb.js
const DB_NAME = "task_manager_db";
const DB_VERSION = 1;
const STORE_NAME = "backups";

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = (e) => resolve(e.target.result);
    req.onerror = (e) => reject(e.target.error || new Error("IndexedDB open error"));
  });
}

export async function saveBackup(tasks) {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);

      const payload = {
        savedAt: new Date().toISOString(),
        tasks: Array.isArray(tasks) ? tasks : []
      };

      const putReq = store.put(payload, "latest");

      putReq.onerror = (ev) => {
        // eroare la put
        console.error("idb put error", ev);
        // închidem și reject
        try { db.close(); } catch {}
        reject(ev.target?.error || new Error("Put failed"));
      };

      tx.oncomplete = () => {
        try { db.close(); } catch {}
        resolve(true);
      };

      tx.onerror = (ev) => {
        console.error("idb tx error", ev);
        try { db.close(); } catch {}
        reject(ev.target?.error || new Error("Transaction error"));
      };
    });
  } catch (err) {
    console.error("saveBackup error:", err);
    throw err;
  }
}

export async function loadBackup() {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get("latest");

      getReq.onsuccess = (e) => {
        const val = e.target.result || null; // { savedAt, tasks } sau null
        tx.oncomplete = () => {
          try { db.close(); } catch {}
          resolve(val);
        };
      };

      getReq.onerror = (e) => {
        try { db.close(); } catch {}
        reject(e.target?.error || new Error("Get failed"));
      };
    });
  } catch (err) {
    console.error("loadBackup error:", err);
    throw err;
  }
}
