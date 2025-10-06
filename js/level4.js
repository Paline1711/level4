document.addEventListener('DOMContentLoaded', () => {
  // DOM элементы
  const boardEl = document.getElementById('board');
  const dialogOverlay = document.getElementById('dialogOverlay');
  const dialogTextOverlay = document.getElementById('dialogTextOverlay');
  const nextBtnOverlay = document.getElementById('nextBtnOverlay');
  const rublesEl = document.getElementById('rubles');
  const finGasEl = document.getElementById('finGas');
  const playerNameEl = document.getElementById('playerName');

  // Модалки для разных типов зон
  const quizModal = document.getElementById('quizModal');
  const quizAnswers = document.getElementById('quizAnswers');
  const quizClose = document.getElementById('quizClose');

  const whiteZoneModal = document.getElementById('whiteZoneModal');
  const whiteZoneAnswers = document.getElementById('whiteZoneAnswers');
  const whiteZoneClose = document.getElementById('whiteZoneClose');

  const redZoneModal = document.getElementById('redZoneModal');
  const redZoneAnswers = document.getElementById('redZoneAnswers');
  const redZoneClose = document.getElementById('redZoneClose');

  const productModal = document.getElementById('productModal');
  const productClose = document.getElementById('productClose');
  const productInfo = document.getElementById('productInfo');

  const resultModal = document.getElementById('resultModal');
  const resultNote = document.getElementById('resultNote');
  const bonusInfo = document.getElementById('bonusInfo');
  const closeResult = document.getElementById('closeResult');

  const dailyModal = document.getElementById('dailyModal');
  const closeDaily = document.getElementById('closeDaily');
  const nextLevelBtn = document.getElementById('nextLevel');

  // состояние игры
  const rows = 7, cols = 5;
  let grid = [];
  let selectedPipeType = null;
  let rubles = Number(localStorage.getItem('fg_rub')) || 0;
  let finGas = Number(localStorage.getItem('fg_gas')) || 100;
  let dialogIdx = 0;
  let pipesUsed = 0;
  let correctAnswers = 0;
  let gaziksCollected = 0;
  let usedQuestions = new Set();
  let usedWhiteQuestions = new Set();
  let usedRedQuestions = new Set();

  // направления и типы труб
  const DIRS = {
    t: [-1, 0], r: [0, 1], b: [1, 0], l: [0, -1]
  };
  const OPP = { t: 'b', b: 't', l: 'r', r: 'l' };
  const DIR_KEYS = Object.keys(DIRS);

  const TYPE_DEFS = {
    H:  { img: "images/H.png", dirs: ["l", "r"] },
    V:  { img: "images/V.png", dirs: ["t", "b"] },
    LD: { img: "images/LD.png", dirs: ["l", "b"] },
    RD: { img: "images/RD.png", dirs: ["r", "b"] },
    LU: { img: "images/LU.png", dirs: ["l", "t"] },
    UR: { img: "images/UR.png", dirs: ["r", "t"] }
  };

  // Вопросы для разных типов зон
  const YELLOW_QUESTIONS = [
    {
      q: "Что лучше: тратить все деньги сразу или откладывать часть?",
      answers: [
        { text: "Откладывать 10-20% от дохода", correct: true },
        { text: "Тратить все, жизнь одна", correct: false },
        { text: "Брать кредиты на все покупки", correct: false }
      ]
    },
    {
      q: "Какой минимальный размер 'финансовой подушки'?",
      answers: [
        { text: "3-6 месячных доходов", correct: true },
        { text: "1 месячный доход", correct: false },
        { text: "Достаточно 10 000 рублей", correct: false }
      ]
    }
  ];

  const WHITE_QUESTIONS = [
    {
      q: "Что такое диверсификация инвестиционного портфеля?",
      answers: [
        { text: "Распределение инвестиций по разным активам для снижения рисков", correct: true },
        { text: "Вложение всех средств в один надежный актив", correct: false },
        { text: "Продажа всех активов при первых признаках падения рынка", correct: false }
      ]
    },
    {
      q: "Что такое капитализация процентов?",
      answers: [
        { text: "Причисление начисленных процентов к основной сумме вклада", correct: true },
        { text: "Увеличение суммы кредита за счет процентов", correct: false },
        { text: "Процесс увеличения капитала компании", correct: false }
      ]
    }
  ];

  const RED_QUESTIONS = [
    {
      q: "Что показывает коэффициент P/E (Price/Earnings)?",
      answers: [
        { text: "Соотношение цены акции к прибыли на акцию", correct: true },
        { text: "Соотношение долга компании к ее капиталу", correct: false },
        { text: "Рентабельность компании", correct: false }
      ]
    },
    {
      q: "Что такое сложный процент (компаундинг)?",
      answers: [
        { text: "Начисление процентов на проценты", correct: true },
        { text: "Простая сумма процентов за весь период", correct: false },
        { text: "Фиксированная процентная ставка", correct: false }
      ]
    }
  ];

  // Продукты банка для газиков
  const BANK_PRODUCTS = [
    {
      name: "Накопительный счет",
      description: "До 8% годовых на остаток, пополнение и снятие в любой момент"
    },
    {
      name: "Инвестиции",
      description: "Покупка акций и облигаций с доходностью выше вклада"
    }
  ];

  // Вспомогательные функции
  function getPipeDirsFromType(type) {
    if (!type) return [];
    const def = TYPE_DEFS[type];
    return def ? def.dirs : [];
  }

  function getPipeDirsFromCell(cell) {
    if (!cell) return [];
    return getPipeDirsFromType(cell.dataset.pipe);
  }

  function renderPipe(cell, type, opts = {}) {
    if (!TYPE_DEFS[type]) return;
    cell.dataset.pipe = type;
    cell.classList.add('has-pipe');
    cell.innerHTML = '';

    const img = document.createElement('img');
    img.src = TYPE_DEFS[type].img;
    img.alt = type;
    img.className = 'pipe-img';
    cell.appendChild(img);

    if (opts.fixed) {
      cell.classList.add('pipe-fixed');
      cell.dataset.pipeFixed = 'true';
    }
  }

  function getCell(r, c) {
    if (r < 0 || r >= rows || c < 0 || c >= cols) return null;
    return grid[r][c];
  }

  // Создание игрового поля
  function initBoard() {
    boardEl.innerHTML = '';
    grid = [];
    boardEl.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    boardEl.style.gridTemplateRows = `repeat(${rows}, 1fr)`;

    for (let r = 0; r < rows; r++) {
      const row = [];
      for (let c = 0; c < cols; c++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.dataset.r = r;
        cell.dataset.c = c;
        cell.addEventListener('click', () => onCellClick(r, c));
        boardEl.appendChild(cell);
        row.push(cell);
      }
      grid.push(row);
    }

    // Старт и финиш
    const start = getCell(6, 0);
    start.classList.add('start');
    renderPipe(start, 'H', { fixed: true });

    const goal = getCell(0, 4);
    goal.classList.add('goal');
    renderPipe(goal, 'V', { fixed: true });

    // Размещение специальных зон
    placeSpecialZones();

    // Обновление интерфейса
    updateHUD();
  }

  // Размещение специальных зон
  function placeSpecialZones() {
    // Желтые зоны
    const yellowPositions = [[5, 1], [4, 3], [3, 2]];
    yellowPositions.forEach(([r, c]) => {
      const cell = getCell(r, c);
      if (cell) {
        cell.classList.add('yellow-zone');
        cell.textContent = '?';
      }
    });

    // Белые зоны
    const whitePositions = [[4, 1], [2, 0]];
    whitePositions.forEach(([r, c]) => {
      const cell = getCell(r, c);
      if (cell) {
        cell.classList.add('white-zone');
        cell.textContent = '?';
      }
    });

    // Красные зоны
    const redPositions = [[1, 3]];
    redPositions.forEach(([r, c]) => {
      const cell = getCell(r, c);
      if (cell) {
        cell.classList.add('red-zone');
        cell.textContent = '?';
      }
    });

    // Газики
    const gazikPositions = [[5, 2], [3, 1], [1, 1]];
    gazikPositions.forEach(([r, c]) => {
      const cell = getCell(r, c);
      if (cell) {
        cell.classList.add('gazik');
        cell.textContent = '🔥';
      }
    });
  }

  // Выбор трубы
  window.choosePipe = function(type) {
    selectedPipeType = type;
    document.querySelectorAll(".btn[data-type]").forEach(btn => {
      btn.classList.remove("active");
      if (btn.dataset.type === type) {
        btn.classList.add("active");
      }
    });
  };

  // Проверка возможности установки трубы
  function canPlacePipe(r, c, type) {
    if (!TYPE_DEFS[type]) return false;
    const dirs = getPipeDirsFromType(type);

    const targetCell = getCell(r, c);
    if (targetCell && targetCell.dataset.pipe) return false;

    // Упрощенная проверка стыковки
    for (const dir of dirs) {
      const [dr, dc] = DIRS[dir];
      const neigh = getCell(r + dr, c + dc);
      if (neigh && neigh.dataset.pipe) {
        const neighDirs = getPipeDirsFromCell(neigh);
        const opp = OPP[dir];
        if (!neighDirs.includes(opp)) {
          return false;
        }
      }
    }

    return true;
  }

  // Обработка клика по клетке
  function onCellClick(r, c) {
    const cell = getCell(r, c);
    if (!cell) return;
    if (cell.classList.contains('start') || cell.classList.contains('goal')) return;

    if (cell.dataset.pipe) {
      cell.animate([{transform:'scale(1)'},{transform:'scale(1.04)'},{transform:'scale(1)'}],{duration:180});
      return;
    }

    if (!selectedPipeType) {
      alert('Сначала выберите трубу внизу.');
      return;
    }

    if (!canPlacePipe(r, c, selectedPipeType)) {
      alert('Эта труба не стыкуется с соседними!');
      return;
    }

    // Установка трубы
    renderPipe(cell, selectedPipeType);
    pipesUsed++;

    // Проверка типа зоны
    if (cell.classList.contains('yellow-zone')) {
      openQuestionModal(cell, 'yellow');
    } else if (cell.classList.contains('white-zone')) {
      openQuestionModal(cell, 'white');
    } else if (cell.classList.contains('red-zone')) {
      openQuestionModal(cell, 'red');
    } else if (cell.classList.contains('gazik')) {
      collectGazik(cell);
    } else {
      checkFlow();
    }
  }

  // Открытие модалки с вопросом
  function openQuestionModal(cell, zoneType) {
    let questions, modal, answersEl, reward, penalty, floatingClass;

    switch(zoneType) {
      case 'yellow':
        questions = YELLOW_QUESTIONS;
        modal = quizModal;
        answersEl = quizAnswers;
        reward = 15;
        penalty = 25;
        floatingClass = '';
        break;
      case 'white':
        questions = WHITE_QUESTIONS;
        modal = whiteZoneModal;
        answersEl = whiteZoneAnswers;
        reward = 25;
        penalty = 15;
        floatingClass = 'white-zone-floating';
        break;
      case 'red':
        questions = RED_QUESTIONS;
        modal = redZoneModal;
        answersEl = redZoneAnswers;
        reward = 40;
        penalty = 35;
        floatingClass = 'red-zone-floating';
        break;
    }

    const availableQuestions = questions.filter(q =>
      zoneType === 'yellow' ? !usedQuestions.has(q.q) :
      zoneType === 'white' ? !usedWhiteQuestions.has(q.q) :
      !usedRedQuestions.has(q.q)
    );

    if (availableQuestions.length === 0) {
      if (zoneType === 'yellow') usedQuestions.clear();
      else if (zoneType === 'white') usedWhiteQuestions.clear();
      else usedRedQuestions.clear();
    }

    const question = availableQuestions[Math.floor(Math.random() * availableQuestions.length)];

    if (zoneType === 'yellow') usedQuestions.add(question.q);
    else if (zoneType === 'white') usedWhiteQuestions.add(question.q);
    else usedRedQuestions.add(question.q);

    answersEl.innerHTML = '';

    // Установка вопроса
    if (zoneType === 'yellow') {
      document.getElementById('quizQuestion').textContent = question.q;
    } else if (zoneType === 'white') {
      document.getElementById('whiteZoneQuestion').textContent = question.q;
    } else if (zoneType === 'red') {
      document.getElementById('redZoneQuestion').textContent = question.q;
    }

    question.answers.forEach(opt => {
      const btn = document.createElement('button');
      btn.textContent = opt.text;
      btn.addEventListener('click', () => {
        modal.setAttribute('aria-hidden', 'true');
        if (opt.correct) {
          correctAnswers++;
          rubles += reward;
          createFloatingText(cell, `+${reward} ₽`, 'gold');
        } else {
          finGas = Math.max(0, finGas - penalty);
          createFloatingText(cell, `-${penalty} 🔥`, '#2a7ade', floatingClass);
        }
        updateHUD();
        cell.classList.remove(zoneType + '-zone');
        checkFlow();
      });
      answersEl.appendChild(btn);
    });

    modal.setAttribute('aria-hidden', 'false');
  }

  // Сбор газика
  function collectGazik(cell) {
    const product = BANK_PRODUCTS[Math.floor(Math.random() * BANK_PRODUCTS.length)];
    productInfo.innerHTML = `
      <h4>${product.name}</h4>
      <p>${product.description}</p>
    `;

    productModal.setAttribute('aria-hidden', 'false');

    productClose.onclick = () => {
      productModal.setAttribute('aria-hidden', 'true');
      finGas += 5;
      gaziksCollected++;
      createFloatingText(cell, '+5 🔥', '#2a7ade', 'gazik-floating');
      cell.classList.remove('gazik');
      updateHUD();
      checkFlow();
    };
  }

  // Создание всплывающего текста
  function createFloatingText(cell, text, color, className = '') {
    const floatingText = document.createElement('div');
    floatingText.textContent = text;
    floatingText.style.cssText = `
      position: absolute;
      pointer-events: none;
      font-weight: 800;
      color: ${color};
      font-size: 20px;
      z-index: 100;
      transition: transform 0.9s ease, opacity 0.9s ease;
      opacity: 1;
    `;

    if (className) {
      floatingText.className = className;
    }

    const rect = cell.getBoundingClientRect();
    const boardRect = boardEl.getBoundingClientRect();

    floatingText.style.left = (rect.left - boardRect.left + rect.width / 2) + 'px';
    floatingText.style.top = (rect.top - boardRect.top - 10) + 'px';

    boardEl.parentElement.appendChild(floatingText);

    setTimeout(() => {
      floatingText.style.opacity = '0';
      floatingText.style.transform = 'translateY(-70px)';
      setTimeout(() => {
        if (floatingText.parentElement) {
          floatingText.parentElement.removeChild(floatingText);
        }
      }, 900);
    }, 100);
  }

  // Проверка потока
  function checkFlow() {
    const start = { r: 6, c: 0 };
    const goal = { r: 0, c: 4 };
    const startKey = `${start.r},${start.c}`;
    const goalKey = `${goal.r},${goal.c}`;

    const visited = new Set();
    const prev = new Map();
    const queue = [startKey];

    function pushIfValid(nr, nc, fromKey) {
      const k = `${nr},${nc}`;
      if (visited.has(k)) return;
      const neigh = getCell(nr, nc);
      if (!neigh) return;
      queue.push(k);
      prev.set(k, fromKey);
    }

    function canConnect(r, c, dirKey) {
      const cell = getCell(r, c);
      if (!cell) return false;
      const type = cell.dataset.pipe;
      if (!type) return false;
      const dirs = TYPE_DEFS[type].dirs;
      return dirs.includes(dirKey);
    }

    while (queue.length) {
      const key = queue.shift();
      if (visited.has(key)) continue;
      visited.add(key);
      const [r, c] = key.split(',').map(Number);

      if (r === goal.r && c === goal.c) {
        const path = reconstructPath(prev, key, startKey);
        animateFlow(path);
        return true;
      }

      const curCell = getCell(r, c);
      const curType = curCell ? curCell.dataset.pipe : null;
      if (!curType || !TYPE_DEFS[curType]) continue;

      for (const dirKey of TYPE_DEFS[curType].dirs) {
        const [dr, dc] = DIRS[dirKey];
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        const neigh = getCell(nr, nc);
        if (!neigh) continue;

        if (neigh.classList.contains('goal')) {
          prev.set(goalKey, key);
          const path = reconstructPath(prev, goalKey, startKey);
          animateFlow(path);
          return true;
        }

        const neighType = neigh.dataset.pipe;
        if (!neighType) continue;
        const oppKey = OPP[dirKey];
        if (TYPE_DEFS[neighType].dirs.includes(oppKey)) {
          const nkey = `${nr},${nc}`;
          if (!visited.has(nkey) && !queue.includes(nkey)) {
            prev.set(nkey, key);
            queue.push(nkey);
          }
        }
      }
    }
    return false;
  }

  function reconstructPath(prevMap, endKey, startKey) {
    const path = [];
    let cur = endKey;
    while (cur) {
      path.push(cur);
      if (cur === startKey) break;
      cur = prevMap.get(cur);
    }
    return path.reverse();
  }

  let flowInProgress = false;
  function animateFlow(pathKeys) {
    if (flowInProgress) return;
    flowInProgress = true;

    document.querySelectorAll('.cell.flow').forEach(el => el.classList.remove('flow'));
    let i = 0;
    const interval = setInterval(() => {
      if (i >= pathKeys.length) {
        clearInterval(interval);
        flowInProgress = false;
        completeLevel();
        return;
      }
      const [r, c] = pathKeys[i].split(',').map(Number);
      const cell = getCell(r, c);
      if (cell) cell.classList.add('flow');
      i++;
    }, 240);
  }

  // Завершение уровня
  function completeLevel() {
    const baseReward = 20;
    const pipeBonus = Math.max(0, 30 - pipesUsed * 2);
    const answerBonus = correctAnswers * 10;
    const gazikBonus = gaziksCollected * 5;

    const totalReward = baseReward + pipeBonus + answerBonus + gazikBonus;
    rubles += totalReward;
    localStorage.setItem('fg_rub', rubles);
    localStorage.setItem('fg_gas', finGas);

    resultNote.textContent = `Супер! Тебе опять начислили много Рубликов за успешное прохождение уровня!`;
    bonusInfo.innerHTML = `
      <div class="bonus-item">Всего получено: +${totalReward} ₽</div>
      <div class="bonus-item">Базовая награда: +${baseReward} ₽</div>
      <div class="bonus-item">Бонус за трубы: +${pipeBonus} ₽</div>
      <div class="bonus-item">Бонус за ответы: +${answerBonus} ₽</div>
      <div class="bonus-item">Бонус за газики: +${gazikBonus} ₽</div>
    `;

    resultModal.setAttribute('aria-hidden', 'false');
  }

  // Вспомогательные функции
  function updateHUD() {
    rublesEl.textContent = rubles;
    finGasEl.textContent = finGas;
    playerNameEl.textContent = localStorage.getItem('fg_name') || 'Игрок';
  }

  // Диалоги
  const DIALOGS = [
    'Ты прекрасно справился с первыми тремя уровнями!',
    'Теперь тебя ждут разноцветные зоны с вопросами разной сложности.',
    'Желтые - легкие вопросы (+15₽/-25🔥), Белые - средние (+25₽/-15🔥), Красные - сложные (+40₽/-35🔥)',
    'Будь внимателен - неправильные ответы заберут часть твоего ФинГаза!',
    'Собирай газики 🔥 по пути для пополнения ФинГаза и знакомства с продуктами банка.'
  ];

  dialogOverlay.style.display = 'flex';
  nextBtnOverlay.addEventListener('click', () => {
    if (dialogIdx < DIALOGS.length) {
      dialogTextOverlay.textContent = DIALOGS[dialogIdx];
      if (dialogIdx === 2) {
        // Подсветка всех зон
        setTimeout(() => {
          document.querySelectorAll('.yellow-zone, .white-zone, .red-zone').forEach(cell => {
            cell.classList.add('tutorial');
            setTimeout(() => cell.classList.remove('tutorial'), 2000);
          });
        }, 500);
      }
      dialogIdx++;
    } else {
      // Скрываем диалоговое окно после завершения
      dialogOverlay.style.display = 'none';
    }
  });

  // Обработчики модальных окон
  quizClose.addEventListener('click', () => quizModal.setAttribute('aria-hidden', 'true'));
  whiteZoneClose.addEventListener('click', () => whiteZoneModal.setAttribute('aria-hidden', 'true'));
  redZoneClose.addEventListener('click', () => redZoneModal.setAttribute('aria-hidden', 'true'));
  productClose.addEventListener('click', () => productModal.setAttribute('aria-hidden', 'true'));

  closeResult.addEventListener('click', () => {
    resultModal.setAttribute('aria-hidden', 'true');
    dailyModal.setAttribute('aria-hidden', 'false');
  });

  closeDaily.addEventListener('click', () => {
    dailyModal.setAttribute('aria-hidden', 'true');
    setTimeout(() => {
      window.location.href = 'index.html';
    }, 500);
  });

  nextLevelBtn.addEventListener('click', () => {
    dailyModal.setAttribute('aria-hidden', 'true');
    setTimeout(() => {
      window.location.href = 'level5.html';
    }, 500);
  });

  // Инициализация
  initBoard();
  updateHUD();
  choosePipe('H');
});