'use strict';

(function () {
  const SECTIONS = [
    { id: 'shopping', label: 'Покупки', icon: 'bag', path: '/shopping' },
    { id: 'movies', label: 'Фильмы', icon: 'film', path: '/movies' },
    { id: 'tasks', label: 'Задачи', icon: 'check', path: '/tasks' },
    { id: 'notes', label: 'Заметки', icon: 'note', path: '/notes' },
    { id: 'plans', label: 'Планы', icon: 'flag', path: '/plans' },
    { id: 'calendar', label: 'Календарь', icon: 'cal', path: '/calendar' },
    { id: 'recipes', label: 'Рецепты', icon: 'pot', path: '/recipes' },
    { id: 'budget', label: 'Бюджет', icon: 'coin', path: '/budget' },
    { id: 'wishes', label: 'Предложения', icon: 'gift', path: '/wishes' },
    { id: 'mood', label: 'Настроение', icon: 'smile', path: '/mood' },
  ];

  const SECTION_BY_PATH = {};
  for (const section of SECTIONS) SECTION_BY_PATH[section.path] = section.id;

  const ICONS = {
    home: '<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1Z"/>',
    bag: '<path d="M6 8h12l-1 12H7L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    check: '<path d="m5 12 4.5 4.5L19 7"/>',
    film: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M8 5v14M16 5v14M3.5 12h17"/>',
    note: '<path d="M6 4h9l4 4v12H6Z"/><path d="M9 9h6M9 13h6M9 17h4"/>',
    flag: '<path d="M6 21V4M6 4h9l-1.5 3.5L15 11H6"/>',
    cal: '<rect x="3.5" y="5.5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3.5V7M16 3.5V7"/>',
    pot: '<path d="M5 9h14v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4Z"/><path d="M3 9h18M9 5.5c0-1 1-1.5 1.5-2M14 5.5c0-1 1-1.5 1.5-2"/>',
    coin: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.5 10.5h3.2a1.8 1.8 0 0 1 0 3.6H9.5"/>',
    more: '<circle cx="6" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18" cy="12" r="1.6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/>',
    star: '<path d="m12 4 2.4 5 5.6.8-4 3.9.9 5.5-4.9-2.7L7.1 19l.9-5.5-4-3.9L9.6 9Z"/>',
    heart: '<path d="M12 20s-7-4.4-7-9.3A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.7C19 15.6 12 20 12 20Z"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M15 5.5A1.5 1.5 0 0 0 13.5 4h-8A1.5 1.5 0 0 0 4 5.5v8A1.5 1.5 0 0 0 5.5 15"/>',
    out: '<path d="M15 5h4v14h-4M11 8l-4 4 4 4M7 12h9"/>',
    gift: '<rect x="4" y="9" width="16" height="11" rx="2.5"/><path d="M4 13h16M12 9v11M8.5 9a2.5 2.5 0 1 1 3.5-2.5A2.5 2.5 0 1 1 15.5 9"/>',
    person: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5.5 20c0-3.3 2.9-5.5 6.5-5.5s6.5 2.2 6.5 5.5"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
    smile: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.2a4.2 4.2 0 0 0 7 0"/><path d="M9 9.6h.01M15 9.6h.01"/>',
  };

  const icon = (name, extra = '') =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" ${extra}>${ICONS[name] || ''}</svg>`;

  const MONTHS = [
    'январь', 'февраль', 'март', 'апрель', 'май', 'июнь',
    'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь',
  ];
  const MONTHS_GEN = [
    'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
  ];
  const DOW = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];

  const state = {
    me: null,
    pair: null,
    sections: {},
    daily: {},
    loading: true,
    authTab: 'login',
    sheet: null,
    moviesFilter: 'want',
    calMonth: null,
    calDay: null,
    scroll: {},
    busy: false,
    dock: null,
    renderedPath: null,
  };

  const shell = () => document.getElementById('shell');

  function esc(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function isoDate(date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  function todayIso() {
    return isoDate(new Date());
  }

  function humanDate(iso) {
    if (!iso) return '';
    const [y, m, d] = iso.split('-').map(Number);
    const today = todayIso();
    const tomorrow = isoDate(new Date(Date.now() + 86400000));
    if (iso === today) return 'сегодня';
    if (iso === tomorrow) return 'завтра';
    const sameYear = y === new Date().getFullYear();
    return `${d} ${MONTHS_GEN[m - 1]}${sameYear ? '' : ` ${y}`}`;
  }

  function money(value) {
    const number = Number(value) || 0;
    return `${number.toLocaleString('ru-RU', { maximumFractionDigits: 2 })} ₽`;
  }

  function initials(name) {
    const text = String(name || '').trim();
    if (!text) return '?';
    return text.slice(0, 1).toUpperCase();
  }

  let toastTimer = null;
  function toast(message) {
    const node = document.getElementById('toast');
    if (!node) return;
    node.textContent = message;
    node.classList.add('toast--on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove('toast--on'), 2600);
  }

  // Запрос записи не повторяем автоматически. Ответ мог потеряться уже после сохранения.
  let mutations = 0;
  let revision = 0;
  async function api(method, path, body) {
    const read = method === 'GET';
    if (!read) {
      mutations++;
      revision++;
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), read ? 25000 : 90000);
    try {
      const options = { method, credentials: 'same-origin', cache: 'no-store', signal: controller.signal,
        headers: { 'X-Requested-With': 'pingme', Accept: 'application/json' } };
      if (body !== undefined) {
        options.headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(body);
      }
      let response, data;
      try {
        response = await fetch(path, options);
        data = await response.json();
        if (!data || typeof data !== 'object') throw new Error();
      } catch {
        throw new Error(read ? 'Ждём ответа сервера…' : 'Сервер не подтвердил запись. Проверьте данные после восстановления связи.');
      }
      if (!response.ok) {
        const error = new Error(data.error?.message || 'Сервер временно недоступен.');
        error.status = response.status;
        error.code = data.error?.code;
        throw error;
      }
      return data;
    } finally {
      clearTimeout(timeout);
      if (!read) {
        mutations--;
        revision++;
      }
    }
  }

  function notifyLocation() {
    try {
      window.parent.postMessage({ type: 'vibe:location', href: location.href }, '*');
    } catch {
      /* not embedded */
    }
  }

  function navigate(path, options = {}) {
    if (location.pathname === path) {
      render();
      return;
    }
    if (options.replace) history.replaceState({}, '', path);
    else history.pushState({}, '', path);
    render();
    notifyLocation();
  }

  function rememberScroll() {
    const screen = document.getElementById('screen');
    if (!screen) return;
    const key = location.pathname + (state.sheet ? '#' + state.sheet.type : '');
    state.scroll[key] = screen.scrollTop;
  }

  function restoreScroll() {
    const screen = document.getElementById('screen');
    if (!screen) return;
    const key = location.pathname + (state.sheet ? '#' + state.sheet.type : '');
    screen.scrollTop = state.scroll[key] || 0;
  }

  function render() {
    rememberScroll();
    const root = shell();
    if (!root) return;
    let html;
    if (state.loading) {
      html = `<main class="screen" id="screen"><div class="auth"><div class="brand"><div class="brand__title">PingMe</div></div><p class="hint">Загружаем ваше пространство…</p></div></main>`;
    } else if (!state.me) {
      html = authView();
    } else if (!state.pair) {
      html = pairView();
    } else {
      html = appView();
    }
    root.innerHTML = html;
    settleOverlay(root);
    state.renderedPath = location.pathname;
    const main = root.querySelector('#screen');
    if (main && root.querySelector('.auth')) main.classList.add('screen--plain');
    restoreScroll();
    syncDock();
    wirePhotoInsert();
  }

  function settleOverlay(root) {
    const sheet = root.querySelector('.sheet');
    const scrim = root.querySelector('.scrim');
    if (!sheet && !scrim) return;
    setTimeout(() => {
      if (sheet && sheet.isConnected) sheet.classList.add('sheet--ready');
      if (scrim && scrim.isConnected) scrim.classList.add('scrim--ready');
    }, 380);
  }

  function syncDock() {
    const rail = document.querySelector('[data-dock-rail]');
    if (!rail) return;
    if (rail.dataset.ready !== '1') {
      rail.dataset.ready = '1';
      wireDockRail(rail);
    }
    const set = rail.querySelector('[data-dock-set]');
    rail.dataset.setWidth = String(set ? Math.round(set.getBoundingClientRect().width) : 0);
    const active = rail.querySelector('.dock__btn--on');
    if (active) centerDockButton(rail, active);
    else applyDockOffset(rail, dockSetWidth(rail));
  }

  function dockSetWidth(rail) {
    return Number(rail.dataset.setWidth) || 0;
  }

  function dockOffset(rail) {
    return Number(rail.dataset.offset) || 0;
  }

  function applyDockOffset(rail, value) {
    const width = dockSetWidth(rail);
    let offset = value;
    if (width) {
      while (offset >= width * 2) offset -= width;
      while (offset < width) offset += width;
    }
    rail.dataset.offset = String(offset);
    const track = rail.querySelector('[data-dock-track]');
    if (track) track.style.transform = `translate3d(${-offset}px, 0, 0)`;
  }

  function centerDockButton(rail, button) {
    const railBox = rail.getBoundingClientRect();
    const box = button.getBoundingClientRect();
    const inTrack = box.left - railBox.left + dockOffset(rail);
    applyDockOffset(rail, inTrack - (rail.clientWidth - box.width) / 2);
  }

  function wireDockRail(rail) {
    let velocity = 0;
    let lastX = 0;
    let lastTime = 0;
    let frame = 0;
    const glide = () => {
      velocity *= 0.94;
      if (Math.abs(velocity) < 0.4) {
        frame = 0;
        return;
      }
      applyDockOffset(rail, dockOffset(rail) - velocity);
      frame = requestAnimationFrame(glide);
    };
    rail.addEventListener(
      'wheel',
      (event) => {
        const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
        if (!delta) return;
        event.preventDefault();
        applyDockOffset(rail, dockOffset(rail) + delta);
      },
      { passive: false },
    );
    let dragging = false;
    let startX = 0;
    let startOffset = 0;
    let moved = 0;
    rail.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      dragging = true;
      moved = 0;
      velocity = 0;
      startX = event.clientX;
      startOffset = dockOffset(rail);
      lastX = event.clientX;
      lastTime = event.timeStamp;
      rail.classList.add('dock__rail--grab');
      if (rail.setPointerCapture) {
        try {
          rail.setPointerCapture(event.pointerId);
        } catch {
          /* pointer may already be gone */
        }
      }
    });
    rail.addEventListener('pointermove', (event) => {
      if (!dragging) return;
      const dx = event.clientX - startX;
      moved = Math.max(moved, Math.abs(dx));
      applyDockOffset(rail, startOffset - dx);
      const dt = event.timeStamp - lastTime;
      if (dt > 0) velocity = ((event.clientX - lastX) / dt) * 16;
      lastX = event.clientX;
      lastTime = event.timeStamp;
      if (moved > 6) event.preventDefault();
    });
    const stopDrag = () => {
      if (!dragging) return;
      dragging = false;
      rail.classList.remove('dock__rail--grab');
      if (Math.abs(velocity) > 0.6) frame = requestAnimationFrame(glide);
    };
    rail.addEventListener('pointerup', stopDrag);
    rail.addEventListener('pointercancel', stopDrag);
    rail.addEventListener(
      'click',
      (event) => {
        if (moved > 8) {
          event.preventDefault();
          event.stopPropagation();
        }
        moved = 0;
      },
      true,
    );
  }

  function authView() {
    const tab = state.authTab;
    const register = tab === 'register';
    return `<main class="screen" id="screen">
      <div class="auth">
        <div class="brand">
          <div class="brand__mark">${icon('heart')}</div>
          <h1 class="brand__title">PingMe</h1>
          <p class="brand__lead">Тихое пространство для двоих: списки, планы, фильмы и один вопрос в день.</p>
        </div>
        <div class="tabs">
          <button class="tabs__btn ${register ? '' : 'tabs__btn--on'}" data-act="auth-tab" data-tab="login">Вход</button>
          <button class="tabs__btn ${register ? 'tabs__btn--on' : ''}" data-act="auth-tab" data-tab="register">Регистрация</button>
        </div>
        <form class="stack" data-form="auth" novalidate>
          ${
            register
              ? `<label class="field"><span class="field__label">Имя</span><input class="input" name="name" autocomplete="given-name" placeholder="Как вас зовут" required></label>`
              : ''
          }
          <label class="field"><span class="field__label">Почта</span><input class="input" type="email" name="email" inputmode="email" autocomplete="email" placeholder="you@example.com" required></label>
          <label class="field"><span class="field__label">Пароль</span><input class="input" type="password" name="password" autocomplete="${register ? 'new-password' : 'current-password'}" placeholder="Минимум 8 символов" required></label>
          <div class="error" id="form-error" role="alert"></div>
          <button class="btn" type="submit">${register ? 'Создать аккаунт' : 'Войти'}</button>
        </form>
        <p class="hint">${
          register
            ? 'После регистрации вы создадите пару и пригласите второго человека по одноразовому коду.'
            : 'Пароль хранится только в виде хэша. Данные пары сервер проверяет на каждом запросе.'
        }</p>
      </div>
    </main>`;
  }

  function pairView() {
    const pair = state.pair;
    const waiting = pair && pair.inviteCode;
    if (waiting) {
      return `<main class="screen" id="screen">
        <div class="auth">
          <div class="brand">
            <div class="eyebrow">Шаг 2 из 2</div>
            <h1 class="brand__title">Код для&nbsp;пары</h1>
            <p class="brand__lead">Передайте этот код второму человеку. Он вводит его на этом же сайте при регистрации — и вы увидите общие списки.</p>
          </div>
          <div class="code" id="invite-code">${esc(pair.inviteCode)}</div>
          <button class="btn btn--ghost" data-act="copy-code" data-code="${esc(pair.inviteCode)}">${icon('copy')} Скопировать код</button>
          <div class="card stack stack--tight">
            <div class="row row--between">
              <span class="small muted">В паре</span>
              <span class="chip">${esc(state.me.name)} · ждём партнёра</span>
            </div>
            <p class="hint">Код одноразовый и действует 7 дней. Как только второй человек присоединится, приложение откроется автоматически.</p>
          </div>
          <button class="linkbtn" data-act="refresh">Я уже пригласил(а) — обновить</button>
          <button class="linkbtn" data-act="logout">Выйти</button>
        </div>
      </main>`;
    }
    return `<main class="screen" id="screen">
      <div class="auth">
        <div class="brand">
          <div class="eyebrow">Шаг 1 из 2</div>
          <h1 class="brand__title">Ваша пара</h1>
          <p class="brand__lead">Создайте пару и получите код — или введите код, который прислал вам партнёр.</p>
        </div>
        <button class="btn" data-act="pair-create">Создать пару</button>
        <div class="row"><div class="divider" style="flex:1"></div><span class="small muted">или</span><div class="divider" style="flex:1"></div></div>
        <form class="stack" data-form="join" novalidate>
          <label class="field">
            <span class="field__label">Код приглашения</span>
            <input class="input" name="code" placeholder="AB12CD34" autocapitalize="characters" autocomplete="off" maxlength="12">
          </label>
          <div class="error" id="form-error" role="alert"></div>
          <button class="btn btn--ghost" type="submit">Присоединиться</button>
        </form>
        <button class="linkbtn" data-act="logout">Выйти из аккаунта</button>
      </div>
    </main>`;
  }

  function partner() {
    const members = state.pair ? state.pair.members : [];
    return members.find((member) => member.id !== state.me.id) || null;
  }

  function partnerName() {
    const other = partner();
    return other ? other.name : 'Партнёр';
  }

  const DOCK_META = {
    '/': { label: 'Главная', icon: 'home' },
    '/shopping': { label: 'Покупки', icon: 'bag' },
    '/movies': { label: 'Фильмы', icon: 'film' },
    '/tasks': { label: 'Задачи', icon: 'check' },
    '/notes': { label: 'Заметки', icon: 'note' },
    '/plans': { label: 'Планы', icon: 'flag' },
    '/calendar': { label: 'Календарь', icon: 'cal' },
    '/recipes': { label: 'Рецепты', icon: 'pot' },
    '/budget': { label: 'Бюджет', icon: 'coin' },
    '/wishes': { label: 'Предложения', icon: 'gift' },
    '/mood': { label: 'Настроение', icon: 'smile' },
  };

  const DEFAULT_DOCK = ['/', '/shopping', '/tasks', '/calendar', '/wishes'];

  function dockItems() {
    const list = Array.isArray(state.dock) && state.dock.length ? state.dock : DEFAULT_DOCK;
    return list.filter((entry) => DOCK_META[entry]).map((entry) => ({ path: entry, ...DOCK_META[entry] }));
  }

  function dock(path) {
    const items = dockItems();
    const buttons = items
      .map((item) => {
        return `<button class="dock__btn ${item.path === path ? 'dock__btn--on' : ''}" data-act="nav" data-path="${item.path}" aria-label="${item.label}" title="${item.label}"><span class="dock__ico">${icon(item.icon)}</span></button>`;
      })
      .join('');
    const invite = partner()
      ? ''
      : `<button class="dock__btn" data-act="nav" data-path="/settings" aria-label="Пригласить партнёра" title="Пригласить партнёра"><span class="dock__ico">${icon('person')}</span></button>`;
    const sequence = `${buttons}${invite}<span class="dock__sep"></span><button class="dock__gear" data-act="nav" data-path="/settings" aria-label="Настройки" title="Настройки">${icon('gear')}</button>`;
    const estimate = items.length * 60 + 140;
    const need = Math.min(8, Math.max(1, Math.ceil((window.innerWidth + 80) / estimate)));
    const block = sequence.repeat(need);
    return `<nav class="dock" data-dock>
      <div class="dock__rail" data-dock-rail tabindex="0" aria-label="Лента разделов">
        <div class="dock__track" data-dock-track>
          <div class="dock__set" data-dock-set>${block}</div>
          <div class="dock__set" data-dock-set aria-hidden="true">${block}</div>
          <div class="dock__set" data-dock-set aria-hidden="true">${block}</div>
        </div>
      </div>
    </nav>`;
  }

  function dockBadge(path) {
    const share = (list, doneFn) => {
      if (!Array.isArray(list) || !list.length) return null;
      const done = list.filter(doneFn).length;
      return { text: `${Math.round((done / list.length) * 100)}%`, tone: done === list.length ? 'good' : 'warn' };
    };
    if (path === '/shopping') return share(state.sections.shopping, (item) => item.done);
    if (path === '/tasks') return share(state.sections.tasks, (item) => item.done);
    if (path === '/plans') return share(state.sections.plans, (item) => item.done);
    if (path === '/movies') return share(state.sections.movies, (item) => item.status === 'watched');
    if (path === '/wishes') return share(state.sections.wishes, (item) => item.status === 'done');
    if (path === '/calendar') {
      const today = todayIso();
      const count = (state.sections.events || []).filter((item) => item.date === today).length;
      return count ? { text: String(count), tone: 'info' } : null;
    }
    return null;
  }

  function fab(path) {
    const map = {
      '/': 'any',
      '/shopping': 'shopping',
      '/tasks': 'tasks',
      '/plans': 'plans',
      '/notes': 'notes',
      '/movies': 'movies',
      '/recipes': 'recipes',
      '/budget': 'budget',
      '/wishes': 'wishes',
      '/calendar': 'events',
    };
    const section = map[path];
    if (!section) return '';
    const action = section === 'any' ? 'data-act="open-choose"' : `data-act="open-add" data-section="${section}"`;
    return `<button class="fab" ${action} aria-label="Добавить запись">${icon('plus')}</button>`;
  }

  function appView() {
    const path = location.pathname;
    const entering = state.renderedPath !== path;
    let body;
    if (path === '/') body = homeView();
    else if (path === '/settings') body = settingsView();
    else if (path === '/calendar') body = calendarView();
    else if (path === '/budget') body = budgetView();
    else if (path === '/recipes') body = recipesView();
    else if (path === '/wishes') body = wishesView();
    else if (path === '/mood') body = moodView();
    else if (path === '/dock') body = dockSettingsView();
    else if (path === '/movies') body = moviesView();
    else if (SECTION_BY_PATH[path]) body = listView(SECTION_BY_PATH[path]);
    else body = homeView();
    return `<main class="screen ${entering ? 'screen--in' : ''}" id="screen">${body}</main>${dock(path)}${fab(path)}${sheetView()}`;
  }

  function countFor(id) {
    const list = state.sections[id] || [];
    if (id === 'shopping' || id === 'tasks' || id === 'plans') {
      return list.filter((item) => !item.done).length;
    }
    if (id === 'movies') return list.filter((item) => item.status === 'want').length;
    if (id === 'calendar') return list.filter((item) => item.date === todayIso()).length;
    return list.length;
  }

  function metaFor(id) {
    const count = countFor(id);
    const nouns = {
      shopping: ['позиция', 'позиции', 'позиций'],
      tasks: ['дело', 'дела', 'дел'],
      plans: ['план', 'плана', 'планов'],
      movies: ['фильм', 'фильма', 'фильмов'],
      notes: ['заметка', 'заметки', 'заметок'],
      calendar: ['событие', 'события', 'событий'],
      recipes: ['рецепт', 'рецепта', 'рецептов'],
      budget: ['запись', 'записи', 'записей'],
    };
    const forms = nouns[id] || ['запись', 'записи', 'записей'];
    const n = Math.abs(count) % 100;
    const n1 = n % 10;
    let word = forms[2];
    if (n > 10 && n < 20) word = forms[2];
    else if (n1 > 1 && n1 < 5) word = forms[1];
    else if (n1 === 1) word = forms[0];
    return `${count} ${word}`;
  }

  function greeting() {
    const hour = new Date().getHours();
    if (hour < 5) return 'Доброй ночи';
    if (hour < 12) return 'Доброе утро';
    if (hour < 18) return 'Добрый день';
    return 'Добрый вечер';
  }

  function personPhoto(user) {
    if (user && user.avatar) {
      return `<img src="${esc(user.avatar)}" alt="${esc(user.name)}">`;
    }
    return esc(initials(user ? user.name : ''));
  }

  function coupleHeader() {
    const other = partner();
    return `<div class="couple">
      <div class="couple__people">
        <button class="person person--mine ${state.me.avatar ? '' : 'person--empty'}" data-act="change-avatar" aria-label="Вставить ваше фото" title="Вставить ваше фото">
          <span class="person__photo">${personPhoto(state.me)}</span>
          <span class="person__edit" aria-hidden="true">${icon('plus')}</span>
        </button>
        <span class="couple__heart">${icon('heart')}</span>
        ${
          other
            ? `<div class="person person--second">
                <span class="person__photo">${personPhoto(other)}</span>
              </div>`
            : `<button class="person person--second person--empty" data-act="open-more" aria-label="Пригласить партнёра">
                <span class="person__photo">${icon('plus')}</span>
              </button>`
        }
      </div>
    </div>`;
  }

  function homeView() {
    const date = todayIso();
    const day = state.daily[date] || { question: 'Вопрос дня', answers: [] };
    const mine = day.answers.find((answer) => answer.userId === state.me.id);
    const theirs = day.answers.find((answer) => answer.userId !== state.me.id);
    const events = (state.sections.events || []).filter((event) => event.date === date);
    const tasks = (state.sections.tasks || []).filter((task) => !task.done).slice(0, 3);
    const other = partner();
    const mineMood = moodEntry(state.me.id);
    const theirMood = other ? moodEntry(other.id) : null;

    return `
      ${coupleHeader()}

      ${
        state.pair.inviteCode
          ? `<div class="card stack stack--tight" style="margin-bottom:18px">
              <div class="row row--between">
                <span class="eyebrow">Пригласите партнёра</span>
                <span class="chip chip--warn">ждём</span>
              </div>
              <div class="code" style="font-size:21px;padding:10px">${esc(state.pair.inviteCode)}</div>
              <p class="hint" style="margin:0">Передайте код второму человеку: он регистрируется, вводит код — и разделы станут общими.</p>
              <button class="btn btn--ghost btn--small" style="width:100%" data-act="copy-code" data-code="${esc(state.pair.inviteCode)}">${icon('copy')} Скопировать код</button>
            </div>`
          : ''
      }

      <div class="section-title">Ваше состояние</div>
      <div class="status" style="margin:0 0 18px">
        <button type="button" class="status__card" data-act="nav" data-path="/mood">
          <span class="status__icon">${icon('smile')}</span>
          <span class="status__label">Настроение</span>
          <span class="status__value">${mineMood ? moodLabel(mineMood.mood) : 'Отметить'}</span>
        </button>
        <button type="button" class="status__card" data-act="nav" data-path="/mood">
          <span class="status__icon">${icon('heart')}</span>
          <span class="status__label">${other ? esc(other.name) : 'Партнёр'}</span>
          <span class="status__value">${theirMood ? moodLabel(theirMood.mood) : '—'}</span>
        </button>
      </div>

      <section class="qcard">
        <div class="qcard__eyebrow">Вопрос дня · ${esc(humanDate(date))}</div>
        <h2 class="qcard__question">${esc(day.question)}</h2>
        <div class="qcard__answers">
          ${
            mine
              ? `<div class="qanswer qanswer--mine"><span class="qanswer__who">Вы</span>${esc(mine.text)}</div>`
              : `<div class="qanswer qanswer--mine muted">Вы ещё не ответили</div>`
          }
          ${
            theirs
              ? `<div class="qanswer"><span class="qanswer__who">${esc(theirs.name)}</span>${esc(theirs.text)}</div>`
              : `<div class="qanswer"><span class="qanswer__who">${esc(partnerName())}</span>${other ? 'Пока думает' : 'Ждём партнёра'}</div>`
          }
        </div>
        <button class="btn qcard__cta" data-act="open-daily" data-date="${date}">${mine ? 'Изменить мой ответ' : 'Ответить'}</button>
        <div class="row row--between" style="margin-top:12px">
          <button class="linkbtn" style="color:rgba(253,246,238,.75)" data-act="open-question" data-date="${date}">Задать свой вопрос</button>
          <button class="linkbtn" style="color:rgba(253,246,238,.75)" data-act="nav" data-path="/history">История</button>
        </div>
      </section>

      <div class="section-title">Разделы</div>
      <div class="grid stagger">
        ${SECTIONS.map(
          (section) => `
          <button class="tile" data-act="nav" data-path="${section.path}">
            <span class="tile__icon">${icon(section.icon)}</span>
            <span class="tile__label">${section.label}</span>
            <span class="tile__meta">${esc(metaFor(section.id))}</span>
          </button>`,
        ).join('')}
      </div>

      ${
        events.length
          ? `<div class="section-title">Сегодня</div><div class="list">${events
              .map(
                (event) => `<div class="item"><div class="item__body">
                  <div class="item__title">${esc(event.title)}</div>
                  <div class="item__meta">${event.time ? esc(event.time) : 'без времени'}${event.place ? ` · ${esc(event.place)}` : ''}</div>
                </div></div>`,
              )
              .join('')}</div>`
          : ''
      }

      ${
        tasks.length
          ? `<div class="section-title">Открытые дела</div><div class="list">${tasks
              .map(
                (task) => `<div class="item">
                  <button class="check" data-act="toggle" data-section="tasks" data-id="${task.id}" aria-label="Отметить">${icon('check')}</button>
                  <div class="item__body"><div class="item__title">${esc(task.title)}</div>
                  ${task.due ? `<div class="item__meta">до ${esc(humanDate(task.due))}</div>` : ''}</div>
                </div>`,
              )
              .join('')}</div>`
          : ''
      }
    `;
  }

  function emptyState(title, text) {
    return `<div class="empty"><div class="empty__title">${esc(title)}</div>${esc(text)}</div>`;
  }

  function sectionTop(section, subtitle) {
    return `<div class="topbar">
      <button class="back" data-act="nav" data-path="/" aria-label="Назад">${icon('back')}</button>
      <div class="topbar__titles">
        <div class="eyebrow">${esc(subtitle)}</div>
        <h1 class="page-title">${esc(section.label)}</h1>
      </div>
    </div>`;
  }

  function authorChip(item) {
    if (!item.authorId || item.authorId === state.me.id) return '';
    const member = (state.pair.members || []).find((m) => m.id === item.authorId);
    if (!member) return '';
    return `<span class="chip">${esc(member.name)}</span>`;
  }

  function listView(id) {
    const section = SECTIONS.find((s) => s.id === id);
    const items = state.sections[id] || [];
    const open = items.filter((item) => !item.done);
    const done = items.filter((item) => item.done);

    const row = (item) => `
      <div class="item">
        <button class="check ${item.done ? 'check--on' : ''}" data-act="toggle" data-section="${id}" data-id="${item.id}" aria-label="Готово">${icon('check')}</button>
        <div class="item__body" data-act="open-item" data-section="${id}" data-id="${item.id}">
          <div class="item__title ${item.done ? 'item__title--done' : ''}">${esc(item.title)}${id === 'shopping' && item.qty > 1 ? ` · ${item.qty}` : ''}</div>
          ${item.note ? `<div class="item__note">${esc(item.note)}</div>` : ''}
          ${id === 'notes' && item.body ? `<div class="item__note">${esc(item.body.slice(0, 160))}${item.body.length > 160 ? '…' : ''}</div>` : ''}
          ${
            id === 'tasks' && item.due
              ? `<div class="item__meta">до ${esc(humanDate(item.due))}</div>`
              : ''
          }
          ${
            id === 'plans' && item.date
              ? `<div class="item__meta">${esc(humanDate(item.date))}</div>`
              : ''
          }
          ${authorChip(item) ? `<div class="item__meta">${authorChip(item)}</div>` : ''}
        </div>
        <div class="item__actions">
          <button class="icon-btn" data-act="delete" data-section="${id}" data-id="${item.id}" aria-label="Удалить">${icon('trash')}</button>
        </div>
      </div>`;

    return `
      ${sectionTop(section, `${items.length} в списке`)}
      ${
        items.length === 0
          ? emptyState(
              id === 'shopping' ? 'Список пуст' : id === 'notes' ? 'Пока нет заметок' : 'Здесь пока пусто',
              id === 'shopping'
                ? 'Добавьте первую покупку — партнёр увидит её сразу.'
                : 'Нажмите «+», чтобы добавить запись.',
            )
          : `<div class="list">${open.map(row).join('')}${done.length ? `<div class="section-title">Готово</div>${done.map(row).join('')}` : ''}</div>`
      }
    `;
  }

  function moviesView() {
    const section = SECTIONS.find((s) => s.id === 'movies');
    const items = state.sections.movies || [];
    const filter = state.moviesFilter;
    const shown = items.filter((item) => item.status === filter);
    const wantCount = items.filter((item) => item.status === 'want').length;
    const watchedCount = items.filter((item) => item.status === 'watched').length;

    const stars = (item) => {
      let html = '<div class="stars">';
      for (let i = 1; i <= 5; i += 1) {
        html += `<button class="star ${i <= item.rating ? 'star--on' : ''}" data-act="rate" data-id="${item.id}" data-rating="${i}" aria-label="${i} из 5">${icon('star')}</button>`;
      }
      return html + '</div>';
    };

    return `
      ${sectionTop(section, 'Что посмотрим вместе')}
      <div class="seg" style="margin-bottom:14px">
        <button class="seg__btn ${filter === 'want' ? 'seg__btn--on' : ''}" data-act="movies-filter" data-filter="want">Хотим посмотреть · ${wantCount}</button>
        <button class="seg__btn ${filter === 'watched' ? 'seg__btn--on' : ''}" data-act="movies-filter" data-filter="watched">Просмотрено · ${watchedCount}</button>
      </div>
      ${
        shown.length === 0
          ? emptyState('Список пуст', filter === 'want' ? 'Добавьте фильм, который хотите посмотреть вдвоём.' : 'Отметьте фильм как просмотренный — он появится здесь.')
          : `<div class="list">${shown
              .map(
                (item) => `<div class="item">
                  <div class="item__body">
                    <div class="item__title ${item.status === 'watched' ? 'item__title--done' : ''}">${esc(item.title)}</div>
                    ${stars(item)}
                    ${item.note ? `<div class="item__note">${esc(item.note)}</div>` : ''}
                    <div class="item__meta">${authorChip(item)}</div>
                    <button class="linkbtn" style="margin-top:8px" data-act="movie-status" data-id="${item.id}" data-status="${item.status === 'want' ? 'watched' : 'want'}">
                      ${item.status === 'want' ? 'Отметить просмотренным' : 'Вернуть в желания'}
                    </button>
                  </div>
                  <div class="item__actions">
                    <button class="icon-btn" data-act="delete" data-section="movies" data-id="${item.id}" aria-label="Удалить">${icon('trash')}</button>
                  </div>
                </div>`,
              )
              .join('')}</div>`
      }
    `;
  }

  function calendarView() {
    const now = new Date();
    const month = state.calMonth || { y: now.getFullYear(), m: now.getMonth() };
    const selected = state.calDay || todayIso();
    const firstWeekday = (new Date(month.y, month.m, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(month.y, month.m + 1, 0).getDate();
    const prevDays = new Date(month.y, month.m, 0).getDate();
    const events = (state.sections.events || []).filter((event) => event.date === selected);
    const byDate = {};
    for (const event of state.sections.events || []) byDate[event.date] = true;

    const cells = [];
    for (let i = firstWeekday - 1; i >= 0; i -= 1) {
      const day = prevDays - i;
      cells.push({ label: day, out: true, iso: '' });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      cells.push({ label: day, iso: `${month.y}-${pad(month.m + 1)}-${pad(day)}` });
    }
    while (cells.length % 7 !== 0) cells.push({ label: '', out: true, iso: '' });

    const grid = cells
      .map((cell) => {
        if (!cell.iso) return `<span class="cal__day cal__day--out">${cell.label || ''}</span>`;
        const classes = ['cal__day'];
        if (cell.iso === todayIso()) classes.push('cal__day--today');
        if (cell.iso === selected) classes.push('cal__day--sel');
        const dot = byDate[cell.iso] ? '<span class="cal__dot"></span>' : '';
        return `<button class="${classes.join(' ')}" data-act="cal-day" data-date="${cell.iso}">${cell.label}${dot}</button>`;
      })
      .join('');

    return `
      ${sectionTop({ label: 'Календарь' }, 'Планы на каждый день')}
      <div class="cal">
        <div class="cal__head">
          <button class="icon-btn" data-act="cal-prev" aria-label="Предыдущий месяц">${icon('back')}</button>
          <div class="cal__month">${MONTHS[month.m]} ${month.y}</div>
          <button class="icon-btn" data-act="cal-next" aria-label="Следующий месяц" style="transform:rotate(180deg)">${icon('back')}</button>
        </div>
        <div class="cal__grid">
          ${DOW.map((dow) => `<span class="cal__dow">${dow}</span>`).join('')}
          ${grid}
        </div>
      </div>
      <div class="section-title">${esc(humanDate(selected))}</div>
      ${
        events.length === 0
          ? emptyState('На этот день пусто', 'Нажмите «+», чтобы добавить событие.')
          : `<div class="list">${events
              .sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')))
              .map(
                (event) => `<div class="item">
                  <div class="item__body">
                    <div class="item__title">${esc(event.title)}</div>
                    <div class="item__meta">${event.time ? esc(event.time) : 'без времени'}${event.place ? ` · ${esc(event.place)}` : ''}${authorChip(event) ? ` · ${esc(authorChip(event).replace(/<[^>]+>/g, ''))}` : ''}</div>
                  </div>
                  <div class="item__actions">
                    <button class="icon-btn" data-act="delete" data-section="events" data-id="${event.id}" aria-label="Удалить">${icon('trash')}</button>
                  </div>
                </div>`,
              )
              .join('')}</div>`
      }
    `;
  }

  function budgetView() {
    const now = new Date();
    const monthPrefix = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
    const items = (state.sections.budget || []).slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    const monthItems = items.filter((item) => (item.date || '').startsWith(monthPrefix) || !item.date);
    const income = monthItems.filter((item) => item.kind === 'income').reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const expense = monthItems.filter((item) => item.kind === 'expense').reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const balance = income - expense;

    return `
      ${sectionTop({ label: 'Бюджет' }, MONTHS[now.getMonth()] + ' ' + now.getFullYear())}
      <div class="money">
        <div class="money__card">
          <div class="money__label">Доходы</div>
          <div class="money__value money__value--plus">${esc(money(income))}</div>
        </div>
        <div class="money__card">
          <div class="money__label">Расходы</div>
          <div class="money__value money__value--minus">${esc(money(expense))}</div>
        </div>
      </div>
      <div class="card row row--between" style="margin-bottom:14px">
        <span class="small muted">Остаток за месяц</span>
        <strong class="display" style="font-size:20px;color:${balance >= 0 ? 'var(--sage)' : 'var(--accent)'}">${esc(money(balance))}</strong>
      </div>
      ${
        items.length === 0
          ? emptyState('Записей нет', 'Добавьте доход или расход — итоги посчитаются сами.')
          : `<div class="list">${items
              .slice(0, 100)
              .map(
                (item) => `<div class="item">
                  <div class="item__body">
                    <div class="item__title">${esc(item.category || 'Прочее')}</div>
                    <div class="item__meta">${esc(humanDate(item.date || todayIso()))}${item.note ? ` · ${esc(item.note)}` : ''}${authorChip(item) ? ` · ${esc(authorChip(item).replace(/<[^>]+>/g, ''))}` : ''}</div>
                  </div>
                  <strong style="font-variant-numeric:tabular-nums;color:${item.kind === 'income' ? 'var(--sage)' : 'var(--accent)'}">
                    ${item.kind === 'income' ? '+' : '−'}${esc(money(item.amount))}
                  </strong>
                  <button class="icon-btn" data-act="delete" data-section="budget" data-id="${item.id}" aria-label="Удалить">${icon('trash')}</button>
                </div>`,
              )
              .join('')}</div>`
      }
    `;
  }

  function recipesView() {
    const items = state.sections.recipes || [];
    return `
      ${sectionTop({ label: 'Рецепты' }, 'Что приготовим вместе')}
      ${
        items.length === 0
          ? emptyState('Рецептов пока нет', 'Сохраните любимое блюдо: ингредиенты и шаги всегда под рукой.')
          : `<div class="list">${items
              .map(
                (item) => `<div class="card" style="padding:16px">
                  <div class="row row--between">
                    <div class="item__title" style="font-family:var(--font-display);font-size:19px">${esc(item.title)}</div>
                    <button class="icon-btn" data-act="delete" data-section="recipes" data-id="${item.id}" aria-label="Удалить">${icon('trash')}</button>
                  </div>
                  ${item.ingredients ? `<div class="item__note">${esc(item.ingredients.slice(0, 240))}${item.ingredients.length > 240 ? '…' : ''}</div>` : ''}
                  <button class="linkbtn" style="margin-top:10px" data-act="open-item" data-section="recipes" data-id="${item.id}">Открыть рецепт</button>
                </div>`,
              )
              .join('')}</div>`
      }
    `;
  }

  function wishCard(item) {
    const people = state.pair.members || [];
    const comments = Array.isArray(item.comments) ? item.comments : [];
    return `<div class="card wish">
      <div class="row row--between">
        <div class="item__title" style="font-family:var(--font-display);font-size:19px">${esc(item.title)}</div>
        <button class="icon-btn" data-act="delete" data-section="wishes" data-id="${item.id}" aria-label="Удалить">${icon('trash')}</button>
      </div>
      ${item.note ? `<div class="item__note">${esc(item.note)}</div>` : ''}
      <div class="item__meta" style="margin-top:8px">
        ${authorChip(item)}
        ${item.status === 'done' ? '<span class="chip">решено</span>' : '<span class="chip chip--warn">идея</span>'}
      </div>
      <div class="comments">
        ${
          comments.length
            ? comments
                .map((comment) => {
                  const who = people.find((member) => member.id === comment.userId);
                  return `<div class="comment"><span class="comment__who">${esc(who ? who.name : 'Партнёр')}</span>${esc(comment.text)}</div>`;
                })
                .join('')
            : '<div class="hint">Комментариев пока нет — напишите, что думаете.</div>'
        }
        <form class="comment-form" data-form="comment" data-id="${item.id}">
          <input class="input" name="text" placeholder="Комментарий…" maxlength="600" autocomplete="off" required>
          <button class="btn btn--small" type="submit">→</button>
        </form>
      </div>
      <button class="linkbtn" style="margin-top:12px" data-act="wish-status" data-id="${item.id}" data-status="${item.status === 'done' ? 'idea' : 'done'}">
        ${item.status === 'done' ? 'Вернуть в идеи' : 'Отметить решённым'}
      </button>
    </div>`;
  }

  function wishesView() {
    const items = state.sections.wishes || [];
    const ideas = items.filter((item) => item.status !== 'done').length;
    return `
      ${sectionTop({ label: 'Предложения' }, `${ideas} идей`)}
      ${
        items.length === 0
          ? emptyState('Пока нет предложений', 'Напишите, что вам хочется. Партнёр оставит комментарий — и решите вместе.')
          : `<div class="list">${items.map(wishCard).join('')}</div>`
      }
    `;
  }

  function historyView() {
    const entries = Object.values(state.daily || {})
      .filter((entry) => entry.answers && entry.answers.length)
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
    return `
      ${sectionTop({ label: 'История' }, 'Вопросы и ответы')}
      ${
        entries.length === 0
          ? emptyState('История пуста', 'Ответьте на вопрос дня — он появится здесь.')
          : `<div class="list">${entries
              .map(
                (entry) => `<div class="card" style="padding:16px">
                  <div class="eyebrow">${esc(humanDate(entry.date))}</div>
                  <div style="font-family:var(--font-display);font-size:18px;margin:6px 0 10px">${esc(entry.question)}</div>
                  <div class="stack stack--tight">
                    ${entry.answers
                      .map(
                        (answer) =>
                          `<div class="qanswer" style="background:var(--card-2);border:1px solid var(--line);color:var(--ink)"><span class="qanswer__who" style="color:var(--muted)">${esc(answer.name)}</span>${esc(answer.text)}</div>`,
                      )
                      .join('')}
                  </div>
                </div>`,
              )
              .join('')}</div>`
      }
    `;
  }

  function dockSettingsView() {
    const chosen = dockItems().map((item) => item.path);
    const rest = Object.keys(DOCK_META).filter((path) => !chosen.includes(path));
    const rows = [...chosen, ...rest]
      .map((path) => {
        const meta = DOCK_META[path];
        const active = chosen.includes(path);
        const index = chosen.indexOf(path);
        return `<div class="dockrow">
          <span class="dockrow__icon">${icon(meta.icon)}</span>
          <span class="dockrow__label">${meta.label}</span>
          ${
            active
              ? `<span class="dockrow__move">
                  <button class="icon-btn" data-act="dock-up" data-path="${path}" ${index === 0 ? 'disabled' : ''} aria-label="Выше">↑</button>
                  <button class="icon-btn" data-act="dock-down" data-path="${path}" ${index === chosen.length - 1 ? 'disabled' : ''} aria-label="Ниже">↓</button>
                </span>`
              : ''
          }
          <button class="switch ${active ? 'switch--on' : ''}" data-act="dock-toggle" data-path="${path}" aria-pressed="${active}" aria-label="${active ? 'Убрать из панели' : 'Добавить в панель'}">
            <span class="switch__dot"></span>
          </button>
        </div>`;
      })
      .join('');
    return `
      ${sectionTop({ label: 'Панель' }, `${chosen.length} из 5`)}
      <div class="list">${rows}</div>
      <p class="hint" style="margin-top:14px">Выберите до пяти пунктов — они появятся в правой панели в этом порядке.</p>
    `;
  }

  async function saveDock(next) {
    const list = next.slice(0, 5);
    try {
      const result = await api('PUT', '/api/settings/dock', { dock: list });
      state.dock = result.dock;
      render();
    } catch (error) {
      toast(error.message);
    }
  }

  function settingsView() {
    const other = partner();
    return `
      ${sectionTop({ label: 'Настройки' }, 'Аккаунт и пара')}
      <div class="card stack">
        <div class="row">
          <div class="avatar" aria-hidden="true">${esc(initials(state.me.name))}</div>
          <div class="item__body">
            <div class="item__title">${esc(state.me.name)}</div>
            <div class="item__meta">${esc(state.me.email)}</div>
          </div>
        </div>
        <div class="divider" style="margin:4px 0"></div>
        <div class="row row--between">
          <span class="small muted">Партнёр</span>
          <span class="chip">${other ? esc(other.name) : 'ещё не присоединился'}</span>
        </div>
        ${
          state.pair.inviteCode
            ? `<div class="row row--between"><span class="small muted">Код приглашения</span><span class="code" style="font-size:15px;padding:6px 10px;letter-spacing:.18em">${esc(state.pair.inviteCode)}</span></div>`
            : ''
        }
      </div>
      <div class="section-title">На iPhone</div>
      <p class="install-hint">Откройте сайт в Safari, нажмите «Поделиться» → «На экран Домой» — приложение появится как обычное, на весь экран.</p>
      <div class="stack" style="margin-top:22px">
        <button class="btn btn--ghost" data-act="refresh">Обновить данные</button>
        <button class="btn btn--danger" data-act="logout">${icon('out')} Выйти из аккаунта</button>
      </div>
      <p class="hint" style="margin-top:18px">PingMe хранит данные на сервере приложения. Доступ к вашей паре проверяется на каждом запросе — посторонние не увидят ни списки, ни ответы.</p>
    `;
  }

  const MOODS = [
    { id: 'joyful', label: 'Радостное' },
    { id: 'calm', label: 'Спокойное' },
    { id: 'sad', label: 'Грустное' },
    { id: 'tired', label: 'Усталое' },
    { id: 'anxious', label: 'Тревожное' },
    { id: 'angry', label: 'Злое' },
  ];

  const WELLBEING = [
    { id: 'good', label: 'Хорошее' },
    { id: 'ok', label: 'Так себе' },
    { id: 'bad', label: 'Плохо' },
  ];

  function moodEntry(userId) {
    const today = todayIso();
    return (state.sections.mood || []).find((row) => row.authorId === userId && row.date === today) || null;
  }

  function moodLabel(id) {
    const found = MOODS.find((item) => item.id === id);
    return found ? found.label : 'Не отмечено';
  }

  function wellbeingLabel(id) {
    const found = WELLBEING.find((item) => item.id === id);
    return found ? found.label : 'Не отмечено';
  }

  function moodView() {
    const mine = moodEntry(state.me.id);
    const other = partner();
    const theirs = other ? moodEntry(other.id) : null;
    const options = MOODS.map((mood) => {
      const on = Boolean(mine && mine.mood === mood.id);
      return `<button class="moodrow ${on ? 'moodrow--on' : ''}" data-act="set-mood" data-mood="${mood.id}">
        <span class="moodrow__label">${mood.label}</span>
        <span class="moodrow__mark">${on ? icon('check') : ''}</span>
      </button>`;
    }).join('');
    const wellbeing = WELLBEING.map(
      (item) =>
        `<button class="chip ${mine && mine.wellbeing === item.id ? 'chip--on' : ''}" data-act="set-wellbeing" data-value="${item.id}">${item.label}</button>`,
    ).join('');
    return `
      <div class="head">
        <button class="back" data-act="nav" data-path="/" aria-label="Назад">${icon('back')}</button>
        <div>
          <div class="eyebrow">Ваше состояние</div>
          <h1 class="head__title">Настроение</h1>
        </div>
      </div>
      <p class="hint">Отметьте, как вы себя чувствуете: партнёр увидит это на главной.</p>

      <div class="card stack">
        <div class="eyebrow">Какое у тебя настроение?</div>
        <div class="moodlist">${options}</div>
      </div>

      <div class="card stack">
        <div class="eyebrow">Самочувствие</div>
        <div class="chiprow">${wellbeing}</div>
      </div>

      ${
        other
          ? `<div class="card stack">
              <div class="eyebrow">${esc(other.name)}</div>
              <p class="hint" style="margin:0">${
                theirs ? `${moodLabel(theirs.mood)} · ${wellbeingLabel(theirs.wellbeing)}` : 'Ещё не отметил(а)'
              }</p>
            </div>`
          : ''
      }
    `;
  }

  function addFields(section) {
    const today = todayIso();
    const map = {
      shopping: [
        { name: 'title', label: 'Что купить', type: 'text', required: true, placeholder: 'Молоко' },
        { name: 'qty', label: 'Количество', type: 'number', value: 1, min: 1, max: 999 },
        { name: 'note', label: 'Заметка', type: 'textarea' },
      ],
      tasks: [
        { name: 'title', label: 'Дело', type: 'text', required: true, placeholder: 'Позвонить в сервис' },
        { name: 'due', label: 'Срок', type: 'date' },
        { name: 'note', label: 'Заметка', type: 'textarea' },
      ],
      plans: [
        { name: 'title', label: 'План', type: 'text', required: true, placeholder: 'Поехать за город' },
        { name: 'date', label: 'Дата', type: 'date' },
      ],
      notes: [
        { name: 'title', label: 'Заголовок', type: 'text', required: true },
        { name: 'body', label: 'Текст', type: 'textarea' },
      ],
      movies: [
        { name: 'title', label: 'Название', type: 'text', required: true, placeholder: 'Идеальные дни' },
        { name: 'note', label: 'Комментарий', type: 'textarea' },
      ],
      recipes: [
        { name: 'title', label: 'Название блюда', type: 'text', required: true },
        { name: 'ingredients', label: 'Ингредиенты', type: 'textarea' },
        { name: 'steps', label: 'Шаги', type: 'textarea' },
      ],
      budget: [
        { name: 'kind', label: 'Тип', type: 'select', options: [['expense', 'Расход'], ['income', 'Доход']] },
        { name: 'amount', label: 'Сумма, ₽', type: 'number', required: true, min: 0.01, step: '0.01' },
        { name: 'category', label: 'Категория', type: 'text', placeholder: 'Продукты' },
        { name: 'date', label: 'Дата', type: 'date', value: today },
      ],
      events: [
        { name: 'title', label: 'Событие', type: 'text', required: true },
        { name: 'date', label: 'Дата', type: 'date', required: true, value: state.calDay || today },
        { name: 'time', label: 'Время', type: 'time' },
        { name: 'place', label: 'Место', type: 'text' },
      ],
      wishes: [
        { name: 'title', label: 'Что хочется', type: 'text', required: true, placeholder: 'Наушники с шумоподавлением' },
        { name: 'note', label: 'Подробнее', type: 'textarea' },
      ],
    };
    return map[section] || map.notes;
  }

  function fieldHtml(field) {
    const id = `f-${field.name}`;
    if (field.type === 'textarea') {
      return `<label class="field" for="${id}"><span class="field__label">${esc(field.label)}</span>
        <textarea class="textarea" id="${id}" name="${field.name}" ${field.placeholder ? `placeholder="${esc(field.placeholder)}"` : ''}></textarea></label>`;
    }
    if (field.type === 'select') {
      return `<label class="field" for="${id}"><span class="field__label">${esc(field.label)}</span>
        <select class="select" id="${id}" name="${field.name}">${field.options
          .map(([value, label]) => `<option value="${esc(value)}">${esc(label)}</option>`)
          .join('')}</select></label>`;
    }
    const attrs = [
      `class="input"`,
      `id="${id}"`,
      `name="${field.name}"`,
      `type="${field.type}"`,
      field.required ? 'required' : '',
      field.placeholder ? `placeholder="${esc(field.placeholder)}"` : '',
      field.value !== undefined ? `value="${esc(field.value)}"` : '',
      field.min !== undefined ? `min="${field.min}"` : '',
      field.max !== undefined ? `max="${field.max}"` : '',
      field.step ? `step="${field.step}"` : '',
    ]
      .filter(Boolean)
      .join(' ');
    return `<label class="field" for="${id}"><span class="field__label">${esc(field.label)}</span>
      <input ${attrs}></label>`;
  }

  function sheetView() {
    if (!state.sheet) return '';
    const sheet = state.sheet;
    let title = '';
    let content = '';

    if (sheet.type === 'more') {
      title = 'Все разделы';
      const rows = SECTIONS.map(
        (section) => `<button class="item" style="width:100%;text-align:left" data-act="nav" data-path="${section.path}">
          <span class="tile__icon">${icon(section.icon)}</span>
          <span class="item__body"><span class="item__title">${section.label}</span><span class="item__meta">${esc(metaFor(section.id))}</span></span>
        </button>`,
      ).join('');
      content = `<div class="list">${rows}
        <button class="item" style="width:100%;text-align:left" data-act="nav" data-path="/history">
          <span class="tile__icon">${icon('heart')}</span>
          <span class="item__body"><span class="item__title">История вопросов</span><span class="item__meta">ответы за прошлые дни</span></span>
        </button>
        <button class="item" style="width:100%;text-align:left" data-act="nav" data-path="/dock">
          <span class="tile__icon">${icon('more')}</span>
          <span class="item__body"><span class="item__title">Настроить панель</span><span class="item__meta">пункты и порядок справа</span></span>
        </button>
        <button class="item" style="width:100%;text-align:left" data-act="nav" data-path="/settings">
          <span class="tile__icon">${icon('out')}</span>
          <span class="item__body"><span class="item__title">Настройки</span><span class="item__meta">аккаунт и пара</span></span>
        </button>
      </div>`;
    }

    if (sheet.type === 'choose') {
      title = 'Что добавить?';
      content = `<div class="list">${SECTIONS.map(
        (section) => `<button class="item" style="width:100%;text-align:left" data-act="open-add" data-section="${section.id}">
          <span class="tile__icon">${icon(section.icon)}</span>
          <span class="item__body"><span class="item__title">${section.label}</span><span class="item__meta">новая запись</span></span>
        </button>`,
      ).join('')}</div>`;
    }

    if (sheet.type === 'add') {
      const section = SECTIONS.find((s) => s.id === sheet.section);
      title = section ? section.label : 'Добавить';
      content = `<form class="sheet__form" data-form="add" data-section="${esc(sheet.section)}">
        ${addFields(sheet.section).map(fieldHtml).join('')}
        <div class="error" id="form-error" role="alert"></div>
        <button class="btn" type="submit">Добавить</button>
      </form>`;
    }

    if (sheet.type === 'daily' || sheet.type === 'question') {
      const day = state.daily[sheet.date] || { question: '', answers: [] };
      const mine = (day.answers || []).find((answer) => answer.userId === state.me.id);
      if (sheet.type === 'daily') {
        title = 'Ваш ответ';
        content = `<form class="sheet__form" data-form="daily" data-date="${esc(sheet.date)}">
          <p class="hint" style="margin:0">${esc(day.question)}</p>
          <textarea class="textarea" name="text" placeholder="Напишите пару слов…" maxlength="1000" required>${esc(mine ? mine.text : '')}</textarea>
          <div class="error" id="form-error" role="alert"></div>
          <button class="btn" type="submit">Сохранить ответ</button>
        </form>`;
      } else {
        title = 'Свой вопрос';
        content = `<form class="sheet__form" data-form="question" data-date="${esc(sheet.date)}">
          <p class="hint" style="margin:0">Вопрос увидят оба. Ответить сможете каждый со своего телефона.</p>
          <textarea class="textarea" name="question" maxlength="300" required>${esc(day.question || '')}</textarea>
          <div class="error" id="form-error" role="alert"></div>
          <button class="btn" type="submit">Поставить вопрос</button>
        </form>`;
      }
    }

    if (sheet.type === 'item') {
      const list = state.sections[sheet.section] || [];
      const item = list.find((entry) => entry.id === sheet.id);
      if (!item) {
        state.sheet = null;
        return '';
      }
      const who = (state.pair.members || []).find((member) => member.id === item.authorId);
      title = item.title;
      content = `<div class="stack">
        <div class="item__meta">${esc(humanDate(item.date || item.due || todayIso()))}${who ? ` · ${esc(who.name)}` : ''}</div>
        ${
          sheet.section === 'recipes'
            ? `
              ${item.ingredients ? `<div><div class="eyebrow">Ингредиенты</div><div class="item__note">${esc(item.ingredients)}</div></div>` : ''}
              ${item.steps ? `<div><div class="eyebrow">Шаги</div><div class="item__note">${esc(item.steps)}</div></div>` : ''}
            `
            : `<div class="item__note">${esc(item.body || item.note || '')}</div>`
        }
        <button class="btn btn--danger" data-act="delete" data-section="${esc(sheet.section)}" data-id="${esc(item.id)}" data-close="1">Удалить</button>
      </div>`;
    }

    return `<div class="scrim" data-act="close-sheet"></div>
      <section class="sheet" role="dialog" aria-modal="true">
        <div class="sheet__handle"></div>
        <div class="row row--between" style="margin-bottom:12px">
          <h2 class="sheet__title" style="margin:0">${esc(title)}</h2>
          <button class="icon-btn" data-act="close-sheet" aria-label="Закрыть">✕</button>
        </div>
        ${content}
      </section>`;
  }

  function formError(message) {
    const node = document.getElementById('form-error');
    if (node) node.textContent = message;
    else toast(message);
  }

  async function refreshMe() {
    const data = await api('GET', '/api/auth/me');
    state.me = data.user;
    state.dock = Array.isArray(data.user.dock) ? data.user.dock : null;
    state.pair = data.pair;
    if (state.pair) {
      await loadState();
      connectEvents();
    }
  }

  async function handleAuth(form) {
    const data = new FormData(form);
    const register = state.authTab === 'register';
    const payload = { email: String(data.get('email') || '').trim(), password: String(data.get('password') || '') };
    if (register) payload.name = String(data.get('name') || '').trim();
    const button = form.querySelector('button[type=submit]');
    if (button) button.disabled = true;
    try {
      await api('POST', register ? '/api/auth/register' : '/api/auth/login', payload);
      await refreshMe();
      state.loading = false;
      render();
      notifyLocation();
    } catch (error) {
      formError(error.message);
    } finally {
      if (button) button.disabled = false;
    }
  }

  async function handleJoin(form) {
    const data = new FormData(form);
    const button = form.querySelector('button[type=submit]');
    if (button) button.disabled = true;
    try {
      await api('POST', '/api/pair/join', { code: String(data.get('code') || '') });
      await refreshMe();
      state.sheet = null;
      render();
      notifyLocation();
    } catch (error) {
      formError(error.message);
    } finally {
      if (button) button.disabled = false;
    }
  }

  async function handleAdd(form) {
    const section = form.dataset.section;
    const data = new FormData(form);
    const payload = {};
    for (const field of addFields(section)) {
      const raw = data.get(field.name);
      if (raw === null) continue;
      const value = String(raw).trim();
      if (!value && !field.required) continue;
      payload[field.name] = value;
    }
    const button = form.querySelector('button[type=submit]');
    if (button) button.disabled = true;
    try {
      const result = await api('POST', `/api/state/${section}`, payload);
      const list = state.sections[section] || (state.sections[section] = []);
      list.unshift(result.item);
      state.sheet = null;
      render();
    } catch (error) {
      formError(error.message);
    } finally {
      if (button) button.disabled = false;
    }
  }

  async function handleDaily(form) {
    const date = form.dataset.date;
    const data = new FormData(form);
    const text = String(data.get('text') || '').trim();
    const button = form.querySelector('button[type=submit]');
    if (button) button.disabled = true;
    try {
      const result = await api('POST', '/api/daily/answer', { date, text });
      state.daily[date] = result.daily;
      state.sheet = null;
      render();
      toast('Ответ сохранён');
    } catch (error) {
      formError(error.message);
    } finally {
      if (button) button.disabled = false;
    }
  }

  async function handleQuestion(form) {
    const date = form.dataset.date;
    const data = new FormData(form);
    const question = String(data.get('question') || '').trim();
    const button = form.querySelector('button[type=submit]');
    if (button) button.disabled = true;
    try {
      const result = await api('POST', '/api/daily', { date, question });
      state.daily[date] = result.daily;
      state.sheet = null;
      render();
    } catch (error) {
      formError(error.message);
    } finally {
      if (button) button.disabled = false;
    }
  }

  async function handleComment(form) {
    const id = form.dataset.id;
    const data = new FormData(form);
    const text = String(data.get('text') || '').trim();
    if (!text) return;
    const button = form.querySelector('button');
    if (button) button.disabled = true;
    try {
      const result = await api('POST', `/api/state/wishes/${id}/comments`, { text });
      const item = (state.sections.wishes || []).find((row) => row.id === id);
      if (item) {
        item.comments = Array.isArray(item.comments) ? item.comments : [];
        item.comments.push(result.comment);
      }
      render();
    } catch (error) {
      toast(error.message);
      if (button) button.disabled = false;
    }
  }

  async function toggleItem(section, id) {
    const list = state.sections[section] || [];
    const item = list.find((row) => row.id === id);
    if (!item) return;
    const next = !item.done;
    item.done = next;
    render();
    try {
      await api('PATCH', `/api/state/${section}/${id}`, { done: next });
    } catch (error) {
      item.done = !next;
      render();
      toast(error.message);
    }
  }

  async function removeItem(section, id, closeAfter) {
    const list = state.sections[section] || [];
    const index = list.findIndex((row) => row.id === id);
    if (index < 0) return;
    const backup = list[index];
    list.splice(index, 1);
    if (closeAfter) state.sheet = null;
    render();
    try {
      await api('DELETE', `/api/state/${section}/${id}`);
    } catch (error) {
      list.splice(index, 0, backup);
      render();
      toast(error.message);
    }
  }

  async function patchItem(section, id, patch) {
    const list = state.sections[section] || [];
    const item = list.find((row) => row.id === id);
    if (!item) return;
    const before = { ...item };
    Object.assign(item, patch);
    render();
    try {
      await api('PATCH', `/api/state/${section}/${id}`, patch);
    } catch (error) {
      Object.assign(item, before);
      render();
      toast(error.message);
    }
  }

  async function setMood(patch) {
    const mine = moodEntry(state.me.id);
    if (mine) {
      await patchItem('mood', mine.id, patch);
      return;
    }
    if (!patch.mood) {
      toast('Сначала выберите настроение');
      return;
    }
    try {
      const created = await api('POST', '/api/state/mood', {
        date: todayIso(),
        mood: patch.mood,
        wellbeing: patch.wellbeing || 'ok',
      });
      const list = state.sections.mood || (state.sections.mood = []);
      list.unshift(created.item);
      render();
    } catch (error) {
      toast(error.message);
    }
  }

  function shiftMonth(delta) {
    const now = new Date();
    const base = state.calMonth || { y: now.getFullYear(), m: now.getMonth() };
    const moved = new Date(base.y, base.m + delta, 1);
    state.calMonth = { y: moved.getFullYear(), m: moved.getMonth() };
    render();
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        toast('Код скопирован');
        return;
      }
      throw new Error('no clipboard');
    } catch {
      toast(`Код: ${text}`);
    }
  }

  async function createPair() {
    try {
      const result = await api('POST', '/api/pair', {});
      state.pair = result.pair;
      state.sections = {};
      state.daily = {};
      connectEvents();
      refreshSoon();
      render();
    } catch (error) {
      toast(error.message);
    }
  }

  async function logout() {
    try {
      await api('POST', '/api/auth/logout', {});
    } catch (error) {
      toast('Выход не подтверждён. Проверьте соединение и попробуйте ещё раз.');
      return;
    }
    clearSession();
  }

  function clearSession() {
    disconnectEvents();
    state.me = null;
    state.pair = null;
    state.sections = {};
    state.daily = {};
    state.sheet = null;
    state.authTab = 'login';
    navigate('/', { replace: true });
  }

  async function manualRefresh() {
    try {
      if (await loadState()) {
        render();
        toast('Данные обновлены');
      }
    } catch (error) {
      toast(error.message);
    }
  }

  async function uploadAvatarFile(file) {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
      toast('Подойдёт фото в формате PNG, JPEG или WebP');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      toast('Фото больше 4 МБ — выберите поменьше');
      return;
    }
    let dataUrl = null;
    try {
      dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Не удалось прочитать файл'));
        reader.readAsDataURL(file);
      });
    } catch (error) {
      toast(error.message);
      return;
    }
    try {
      const data = await api('POST', '/api/profile/avatar', { dataUrl });
      if (state.me) state.me.avatar = data.user.avatar;
      render();
      toast('Фото обновлено');
    } catch (error) {
      toast(error.message || 'Не удалось загрузить фото');
    }
  }

  function pickAvatar() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/png,image/jpeg,image/webp';
    input.addEventListener('change', () => {
      const file = input.files && input.files[0];
      if (file) uploadAvatarFile(file);
    });
    input.click();
  }

  function wirePhotoInsert() {
    const slot = document.querySelector('[data-act="change-avatar"]');
    if (slot && slot.dataset.drop !== '1') {
      slot.dataset.drop = '1';
      slot.addEventListener('dragover', (event) => {
        event.preventDefault();
        slot.classList.add('person--drop');
      });
      slot.addEventListener('dragleave', () => slot.classList.remove('person--drop'));
      slot.addEventListener('drop', (event) => {
        event.preventDefault();
        slot.classList.remove('person--drop');
        const file = event.dataTransfer && event.dataTransfer.files ? event.dataTransfer.files[0] : null;
        if (file) uploadAvatarFile(file);
      });
    }
    if (document.body.dataset.paste === '1') return;
    document.body.dataset.paste = '1';
    document.addEventListener('paste', (event) => {
      if (!document.querySelector('[data-act="change-avatar"]')) return;
      const items = event.clipboardData ? Array.from(event.clipboardData.items || []) : [];
      const image = items.find((entry) => entry.type.indexOf('image/') === 0);
      if (!image) return;
      event.preventDefault();
      uploadAvatarFile(image.getAsFile());
    });
  }

  async function handleAction(act, data) {
    switch (act) {
      case 'nav':
        state.sheet = null;
        navigate(data.path);
        break;
      case 'hard-reload':
        await hardReload();
        break;
      case 'auth-tab':
        state.authTab = data.tab === 'register' ? 'register' : 'login';
        render();
        break;
      case 'logout':
        await logout();
        break;
      case 'pair-create':
        await createPair();
        break;
      case 'copy-code':
        await copyText(data.code || '');
        break;
      case 'change-avatar':
        pickAvatar();
        break;
      case 'refresh':
        await manualRefresh();
        break;
      case 'open-more':
        state.sheet = { type: 'more' };
        render();
        break;
      case 'open-choose':
        state.sheet = { type: 'choose' };
        render();
        break;
      case 'close-sheet':
        state.sheet = null;
        render();
        break;
      case 'open-add':
        state.sheet = { type: 'add', section: data.section };
        render();
        break;
      case 'open-daily':
        state.sheet = { type: 'daily', date: data.date };
        render();
        break;
      case 'open-question':
        state.sheet = { type: 'question', date: data.date };
        render();
        break;
      case 'open-item':
        state.sheet = { type: 'item', section: data.section, id: data.id };
        render();
        break;
      case 'toggle':
        await toggleItem(data.section, data.id);
        break;
      case 'delete':
        await removeItem(data.section, data.id, data.close === '1');
        break;
      case 'rate':
        await patchItem('movies', data.id, { rating: Number(data.rating) || 0 });
        break;
      case 'movie-status':
        await patchItem('movies', data.id, { status: data.status });
        break;
      case 'wish-status':
        await patchItem('wishes', data.id, { status: data.status });
        break;
      case 'set-mood':
        await setMood({ mood: data.mood });
        break;
      case 'set-wellbeing':
        await setMood({ wellbeing: data.value });
        break;
      case 'dock-toggle': {
        const list = dockItems().map((item) => item.path);
        const has = list.includes(data.path);
        if (!has && list.length >= 5) {
          toast('В панели уже пять пунктов — сначала уберите один');
          break;
        }
        const next = has ? list.filter((item) => item !== data.path) : [...list, data.path];
        await saveDock(next);
        break;
      }
      case 'dock-up':
      case 'dock-down': {
        const list = dockItems().map((item) => item.path);
        const from = list.indexOf(data.path);
        const to = data.act === 'dock-up' ? from - 1 : from + 1;
        if (from < 0 || to < 0 || to >= list.length) break;
        const next = list.slice();
        [next[from], next[to]] = [next[to], next[from]];
        await saveDock(next);
        break;
      }
      case 'movies-filter':
        state.moviesFilter = data.filter === 'watched' ? 'watched' : 'want';
        render();
        break;
      case 'cal-prev':
        shiftMonth(-1);
        break;
      case 'cal-next':
        shiftMonth(1);
        break;
      case 'cal-day':
        state.calDay = data.date;
        render();
        break;
      default:
        break;
    }
  }

  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-act]');
    if (!target) return;
    event.preventDefault();
    handleAction(target.dataset.act, target.dataset).catch((error) => toast(error.message));
  });

  document.addEventListener('submit', (event) => {
    const form = event.target.closest('form[data-form]');
    if (!form) return;
    event.preventDefault();
    const kind = form.dataset.form;
    const runner =
      kind === 'auth'
        ? handleAuth
        : kind === 'join'
          ? handleJoin
          : kind === 'add'
            ? handleAdd
            : kind === 'daily'
              ? handleDaily
              : kind === 'question'
                ? handleQuestion
                : kind === 'comment'
                  ? handleComment
                  : null;
    if (runner) runner(form).catch((error) => formError(error.message));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && state.sheet) {
      state.sheet = null;
      render();
    }
  });

  window.addEventListener('popstate', () => {
    state.sheet = null;
    render();
    notifyLocation();
  });

  function screenKey() {
    return location.pathname;
  }

  async function loadState() {
    const startRevision = revision;
    const pairId = state.pair?.id;
    const data = await api('GET', '/api/state');
    if (revision !== startRevision || mutations || pairId !== state.pair?.id) {
      refreshSoon();
      return false;
    }
    if (!data.sections || !data.pair || data.pair.id !== pairId) throw new Error('Не удалось получить данные пары');
    state.sections = data.sections || {};
    state.daily = data.daily || {};
    state.pair = data.pair;
    return true;
  }

  let refreshing = false;
  let refreshTimer = null;
  let pollTimer = null;
  let stream = null;

  function refreshSoon() {
    if (refreshTimer) return;
    refreshTimer = setTimeout(async () => {
      refreshTimer = null;
      if (document.hidden || !state.me || !state.pair) return;
      if (mutations || refreshing) return refreshSoon();
      refreshing = true;
      const user = state.me;
      try {
        if (!await loadState()) return;
      } catch (error) {
        if (state.me === user && error.status === 401 && error.code === 'UNAUTHORIZED') {
          clearSession();
          toast('Срок входа истёк. Войдите снова.');
        }
        return;
      } finally {
        refreshing = false;
      }
      const active = document.activeElement;
      const typing = active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT');
      if (state.sheet || typing) return;
      render();
    }, 200);
  }

  function connectEvents() {
    if (document.hidden || stream || !state.pair) return;
    if ('EventSource' in window) {
      try {
        stream = new EventSource('/api/events');
        stream.addEventListener('ready', refreshSoon);
        stream.addEventListener('change', refreshSoon);
        stream.addEventListener('error', () => {
          /* the browser reconnects by itself; polling below is the safety net */
        });
      } catch {
        stream = null;
      }
    }
    if (!pollTimer) {
      pollTimer = setInterval(() => {
        if (document.hidden) return;
        if (!stream || stream.readyState !== 1) refreshSoon();
      }, 5000);
    }
  }

  function disconnectEvents() {
    clearTimeout(refreshTimer);
    refreshTimer = null;
    if (stream) {
      stream.close();
      stream = null;
    }
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  // После сворачивания iOS может прервать соединение, пока Safari считает его открытым.
  function resume() {
    if (!state.me || !state.pair || state.loading) return;
    disconnectEvents();
    if (!document.hidden) {
      connectEvents();
      refreshSoon();
    }
  }
  window.addEventListener('online', resume);
  window.addEventListener('pageshow', (event) => { if (event.persisted) resume(); });
  window.addEventListener('pagehide', disconnectEvents);
  document.addEventListener('visibilitychange', resume);

  async function boot() {
    const until = Date.now() + 100000;
    let delay = 1000;
    for (;;) {
      try {
        const data = await api('GET', '/api/auth/me');
        if (!data.user?.id) throw new Error('Сервер запускается…');
        state.me = data.user;
        state.dock = Array.isArray(data.user.dock) ? data.user.dock : null;
        state.pair = data.pair;
        if (state.pair) await loadState();
        break;
      } catch (error) {
        if (error.status === 401 && error.code === 'UNAUTHORIZED') {
          state.me = null;
          state.pair = null;
          break;
        }
        if (Date.now() >= until || (error.status && error.status < 500 && ![408, 429].includes(error.status))) {
          fail('Не удалось подключиться. Проверьте интернет и повторите попытку.');
          return;
        }
        const hint = document.querySelector('#screen .hint');
        if (hint) hint.textContent = 'Сервер просыпается. Подключаемся автоматически…';
        await new Promise((resolve) => setTimeout(resolve, delay));
        delay = Math.min(delay * 2, 8000);
      }
    }
    state.loading = false;
    if (state.pair) {
      const now = new Date();
      state.calMonth = { y: now.getFullYear(), m: now.getMonth() };
      state.calDay = todayIso();
    }
    try {
      render();
      notifyLocation();
      if (state.pair) connectEvents();
    } catch (error) {
      fail('Не удалось отрисовать экран. Обновите приложение.');
    }
  }

  function fail(message) {
    state.loading = false;
    const root = shell();
    if (!root) return;
    root.innerHTML = `<main class="screen screen--plain" id="screen">
      <div class="auth">
        <div class="brand">
          <div class="brand__mark">${icon('heart')}</div>
          <div class="brand__title">PingMe</div>
        </div>
        <p class="hint">${esc(message)}</p>
        <button class="btn" data-act="hard-reload">Обновить приложение</button>
      </div>
    </main>`;
  }

  async function hardReload() {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((reg) => reg.unregister()));
      }
      if (window.caches && caches.keys) {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      }
    } catch {
      /* reload anyway */
    }
    location.reload();
  }

  async function clearShellCache() {
    let hadController = false;
    try {
      if ('serviceWorker' in navigator) {
        hadController = Boolean(navigator.serviceWorker.controller);
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((reg) => reg.unregister()));
      }
      if (window.caches && caches.keys) {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      }
    } catch {
      /* кэш не критичен */
    }
    return hadController;
  }

  function syncAppHeight() {
    const view = window.visualViewport;
    const height = Math.round((view && view.height) || window.innerHeight || 0);
    if (!height) return;
    document.documentElement.style.setProperty('--app-vh', `${height}px`);
  }

  syncAppHeight();
  window.addEventListener('resize', syncAppHeight);
  window.addEventListener('orientationchange', syncAppHeight);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncAppHeight);
    window.visualViewport.addEventListener('scroll', syncAppHeight);
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      clearShellCache().then((hadController) => {
        if (!hadController) return;
        if (sessionStorage.getItem('pingme-sw-reset') === '1') return;
        sessionStorage.setItem('pingme-sw-reset', '1');
        location.reload();
      });
    });
  }

  boot().catch(() => fail('Не удалось запустить приложение. Обновите страницу.'));
})();
