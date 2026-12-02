(() => {
  const curtain = document.querySelector('.opening-intro');
  const openingLogo = curtain?.querySelector('.opening-logo');
  const titleLogo = document.querySelector('#title-screen .game-logo');
  const shell = document.getElementById('game-shell');
  if (!curtain || !openingLogo || !titleLogo || !shell) return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    curtain.remove();
    return;
  }

  const pieces = [];
  let order = 0;
  function copyType(source, target) {
    const style = window.getComputedStyle(source);
    target.style.font = style.font;
    target.style.lineHeight = style.lineHeight;
    target.style.letterSpacing = style.letterSpacing;
    target.style.color = style.color;
    target.style.textShadow = style.textShadow;
    target.style.webkitTextStroke = style.webkitTextStroke;
  }
  function addPiece(source, targetRect, character = null) {
    const piece = character === null ? source.cloneNode(true) : document.createElement('span');
    piece.classList.add(character === null && source.tagName === 'EM' ? 'opening-piece' : 'opening-letter');
    if (character !== null) piece.textContent = character;
    copyType(source, piece);
    piece.style.animation = 'none';
    piece.style.setProperty('--fall-delay', `${(0.14 + order * 0.105).toFixed(3)}s`);
    piece.style.setProperty('--spark-delay', `${(0.58 + order * 0.105).toFixed(3)}s`);
    if (source.tagName === 'EM') piece.style.margin = '0';
    const spark = document.createElement('i');
    spark.className = 'opening-spark';
    piece.append(spark);
    openingLogo.append(piece);

    // Match the actual painted glyph bounds rather than rebuilding the word layout.
    let offsetX = 0, offsetY = 0;
    if (character !== null) {
      const range = document.createRange();
      range.selectNodeContents(piece.firstChild);
      const painted = range.getBoundingClientRect();
      const box = piece.getBoundingClientRect();
      offsetX = painted.left - box.left;
      offsetY = painted.top - box.top;
    }
    pieces.push({piece, targetRect, offsetX, offsetY, badge:source.tagName === 'EM'});
    order++;
  }
  function letterRect(node, index) {
    const range = document.createRange();
    range.setStart(node, index);
    range.setEnd(node, index + 1);
    return range.getBoundingClientRect();
  }
  function addWord(word) {
    for (const node of word.childNodes) {
      if (node.nodeType === 1 && node.classList.contains('logo-initial')) {
        addPiece(node, () => node.getBoundingClientRect());
      } else if (node.nodeType === 3) {
        for (let i = 0; i < node.textContent.length; i++) {
          if (node.textContent[i].trim()) {
            const index = i;
            addPiece(word, () => letterRect(node, index), node.textContent[i]);
          }
        }
      }
    }
  }

  const words = titleLogo.querySelectorAll('.logo-word');
  addWord(words[0]);
  const badge = titleLogo.querySelector('em');
  addPiece(badge, () => badge.getBoundingClientRect());
  addWord(words[1]);

  function alignWithTitle() {
    const shellBox = shell.getBoundingClientRect();
    for (const {piece, targetRect, offsetX, offsetY, badge} of pieces) {
      const box = targetRect();
      piece.style.left = `${box.left - shellBox.left - offsetX}px`;
      piece.style.top = `${box.top - shellBox.top - offsetY}px`;
      if (badge) {
        piece.style.width = `${box.width}px`;
        piece.style.height = `${box.height}px`;
      }
    }
  }
  alignWithTitle();
  requestAnimationFrame(() => {
    alignWithTitle();
    for (const {piece} of pieces) piece.style.removeProperty('animation');
  });
  window.addEventListener('resize', alignWithTitle);
  const leftCurtain = curtain.querySelector('.opening-curtain-left');
  let finished = false, fallback;
  function finishReveal() {
    if (finished) return;
    finished = true;
    clearTimeout(fallback);
    window.removeEventListener('resize', alignWithTitle);
    curtain.remove();
  }
  function burstConfetti() {
    const box = shell.getBoundingClientRect();
    const colors = ['#ffcf52', '#ff7d6c', '#62dfbc', '#6fb7ff', '#e39aff', '#f9f4da'];
    const count = 24;
    for (let i = 0; i < count; i++) {
      const piece = document.createElement('span');
      const angle = (i / count) * Math.PI * 2;
      const distance = (0.2 + (i % 4) * 0.045) * Math.min(box.width, box.height * 1.5);
      piece.classList.add('opening-confetti');
      piece.style.backgroundColor = colors[i % colors.length];
      piece.style.setProperty('--confetti-x', `${Math.round(Math.cos(angle) * distance)}px`);
      piece.style.setProperty('--confetti-y', `${Math.round(Math.sin(angle) * distance - 24)}px`);
      piece.style.setProperty('--confetti-spin', `${i % 2 ? -540 : 540}deg`);
      piece.style.setProperty('--confetti-delay', `${(i % 4) * 0.025}s`);
      curtain.append(piece);
    }
    const flash = document.createElement('span');
    flash.classList.add('opening-confetti-flash');
    curtain.append(flash);
  }
  setTimeout(() => {
    leftCurtain?.addEventListener('transitionend', event => {
      if (event.target === leftCurtain && event.propertyName === 'transform') finishReveal();
    });
    burstConfetti();
    curtain.classList.add('opening-revealing');
    fallback = setTimeout(finishReveal, 1650);
  }, 4800);
})();
