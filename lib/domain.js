'use strict';

const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const INVITE_LENGTH = 8;

const EMAIL_RE = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const QUESTION_POOL = [
  'Что тебе сегодня понравилось во мне?',
  'О чём ты мечтаешь в этом году?',
  'Куда поедем в следующий отпуск?',
  'Что тебя сегодня порадовало?',
  'Какая песня напоминает тебе о нас?',
  'Что бы ты хотел(а) сделать вместе в выходные?',
  'За что ты сегодня мне благодарен(на)?',
  'Какой момент за неделю был самым тёплым?',
  'Что бы ты изменил(а) в нашем доме?',
  'Какое блюдо приготовить на ужин?',
  'Что тебе сейчас нужнее всего: объятия, тишина или разговор?',
  'О чём ты думал(а) перед сном вчера?',
  'Какое наше общее воспоминание ты любишь больше всего?',
  'Что бы ты хотел(а) попробовать вместе впервые?',
  'Какой подарок сделал(а) бы мне без повода?',
  'Что тебя беспокоит и о чём стоит поговорить?',
  'Каким ты видишь нас через пять лет?',
  'Что сегодня было самым смешным?',
  'Какая мелочь сделала твой день лучше?',
  'Что нам стоит начать делать каждую неделю?',
  'За что ты гордишься собой сегодня?',
  'Какое место в городе ты хочешь показать мне?',
  'Что бы ты хотел(а) услышать от меня чаще?',
  'Какая наша привычка тебе особенно нравится?',
  'Что нужно сделать, чтобы эта неделя была легче?',
  'Кого из друзей давно не видели и стоит позвать?',
];

const SECTIONS = {
  shopping: {
    fields: {
      title: { type: 'text', max: 120, required: true },
      qty: { type: 'int', min: 1, max: 999, default: 1 },
      done: { type: 'bool', default: false },
      note: { type: 'text', max: 300, default: '' },
    },
  },
  movies: {
    fields: {
      title: { type: 'text', max: 120, required: true },
      status: { type: 'enum', values: ['want', 'watched'], default: 'want' },
      rating: { type: 'int', min: 0, max: 5, default: 0 },
      note: { type: 'text', max: 300, default: '' },
    },
  },
  tasks: {
    fields: {
      title: { type: 'text', max: 200, required: true },
      done: { type: 'bool', default: false },
      due: { type: 'date', default: null },
      note: { type: 'text', max: 300, default: '' },
    },
  },
  notes: {
    fields: {
      title: { type: 'text', max: 120, required: true },
      body: { type: 'text', max: 2000, default: '' },
    },
  },
  plans: {
    fields: {
      title: { type: 'text', max: 200, required: true },
      date: { type: 'date', default: null },
      done: { type: 'bool', default: false },
    },
  },
  events: {
    fields: {
      title: { type: 'text', max: 120, required: true },
      date: { type: 'date', required: true },
      time: { type: 'time', default: null },
      place: { type: 'text', max: 120, default: '' },
    },
  },
  recipes: {
    fields: {
      title: { type: 'text', max: 120, required: true },
      ingredients: { type: 'text', max: 2000, default: '' },
      steps: { type: 'text', max: 4000, default: '' },
    },
  },
  budget: {
    fields: {
      kind: { type: 'enum', values: ['expense', 'income'], required: true },
      amount: { type: 'number', min: 0.01, max: 1000000000, required: true },
      category: { type: 'text', max: 40, default: 'Прочее' },
      date: { type: 'date', default: null },
      note: { type: 'text', max: 300, default: '' },
    },
  },
  wishes: {
    fields: {
      title: { type: 'text', max: 120, required: true },
      note: { type: 'text', max: 500, default: '' },
      status: { type: 'enum', values: ['idea', 'done'], default: 'idea' },
    },
  },
  mood: {
    fields: {
      date: { type: 'date', required: true },
      mood: { type: 'enum', values: ['joyful', 'calm', 'sad', 'tired', 'anxious', 'angry'], required: true },
      wellbeing: { type: 'enum', values: ['good', 'ok', 'bad'], default: 'ok' },
      note: { type: 'text', max: 300, default: '' },
    },
  },
};

const SECTION_NAMES = Object.keys(SECTIONS);

function normalizeEmail(value) {
  return String(value ?? '').trim().toLowerCase();
}

function normalizeInviteCode(value) {
  return String(value ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

function isValidDate(value) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const date = new Date(Date.UTC(y, m - 1, d));
  return (
    date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d
  );
}

function createInviteCode(randomBytes) {
  let code = '';
  for (let i = 0; i < INVITE_LENGTH; i += 1) {
    const index = Math.floor(Math.random() * INVITE_ALPHABET.length);
    code += INVITE_ALPHABET[index];
  }
  return code;
}

function validateRegistration(input) {
  const errors = [];
  const email = normalizeEmail(input && input.email);
  const password = typeof (input && input.password) === 'string' ? input.password : '';
  const name = String((input && input.name) ?? '').trim();

  if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
    errors.push({ field: 'email', message: 'Укажите корректный адрес почты' });
  }
  if (password.length < 8) {
    errors.push({ field: 'password', message: 'Пароль должен быть не короче 8 символов' });
  }
  if (password.length > 200) {
    errors.push({ field: 'password', message: 'Пароль слишком длинный' });
  }
  if (!name || name.length > 40) {
    errors.push({ field: 'name', message: 'Укажите имя (до 40 символов)' });
  }
  if (errors.length) return { ok: false, errors };
  return { ok: true, value: { email, password, name } };
}

function checkField(rule, raw) {
  switch (rule.type) {
    case 'text': {
      if (typeof raw !== 'string') return { ok: false, message: 'Ожидается текст' };
      const trimmed = raw.trim();
      if (rule.required && !trimmed) return { ok: false, message: 'Заполните поле' };
      if (trimmed.length > rule.max) {
        return { ok: false, message: `Не длиннее ${rule.max} символов` };
      }
      return { ok: true, value: trimmed };
    }
    case 'int': {
      const num = Number(raw);
      if (!Number.isInteger(num) || num < rule.min || num > rule.max) {
        return { ok: false, message: `Число от ${rule.min} до ${rule.max}` };
      }
      return { ok: true, value: num };
    }
    case 'number': {
      const num = Number(raw);
      if (!Number.isFinite(num) || num < rule.min || num > rule.max) {
        return { ok: false, message: 'Некорректная сумма' };
      }
      return { ok: true, value: Math.round(num * 100) / 100 };
    }
    case 'bool': {
      if (typeof raw === 'boolean') return { ok: true, value: raw };
      if (raw === 'true' || raw === 1 || raw === '1') return { ok: true, value: true };
      if (raw === 'false' || raw === 0 || raw === '0') return { ok: true, value: false };
      return { ok: false, message: 'Ожидается да/нет' };
    }
    case 'enum': {
      if (!rule.values.includes(raw)) return { ok: false, message: 'Недопустимое значение' };
      return { ok: true, value: raw };
    }
    case 'date': {
      if (raw === null || raw === undefined || raw === '') {
        if (rule.required) return { ok: false, message: 'Укажите дату' };
        return { ok: true, value: null };
      }
      if (!isValidDate(raw)) return { ok: false, message: 'Дата в формате ГГГГ-ММ-ДД' };
      return { ok: true, value: raw };
    }
    case 'time': {
      if (raw === null || raw === undefined || raw === '') return { ok: true, value: null };
      if (!TIME_RE.test(raw)) return { ok: false, message: 'Время в формате ЧЧ:ММ' };
      return { ok: true, value: raw };
    }
    default:
      return { ok: false, message: 'Неподдерживаемое поле' };
  }
}

function sanitizeItem(section, input, options = {}) {
  const schema = SECTIONS[section];
  if (!schema) {
    return { ok: false, errors: [{ field: 'section', message: 'Неизвестный раздел' }] };
  }
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: [{ field: 'body', message: 'Ожидается объект' }] };
  }
  const partial = Boolean(options.partial);
  const value = {};
  const errors = [];

  for (const [name, rule] of Object.entries(schema.fields)) {
    const present = Object.prototype.hasOwnProperty.call(input, name);
    if (!present) {
      if (partial) continue;
      if (rule.required) {
        errors.push({ field: name, message: 'Заполните поле' });
        continue;
      }
      value[name] = rule.default === undefined ? null : rule.default;
      continue;
    }
    const checked = checkField(rule, input[name]);
    if (!checked.ok) {
      errors.push({ field: name, message: checked.message });
      continue;
    }
    value[name] = checked.value;
  }

  if (!partial && Object.keys(value).length === 0 && errors.length === 0) {
    errors.push({ field: 'body', message: 'Пустой объект' });
  }
  if (errors.length) return { ok: false, errors };
  return { ok: true, value };
}

function questionForDate(date) {
  let hash = 0;
  const text = String(date ?? '');
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) % 1000003;
  }
  return QUESTION_POOL[hash % QUESTION_POOL.length];
}

const DOCK_ITEMS = ['/', '/shopping', '/movies', '/tasks', '/notes', '/plans', '/calendar', '/recipes', '/budget', '/wishes', '/mood'];
const DEFAULT_DOCK = ['/', '/shopping', '/tasks', '/calendar', '/wishes'];

function normalizeDock(value) {
  if (!Array.isArray(value)) return DEFAULT_DOCK.slice();
  const seen = new Set();
  const out = [];
  for (const raw of value) {
    const item = typeof raw === 'string' ? raw.trim() : '';
    if (!DOCK_ITEMS.includes(item) || seen.has(item)) continue;
    seen.add(item);
    out.push(item);
    if (out.length === 5) break;
  }
  return out.length ? out : DEFAULT_DOCK.slice();
}

module.exports = {
  SECTIONS,
  SECTION_NAMES,
  QUESTION_POOL,
  DOCK_ITEMS,
  DEFAULT_DOCK,
  normalizeEmail,
  normalizeInviteCode,
  createInviteCode,
  validateRegistration,
  sanitizeItem,
  isValidDate,
  questionForDate,
  normalizeDock,
};
