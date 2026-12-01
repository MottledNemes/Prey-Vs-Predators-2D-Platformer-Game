(() => {
  'use strict';
  const keys = ['pvp-playable-levels','pvp-developer-level-library','pvp-playable-drafts','pvp-working-draft','pvp-first-level-layout','pvp-forest-level-deleted','pvp-level-layout','pvp-deleted-levels'];
  const hosted = location.protocol === 'http:' && location.hostname === '127.0.0.1';
  let last = '', timer, saving = false;
  function snapshot() {
    const storage = {};
    for (const key of keys) { try { const value = localStorage.getItem(key); if (value !== null) storage[key] = value; } catch (_) {} }
    return storage;
  }
  function mergeMaps(key, disk) {
    let onDisk = {}, inBrowser = {};
    try { onDisk = JSON.parse(disk || '{}') || {}; inBrowser = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (_) {}
    if (Array.isArray(onDisk) || typeof onDisk !== 'object') onDisk = {};
    if (Array.isArray(inBrowser) || typeof inBrowser !== 'object') inBrowser = {};
    return JSON.stringify({...onDisk, ...inBrowser});
  }
  function loadGame() {
    const script = document.createElement('script'); script.src = 'game.js';
    script.onerror = () => { const status = document.getElementById('editor-status'); if (status) status.textContent = 'Could not load game.js'; };
    document.body.appendChild(script);
  }
  async function save() {
    if (!hosted || saving) return;
    const storage = snapshot(), raw = JSON.stringify(storage);
    if (raw === last) return;
    saving = true;
    try {
      const response = await fetch('/api/library', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({format:'prey-vs-predators-library',version:2,storage})});
      if (!response.ok) throw new Error('Save failed');
      last = raw;
      const status = document.getElementById('disk-save-status');
      if (status) status.textContent = 'SAVED TO THIS COMPUTER';
    } catch (_) {
      const status = document.getElementById('disk-save-status');
      if (status) status.textContent = 'DISK SAVE FAILED · USE BACK UP ALL LEVELS';
    } finally { saving = false; }
  }
  async function boot() {
    if (hosted) {
      try {
        const response = await fetch('/api/library', {cache:'no-store'});
        if (!response.ok) throw new Error('Cannot load saved levels');
        const library = await response.json();
        for (const [key, value] of Object.entries(library.storage || {})) {
          if (!keys.includes(key) || typeof value !== 'string') continue;
          if (['pvp-playable-levels','pvp-developer-level-library','pvp-playable-drafts','pvp-deleted-levels'].includes(key)) localStorage.setItem(key, mergeMaps(key,value));
          else if (localStorage.getItem(key) === null) localStorage.setItem(key,value);
        }
        // Deleted entries stay in the restore list across browser profiles.
        let deleted = {};
        try { deleted = JSON.parse(localStorage.getItem('pvp-deleted-levels') || '{}') || {}; } catch (_) {}
        for (const [key, type] of [['pvp-playable-levels','playable'],['pvp-developer-level-library','private']]) {
          let levels = {};
          try { levels = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (_) {}
          for (const item of Object.values(deleted)) if (item.type === type) delete levels[item.id];
          localStorage.setItem(key,JSON.stringify(levels));
        }
        last = JSON.stringify(snapshot());
      } catch (_) {}
    }
    loadGame();
    if (hosted) {
      const status = document.createElement('div'); status.id = 'disk-save-status';
      status.textContent = 'LEVELS SAVED TO THIS COMPUTER';
      document.getElementById('editor-levels-panel')?.appendChild(status);
      timer = setInterval(save, 1500);
      window.addEventListener('pagehide', () => { clearInterval(timer); const data = JSON.stringify({format:'prey-vs-predators-library',version:2,storage:snapshot()}); navigator.sendBeacon?.('/api/library',new Blob([data],{type:'application/json'})); });
    }
  }
  boot();
})();
