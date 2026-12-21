'use strict';

const menu = document.querySelector('.menu');
const nav = document.querySelector('#global-nav');
const mobile = matchMedia('(max-width:1023px)');
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
  nav.classList.toggle('open', open);
}
menu.addEventListener('click', () => {
  setMenu(!nav.classList.contains('open'));
  if (nav.classList.contains('open')) nav.querySelector('a').focus({preventScroll:true});
});
mobile.addEventListener('change', () => setMenu(false));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) setMenu(false);
});
document.addEventListener('focusin', e => {
  if (!nav.contains(e.target) && !menu.contains(e.target)) setMenu(false);
});
document.querySelector('#year').textContent = new Date().getFullYear();
document.querySelectorAll('[data-until]').forEach(item => {
  item.hidden = Date.now() >= Date.parse(item.dataset.until);
});

const motion = matchMedia('(prefers-reduced-motion: reduce)');
function counter(controls, index, length) {
  const count = controls.querySelector('.count');
  count.querySelector('b').textContent = String(index+1).padStart(2, '0');
  count.querySelector('span').textContent = String(length).padStart(2, '0');
  count.style.setProperty('--progress', ((index+1)/length)*100+'%');
}
function carousel(root, delay, advance) {
  const controls = root.querySelector('.controls');
  const toggle = controls.querySelector('.motion');
  root.style.setProperty('--interval', delay + 'ms');
  let timer;
  let visible = false;
  function pause(value = true) {
    clearInterval(timer);
    root.classList.toggle('playing', !value);
    if (!value) root.classList.remove('manual');
    toggle.classList.toggle('paused', value);
    toggle.setAttribute('aria-label', value ? '自動再生を開始' : '自動再生を停止');
    if (!value) timer = setInterval(() => {
      if (visible && !document.hidden && !document.querySelector('dialog[open]')) advance(1);
    }, delay);
  }
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, { threshold:0.24 }).observe(root);
  pause(motion.matches);
  controls.querySelectorAll('[data-step]').forEach(btn => btn.addEventListener('click', () => {
    pause();
    advance(Number(btn.dataset.step));
  }));
  toggle.addEventListener('click', () => pause(!toggle.classList.contains('paused')));
  motion.addEventListener('change', () => { if (motion.matches) pause(); });
  return pause;
}
const hero = document.querySelector('.hero');
if (hero) {
  const slides = [...hero.querySelectorAll('.slides img')];
  let active = 0;
  function change(direction) {
    // Stepping back to the group manually should show everyone at once.
    if (direction && !hero.classList.contains('playing')) hero.classList.add('manual');
    active = (active + direction + slides.length) % slides.length;
    slides.forEach((img, i) => {
      img.classList.toggle('previous', i === (active + slides.length - 1) % slides.length);
      img.classList.toggle('active', i === active);
      img.setAttribute('aria-hidden', String(i !== active));
    });
    counter(hero, active, slides.length);
  }
  change(0);
  const pause = carousel(hero, 14000, change);
  let start;
  hero.addEventListener('touchstart', e => { start = e.touches[0]; }, {passive:true});
  hero.addEventListener('touchend', e => {
    const end = e.changedTouches[0];
    const dx = end.clientX - start.clientX;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(end.clientY - start.clientY)*1.6) {
      pause();
      change(dx > 0 ? -1 : 1);
    }
  }, {passive:true});
}

const gallery = document.querySelector('.gallery');
if (gallery) {
  const track = gallery.querySelector('#gallery-track');
  const frames = [...track.querySelectorAll('.frame')];
  const dialog = gallery.querySelector('dialog');
  const preview = dialog.querySelector('.preview');
  const step = () => frames[1].offsetLeft - frames[0].offsetLeft;
  const last = () => Math.ceil((track.scrollWidth-track.clientWidth)/step());
  const position = () => track.scrollLeft >= track.scrollWidth-track.clientWidth-1
    ? last() : Math.max(0, Math.round(track.scrollLeft/step()));
  const pause = carousel(gallery, 5200, direction => {
    const index = (position()+direction+last()+1) % (last()+1);
    track.scrollTo({left: index * step(), behavior:motion.matches ? 'instant' : 'smooth'});
  });
  const count = gallery.querySelector('.count');
  count.querySelector('span').textContent = frames.length+' PHOTOS';
  function update() {
    count.style.setProperty('--progress', ((position()+1)/(last()+1))*100+'%');
  }
  track.addEventListener('scroll', update, {passive:true});
  new ResizeObserver(update).observe(track);
  for (const event of ['pointerdown','focusin','wheel']) track.addEventListener(event, () => pause(), {passive:true});
  let current = 0;
  function show(i) {
    current = (i+frames.length) % frames.length;
    // Reuse the thumbnail's full photo and its blur regions as one unit.
    const photo = frames[current].querySelector('.gallery-photo').cloneNode(true);
    photo.querySelector('img').loading = 'eager';
    preview.replaceChildren(photo);
    dialog.querySelector('[aria-live]').textContent = (current+1)+' / '+frames.length;
  }
  frames.forEach((frame, i) => frame.addEventListener('click', () => {
    pause();
    show(i);
    dialog.showModal();
  }));
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.querySelectorAll('[data-step]').forEach(btn => btn.addEventListener('click', () => show(current+Number(btn.dataset.step))));
  dialog.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') show(current+1);
    if (e.key === 'ArrowLeft') show(current-1);
  });
}

const copy = document.querySelector('#copy');
copy?.addEventListener('click', async () => {
  const example = document.querySelector('#example');
  const label = copy.querySelector('span');
  try {
    await navigator.clipboard.writeText(example.textContent);
    label.textContent = 'コピーしました';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(example);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    label.textContent = '選択した例文をコピーしてください';
  }
});
