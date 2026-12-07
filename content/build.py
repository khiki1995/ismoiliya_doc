#!/usr/bin/env python3
"""Build site data from content/: book.json + tr/*.json -> site/data/{book,tr-ru,tr-en}.js

Translation files map "secId" (titles) and "secId#blockIdx" (blocks) to [ru, en].
  "="  -> show the block as a transliteration box (no translation)
  "-"  -> hide the block in RU/EN (footnotes already merged into translations)
Recurring salawat formulas are detected automatically and get a standard translation.

Usage: python3 content/build.py
"""
import glob
import json
import os
import re

ROOT = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(os.path.dirname(ROOT), 'site', 'data')

SALAWAT = re.compile(r'^Аллоҳумма\s+сал+и\s+ало\s+Муҳаммадин')
SALAWAT_TR = [
    'Боже, благослови Мухаммада Мустафу, Али Муртазу, Фатиму Захру, Хасана и Хусайна, чистых Имамов и довод повеления — Владыку Времени и эпохи, присутствующего и живущего Имама Мавлана Шаха Рахима аль-Хусайни. Аминь, о Господь миров!',
    'O God, bless Muhammad al-Mustafa, Ali al-Murtaza, Fatima al-Zahra, Hasan and Husayn, the pure Imams, and the Proof of the command — the Lord of the Time and Age, the Present and Living Imam Mawlana Shah Rahim al-Husayni. Amen, O Lord of the worlds!',
]


def main():
    book = json.load(open(os.path.join(ROOT, 'book.json'), encoding='utf-8'))
    tr = {}
    for f in sorted(glob.glob(os.path.join(ROOT, 'tr', '*.json'))):
        tr.update(json.load(open(f, encoding='utf-8')))

    figs = json.load(open(os.path.join(ROOT, 'figures.json'), encoding='utf-8'))
    for ch in book:
        for s in ch['sections']:
            if s['id'] in figs:
                s['figs'] = figs[s['id']]

    ru, en, missing = {}, {}, []
    for ch in book:
        for key in [ch['id']] + [s['id'] for s in ch['sections']]:
            if key in tr:
                ru[key], en[key] = tr[key]
        for s in ch['sections']:
            for i, b in enumerate(s['blocks']):
                k = f"{s['id']}#{i}"
                v = tr.get(k)
                if v is None and SALAWAT.match(b['text']):
                    b['t'] = 'translit'
                    v = SALAWAT_TR
                if v is None:
                    if s.get('kind') != 'quran':
                        missing.append(k)
                    continue
                if v[0] == '=':
                    b['t'] = 'translit'
                ru[k], en[k] = v

    os.makedirs(SITE, exist_ok=True)

    def dump(name, var, data):
        with open(os.path.join(SITE, name), 'w', encoding='utf-8') as fh:
            fh.write(f'window.{var}=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')

    dump('book.js', 'BOOK', book)
    dump('tr-ru.js', 'TR_RU', ru)
    dump('tr-en.js', 'TR_EN', en)

    secs = {}
    for k in missing:
        secs.setdefault(k.split('#')[0], []).append(k)
    print(f'{len(ru)} RU / {len(en)} EN entries; untranslated blocks: {len(missing)}')
    for sid, ks in secs.items():
        print(f'  {sid}: {len(ks)} blocks')


if __name__ == '__main__':
    main()
