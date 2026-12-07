# Заруриёт: сайт

Статичный сайт по книге «Заруриёти динӣ-мазҳабии исмоилиён» (2017). Текст на таджикском, русском и английском, тесты, поиск, избранное, работа офлайн (PWA).

- `site/` — готовый сайт, его можно открыть любым статичным сервером:
  `python3 -m http.server 4321 --directory site`
- `content/book.json` — текст книги, разобранный из `document.pdf`.
- `content/tr/*.json` — переводы: `"id": [ru, en]`. `"="` выводит блок как транслитерацию, `"-"` скрывает его.
- `content/build.py` — собирает `site/data/book.js`, `tr-ru.js` и `tr-en.js`.
- `content/tools/quran.py` — загружает арабский текст и переводы аятов (RU — Кулиев, EN — Sahih International) с api.alquran.cloud в `site/data/quran.js`.
- `site/data/quiz.js` — тесты по главам.

После правки переводов выполните `python3 content/build.py` и поднимите `VERSION` в `site/sw.js`, чтобы офлайн-кэш обновился.
