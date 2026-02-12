const panels = {
  home: document.getElementById('home'),
  1: document.getElementById('level-1'),
  2: document.getElementById('level-2'),
  3: document.getElementById('level-3'),
  4: document.getElementById('level-4'),
  5: document.getElementById('level-5'),
};

function showPanel(id) {
  Object.values(panels).forEach((panel) => panel.classList.remove('active'));
  panels[id].classList.add('active');
}

document.querySelectorAll('.level-btn').forEach((btn) => {
  btn.addEventListener('click', () => showPanel(btn.dataset.level));
});

document.querySelectorAll('.back-btn').forEach((btn) => {
  btn.addEventListener('click', () => showPanel('home'));
});

function normalizeTokens(text) {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function uniqueTokens(text) {
  return [...new Set(normalizeTokens(text))];
}

function formatScore(value) {
  return Number(value).toFixed(2);
}

function comparePrompts(a, b) {
  const setA = new Set(uniqueTokens(a));
  const setB = new Set(uniqueTokens(b));
  const common = [...setA].filter((token) => setB.has(token));
  const onlyA = [...setA].filter((token) => !setB.has(token));
  const onlyB = [...setB].filter((token) => !setA.has(token));
  const totalUnique = new Set([...setA, ...setB]).size || 1;
  const score = (common.length / totalUnique) * 100;

  return {
    score,
    common,
    onlyA,
    onlyB,
  };
}

function renderCompareOutput(result, labels = ['Prompt A', 'Prompt B']) {
  return [
    `Final Score: ${formatScore(result.score)}/100`,
    'Level Complete',
    `Common Keywords (${result.common.length}): ${result.common.join(', ') || '-'}`,
    `${labels[0]} Only (${result.onlyA.length}): ${result.onlyA.join(', ') || '-'}`,
    `${labels[1]} Only (${result.onlyB.length}): ${result.onlyB.join(', ') || '-'}`,
  ].join('\n');
}

document.querySelectorAll('.comparator').forEach((container) => {
  const fieldA = container.querySelector('[data-field="a"]');
  const fieldB = container.querySelector('[data-field="b"]');
  const output = container.querySelector('[data-output]');
  const compareBtn = container.querySelector('[data-action="compare"]');

  if (compareBtn) {
    compareBtn.addEventListener('click', () => {
      const result = comparePrompts(fieldA.value, fieldB.value);
      output.textContent = renderCompareOutput(result);
    });
  }
});

const keywordBank = [
  'cat', 'dog', 'bird', 'tiger', 'lion', 'horse', 'fish', 'rabbit', 'panda', 'fox',
  'mountain', 'river', 'ocean', 'forest', 'desert', 'beach', 'city', 'village', 'garden', 'sky',
  'sunrise', 'sunset', 'night', 'rain', 'snow', 'clouds', 'storm', 'rainbow', 'moon', 'stars',
  'happy', 'calm', 'sad', 'fun', 'cute', 'bright', 'dark', 'warm', 'cool', 'peaceful',
  'photo', 'painting', 'sketch', 'cartoon', 'anime', '3d', 'realistic', 'simple', 'detailed', 'vintage',
  'portrait', 'landscape', 'closeup', 'wide shot', 'front view', 'side view', 'top view', 'group', 'single', 'action',
  'fantasy', 'space', 'future', 'history', 'nature', 'magic', 'robot', 'castle', 'dragon', 'ship',
  'red', 'blue', 'green', 'yellow', 'orange', 'purple', 'pink', 'black', 'white', 'gold',
  'soft light', 'hard light', 'shadow', 'glow', 'fog', 'mist', 'reflections', 'water', 'fire', 'ice'
];

let currentKeywords = [];
const shuffleBtn = document.getElementById('shuffle-keywords');
const keywordList = document.getElementById('keyword-list');

function shuffleKeywords() {
  const arr = [...keywordBank];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  currentKeywords = arr.slice(0, 20);

  keywordList.innerHTML = '';
  currentKeywords.forEach((kw) => {
    const chip = document.createElement('span');
    chip.className = 'keyword';
    chip.textContent = kw;
    keywordList.appendChild(chip);
  });
}

shuffleBtn.addEventListener('click', shuffleKeywords);

const l3CompareBtn = document.querySelector('[data-action="compare-l3"]');
const l3Container = document.querySelector('[data-comparator="l3"]');
l3CompareBtn.addEventListener('click', () => {
  const a = l3Container.querySelector('[data-field="a"]').value;
  const b = l3Container.querySelector('[data-field="b"]').value;
  const output = l3Container.querySelector('[data-output]');

  if (!currentKeywords.length) {
    output.textContent = 'Please shuffle keywords first.';
    return;
  }

  const combinedText = `${a} ${b}`.toLowerCase();
  const matched = currentKeywords.filter((kw) => combinedText.includes(kw.toLowerCase()));

  const compareResult = comparePrompts(a, b);
  const keywordScore = (matched.length / 20) * 100;
  const finalScore = compareResult.score * 0.4 + keywordScore * 0.6;

  output.textContent = [
    `Final Score: ${formatScore(finalScore)}/100`,
    'Level Complete',
    `Prompt Match Score: ${formatScore(compareResult.score)}/100`,
    `Keyword Match Score: ${formatScore(keywordScore)}/100`,
    '',
    `20-Keyword Evaluation: ${matched.length}/20 matched (${formatScore(keywordScore)}%)`,
    `Matched Keywords: ${matched.join(', ') || '-'}`,
    `Missing Keywords: ${currentKeywords.filter((kw) => !matched.includes(kw)).join(', ') || '-'}`,
  ].join('\n');
});

const imageUpload = document.getElementById('image-upload');
const gridSizeSelect = document.getElementById('grid-size');
const startPuzzleBtn = document.getElementById('start-puzzle');
const boardEl = document.getElementById('puzzle-board');
const timerEl = document.getElementById('timer');
const movesEl = document.getElementById('moves');
const hintsLeftEl = document.getElementById('hints-left');
const puzzleResult = document.getElementById('puzzle-result');
const MAX_HINTS = 3;

let puzzleState = {
  tiles: [],
  size: 4,
  imageSrc: '',
  emptyIndex: 0,
  moves: 0,
  hintsUsed: 0,
  timer: 900,
  timerId: null,
  completed: false,
  animating: false,
};

function toMMSS(seconds) {
  const m = String(Math.floor(seconds / 60)).padStart(2, '0');
  const s = String(seconds % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function updateStats() {
  timerEl.textContent = toMMSS(puzzleState.timer);
  movesEl.textContent = `Moves: ${puzzleState.moves}`;
  hintsLeftEl.textContent = `Hints Left: ${MAX_HINTS - puzzleState.hintsUsed}`;
}

function isSolved() {
  return puzzleState.tiles.every((tile, idx) => tile === idx);
}

function getAdjacentIndices(index, size) {
  const row = Math.floor(index / size);
  const col = index % size;
  const adjacent = [];
  if (row > 0) adjacent.push(index - size);
  if (row < size - 1) adjacent.push(index + size);
  if (col > 0) adjacent.push(index - 1);
  if (col < size - 1) adjacent.push(index + 1);
  return adjacent;
}

function renderBoard() {
  const size = puzzleState.size;
  boardEl.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
  boardEl.innerHTML = '';

  puzzleState.tiles.forEach((tile, idx) => {
    const tileEl = document.createElement('button');
    tileEl.className = 'tile';
    tileEl.type = 'button';

    if (tile === size * size - 1) {
      tileEl.classList.add('empty');
      tileEl.disabled = true;
    } else {
      const srcRow = Math.floor(tile / size);
      const srcCol = tile % size;
      tileEl.style.backgroundImage = `url(${puzzleState.imageSrc})`;
      tileEl.style.backgroundSize = `${size * 100}% ${size * 100}%`;
      tileEl.style.backgroundPosition = `${(srcCol / (size - 1 || 1)) * 100}% ${(srcRow / (size - 1 || 1)) * 100}%`;

      tileEl.addEventListener('click', () => moveTile(idx));
    }

    boardEl.appendChild(tileEl);
  });
}

function getCorrectTileCount() {
  const totalPlayableTiles = puzzleState.size * puzzleState.size - 1;
  return puzzleState.tiles.reduce((count, tileValue, idx) => {
    if (tileValue === totalPlayableTiles) return count;
    return tileValue === idx ? count + 1 : count;
  }, 0);
}

function endPuzzle(reason) {
  clearInterval(puzzleState.timerId);
  puzzleState.timerId = null;
  puzzleState.completed = true;

  const totalPlayableTiles = puzzleState.size * puzzleState.size - 1;
  const correctTiles = getCorrectTileCount();
  const timeUsed = 900 - puzzleState.timer;
  const moveCap = Math.max(30, totalPlayableTiles * 6);

  const tileScore = (correctTiles / totalPlayableTiles) * 50;
  const timeScore = (puzzleState.timer / 900) * 20;
  const moveScore = Math.max(0, (1 - Math.min(puzzleState.moves, moveCap) / moveCap) * 20);
  const hintScore = Math.max(0, (1 - puzzleState.hintsUsed / MAX_HINTS) * 10);
  const completionBonus = reason === 'Solved' ? 20 : 0;
  const score = Math.max(0, Math.min(100, tileScore + timeScore + moveScore + hintScore + completionBonus));

  puzzleResult.textContent = [
    `Puzzle ${reason}`,
    `Final Score: ${formatScore(score)}/100`,
    `Correct Tiles: ${correctTiles}/${totalPlayableTiles}`,
    `Tile Score: ${formatScore(tileScore)}/50`,
    `Time Score: ${formatScore(timeScore)}/20`,
    `Move Score: ${formatScore(moveScore)}/20`,
    `Hint Score: ${formatScore(hintScore)}/10`,
    `Completion Bonus: ${formatScore(completionBonus)}/20`,
    `Moves: ${puzzleState.moves}`,
    `Hints Used: ${puzzleState.hintsUsed}`,
    `Time Used: ${toMMSS(timeUsed)}`,
  ].join('\n');
}

function moveTile(index) {
  if (puzzleState.completed || puzzleState.animating) return;

  const size = puzzleState.size;
  const emptyIndex = puzzleState.emptyIndex;
  const adjacent = getAdjacentIndices(index, size);
  if (!adjacent.includes(emptyIndex)) return;

  const finalizeMove = () => {
    [puzzleState.tiles[index], puzzleState.tiles[emptyIndex]] =
      [puzzleState.tiles[emptyIndex], puzzleState.tiles[index]];
    puzzleState.emptyIndex = index;
    puzzleState.moves += 1;
    puzzleState.animating = false;
    updateStats();
    renderBoard();
    if (isSolved()) endPuzzle('Solved');
  };

  const tileEl = boardEl.children[index];
  if (!tileEl) {
    finalizeMove();
    return;
  }

  const fromRow = Math.floor(index / size);
  const fromCol = index % size;
  const toRow = Math.floor(emptyIndex / size);
  const toCol = emptyIndex % size;
  const tileSize = boardEl.clientWidth / size;
  const deltaX = (toCol - fromCol) * tileSize;
  const deltaY = (toRow - fromRow) * tileSize;

  puzzleState.animating = true;
  const animation = tileEl.animate(
    [
      { transform: 'translate(0px, 0px)' },
      { transform: `translate(${deltaX}px, ${deltaY}px)` },
    ],
    {
      duration: 140,
      easing: 'ease-out',
      fill: 'none',
    }
  );

  animation.onfinish = finalizeMove;
  animation.oncancel = finalizeMove;
}

function shufflePuzzle(size) {
  const total = size * size;
  const arr = Array.from({ length: total }, (_, i) => i);

  for (let i = 0; i < 300; i += 1) {
    const emptyIdx = arr.indexOf(total - 1);
    const candidates = getAdjacentIndices(emptyIdx, size);
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    [arr[emptyIdx], arr[pick]] = [arr[pick], arr[emptyIdx]];
  }

  return arr;
}

function startTimer() {
  clearInterval(puzzleState.timerId);
  puzzleState.timerId = setInterval(() => {
    puzzleState.timer -= 1;
    updateStats();

    if (puzzleState.timer <= 0) {
      puzzleState.timer = 0;
      updateStats();
      endPuzzle('Time Over');
    }
  }, 1000);
}

function setupPuzzle(imageSrc, size) {
  const tiles = shufflePuzzle(size);
  puzzleState = {
    tiles,
    size,
    imageSrc,
    emptyIndex: tiles.indexOf(size * size - 1),
    moves: 0,
    hintsUsed: 0,
    timer: 900,
    timerId: null,
    completed: false,
    animating: false,
  };

  puzzleResult.textContent = '';
  updateStats();
  renderBoard();
  startTimer();
}

startPuzzleBtn.addEventListener('click', () => {
  const file = imageUpload.files && imageUpload.files[0];
  if (!file) {
    puzzleResult.textContent = 'Upload an image first.';
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    const size = Number(gridSizeSelect.value);
    setupPuzzle(String(reader.result), size);
  };
  reader.readAsDataURL(file);
});

function applyHint(direction) {
  if (!puzzleState.imageSrc || puzzleState.completed) {
    puzzleResult.textContent = 'Start a puzzle first.';
    return;
  }
  if (puzzleState.hintsUsed >= MAX_HINTS) {
    puzzleResult.textContent = `All ${MAX_HINTS} hints already used.`;
    return;
  }

  const size = puzzleState.size;
  const tiles = boardEl.querySelectorAll('.tile');
  const matchesSide = (tileValue) => {
    if (tileValue === size * size - 1) return false;
    const solvedRow = Math.floor(tileValue / size);
    const solvedCol = tileValue % size;

    if (direction === 'top') return solvedRow === 0;
    if (direction === 'left') return solvedCol === 0;
    if (direction === 'right') return solvedCol === size - 1;
    return false;
  };

  tiles.forEach((tile) => tile.classList.remove('hint'));
  puzzleState.tiles.forEach((tileValue, idx) => {
    if (tiles[idx] && matchesSide(tileValue)) {
      tiles[idx].classList.add('hint');
    }
  });

  puzzleState.hintsUsed += 1;
  updateStats();
  puzzleResult.textContent = `Hint ${direction.toUpperCase()}: highlighted tiles that belong on the ${direction} side in the solved puzzle.`;
}

document.querySelectorAll('.hint-btn').forEach((btn) => {
  btn.addEventListener('click', () => applyHint(btn.dataset.hint));
});

shuffleKeywords();
updateStats();
