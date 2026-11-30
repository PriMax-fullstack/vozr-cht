document.addEventListener('DOMContentLoaded', () => {
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
});

(() => {
  const header = document.getElementById('header');
  if (!header) return;

  const onScroll = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 10);
  };

  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
})();

(() => {
  const collage = document.querySelector('[data-collage]');
  if (!collage) return;

  const stage = collage.querySelector('[data-stage]');
  const template = collage.querySelector('[data-slide-template]');
  const dataScript = collage.querySelector('[data-slides-data]');
  const dotsWrap = document.querySelector('[data-dots]');

  if (!stage || !template || !dataScript) return;

  let slidesData = [];
  try {
    slidesData = JSON.parse(dataScript.textContent);
  } catch (e) {
    console.warn('USP: не удалось прочитать данные слайдов', e);
    return;
  }
  if (!slidesData.length) return;

  const N = slidesData.length;
  const HALF = Math.floor(N / 2);
  const TOTAL_COPIES = 3;
  const cards = [];

  for (let copy = 0; copy < TOTAL_COPIES; copy++) {
    slidesData.forEach((data, idx) => {
      const node = template.content.firstElementChild.cloneNode(true);
      node.querySelector('.usp-card__num').textContent = data.num;
      node.querySelector('.usp-card__title').textContent = data.title;
      node.querySelector('.usp-card__text').textContent = data.text;

      if (idx === N - 1) {
        node.classList.add('usp-card--accent');
      }

      node.dataset.realIndex = idx;
      stage.appendChild(node);
      cards.push(node);
    });
  }

  let current = N;
  let autoTimer = null;
  let isPaused = false;

  function normalize(diff) {
    return ((diff % N) + N + HALF) % N - HALF;
  }

  function render() {
    cards.forEach((card, i) => {
      const slot = normalize(i - current);

      if (Math.abs(slot) > HALF) {
        card.dataset.pos = '';
        card.style.visibility = 'hidden';
      } else {
        card.style.visibility = '';
        card.dataset.pos = String(slot);
      }
    });

    if (dotsWrap) {
      const activeIdx = ((current % N) + N) % N;
      [...dotsWrap.children].forEach((dot, i) => {
        dot.classList.toggle('is-active', i === activeIdx);
      });
    }
  }

  function go(delta) {
    const total = N * TOTAL_COPIES;
    current = ((current + delta) % total + total) % total;
    render();
  }

  function startAuto() {
    stopAuto();
    autoTimer = setInterval(() => {
      if (!isPaused) go(1);
    }, 2500);
  }

  function stopAuto() {
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
    }
  }

  if (dotsWrap) {
    dotsWrap.innerHTML = '';
    slidesData.forEach((_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'usp-dot';
      dot.setAttribute('aria-label', `Слайд ${i + 1}`);
      dot.addEventListener('click', () => {
        const active = ((current % N) + N) % N;
        let delta = i - active;
        if (delta > N / 2) delta -= N;
        if (delta < -N / 2) delta += N;
        go(delta);
        startAuto();
      });
      dotsWrap.appendChild(dot);
    });
  }

  collage.addEventListener('mouseenter', () => { isPaused = true; });
  collage.addEventListener('mouseleave', () => { isPaused = false; });
  collage.addEventListener('focusin', () => { isPaused = true; });
  collage.addEventListener('focusout', () => { isPaused = false; });

  render();
  startAuto();
})();