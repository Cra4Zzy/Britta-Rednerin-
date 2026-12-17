(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const easing = 'cubic-bezier(.22, 1, .36, 1)';

  function chapters(section) {
    const rail = section.querySelector('.chapters');
    const tabs = [...rail.querySelectorAll('button')];
    const stage = section.querySelector('.chapter-stage');
    const panels = [...stage.querySelectorAll('article')];
    const controls = stage.querySelector('.chapter-controls');
    let active = 0;
    let touch;

    function select(index, focusTab = false) {
      active = (index + tabs.length) % tabs.length;
      rail.style.setProperty('--chapter', active);
      tabs.forEach((tab, i) => {
        const selected = i === active;
        tab.tabIndex = selected ? 0 : -1;
        tab.setAttribute('aria-selected', String(selected));
        panels[i].classList.toggle('active', selected);
        panels[i].setAttribute('aria-hidden', String(!selected));
      });
      if (focusTab) tabs[active].focus({preventScroll: true});
    }

    tabs.forEach((tab, i) => {
      panels[i].setAttribute('role', 'tabpanel');
      panels[i].setAttribute('aria-labelledby', tab.id);
      tab.addEventListener('click', () => select(i));
      tab.addEventListener('keydown', event => {
        const to = {ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: tabs.length - 1};
        if (!Object.hasOwn(to, event.key)) return;
        event.preventDefault();
        select(to[event.key], true);
      });
    });
    controls.querySelectorAll('button').forEach(button => {
      button.addEventListener('click', () => select(active + Number(button.dataset.move)));
    });
    stage.addEventListener('touchstart', event => {
      touch = event.touches.length === 1 && !event.target.closest('button,a') ? event.touches[0] : null;
    }, {passive: true});
    stage.addEventListener('touchcancel', () => { touch = null; });
    stage.addEventListener('touchend', event => {
      if (!touch) return;
      const dx = event.changedTouches[0].clientX - touch.clientX;
      const dy = event.changedTouches[0].clientY - touch.clientY;
      if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.6)) select(active + (dx < 0 ? 1 : -1));
      touch = null;
    }, {passive: true});

    select(0);
    stage.classList.add('enhanced');
    stage.setAttribute('aria-live', 'polite');
    rail.hidden = controls.hidden = false;
  }

  function sample(container) {
    const track = container.querySelector('audio');
    const controls = container.querySelector('.sample-controls');
    const button = controls.querySelector('button');
    const wave = controls.querySelector('.wave');
    const range = controls.querySelector('input');
    const clock = controls.querySelector('.clock');
    // Lautstärke der lokalen Stimmprobe in gleich langen Zeitabschnitten.
    const levels = [7, 7, 7, 100, 50, 7, 62, 70, 30, 32, 7, 40, 78, 72, 70, 42, 62, 49, 55, 25, 43, 10, 7, 79, 48, 56, 32, 7, 7, 72, 56, 58, 7, 33, 47, 60, 28, 7, 66, 68, 26, 27, 41, 7, 7, 43, 59, 49, 41, 46, 7, 91, 55, 79, 58, 32, 49, 32, 7, 68, 81, 51, 38, 51, 7, 59, 58, 45, 8, 7, 7, 74, 97, 24, 21, 7, 38, 70, 49, 42, 57, 57, 69, 57, 40, 7, 48, 53, 27, 48, 69, 21, 56, 25, 7, 7];
    for (const level of levels) {
      const bar = document.createElement('i');
      bar.style.setProperty('--level', level + '%');
      wave.append(bar);
    }

    function time(seconds) {
      return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
    }
    function sync() {
      const duration = Number.isFinite(track.duration) && track.duration > 0 ? track.duration : Number(range.max);
      const position = track.currentTime;
      range.max = duration;
      range.value = position;
      range.setAttribute('aria-valuetext', time(position) + ' von ' + time(duration));
      wave.style.setProperty('--played', (100 * position / duration) + '%');
      clock.textContent = time(Math.max(0, duration - position));
    }
    function state() {
      button.classList.toggle('playing', !track.paused);
      button.setAttribute('aria-label', track.paused ? 'Stimmprobe abspielen' : 'Stimmprobe pausieren');
      sync();
    }
    function fallback() {
      controls.hidden = true;
      track.hidden = false;
      track.controls = true;
    }
    if (track.error) return;
    button.addEventListener('click', () => {
      if (track.paused) track.play().catch(error => {
        if (error.name !== 'AbortError') fallback();
      });
      else track.pause();
    });
    range.addEventListener('input', () => {
      track.currentTime = Number(range.value);
      sync();
    });
    for (const event of ['timeupdate', 'loadedmetadata', 'seeked']) track.addEventListener(event, sync);
    for (const event of ['play', 'pause', 'ended']) track.addEventListener(event, state);
    track.addEventListener('error', fallback);
    state();
    track.hidden = true;
    controls.hidden = false;
  }

  function animateStories() {
    if (reduced.matches || !('IntersectionObserver' in window) || !Element.prototype.animate) return;
    const running = new Set();
    function animate(el, frames, duration, delay) {
      const animation = el.animate(frames, {duration, delay, easing, fill: 'backwards'});
      running.add(animation);
      animation.onfinish = () => running.delete(animation);
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target;
        observer.unobserve(el);
        if (el.matches('[data-photo]')) {
          animate(el, [{clipPath: 'inset(0 0 16% 0)', opacity: .35}, {clipPath: 'inset(0)', opacity: 1}], 1150, 0);
          animate(el.querySelector('img'), [{transform: 'scale(1.09)'}, {transform: 'scale(1)'}], 1600, 0);
        } else if (el.matches('.ink path')) {
          animate(el, [{strokeDasharray: '1', strokeDashoffset: 1}, {strokeDasharray: '1', strokeDashoffset: 0}], 1300, 530);
        } else {
          const order = Number(el.dataset.order || 0);
          animate(el, [{opacity: 0, translate: '0 20px'}, {opacity: 1, translate: '0 0'}], 950, order * 115);
        }
      }
    }, {threshold: .12});
    document.querySelectorAll('[data-phrases], [data-sequence]').forEach(group => {
      [...group.children].filter(el => !el.matches('br, [data-phrases]')).forEach((el, i) => {
        el.dataset.order = i;
        observer.observe(el);
      });
    });
    document.querySelectorAll('[data-photo], .ink path, .chapters, .chapter-stage, .sample').forEach(el => observer.observe(el));
    reduced.addEventListener('change', () => {
      observer.disconnect();
      running.forEach(animation => animation.cancel());
      running.clear();
    }, {once: true});
  }

  document.querySelectorAll('[data-chapters]').forEach(chapters);
  document.querySelectorAll('[data-sample]').forEach(sample);
  animateStories();
})();
