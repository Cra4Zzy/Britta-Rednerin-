const header = document.querySelector('[data-header]');
const progress = document.querySelector('.progress i');
const menuToggle = document.querySelector('[data-menu-toggle]');
const mobileMenu = document.querySelector('[data-mobile-menu]');

function onScroll(){
  header.classList.toggle('scrolled', scrollY > 24);
  const max = document.documentElement.scrollHeight - innerHeight;
  progress.style.width = `${max > 0 ? (scrollY / max) * 100 : 0}%`;
}
onScroll();
addEventListener('scroll', onScroll, {passive:true});

menuToggle?.addEventListener('click', () => {
  const open = !mobileMenu.classList.contains('open');
  mobileMenu.classList.toggle('open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
  document.body.style.overflow = open ? 'hidden' : '';
  document.body.classList.toggle('menu-open', open);
  menuToggle.querySelector('.sr-only').textContent = open ? 'Menü schließen' : 'Menü öffnen';
});
mobileMenu?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  mobileMenu.classList.remove('open');
  menuToggle.setAttribute('aria-expanded','false');
  document.body.style.overflow = '';
  document.body.classList.remove('menu-open');
  menuToggle.querySelector('.sr-only').textContent = 'Menü öffnen';
}));

addEventListener('keydown', event => {
  if (event.key === 'Escape' && mobileMenu?.classList.contains('open')) {
    menuToggle.click();
    menuToggle.focus();
  }
});
addEventListener('resize', () => {
  if (innerWidth > 1050 && mobileMenu?.classList.contains('open')) menuToggle.click();
});

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!reduced && 'IntersectionObserver' in window){
  document.documentElement.classList.add('js-motion');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if(entry.isIntersecting){
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, {threshold:.12});
  document.querySelectorAll('[data-reveal]').forEach(el => observer.observe(el));
}else{
  document.querySelectorAll('[data-reveal]').forEach(el => el.classList.add('visible'));
}

const occasions = [...document.querySelectorAll('.occasion-list details')];
const prints = document.querySelectorAll('.print-pair');
occasions.forEach((item, index) => {
  item.addEventListener('toggle', () => {
    if (!item.open) return;
    prints.forEach((pair, i) => pair.classList.toggle('current', i === index));
  });
});

document.querySelectorAll('[data-topic]').forEach(link => {
  link.addEventListener('click', () => {
    document.querySelector('[data-contact-form] select').value = link.dataset.topic;
  });
});

document.querySelector('[data-contact-form]')?.addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const topic = data.get('type');
  const subject = topic ? `Anfrage – ${topic}` : 'Anfrage an Britta';
  const body = [
    'Hallo Britta,',
    '',
    ...(topic ? [`Anlass: ${topic}`, ''] : []),
    data.get('message')?.trim() || 'Ich würde dich gerne kennenlernen.',
    '',
    'Liebe Grüße',
    data.get('name').trim(),
    data.get('email').trim()
  ].join('\r\n');
  location.href = `mailto:info@britta-rethfeldt.de?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});
