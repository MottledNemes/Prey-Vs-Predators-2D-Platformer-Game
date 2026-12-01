(() => {
  'use strict';
  function loadGame() {
    const script = document.createElement('script');
    script.src = 'level-storage.js';
    document.head.appendChild(script);
  }
  if (location.protocol !== 'file:') { loadGame(); return; }
  const verifier = document.createElement('script');
  verifier.src = '../Prey-Vs-Predators-Owner-Access.js';
  verifier.onload = loadGame;
  verifier.onerror = loadGame;
  document.head.appendChild(verifier);
  window.PVP_VERIFY_OFFLINE_CODE = async code => {
    const access = window.PVP_OFFLINE_ACCESS;
    if (!access || access.version !== 1 || !crypto?.subtle || typeof code !== 'string') return false;
    const bytes = hex => new Uint8Array(hex.match(/../g)?.map(pair => parseInt(pair, 16)) || []);
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({name:'PBKDF2',salt:bytes(access.salt),iterations:access.iterations,hash:'SHA-256'}, key, 256);
    const actual = new Uint8Array(bits), expected = bytes(access.hash);
    if (actual.length !== expected.length) return false;
    let difference = 0;
    for (let i = 0; i < actual.length; i++) difference |= actual[i] ^ expected[i];
    return difference === 0;
  };
})();
