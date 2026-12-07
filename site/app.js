/* Заруриёт — reader, search, bookmarks and quizzes. Plain JS, no build step. */
(() => {
  'use strict';

  const BOOK = window.BOOK || [];
  const QURAN = window.QURAN || {};
  const TR = { ru: window.TR_RU || {}, en: window.TR_EN || {} };
  const QUIZ = window.QUIZ || [];
  const $ = (s, el = document) => el.querySelector(s);
  const main = $('#main');

  /* ---------- storage (never required for rendering) ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem('zr.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('zr.' + k, JSON.stringify(v)); } catch { /* private mode */ } }
  };

  /* ---------- UI strings ---------- */
  const UI = {
    tg: {
      skip: 'Ба матн гузаштан', brand: 'Заруриёт', navRead: 'Китоб', navQuiz: 'Тестҳо', navSaved: 'Захираҳо',
      searchLabel: 'Ҷустуҷӯ дар китоб', close: 'Пӯшидан',
      heroTitle: 'Заруриёти динӣ-мазҳабии исмоилиён',
      heroLede: 'Дуоҳо, оятҳои Қуръон, муноҷотҳо ва қоидаҳои маросим — дар як ҷо, бо тарҷума ва тестҳо барои санҷиши дониш.',
      startReading: 'Хонданро оғоз кунед', continueReading: 'Давом додан', takeQuiz: 'Худро санҷед',
      chapters: 'Бобҳо', sectionsCount: n => `${n} мавзӯъ`, read: 'хонда шуд', saved: 'захира', quizzes: 'тест супорида шуд',
      chapter: 'Боб', contents: 'Мундариҷа', save: 'Захира кардан', savedBtn: 'Захира шуд', markRead: 'Хондам', markedRead: 'Хонда шуд',
      prev: 'Пештар', next: 'Баъдӣ', translit: 'Талаффуз', translation: 'Тарҷума',
      withTranslit: 'Бо талаффуз', arOnly: 'Арабӣ ва тарҷума',
      quranNote: 'Матни арабӣ — аз нусхаи Усмонӣ. Тарҷумаи тоҷикӣ ва шарҳҳо дар қавс — аз китоб.',
      pendingTr: '', ayah: 'оят',
      quizTitle: 'Санҷиши дониш', quizLede: 'Ҳар боб тести худро дорад. Натиҷаи беҳтарин дар ҳамин браузер нигоҳ дошта мешавад.',
      finalTitle: 'Имтиҳони умумӣ', finalLede: n => `${n} саволи тасодуфӣ аз тамоми китоб`, start: 'Оғоз', retry: 'Аз нав', best: 'Беҳтарин',
      questions: n => `${n} савол`, notTaken: 'ҳанӯз насупоридаед', question: (i, n) => `Савол ${i} аз ${n}`,
      nextQ: 'Саволи баъдӣ', finish: 'Натиҷаро дидан', readMore: 'Дар китоб хондан',
      right: 'Дуруст!', wrongAns: 'Ҷавоби дуруст:', yourScore: 'Натиҷаи шумо',
      v3: 'Аъло! Маводро хуб азхуд кардаед.', v2: 'Хуб. Боз каме такрор кунед.', v1: 'Ин бобро аз нав хонед ва боз кӯшиш кунед.',
      mistakes: 'Хатоҳо', toQuizzes: 'Ба рӯйхати тестҳо', reviewMistakes: 'Танҳо хатоҳоро такрор кардан',
      savedTitle: 'Захираҳо', savedLede: 'Дуоҳо ва мавзӯъҳое, ки шумо захира кардед.',
      savedEmpty: 'Ҳоло чизе захира нашудааст. Дар саҳифаи ҳар дуо тугмаи «Захира кардан»-ро пахш кунед.',
      searchHint: 'Ҳадди ақал 2 ҳарф нависед. Ҷустуҷӯ дар ҳамаи забонҳо кор мекунад.', noResults: 'Чизе ёфт нашуд. Калимаи дигарро санҷед.',
      toastSaved: 'Ба захираҳо илова шуд', toastUnsaved: 'Аз захираҳо хориҷ шуд',
      footer1: 'Дар асоси китоби «Заруриёти динӣ-мазҳабии исмоилиён» (мураттиб Қиматшоҳи Қадамшоҳ, Душанбе, 2017).',
      footer2: 'Сайт бе интернет ҳам кор мекунад — онро ба экрани асосии телефон илова кунед.',
      notFound: 'Ин саҳифа ёфт нашуд.', home: 'Ба саҳифаи асосӣ', menu: 'Мундариҷа'
    },
    ru: {
      skip: 'Перейти к тексту', brand: 'Заруриёт', navRead: 'Книга', navQuiz: 'Тесты', navSaved: 'Избранное',
      searchLabel: 'Поиск по книге', close: 'Закрыть',
      heroTitle: 'Религиозные основы исмаилитов',
      heroLede: 'Дуа, аяты Корана, мунаджаты и правила обрядов — в одном месте, с переводом и тестами для проверки знаний.',
      startReading: 'Начать читать', continueReading: 'Продолжить', takeQuiz: 'Проверить себя',
      chapters: 'Главы', sectionsCount: n => `${n} ${plural(n, 'тема', 'темы', 'тем')}`, read: 'прочитано', saved: 'в избранном', quizzes: 'тестов пройдено',
      chapter: 'Глава', contents: 'Содержание', save: 'В избранное', savedBtn: 'В избранном', markRead: 'Прочитал', markedRead: 'Прочитано',
      prev: 'Назад', next: 'Далее', translit: 'Произношение', translation: 'Перевод',
      withTranslit: 'С произношением', arOnly: 'Арабский и перевод',
      quranNote: 'Арабский текст — по османскому списку. Русский перевод смыслов — Э. Кулиев. Таджикский перевод с толкованиями из книги — в таджикской версии.',
      pendingTr: 'Перевод этого раздела готовится — пока показан таджикский оригинал.', ayah: 'аят',
      quizTitle: 'Проверка знаний', quizLede: 'Для каждой главы — свой тест. Лучший результат сохраняется в этом браузере.',
      finalTitle: 'Итоговый экзамен', finalLede: n => `${n} случайных вопросов по всей книге`, start: 'Начать', retry: 'Ещё раз', best: 'Лучший',
      questions: n => `${n} ${plural(n, 'вопрос', 'вопроса', 'вопросов')}`, notTaken: 'ещё не пройден', question: (i, n) => `Вопрос ${i} из ${n}`,
      nextQ: 'Следующий вопрос', finish: 'Посмотреть результат', readMore: 'Читать в книге',
      right: 'Верно!', wrongAns: 'Правильный ответ:', yourScore: 'Ваш результат',
      v3: 'Отлично! Материал усвоен.', v2: 'Хорошо. Стоит немного повторить.', v1: 'Перечитайте главу и попробуйте снова.',
      mistakes: 'Ошибки', toQuizzes: 'К списку тестов', reviewMistakes: 'Повторить только ошибки',
      savedTitle: 'Избранное', savedLede: 'Дуа и разделы, которые вы сохранили.',
      savedEmpty: 'Пока ничего не сохранено. Откройте любую дуа и нажмите «В избранное».',
      searchHint: 'Введите хотя бы 2 буквы. Поиск идёт по всем языкам.', noResults: 'Ничего не найдено. Попробуйте другое слово.',
      toastSaved: 'Добавлено в избранное', toastUnsaved: 'Убрано из избранного',
      footer1: 'По книге «Заруриёти динӣ-мазҳабии исмоилиён» (составитель Киматшох Кадамшох, Душанбе, 2017).',
      footer2: 'Сайт работает и без интернета — добавьте его на главный экран телефона.',
      notFound: 'Такой страницы нет.', home: 'На главную', menu: 'Содержание'
    },
    en: {
      skip: 'Skip to text', brand: 'Zaruriyot', navRead: 'Book', navQuiz: 'Quizzes', navSaved: 'Saved',
      searchLabel: 'Search the book', close: 'Close',
      heroTitle: 'Essentials of Ismaili Faith and Practice',
      heroLede: 'Duas, Quranic verses, munajats and the rules of rites — in one place, translated, with quizzes to check what you have learned.',
      startReading: 'Start reading', continueReading: 'Continue', takeQuiz: 'Test yourself',
      chapters: 'Chapters', sectionsCount: n => `${n} ${n === 1 ? 'topic' : 'topics'}`, read: 'read', saved: 'saved', quizzes: 'quizzes passed',
      chapter: 'Chapter', contents: 'Contents', save: 'Save', savedBtn: 'Saved', markRead: 'Mark as read', markedRead: 'Read',
      prev: 'Previous', next: 'Next', translit: 'Pronunciation', translation: 'Translation',
      withTranslit: 'With pronunciation', arOnly: 'Arabic and translation',
      quranNote: 'Arabic text follows the Uthmani script. English translation of meanings: Saheeh International. The Tajik translation with the book’s commentary is in the Tajik version.',
      pendingTr: 'The translation of this section is in progress — the Tajik original is shown for now.', ayah: 'verse',
      quizTitle: 'Check your knowledge', quizLede: 'Each chapter has its own quiz. Your best score is kept in this browser.',
      finalTitle: 'Final exam', finalLede: n => `${n} random questions from the whole book`, start: 'Start', retry: 'Try again', best: 'Best',
      questions: n => `${n} questions`, notTaken: 'not taken yet', question: (i, n) => `Question ${i} of ${n}`,
      nextQ: 'Next question', finish: 'See result', readMore: 'Read in the book',
      right: 'Correct!', wrongAns: 'Correct answer:', yourScore: 'Your score',
      v3: 'Excellent! You know this material well.', v2: 'Good. A little more review will help.', v1: 'Re-read the chapter and try again.',
      mistakes: 'Mistakes', toQuizzes: 'Back to quizzes', reviewMistakes: 'Review only my mistakes',
      savedTitle: 'Saved', savedLede: 'Duas and sections you have saved.',
      savedEmpty: 'Nothing saved yet. Open any dua and press “Save”.',
      searchHint: 'Type at least 2 letters. Search covers all languages.', noResults: 'Nothing found. Try another word.',
      toastSaved: 'Added to saved', toastUnsaved: 'Removed from saved',
      footer1: 'Based on the book “Zaruriyoti dini-mazhabii Ismoiliyon” (compiled by Qimatshohi Qadamshoh, Dushanbe, 2017).',
      footer2: 'The site works offline — add it to your phone’s home screen.',
      notFound: 'This page does not exist.', home: 'Home', menu: 'Contents'
    }
  };
  function plural(n, one, few, many) {
    const a = n % 10, b = n % 100;
    if (a === 1 && b !== 11) return one;
    if (a >= 2 && a <= 4 && (b < 10 || b >= 20)) return few;
    return many;
  }

  let lang = store.get('lang', null) || (/^ru/i.test(navigator.language) ? 'ru' : /^en/i.test(navigator.language) ? 'en' : 'tg');
  const t = (k, ...a) => { const v = (UI[lang] || UI.tg)[k] ?? UI.tg[k]; return typeof v === 'function' ? v(...a) : v; };

  /* ---------- text helpers ---------- */
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LAT = { 'а':'a','б':'b','в':'v','г':'g','ғ':'gh','д':'d','е':'e','ё':'yo','ж':'zh','з':'z','и':'i','ӣ':'i','й':'y','к':'k','қ':'q','л':'l','м':'m','н':'n','о':'o','п':'p','р':'r','с':'s','т':'t','у':'u','ӯ':'u','ф':'f','х':'kh','ҳ':'h','ц':'ts','ч':'ch','ҷ':'j','ш':'sh','щ':'shch','ъ':'ʼ','ы':'y','ь':'','э':'e','ю':'yu','я':'ya' };
  function toLatin(s) {
    return s.replace(/[А-Яа-яЁёӢӣӮӯҲҳҚқҶҷҒғ]/g, ch => {
      const lo = ch.toLowerCase(); const r = LAT[lo] ?? ch;
      return ch === lo ? r : r.charAt(0).toUpperCase() + r.slice(1);
    });
  }
  const translitText = s => lang === 'en' ? toLatin(s) : s;
  function fold(s) {
    return String(s).toLowerCase()
      .replace(/[ӣй]/g, 'и').replace(/ӯ/g, 'у').replace(/ҳ/g, 'х').replace(/қ/g, 'к').replace(/ҷ/g, 'ч').replace(/ғ/g, 'г').replace(/ё/g, 'е');
  }

  /* ---------- index ---------- */
  const SECTIONS = [];
  BOOK.forEach((ch, ci) => ch.sections.forEach(s => { s.ch = ch; s.ci = ci; SECTIONS.push(s); }));
  const byId = Object.fromEntries(SECTIONS.map(s => [s.id, s]));

  const tr = key => lang === 'tg' ? null : (TR[lang][key] ?? null);
  function cap(s) { if (!s) return ''; if (s === s.toUpperCase()) s = s.toLowerCase(); return s.charAt(0).toUpperCase() + s.slice(1); }
  const chTitle = ch => tr(ch.id) || cap(ch.subtitle || ch.title);
  const secTitle = s => tr(s.id) || cap(s.title);
  const sectionTranslated = s => lang === 'tg' || s.blocks.some((b, i) => TR[lang][`${s.id}#${i}`] != null);

  /* ---------- state ---------- */
  const saved = new Set(store.get('saved', []));
  const readSet = new Set(store.get('read', []));
  const persist = () => { store.set('saved', [...saved]); store.set('read', [...readSet]); };

  /* ---------- chrome ---------- */
  function applyChrome() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    $('#searchInput').placeholder = { tg: 'дуо, сура, калима…', ru: 'дуа, сура, калима…', en: 'dua, surah, kalima…' }[lang];
    document.title = { tg: 'Заруриёти исмоилиён', ru: 'Заруриёт — исмаилитские дуа', en: 'Zaruriyot — Ismaili duas' }[lang];
  }
  document.querySelectorAll('.lang button').forEach(b => b.addEventListener('click', () => {
    lang = b.dataset.lang; store.set('lang', lang); searchIndex = null; applyChrome(); route();
  }));

  function toast(msg) {
    const el = $('#toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 1800);
  }
  const footer = () => `<footer class="foot"><p>${esc(t('footer1'))}</p><p>${esc(t('footer2'))}</p></footer>`;
  const CHORKHONA = '<svg viewBox="0 0 40 40" aria-hidden="true"><use href="#chorkhona"/></svg>';

  /* ---------- router ---------- */
  function route() {
    const h = location.hash.replace(/^#\/?/, '');
    const [path, ...rest] = h.split('/');
    document.querySelectorAll('.nav a').forEach(a => a.removeAttribute('aria-current'));
    const navOn = n => { const a = document.querySelector(`.nav a[data-nav="${n}"]`); if (a) a.setAttribute('aria-current', 'page'); };
    if (!path) return renderHome();
    if (path === 'read') { navOn('read'); return renderRead(rest[0]); }
    if (path === 'quiz') { navOn('quiz'); return rest[0] ? startQuiz(rest[0], rest[1]) : renderQuizList(); }
    if (path === 'saved') { navOn('saved'); return renderSaved(); }
    setMain(`<div class="wrap"><h1>${esc(t('notFound'))}</h1><p><a href="#/">${esc(t('home'))}</a></p></div>`);
  }
  window.addEventListener('hashchange', route);

  /* ---------- visit stats: count each section as its own page ---------- */
  function countView() {
    const h = location.hash.replace(/^#\/?/, '');
    const path = '/' + h.split('/').slice(0, 2).join('/'); // e.g. /read/c8s1, /quiz/c1
    const send = () => window.goatcounter.count({ path, title: document.title });
    if (window.goatcounter && window.goatcounter.count) return send();
    const s = document.querySelector('script[data-goatcounter]');
    if (s) s.addEventListener('load', send, { once: true });
  }
  window.addEventListener('hashchange', countView);
  countView();

  function setMain(html) {
    main.innerHTML = html;
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }

  /* ---------- home ---------- */
  function renderHome() {
    const last = store.get('last', null);
    const qres = store.get('quiz', {});
    const passed = QUIZ.filter(q => qres[q.id] && qres[q.id].best >= 0.8).length;
    const chapters = BOOK.filter(c => c.sections.length);
    const list = chapters.map((ch, i) => {
      const done = ch.sections.filter(s => readSet.has(s.id)).length;
      const pct = Math.round(100 * done / ch.sections.length);
      return `<li><a href="#/read/${ch.sections[0].id}">
        <span class="ch-num">${i < 8 ? i + 1 : ''}</span>
        <span class="ch-name">${esc(chTitle(ch))}</span>
        <span class="ch-meta">${esc(t('sectionsCount', ch.sections.length))}${done ? ` · ${done} ${esc(t('read'))}` : ''}
          <span class="meter" aria-hidden="true"><i style="width:${pct}%"></i></span></span>
      </a></li>`;
    }).join('');
    // cross-stitch rosette: red rings of a Shughnan towel motif, black thread at the heart
    const N = 8, stitches = [];
    for (let y = -N; y <= N; y++) for (let x = -N; x <= N; x++) {
      const d = Math.abs(x) + Math.abs(y), m = Math.max(Math.abs(x), Math.abs(y));
      let c = null;
      if (d === 8 || d === 7 || d === 1) c = 'r';
      else if (d === 4 || d === 0) c = 'k';
      else if (Math.abs(Math.abs(x) - 7) + Math.abs(Math.abs(y) - 7) <= 1) c = 'k';
      if (!c) continue;
      const cx = 200 + x * 22, cy = 200 + y * 22, h = 8;
      stitches.push(`<path class="st ${c}" style="--d:${d}" d="M${cx - h} ${cy - h}L${cx + h} ${cy + h}M${cx + h} ${cy - h}L${cx - h} ${cy + h}"/>`);
    }
    const resume = last && byId[last];
    setMain(`
      <section class="hero">
        <div class="hero-inner">
          <div>
            <p class="salawat" lang="ar">اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ وَآلِ مُحَمَّدٍ</p>
            <h1>${esc(t('heroTitle'))}</h1>
            <p class="lede">${esc(t('heroLede'))}</p>
            <div class="hero-actions">
              <a class="btn btn-gold" href="#/read/${resume ? last : SECTIONS[0].id}">${esc(t(resume ? 'continueReading' : 'startReading'))}</a>
              <a class="btn btn-ghost" href="#/quiz">${esc(t('takeQuiz'))}</a>
            </div>
          </div>
          <div class="skylight" aria-hidden="true">
            <svg viewBox="2 2 396 396">${stitches.join('')}</svg>
          </div>
        </div>
      </section>
      <div class="home-body">
        <div class="home-progress">
          <div class="stat"><b>${readSet.size} <small>/ ${SECTIONS.length}</small></b><span>${esc(t('read'))}</span></div>
          <div class="stat"><b>${saved.size}</b><span>${esc(t('saved'))}</span></div>
          <div class="stat"><b>${passed} <small>/ ${QUIZ.length}</small></b><span>${esc(t('quizzes'))}</span></div>
        </div>
        <h2 class="section-title">${esc(t('chapters'))}</h2>
        <ol class="chapters">${list}</ol>
      </div>
      ${footer()}`);
  }

  /* ---------- reader ---------- */
  function tocHtml(cur) {
    return BOOK.filter(c => c.sections.length).map((ch, i) => `
      <details ${cur && cur.ch === ch ? 'open' : ''}>
        <summary><span class="n">${i < 8 ? i + 1 : '·'}</span><span>${esc(chTitle(ch))}</span></summary>
        <ol>${ch.sections.map(s => `<li><a href="#/read/${s.id}" ${cur === s ? 'aria-current="true"' : ''}><span class="dot ${readSet.has(s.id) ? 'done' : ''}"></span><span>${esc(secTitle(s))}</span></a></li>`).join('')}</ol>
      </details>`).join('');
  }

  const translitBox = text => `<div class="translit"><span class="translit-label">${esc(t('translit'))}</span>${esc(translitText(text)).replace(/\n/g, '<br>')}</div>`;

  function blockHtml(s, b, i) {
    const v = lang !== 'tg' ? TR[lang][`${s.id}#${i}`] : null;
    if (v === '-') return '';
    if (b.t === 'translit' || v === '=') {
      const gloss = v && v !== '=' ? `<p class="gloss">${esc(v).replace(/\n/g, '<br>')}</p>` : '';
      return translitBox(b.text) + gloss;
    }
    const isTr = v != null;
    const txt = isTr ? v : b.text;
    const cls = { verse: 'verse', rubric: 'rubric', note: 'note' }[b.t] || '';
    const langAttr = lang !== 'tg' && !isTr ? ' lang="tg"' : '';
    return `<p class="${cls}"${langAttr}>${esc(txt).replace(/\n/g, '<br>')}</p>`;
  }

  function figHtml(s, i) {
    return (s.figs || []).filter(f => f.after === i).map(f => {
      const cap = f.cap[lang === 'ru' ? 1 : lang === 'en' ? 2 : 0];
      return `<figure class="fig${f.portrait ? ' fig-portrait' : ''}"><img src="${f.src}" alt="${esc(cap)}" loading="lazy" decoding="async"><figcaption>${esc(cap)}</figcaption></figure>`;
    }).join('');
  }

  function splitByNumbers(text) {
    const out = {}; const re = /(?:^|[\s.,!?»;])(\d{1,3})\.\s*/g;
    const parts = []; let m;
    while ((m = re.exec(text))) parts.push({ n: +m[1], start: m.index, after: re.lastIndex });
    parts.forEach((p, i) => {
      const end = i + 1 < parts.length ? parts[i + 1].start + 1 : text.length;
      out[p.n] = ((out[p.n] ? out[p.n] + ' ' : '') + text.slice(p.after, end)).trim();
    });
    return out;
  }

  function quranHtml(s) {
    const q = QURAN[s.surah];
    const tl = s.blocks.filter(b => b.t === 'translit').map(b => b.text).join(' ');
    const tj = s.blocks.filter(b => b.t === 'p').map(b => b.text).join(' ');
    const tlBy = splitByNumbers(tl), tjBy = splitByNumbers(tj);
    const ayahs = (s.ayahs && s.ayahs.length ? s.ayahs : Object.keys(tlBy).map(Number)).filter(n => n > 0);
    if (ayahs.length === 1) {
      const strip = x => x.replace(/^(Бисмиллоҳ\S*|Ба номи[^.!]*[.!])\s*/, '').trim();
      if (!tlBy[ayahs[0]] && tl) tlBy[ayahs[0]] = strip(tl);
      if (!tjBy[ayahs[0]] && tj) tjBy[ayahs[0]] = strip(tj);
    }
    const showTl = store.get('showTranslit', true);
    const li = lang === 'ru' ? 1 : 2;
    const rows = ayahs.map(n => {
      const a = q && q.ayahs[n];
      const trans = lang === 'tg' ? tjBy[n] : (a ? a[li] : tjBy[n]);
      return `<div class="ayah">
        <span class="ayah-n" aria-label="${esc(t('ayah'))} ${n}">${n}</span>
        <div>
          ${a ? `<p class="ar" lang="ar">${esc(a[0])}</p>` : ''}
          ${showTl && tlBy[n] ? `<p class="translit" style="margin-bottom:.6rem">${esc(translitText(tlBy[n]))}</p>` : ''}
          ${trans ? `<p class="tr">${esc(trans)}</p>` : ''}
        </div>
      </div>`;
    }).join('');
    const notes = s.blocks.filter(b => b.t === 'note').map(b => `<p class="trans-note">${esc(b.text)}</p>`).join('');
    return `
      <div class="quran-head">
        ${q ? `<span class="ar-name" lang="ar">${esc(q.name)}</span><span>${esc(q.en)} · ${s.surah}</span>` : ''}
        <span class="view-switch" role="group">
          <button type="button" data-tl="1" aria-pressed="${showTl}">${esc(t('withTranslit'))}</button>
          <button type="button" data-tl="0" aria-pressed="${!showTl}">${esc(t('arOnly'))}</button>
        </span>
      </div>
      <div class="ayahs">${rows}</div>
      <p class="trans-note">${esc(t('quranNote'))}</p>${lang === 'tg' ? notes : ''}`;
  }

  function renderRead(id) {
    const s = byId[id] || SECTIONS[0];
    store.set('last', s.id);
    const idx = SECTIONS.indexOf(s);
    const prev = SECTIONS[idx - 1], next = SECTIONS[idx + 1];
    const chNo = BOOK.indexOf(s.ch) + 1;
    const pending = s.kind !== 'quran' && !sectionTranslated(s);
    const body = s.kind === 'quran' ? quranHtml(s)
      : `<div class="text">${pending ? `<p class="note" style="margin-top:0;border:0">${esc(t('pendingTr'))}</p>` : ''}${s.blocks.map((b, i) => blockHtml(s, b, i) + figHtml(s, i)).join('')}</div>`;
    const isSaved = saved.has(s.id), isRead = readSet.has(s.id);
    setMain(`
      <div class="reader">
        <nav class="toc" id="toc" aria-label="${esc(t('contents'))}">${tocHtml(s)}</nav>
        <article class="page">
          <p class="crumb">${chNo < 9 ? `${esc(t('chapter'))} ${chNo} · ` : ''}${esc(chTitle(s.ch))}</p>
          <h1>${esc(secTitle(s))}</h1>
          ${lang !== 'tg' ? `<p class="orig-title" lang="tg">${esc(cap(s.title))}</p>` : '<div style="height:1rem"></div>'}
          <div class="page-tools">
            <button type="button" class="chip toc-toggle" id="tocBtn" aria-controls="toc"><svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10"/></svg>${esc(t('menu'))}</button>
            <button type="button" class="chip" id="saveBtn" aria-pressed="${isSaved}"><svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4.5L6 21z"/></svg><span>${esc(t(isSaved ? 'savedBtn' : 'save'))}</span></button>
            <button type="button" class="chip" id="readBtn" aria-pressed="${isRead}"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><span>${esc(t(isRead ? 'markedRead' : 'markRead'))}</span></button>
          </div>
          ${body}
          <nav class="pager">
            ${prev ? `<a class="prev" href="#/read/${prev.id}"><small>${esc(t('prev'))}</small>${esc(secTitle(prev))}</a>` : '<span></span>'}
            ${next ? `<a class="next" href="#/read/${next.id}"><small>${esc(t('next'))}</small>${esc(secTitle(next))}</a>` : ''}
          </nav>
        </article>
      </div>${footer()}`);
    const cur = $('.toc [aria-current="true"]');
    if (cur && matchMedia('(min-width: 901px)').matches) cur.scrollIntoView({ block: 'center' });
    window.scrollTo(0, 0);
    $('#saveBtn').onclick = e => {
      const b = e.currentTarget;
      if (saved.has(s.id)) { saved.delete(s.id); toast(t('toastUnsaved')); } else { saved.add(s.id); toast(t('toastSaved')); }
      persist(); b.setAttribute('aria-pressed', String(saved.has(s.id))); b.querySelector('span').textContent = t(saved.has(s.id) ? 'savedBtn' : 'save');
    };
    $('#readBtn').onclick = e => {
      const b = e.currentTarget;
      readSet.has(s.id) ? readSet.delete(s.id) : readSet.add(s.id); persist();
      b.setAttribute('aria-pressed', String(readSet.has(s.id))); b.querySelector('span').textContent = t(readSet.has(s.id) ? 'markedRead' : 'markRead');
      const dot = $('.toc [aria-current="true"] .dot'); if (dot) dot.classList.toggle('done', readSet.has(s.id));
    };
    const toc = $('#toc');
    $('#tocBtn').onclick = e => { e.stopPropagation(); toc.classList.toggle('open'); };
    toc.addEventListener('click', e => { if (e.target.closest('a')) toc.classList.remove('open'); });
    document.querySelectorAll('[data-tl]').forEach(b => b.onclick = () => { store.set('showTranslit', b.dataset.tl === '1'); renderRead(s.id); });
  }
  document.addEventListener('click', e => {
    const toc = $('#toc');
    if (toc && toc.classList.contains('open') && !e.target.closest('#toc')) toc.classList.remove('open');
  });

  /* ---------- saved ---------- */
  function renderSaved() {
    const items = [...saved].map(id => byId[id]).filter(Boolean);
    setMain(`<div class="wrap"><h1>${esc(t('savedTitle'))}</h1><p class="lede">${esc(t('savedLede'))}</p>
      ${items.length ? `<ul class="saved-list">${items.map(s => `<li><a href="#/read/${s.id}"><b>${esc(secTitle(s))}</b><span>${esc(chTitle(s.ch))}</span></a></li>`).join('')}</ul>`
        : `<div class="empty">${CHORKHONA}<p>${esc(t('savedEmpty'))}</p></div>`}
    </div>${footer()}`);
  }

  /* ---------- search ---------- */
  let searchIndex = null;
  function buildIndex() {
    searchIndex = SECTIONS.map(s => {
      const own = lang === 'tg' ? [] : [TR[lang][s.id]];
      const parts = [secTitle(s), s.title, ...own];
      s.blocks.forEach((b, i) => {
        const v = lang === 'tg' ? null : TR[lang][`${s.id}#${i}`];
        parts.push(v && v !== '=' && v !== '-' ? v : b.text);
        if (v && v !== '=' && v !== '-') parts.push(b.text);
      });
      if (s.kind === 'quran' && QURAN[s.surah]) (s.ayahs || []).forEach(n => { const a = QURAN[s.surah].ayahs[n]; if (a) parts.push(a[lang === 'ru' ? 1 : 2]); });
      const raw = parts.filter(Boolean).join('  ·  ');
      return { s, raw, folded: fold(raw), title: fold(parts.slice(0, 3).join(' ')) };
    });
  }
  function doSearch(q) {
    const out = $('#searchResults');
    const fq = fold(q.trim());
    if (fq.length < 2) { out.innerHTML = `<li class="search-hint">${esc(t('searchHint'))}</li>`; return; }
    if (!searchIndex) buildIndex();
    const hits = [];
    for (const e of searchIndex) {
      const pos = e.folded.indexOf(fq);
      if (pos >= 0) hits.push({ e, pos, score: e.title.includes(fq) ? 0 : 1 });
    }
    hits.sort((a, b) => a.score - b.score);
    if (!hits.length) { out.innerHTML = `<li class="search-hint">${esc(t('noResults'))}</li>`; return; }
    out.innerHTML = hits.slice(0, 40).map(({ e, pos }) => {
      const start = Math.max(0, pos - 50), end = Math.min(e.raw.length, pos + fq.length + 90);
      const html = esc(e.raw.slice(start, pos)) + '<mark>' + esc(e.raw.slice(pos, pos + fq.length)) + '</mark>' + esc(e.raw.slice(pos + fq.length, end));
      return `<li><a href="#/read/${e.s.id}"><b>${esc(secTitle(e.s))}</b><span>${start ? '…' : ''}${html}${end < e.raw.length ? '…' : ''}</span></a></li>`;
    }).join('');
  }
  const searchEl = $('#search'), searchInput = $('#searchInput');
  let lastFocus = null;
  function openSearch() { lastFocus = document.activeElement; searchEl.hidden = false; searchInput.value = ''; doSearch(''); searchInput.focus(); }
  function closeSearch() { searchEl.hidden = true; if (lastFocus && document.contains(lastFocus)) lastFocus.focus(); }
  $('#searchBtn').onclick = openSearch;
  $('#searchClose').onclick = closeSearch;
  searchEl.addEventListener('click', e => { if (e.target === searchEl || e.target.closest('.search-results a')) closeSearch(); });
  searchInput.addEventListener('input', () => doSearch(searchInput.value));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !searchEl.hidden) closeSearch();
    if ((e.key === '/' || (e.key === 'k' && (e.metaKey || e.ctrlKey))) && searchEl.hidden && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); openSearch(); }
  });

  /* ---------- quizzes ---------- */
  const L = o => (o && typeof o === 'object') ? (o[lang] ?? o.tg) : o;
  const FINAL_N = 20;
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  function renderQuizList() {
    const res = store.get('quiz', {});
    const total = QUIZ.reduce((n, q) => n + q.questions.length, 0);
    const fr = res.final;
    setMain(`<div class="wrap">
      <h1>${esc(t('quizTitle'))}</h1><p class="lede">${esc(t('quizLede'))}</p>
      <div class="quiz-final">
        <div><h2>${esc(t('finalTitle'))}</h2><p>${esc(t('finalLede', Math.min(FINAL_N, total)))}${fr ? ` · ${esc(t('best'))}: ${Math.round(fr.best * 100)}%` : ''}</p></div>
        <a class="btn btn-gold" href="#/quiz/final">${esc(t('start'))}</a>
      </div>
      <ul class="quiz-list">${QUIZ.map(q => {
        const r = res[q.id];
        return `<li>
          <div><h2>${esc(L(q.title))}</h2></div>
          <div class="act">${r && r.mistakes && r.mistakes.length ? `<a class="btn btn-plain" href="#/quiz/${q.id}/mistakes">${esc(t('mistakes'))}: ${r.mistakes.length}</a>` : ''}<a class="btn ${r ? 'btn-plain' : 'btn-primary'}" href="#/quiz/${q.id}">${esc(t(r ? 'retry' : 'start'))}</a></div>
          <div class="meta">${esc(t('questions', q.questions.length))} · ${r ? `<span class="best" style="color:${r.best >= .8 ? 'var(--ok)' : 'var(--ink)'}">${esc(t('best'))}: ${Math.round(r.best * 100)}%</span>` : esc(t('notTaken'))}</div>
        </li>`;
      }).join('')}</ul>
    </div>${footer()}`);
  }

  function startQuiz(id, mode) {
    let qs, title;
    const res = store.get('quiz', {});
    if (id === 'final') {
      const all = QUIZ.flatMap(q => q.questions.map((x, i) => ({ ...x, _key: `${q.id}:${i}` })));
      qs = shuffle(all).slice(0, FINAL_N);
      title = { tg: UI.tg.finalTitle, ru: UI.ru.finalTitle, en: UI.en.finalTitle };
    } else {
      const quiz = QUIZ.find(q => q.id === id);
      if (!quiz) return renderQuizList();
      title = quiz.title;
      qs = quiz.questions.map((x, i) => ({ ...x, _key: `${id}:${i}` }));
      if (mode === 'mistakes' && res[id] && res[id].mistakes && res[id].mistakes.length) qs = qs.filter(q => res[id].mistakes.includes(q._key));
      qs = shuffle(qs);
    }
    showQuestion({ id, title, mode, qs: qs.map(q => ({ ...q, order: shuffle(q.opts.map((_, i) => i)) })), i: 0, right: 0, wrong: [] });
  }

  function showQuestion(run) {
    const q = run.qs[run.i], n = run.qs.length;
    setMain(`<div class="wrap">
      <div class="q-top"><span>${esc(L(run.title))}</span><span class="meter" aria-hidden="true"><i style="width:${100 * run.i / n}%"></i></span><span>${esc(t('question', run.i + 1, n))}</span></div>
      <h1 class="q-text">${esc(L(q.q))}</h1>
      ${q.ar ? `<p class="q-ar" lang="ar">${esc(q.ar)}</p>` : ''}
      <ol class="opts">${q.order.map((oi, k) => `<li><button type="button" class="opt" data-oi="${oi}"><span class="k">${'ABCDE'[k]}</span><span>${esc(L(q.opts[oi]))}</span></button></li>`).join('')}</ol>
      <div id="after"></div>
    </div>`);
    const btns = [...document.querySelectorAll('.opt')];
    btns.forEach(b => b.onclick = () => {
      const oi = +b.dataset.oi, ok = oi === q.a;
      btns.forEach(x => { x.disabled = true; if (+x.dataset.oi === q.a) x.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      ok ? run.right++ : run.wrong.push(q);
      const ex = L(q.ex);
      $('#after').innerHTML = `<div class="explain" role="status"><b>${esc(ok ? t('right') : t('wrongAns') + ' ' + L(q.opts[q.a]))}</b>${ex ? ` ${esc(ex)}` : ''}${q.ref && byId[q.ref] ? ` <a href="#/read/${q.ref}">${esc(t('readMore'))}</a>` : ''}</div>
        <div class="q-nav"><button type="button" class="btn btn-primary" id="nextQ">${esc(t(run.i + 1 < n ? 'nextQ' : 'finish'))}</button></div>`;
      const nx = $('#nextQ'); nx.focus();
      nx.onclick = () => { run.i++; run.i < n ? showQuestion(run) : showResult(run); };
    });
  }

  function showResult(run) {
    const n = run.qs.length, score = run.right / n;
    const res = store.get('quiz', {});
    const prev = res[run.id] || {};
    let mistakes = run.wrong.map(q => q._key);
    if (run.mode === 'mistakes' && prev.mistakes) {
      const asked = new Set(run.qs.map(q => q._key));
      mistakes = prev.mistakes.filter(k => !asked.has(k)).concat(mistakes);
    }
    res[run.id] = {
      best: run.mode === 'mistakes' ? (prev.best || 0) : Math.max(prev.best || 0, score),
      last: score, at: Date.now(), mistakes: run.id === 'final' ? [] : mistakes
    };
    store.set('quiz', res);
    const verdict = score >= .8 ? t('v3') : score >= .5 ? t('v2') : t('v1');
    setMain(`<div class="wrap"><div class="result">
      <p style="margin:0 0 .5rem;font-family:var(--f-ui)">${esc(t('yourScore'))}</p>
      <div class="score">${run.right}/${n}</div>
      <p class="verdict">${esc(verdict)}</p>
      <div class="acts">
        <button type="button" class="btn btn-primary" id="again">${esc(t('retry'))}</button>
        ${mistakes.length && run.id !== 'final' ? `<a class="btn btn-plain" href="#/quiz/${run.id}/mistakes">${esc(t('reviewMistakes'))}</a>` : ''}
        <a class="btn btn-plain" href="#/quiz">${esc(t('toQuizzes'))}</a>
      </div>
      ${run.wrong.length ? `<h2 class="section-title" style="margin-top:2rem;text-align:left">${esc(t('mistakes'))}</h2><ol class="mistakes">${run.wrong.map(q => `<li><b>${esc(L(q.q))}</b><br><span class="ans">${esc(L(q.opts[q.a]))}</span>${q.ref && byId[q.ref] ? ` · <a href="#/read/${q.ref}">${esc(t('readMore'))}</a>` : ''}</li>`).join('')}</ol>` : ''}
    </div></div>${footer()}`);
    $('#again').onclick = () => startQuiz(run.id);
  }

  /* ---------- boot ---------- */
  applyChrome();
  route();
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
