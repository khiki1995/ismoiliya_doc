"""Fetch Arabic + RU/EN translations for the ayahs used in the book.
Usage: python3 quran.py book.json out.js
"""
import json, re, sys, urllib.request, time

book = json.load(open(sys.argv[1]))
# sections whose single ayah carries no number in the book
FIXED = {'c2s15': [11], 'c2s17': [51]}
# the book's verse number -> standard (Hafs) number
REMAP = {(5, 56): 55}
need = {}
for ch in book:
    for s in ch['sections']:
        if s['kind'] != 'quran':
            continue
        nums = set()
        for b in s['blocks']:
            if b['t'] in ('translit', 'p'):
                nums |= {int(n) for n in re.findall(r'(?:^|[\s.,])(\d{1,3})\.\s', ' ' + b['text'])}
        nums = sorted(nums) or FIXED.get(s['id'], [])
        s['ayahs'] = nums
        need.setdefault(s['surah'], set()).update(REMAP.get((s['surah'], n), n) for n in nums)
        print(s['id'], s['surah'], nums[:3], '...', nums[-1:] if nums else None)

out = {}
for su in sorted(need):
    url = f'https://api.alquran.cloud/v1/surah/{su}/editions/quran-uthmani,ru.kuliev,en.sahih'
    for attempt in range(3):
        try:
            data = json.load(urllib.request.urlopen(url, timeout=30))['data']
            break
        except Exception as e:
            print('retry', su, e); time.sleep(2)
    ed = {d['edition']['identifier']: d for d in data}
    names = ed['quran-uthmani']
    out[su] = {'name': names['name'], 'en': names['englishName'], 'ayahs': {}}
    back = {real: bn for (s_, bn), real in REMAP.items() if s_ == su}
    for idx, a in enumerate(ed['quran-uthmani']['ayahs']):
        n = a['numberInSurah']
        if n in need[su]:
            key = back.get(n, n)
            ar = a['text']
            if n == 1 and su not in (1, 9):
                ar = re.sub(r'^بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ\s*', '', ar)
            out[su]['ayahs'][key] = [ar, ed['ru.kuliev']['ayahs'][idx]['text'], ed['en.sahih']['ayahs'][idx]['text']]
    time.sleep(0.3)

json.dump(book, open(sys.argv[1], 'w'), ensure_ascii=False, indent=1)
open(sys.argv[2], 'w').write('window.QURAN=' + json.dumps(out, ensure_ascii=False) + ';\n')
print('surahs', len(out), 'ayahs', sum(len(v['ayahs']) for v in out.values()))
