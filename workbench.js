'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const counter = n => String(n).padStart(2, '0');
const clamp = (n, low = 0, high = 1) => Math.min(high, Math.max(low, n));

// Each folder has a tab, two loose paper sheets and a translucent hinged cover.
const marks = {
  flower: Array.from({length: 8}, (_, i) =>
    '<ellipse cx="22" cy="12" rx="5.6" ry="11" transform="rotate(' + i*45 + ' 22 22)"/>'
  ).join(''),
  type: '<path d="M3 8h38l.8 10h-2.2Q37.6 10.6 31 11h-5v21c0 3 2 3.5 6 3.5v2H12v-2c4 0 6-.5 6-3.5V11h-5q-6.6-.4-8.6 7H2.2Z"/>',
  box: '<g fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"><path d="m22 3 17 9.5V32L22 41 5 32V12.5Z"/><path d="m5 12.5 17 9.7 17-9.7M22 22v19M13 8l17.5 9.5v9"/></g>'
};

function folderGraphic(project, i) {
  const gradient = key => 'url(#' + key + i + ')';
  return `<span aria-hidden="true" class="folder-art ${project.folder}">
    <svg viewBox="0 0 144 116" class="back">
      <defs>
        <linearGradient id="spine${i}" x2="0.1" y2=".88">
          <stop stop-color="var(--tab)"/><stop offset=".44" stop-color="var(--base)"/><stop offset="1" stop-color="var(--low)"/>
        </linearGradient>
        <linearGradient id="face${i}" x1=".2" y1="0" x2=".28" y2="1">
          <stop stop-color="var(--light)"/><stop offset=".38" stop-color="var(--mid)"/>
          <stop offset="1" stop-color="var(--base)"/>
        </linearGradient>
        <linearGradient id="edge${i}" x2="0" y2="1">
          <stop stop-color="white"/><stop offset=".52" stop-color="white" stop-opacity=".35"/>
          <stop offset="1" stop-color="var(--low)" stop-opacity=".55"/>
        </linearGradient>
        <radialGradient id="shine${i}" cx=".32" cy="-.3" r="1">
          <stop stop-color="white" stop-opacity=".5"/><stop offset="1" stop-color="white" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <path d="M6 17Q6 5 18 5H50Q55 5 59 9L67 17Q70 20 75 20H126Q138 20 138 32V95Q138 108 125 108H19Q6 108 6 95Z"
          fill="${gradient('spine')}" stroke="var(--base)" stroke-width="1"/>
      <path d="M7 25V17Q7 6 18 6H49Q55 6 58 10L66 18Q69 21 75 21H126Q135 21 137 30"
          fill="none" stroke="white" stroke-opacity=".6" stroke-width="1.5"/>
    </svg>
    <i class="sheet sheet-a"></i><i class="sheet sheet-b"></i>
    <svg viewBox="0 0 144 116" class="cover">
      <defs><path id="shape${i}" d="M3 42Q2.7 31 14.5 31h115Q141 31 141 42l-3.3 56Q137 110 125 110H19Q7 110 6.3 98Z"/></defs>
      <use href="#shape${i}" fill="var(--low)" transform="translate(0 1.6)"/>
      <use href="#shape${i}" fill="${gradient('face')}" stroke="${gradient('edge')}" stroke-width="1.5"/>
      <use href="#shape${i}" fill="${gradient('shine')}"/>
      <path d="M7 81l1.2 16Q9 108 20 108h104q11 0 11.8-11l1-15" stroke="white" stroke-opacity=".24" stroke-width="1.3" fill="none"/>
      <g transform="translate(50 48)" fill="currentColor" class="mark">${marks[project.mark] || marks.flower}</g>
    </svg>
  </span>`;
}

let active = 0;
const work = $('#work');
const desktop = $('#desktop');
const card = $('#card');
const folders = $('#folders');
const list = $('.project-list');
const previews = $('#previews');
const folderButtons = [];
const rows = [];
const pictures = [];

function renderProjects() {
  projects.forEach((project, index) => {
    const folder = document.createElement('button');
    folder.className = 'folder place';
    folder.setAttribute('aria-controls', 'card');
    folder.setAttribute('aria-expanded', 'false');
    folder.setAttribute('aria-haspopup', 'dialog');
    folder.innerHTML = folderGraphic(project, index) + '<span class="filename"></span>';
    folder.lastElementChild.textContent = project.title;
    folder.addEventListener('click', () => toggleCard(folder, project, index));
    folders.append(folder);
    folderButtons.push(folder);

    const row = document.createElement('button');
    row.className = 'project';
    row.innerHTML = `<span class="index">${counter(index + 1)}</span><strong></strong>
      <svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>`;
    row.querySelector('strong').textContent = project.title;
    row.addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse' && !work.inert) showProject(index);
    });
    row.addEventListener('focus', () => showProject(index));
    row.addEventListener('click', () => showProject(index));
    list.append(row);
    rows.push(row);

    const panel = document.createElement('div');
    panel.className = 'preview';
    if (project.paper) panel.style.backgroundColor = project.paper;
    const img = new Image(1600, 856);
    img.style.objectFit = project.fit || 'contain';
    img.alt = project.alt;
    img.draggable = false;
    img.decoding = 'async';
    img.addEventListener('error', () => { panel.textContent = project.title + ' · 预览图待补充'; });
    img.src = project.image;
    panel.append(img);
    previews.append(panel);
    pictures.push(panel);
  });
}

function showProject(index) {
  active = index;
  rows.forEach((row, i) => {
    row.setAttribute('aria-pressed', String(i === index));
    pictures[i].classList.toggle('selected', i === index);
  });
  const project = projects[index];
  $('#page-count').textContent = counter(index + 1) + ' / ' + counter(projects.length);
  $('.panel-foot span').textContent = project.draft ? '占位项目' : '徐颖作品集';
  $('#announce').textContent = project.title + '，' + project.alt;
}

const apps = [
  ['音乐','assets/music.svg'], ['消息','assets/chat.svg'], ['公开便签','assets/notes.svg'],
  ['终端','assets/terminal.svg'], ['联系','assets/mail.svg']
];
function renderDock() {
  for (const [label,icon] of apps) {
    const app = document.createElement('button');
    app.className = 'app place';
    app.setAttribute('aria-label', label + '，暂未开放');
    app.innerHTML = `<span class="app-icon"><img width="56" height="56" alt="" draggable="false" src="${icon}"></span>
                     <span class="tooltip" aria-hidden="true">${label} · 暂未开放</span>`;
    app.addEventListener('click', () => {
      closeCard();
      app.classList.remove('dismissed');
      const hold = !app.classList.contains('held');
      $$('.app.held').forEach(button => button.classList.remove('held'));
      app.classList.toggle('held', hold);
    });
    app.addEventListener('pointerenter', () => app.classList.remove('dismissed'));
    app.addEventListener('focus', () => app.classList.remove('dismissed'));
    app.addEventListener('blur', () => app.classList.remove('held'));
    $('#dock').append(app);
  }
}

let currentAnchor;
let cardIndex = -1;
function closeCard(returnFocus = false) {
  if (!currentAnchor) return;
  const oldAnchor = currentAnchor;
  currentAnchor.setAttribute('aria-expanded', 'false');
  card.hidden = true;
  currentAnchor = null;
  if (returnFocus) oldAnchor.focus({preventScroll:true});
}

function positionCard() {
  if (!currentAnchor) return;
  const screenBox = $('#screen').getBoundingClientRect();
  const rect = currentAnchor.getBoundingClientRect();
  const scaleX = screenBox.width / desktop.clientWidth;
  const scaleY = screenBox.height / desktop.clientHeight;
  const centerX = (rect.x + rect.width * .5 - screenBox.x) / scaleX;
  const top = (rect.y - screenBox.y) / scaleY;
  const h = card.offsetHeight, w = card.offsetWidth;
  let left = clamp(centerX - w / 2, 14, desktop.clientWidth - w - 14);
  let y = top - h - 17;
  if (y < 14) {
    const rightEdge = centerX + rect.width / scaleX / 2 + 14;
    left = rightEdge + w < desktop.clientWidth ? rightEdge : Math.max(12, centerX - rect.width / scaleX / 2 - 14 - w);
    y = clamp(top - h / 3, 10, desktop.clientHeight - h - 10);
  }
  card.style.left = Math.round(left) + 'px';
  card.style.top = Math.round(y) + 'px';
}

function toggleCard(anchor, project, index) {
  if (anchor === currentAnchor) { closeCard(true); return; }
  closeCard();
  currentAnchor = anchor;
  cardIndex = index;
  anchor.setAttribute('aria-expanded','true');
  $('#card-title').textContent = project.title;
  $('#status').textContent = project.draft ? '占位项目' : counter(index+1);
  $('#description').textContent = project.description;
  card.hidden = false;
  positionCard();
  if (!reduced.matches) card.animate([
    {opacity:0, transform:'translateY(6px) scale(.98)'},
    {opacity:1, transform:'none'}
  ], {duration:185, easing:'cubic-bezier(.15,.83,.3,1)'});
  if (anchor.matches(':focus-visible')) $('#dismiss').focus({preventScroll: true});
}
$('#dismiss').onclick = () => closeCard(true);
document.addEventListener('pointerdown', e => {
  if (!card.contains(e.target) && !currentAnchor?.contains(e.target)) closeCard();
});
document.addEventListener('focusin', e => {
  if (!card.contains(e.target) && e.target !== currentAnchor) closeCard();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    intro.finish();
    closeCard(true);
    $$('.app:is(:hover, :focus, .held)').forEach(el => {
      el.classList.remove('held');
      el.classList.add('dismissed');
    });
  }
  if (e.key === 'Tab' && !card.hidden) {
    if (e.shiftKey && document.activeElement === $('#dismiss')) {
      e.preventDefault(); closeCard(true);
    } else if (!e.shiftKey && document.activeElement === $('#peek')) {
      e.preventDefault(); closeCard();
      (folderButtons[cardIndex+1] || $('#view-work')).focus({preventScroll:true});
    }
  }
  if (e.target.closest('.project') && ['ArrowDown','ArrowUp'].includes(e.key)) {
    e.preventDefault();
    rows[(active + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length].focus({preventScroll:true});
  }
});

const dateFormat = new Intl.DateTimeFormat('zh-CN', {month:'long', day:'numeric', weekday:'short'});
const timeFormat = new Intl.DateTimeFormat('zh-CN', {hour:'2-digit', minute:'2-digit', hourCycle:'h23'});
function updateClock() {
  const now = new Date();
  $('#calendar').textContent = dateFormat.format(now).replace('周', '  周');
  $('#clock').textContent = timeFormat.format(now);
  setTimeout(updateClock, 60050 - (now.getSeconds() * 1000 + now.getMilliseconds()));
}
let noticeTimer;
$('#expand').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    const tip = $('#notice');
    tip.textContent = '此窗口不支持全屏，请在浏览器中打开。';
    tip.classList.add('visible');
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => tip.classList.remove('visible'), 2300);
  }
};
document.addEventListener('fullscreenchange', () => {
  const isFull = !!document.fullscreenElement;
  const btn = $('#expand');
  btn.title = isFull ? '退出全屏' : '进入全屏';
  btn.setAttribute('aria-label',btn.title);
  btn.querySelector('use').setAttribute('href', isFull ? '#restore' : '#fullscreen');
});

renderProjects();
renderDock();
updateClock();
showProject(0);
const intro = createIntro();
const camera = createCamera();
$$('a[href="#work"]').forEach(link => link.addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  if (link.id === 'peek') showProject(cardIndex);
  closeCard();
  intro.finish();
  camera.go(1);
}));
$('#return').onclick = e => { e.preventDefault(); camera.go(0); };
$('#skip').onclick = () => intro.finish();
$('#replay').onclick = () => {
  closeCard();
  camera.reset();
  intro.play(true);
};
reduced.addEventListener('change', () => {
  intro.finish();
  camera.resize();
});
if (location.hash === '#work') {
  intro.finish();
  camera.go(1,true);
} else {
  intro.play();
}
