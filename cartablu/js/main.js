/* viewport */
const viewport = document.querySelector('meta[name="viewport"]');
const switchViewport = () => {
  const value = window.outerWidth > 0 && window.outerWidth < 360 ? 'width=360' : 'width=device-width, initial-scale=1';
  if (viewport.getAttribute('content') !== value) viewport.setAttribute('content', value);
};
window.addEventListener('resize', switchViewport);
switchViewport();

const body = document.querySelector('.js_body');
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
body.classList.add('is-ready');

/* hamburger */
const hamburger = document.querySelector('.js_hamburger');
const navigation = document.querySelector('.js_navigation');
if (hamburger && navigation) {
  const setMenu = (open) => {
    hamburger.classList.toggle('is-active', open);
    navigation.classList.toggle('is-active', open);
    body.classList.toggle('is-active', open);
    hamburger.setAttribute('aria-expanded', String(open));
    hamburger.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
  };
  hamburger.addEventListener('click', () => setMenu(!hamburger.classList.contains('is-active')));
  document.querySelectorAll('.js_navigation-link').forEach((link) => {
    link.addEventListener('click', () => setMenu(false));
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && hamburger.classList.contains('is-active')) {
      setMenu(false);
      hamburger.focus();
    }
  });
  window.matchMedia('(min-width: 1080px)').addEventListener('change', () => setMenu(false));
}

/* fade */
const fadeObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-active');
    fadeObserver.unobserve(entry.target);
  });
});
document.querySelectorAll('.js_fade').forEach((target) => fadeObserver.observe(target));

/* turn */
const FRAMES = 36;
const turns = new Map();
document.querySelectorAll('.js_turn').forEach((turn) => {
  const stage = turn.querySelector('.js_turn-stage');
  const sheet = turn.querySelector('.js_turn-sheet');
  const range = turn.querySelector('.js_turn-range');
  let timer = 0;

  const show = (value) => {
    const frame = ((Math.round(value) % FRAMES) + FRAMES) % FRAMES;
    sheet.style.setProperty('--col', frame % 6);
    sheet.style.setProperty('--row', Math.floor(frame / 6));
    range.value = frame;
  };
  const stop = () => cancelAnimationFrame(timer);
  const spin = (frames, time) => {
    stop();
    if (calm) return;
    const start = performance.now();
    const step = (now) => {
      const rate = Math.min((now - start) / time, 1);
      show(frames * (1 - (1 - rate) ** 3) - frames);
      if (rate < 1) timer = requestAnimationFrame(step);
    };
    timer = requestAnimationFrame(step);
  };
  const ready = () => {
    turn.classList.add('is-loaded');
    if (turn.dataset.waiting) {
      delete turn.dataset.waiting;
      spin(FRAMES, 2600);
    }
  };
  const loaded = () => sheet.complete && sheet.naturalWidth > 0;
  if (loaded()) ready();
  sheet.addEventListener('load', ready);

  range.addEventListener('input', () => {
    stop();
    show(Number(range.value));
  });

  let startX = 0;
  let startFrame = 0;
  stage.addEventListener('pointerdown', (event) => {
    stop();
    startX = event.clientX;
    startFrame = Number(range.value);
    stage.setPointerCapture(event.pointerId);
    stage.classList.add('is-active');
  });
  stage.addEventListener('pointermove', (event) => {
    if (!stage.classList.contains('is-active')) return;
    show(startFrame + ((event.clientX - startX) / stage.clientWidth) * FRAMES);
  });
  ['pointerup', 'pointercancel'].forEach((type) => {
    stage.addEventListener(type, () => stage.classList.remove('is-active'));
  });

  turns.set(turn, (first) => {
    if (loaded()) spin(first ? FRAMES : 12, first ? 2600 : 900);
    else turn.dataset.waiting = 'true';
  });
});

const turnObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    turnObserver.unobserve(entry.target);
    turns.get(entry.target)(true);
  });
}, { threshold: 0.5 });
turns.forEach((play, turn) => turnObserver.observe(turn));

/* tabs */
document.querySelectorAll('.js_tabs').forEach((group) => {
  const tabs = [...group.querySelectorAll('.js_tab')];
  const panels = [...group.querySelectorAll('.js_tab-panel')];
  const select = (index) => {
    tabs.forEach((tab, i) => {
      tab.classList.toggle('is-active', i === index);
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
    });
    panels.forEach((panel, i) => panel.classList.toggle('is-active', i === index));
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(index));
    tab.addEventListener('keydown', (event) => {
      const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      if (!move) return;
      event.preventDefault();
      const next = (index + move + tabs.length) % tabs.length;
      select(next);
      tabs[next].focus();
    });
  });
});

/* form */
const form = document.querySelector('.js_form');
const done = document.querySelector('.js_done');
if (form && done) {
  const toValue = (date) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
  const now = new Date();
  const min = toValue(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
  const max = toValue(new Date(now.getFullYear(), now.getMonth() + 2, now.getDate()));
  const toDate = (value) => {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day);
  };
  form.elements.date.min = min;
  form.elements.date.max = max;

  const rules = {
    date: (value) => {
      if (!value) return '日にちを選んでください．';
      if (value < min) return '明日からの日にちを選んでください．当日の席は電話でお願いします．';
      if (value > max) return '2か月先までの日にちを選んでください．';
      if (toDate(value).getDay() === 1) return '月曜は休みです．ほかの日を選んでください．';
      return '';
    },
    time: (value) => (value ? '' : '時間を選んでください．'),
    people: (value) => (value ? '' : '人数を選んでください．'),
    name: (value) => (value.trim() ? '' : '名前を入力してください．'),
    tel: (value) => {
      if (!value.trim()) return '電話番号を入力してください．';
      const digits = value.normalize('NFKC').replace(/[-ー−\s()]/g, '');
      return /^0\d{9,10}$/.test(digits) ? '' : '電話番号を，0から始まる10桁か11桁で入力してください．';
    },
    email: (value) => {
      if (!value.trim()) return 'メールアドレスを入力してください．';
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? '' : 'メールアドレスの形を確かめてください．@ のあとに . が必要です．';
    },
    agree: (value, input) => (input.checked ? '' : 'プライバシーポリシーを読んで，同意にチェックを入れてください．'),
  };
  const check = (name) => {
    const input = form.elements[name];
    const message = rules[name](input.value, input);
    document.getElementById(`${name}-error`).textContent = message;
    input.classList.toggle('is-error', message !== '');
    input.setAttribute('aria-invalid', String(message !== ''));
    return message === '';
  };

  Object.keys(rules).forEach((name) => {
    form.elements[name].addEventListener('change', () => check(name));
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const wrong = Object.keys(rules).filter((name) => !check(name));
    if (wrong.length) {
      form.elements[wrong[0]].focus();
      return;
    }
    const date = toDate(form.elements.date.value);
    const week = '日月火水木金土'[date.getDay()];
    document.querySelector('.js_done-txt').textContent = `${date.getMonth() + 1}月${date.getDate()}日（${week}）${form.elements.time.value}，${form.elements.people.value}，${form.elements.name.value.trim()} 様`;
    form.classList.add('is-hidden');
    done.classList.add('is-active');
    done.focus();
  });

  document.querySelector('.js_done-back').addEventListener('click', () => {
    done.classList.remove('is-active');
    form.classList.remove('is-hidden');
    form.elements.date.focus();
  });
}
