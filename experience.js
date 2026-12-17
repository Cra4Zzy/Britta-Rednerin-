/* Animate headings only when they enter the viewport; the text stays available without JS. */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window) || !Element.prototype.animate) return;
  const observer = new IntersectionObserver((entries, obs) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.animate(
        [{opacity: 0, transform: 'translate3d(0, 32px, 0)'}, {opacity: 1, transform: 'translate3d(0, 0, 0)'}],
        {duration: 850, easing: 'cubic-bezier(.22,1,.36,1)'}
      );
      obs.unobserve(entry.target);
    }
  }, {threshold: 0.12});
  document.querySelectorAll('main h1, main h2').forEach(heading => {
    if (!heading.closest('[data-phrases], [data-reveal], [data-chapters]')) observer.observe(heading);
  });
})();

// Ohne Dialog-Unterstützung bleiben die direkten Medienlinks nutzbar.
(() => {
  const viewer = document.querySelector('.viewer');
  if (!viewer?.showModal) return;

  const films = [...document.querySelectorAll('.film-link')];
  const covers = [...document.querySelectorAll('.film-pair')];
  const photos = [...document.querySelectorAll('.photographs a')];
  const filters = document.querySelector('.filters');
  const video = viewer.querySelector('video');
  const image = viewer.querySelector('img');
  const caption = viewer.querySelector('p');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let selection = photos;
  let slides;
  let index;

  function preview(i) {
    films.forEach((link, n) => {
      link.classList.toggle('current', n === i);
      covers[n].classList.toggle('current', n === i);
      covers[n].inert = n !== i;
    });
  }

  // Der sichtbare Ausschnitt folgt den Originalformaten der Fotos.
  const rail = document.querySelector('.photographs');
  const nav = document.querySelector('.album-nav');
  const range = nav.querySelector('.album-range');
  const track = nav.querySelector('.album-track');
  const pages = nav.querySelectorAll('button');

  photos.forEach(photo => {
    const img = photo.querySelector('img');
    photo.style.aspectRatio = img.getAttribute('width') + ' / ' + img.getAttribute('height');
  });

  function scrollToPhoto(photo) {
    rail.scrollTo({left: photo.offsetLeft, behavior: !motion.matches ? 'smooth' : 'instant'});
  }

  function updateRange() {
    const width = rail.clientWidth;
    const full = rail.scrollWidth;
    if (!width || !full) return;
    const left = Math.max(0, rail.scrollLeft);
    const right = left + width;
    const visible = selection.filter(photo =>
      photo.offsetLeft + photo.offsetWidth > left + 1 && photo.offsetLeft < right - 1);
    if (!visible.length) return;
    const first = selection.indexOf(visible[0]) + 1;
    const last = first + visible.length - 1;
    const label = (first === last ? first : first + '–' + last) + ' von ' + selection.length;
    if (range.textContent !== label) range.textContent = label;
    track.style.setProperty('--size', (100 * width / full) + '%');
    track.style.setProperty('--offset', (100 * Math.min(left, full - width) / full) + '%');
    pages[0].setAttribute('aria-disabled', String(left < 2));
    pages[1].setAttribute('aria-disabled', String(right >= full - 2));
  }

  let pending = false;
  function refresh() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      updateRange();
    });
  }
  pages.forEach(button => button.addEventListener('click', () => {
    if (button.getAttribute('aria-disabled') === 'true') return;
    const left = rail.scrollLeft;
    const width = rail.clientWidth;
    if (button.dataset.page === '1') {
      const next = selection.find(photo => photo.offsetLeft + photo.offsetWidth > left + width + 1);
      if (next) scrollToPhoto(next);
    } else {
      const previous = selection.find(photo => photo.offsetLeft >= left - width - 1 && photo.offsetLeft < left - 1);
      scrollToPhoto(previous || selection[0]);
    }
  }));
  rail.addEventListener('keydown', event => {
    const current = selection.indexOf(event.target);
    if (current < 0) return;
    const destinations = {ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: selection.length - 1};
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    const next = selection[destinations[event.key]];
    if (next) {
      next.focus({preventScroll: true});
      scrollToPhoto(next);
    }
  });
  rail.addEventListener('scroll', refresh, {passive: true});
  rail.addEventListener('load', refresh, true);
  if ('ResizeObserver' in window) new ResizeObserver(refresh).observe(rail);
  else window.addEventListener('resize', refresh);

  filters.addEventListener('click', event => {
    const choice = event.target.closest('button');
    if (!choice || choice.getAttribute('aria-pressed') === 'true') return;
    filters.querySelectorAll('button').forEach(button => {
      button.setAttribute('aria-pressed', String(button === choice));
    });
    const kind = choice.dataset.filter;
    selection = photos.filter(photo => kind === 'all' || photo.dataset.kind === kind);
    photos.forEach(photo => { photo.hidden = !selection.includes(photo); });
    rail.scrollTo({left: 0, behavior: 'instant'});
    if (!motion.matches) {
      rail.animate?.([{opacity: .45, translate: '8px 0'}, {opacity: 1, translate: '0 0'}],
        {duration: 420, easing: 'cubic-bezier(.22,1,.36,1)'});
    }
    refresh();
  });
  filters.hidden = nav.hidden = false;
  rail.classList.add('ready');
  refresh();

  function stopVideo() {
    if (!video.hasAttribute('src')) return;
    video.pause();
    video.removeAttribute('src');
    video.load();
  }

  function display(next) {
    stopVideo();
    index = (next + slides.length) % slides.length;
    const link = slides[index];
    const isFilm = slides === films;
    video.hidden = !isFilm;
    image.hidden = isFilm;
    if (isFilm) {
      const title = link.querySelector('.film-name').textContent;
      video.setAttribute('aria-label', title);
      video.poster = covers[index].querySelector('img').src;
      video.src = link.href;
      caption.textContent = title;
      // Bei gesperrtem Start bleiben die nativen Bedienelemente verfügbar.
      video.play().catch(() => {});
    } else {
      image.alt = link.querySelector('img').alt;
      image.src = link.href;
      if (!motion.matches) image.animate?.([{opacity: .45}, {opacity: 1}], {duration: 260});
    }
    const count = (index + 1) + ' / ' + slides.length;
    caption.textContent = isFilm ? caption.textContent + ' · ' + count : 'Foto ' + count;

  }

  function open(event, list, position) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    slides = list;
    viewer.classList.toggle('photo-view', list !== films);
    viewer.showModal();
    display(position);
  }
  films.forEach((link, i) => {
    link.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') preview(i);
    });
    link.addEventListener('focus', () => preview(i));
    link.addEventListener('click', event => open(event, films, i));
    covers[i].addEventListener('click', event => open(event, films, i));
  });
  photos.forEach(photo => {
    photo.addEventListener('click', event => open(event, selection, selection.indexOf(photo)));
  });
  viewer.querySelectorAll('[data-step]').forEach(button => {
    button.addEventListener('click', () => display(index + Number(button.dataset.step)));
  });
  viewer.addEventListener('keydown', event => {
    if (event.target === video) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      display(index + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  let start;
  image.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive: true});
  image.addEventListener('touchcancel', () => { start = null; });
  image.addEventListener('touchend', event => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.5)) display(index + (dx < 0 ? 1 : -1));
    start = null;
  });
  viewer.addEventListener('click', event => {
    if (event.target.matches('.screen, .viewer, .dismiss')) viewer.close();
  });
  viewer.addEventListener('close', stopVideo);
})();
