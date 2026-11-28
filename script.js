 /* ===== ГОД В ФУТЕРЕ ===== */
document.addEventListener('DOMContentLoaded', () => {
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
});

/* ===== ШАПКА: фон при скролле ===== */
(() => {
  const header = document.getElementById('header');
  if (!header) return;

  const onScroll = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 10);
  };

  onScroll(); // сразу проверяем (если страница открыта не сверху)
  window.addEventListener('scroll', onScroll, { passive: true });
})();

/* ===== USP КОЛЛАЖ-СЛАЙДЕР ===== */
(() => {
  const collage = document.querySelector('[data-collage]');
  if (!collage) return;

  const stage = collage.querySelector('[data-stage]');
  const template = collage.querySelector('[data-slide-template]');
  const dataScript = collage.querySelector('[data-slides-data]');
  const dotsWrap = document.querySelector('[data-dots]');

  if (!stage || !template || !dataScript) return;

  // 1. Читаем данные карточек
  let slidesData = [];
  try {
    slidesData = JSON.parse(dataScript.textContent);
  } catch (e) {
    console.warn('USP: не удалось прочитать данные слайдов', e);
    return;
  }
  if (!slidesData.length) return;

  // 2. Генерируем карточки из данных (плюс клонируем весь набор 3 раза,
  //    чтобы при любом сдвиге слева и справа точно были карточки)
  const TOTAL_COPIES = 3; // 1 оригинал + 2 клона = скользящее окно без «дыр»
  const cards = [];

  for (let copy = 0; copy < TOTAL_COPIES; copy++) {
    slidesData.forEach((data, idx) => {
      const node = template.content.firstElementChild.cloneNode(true);
      node.querySelector('.usp-card__num').textContent = data.num;
      node.querySelector('.usp-card__title').textContent = data.title;
      node.querySelector('.usp-card__text').textContent = data.text;

      // акцентная карточка — вторая (индекс 3, если считать с 0), т.е. "Успеть сохранить"
      if (idx === slidesData.length - 1) {
        node.classList.add('usp-card--accent');
      }

      node.dataset.realIndex = idx; // индекс оригинала (0..N-1)
      stage.appendChild(node);
      cards.push(node);
    });
  }

  const N = slidesData.length;
  const COPIES = TOTAL_COPIES;
  // Центральная карточка — это индекс N (середина второго набора)
  let current = N; // сдвигаем стартовую позицию в середину — есть запас с обеих сторон
  let autoTimer = null;
  let isPaused = false;

  // 3. Обновляем data-pos у каждой карточки в зависимости от текущего индекса
  function render() {
    cards.forEach((card, i) => {
      let diff = i - current;

      // Нормализуем diff в диапазон [-N/2, +N/2]
      // Например, при N=4: diff может стать -2,-1,0,1,2,3...
      // Нам нужны только -2..2, поэтому «срезаем» дальние — они скрыты
      if (diff > N) diff -= 0; // просто оставим как есть — CSS сам спрячет

      // Считаем реальную позицию с учётом зацикливания
      // Идея: то, что далеко слева — то же, что далеко справа, кольцом
      let pos = ((diff % N) + N) % N; // 0..N-1 — позиция «по кругу»

      // Переводим в наши слоты: 0 => центр, 1..N-1 => справа,
      // а отрицательные — слева. Упрощаем: считаем diff в диапазоне -2..+2.
      let slot;
      const half = Math.floor(N / 2);
      // Приводим diff к диапазону [-half..half] (для N=4: [-2..2])
      let d = diff;
      // Убедимся, что в каждой полосе [-half..half] ровно одна карточка
      // (при чётном N центр один, а «крайние» симметричны)
      // Найдём ближайший эквивалент:
      // d ≡ diff (mod N), и -half <= d <= half
      d = ((diff + half) % N + N) % N - half;

      if (d === -2) slot = -2;
      else if (d === -1) slot = -1;
      else if (d === 0) slot = 0;
      else if (d === 1) slot = 1;
      else if (d === 2) slot = 2;
      else slot = null; // вне видимости

      if (slot === null) {
        card.dataset.pos = '';
        card.style.visibility = 'hidden';
      } else {
        card.style.visibility = '';
        card.dataset.pos = String(slot);
      }
    });

    // Обновляем точки-индикаторы
    if (dotsWrap) {
      const activeIdx = ((current % N) + N) % N;
      [...dotsWrap.children].forEach((dot, i) => {
        dot.classList.toggle('is-active', i === activeIdx);
      });
    }
  }

  // 4. Переключение
  function go(delta) {
    current += delta;
    render();
  }

  // 5. Автопрокрутка
  function startAuto() {
    stopAuto();
    autoTimer = setInterval(() => {
      if (!isPaused) go(1);
    }, 2500); // раз в 2.5 секунды
  }
  function stopAuto() {
    if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
  }

  // 6. Точки-индикаторы
  if (dotsWrap) {
    dotsWrap.innerHTML = '';
    slidesData.forEach((_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'usp-dot';
      dot.setAttribute('aria-label', `Слайд ${i + 1}`);
      dot.addEventListener('click', () => {
        const active = ((current % N) + N) % N;
        // ближайший путь: вперёд или назад
        let delta = i - active;
        if (delta > N / 2) delta -= N;
        if (delta < -N / 2) delta += N;
        go(delta);
        startAuto(); // перезапускаем таймер, чтобы клик «не съелся»
      });
      dotsWrap.appendChild(dot);
    });
  }

  // 7. Пауза при наведении
  collage.addEventListener('mouseenter', () => { isPaused = true; });
  collage.addEventListener('mouseleave', () => { isPaused = false; });
  collage.addEventListener('focusin', () => { isPaused = true; });
  collage.addEventListener('focusout', () => { isPaused = false; });

  // 8. Стартуем
  render();
  startAuto();
})();