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
  const more = document.querySelector('.more-images');
  const video = viewer.querySelector('video');
  const image = viewer.querySelector('img');
  const caption = viewer.querySelector('p');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let selection = photos;
  let visibleCount = 9;
  let slides;
  let index;

  function preview(i) {
    films.forEach((link, n) => {
      link.classList.toggle('current', n === i);
      covers[n].classList.toggle('current', n === i);
      covers[n].inert = n !== i;
    });
  }

  function showPhotos() {
    const visible = selection.slice(0, visibleCount);
    photos.forEach(photo => { photo.hidden = !visible.includes(photo); });
    more.hidden = visibleCount >= selection.length;
  }

  filters.hidden = false;
  filters.addEventListener('click', event => {
    const choice = event.target.closest('button');
    if (!choice || choice.getAttribute('aria-pressed') === 'true') return;
    filters.querySelectorAll('button').forEach(button => {
      button.setAttribute('aria-pressed', String(button === choice));
    });
    const kind = choice.dataset.filter;
    selection = photos.filter(photo => kind === 'all' || photo.dataset.kind === kind);
    visibleCount = 9;
    showPhotos();
    if (!motion.matches) {
      selection.slice(0, visibleCount).forEach((photo, i) => {
        photo.animate?.([{opacity: .3, transform: 'translateY(12px)'}, {opacity: 1, transform: 'none'}],
          {duration: 380, delay: i * 30, fill: 'backwards', easing: 'ease-out'});
      });
    }
  });
  more.addEventListener('click', () => {
    const firstNew = selection[visibleCount];
    visibleCount += 9;
    showPhotos();
    firstNew.focus({preventScroll: true});
    firstNew.scrollIntoView({block: 'center'});
  });
  showPhotos();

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
      caption.textContent = image.alt;
    }
    caption.textContent += ' · ' + (index + 1) + ' / ' + slides.length;
  }

  function open(event, list, position) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    slides = list;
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
