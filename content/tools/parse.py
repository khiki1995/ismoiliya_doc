"""Parse cleaned Tajik text of the book into structured sections.
Usage: python3 parse.py clean.txt book.json dump.txt
"""
import re, sys, json

src = open(sys.argv[1]).read().split('\n')

# ---------- 1. strip page furniture ----------
lines = []
page = 0
buf = []
def flush_page(buf, page):
    # drop trailing standalone page number / glued page number
    while buf and buf[-1].strip() == '':
        buf.pop()
    if buf and buf[-1].strip() == str(page):
        buf.pop()
    elif buf and buf[-1].rstrip().endswith(str(page)):
        buf[-1] = buf[-1].rstrip()[: -len(str(page))]
    return buf

for raw in src:
    m = re.match(r'===== PAGE (\d+) =====', raw)
    if m:
        lines += flush_page(buf, page)
        buf = []
        page = int(m.group(1))
        lines.append(f'@@PAGE {page}')
        continue
    buf.append(raw)
lines += flush_page(buf, page)

# start of body: page 9
start = lines.index('@@PAGE 9')
# end: glossary start (page 147) kept separately
body = lines[start:]

# ---------- 2. section titles from TOC ----------
toc_raw = lines[lines.index('@@PAGE 3'):lines.index('@@PAGE 7')]
titles = []
for l in toc_raw:
    l = l.strip()
    if not l or l.startswith('@@') or l in ('МУНДАРИҶА',):
        continue
    t = re.sub(r'\s*\.{2,}.*$', '', l).strip()
    t = re.sub(r'\s+\d+$', '', t).strip()
    if t:
        titles.append(t)
# join broken TOC entry
fixed = []
for t in titles:
    if fixed and fixed[-1].endswith('навъи'):
        fixed[-1] += ' ' + t
    else:
        fixed.append(t)
titles = fixed

def norm(s):
    s = s.lower()
    s = re.sub(r'^\d+\.\s*', '', s)
    s = re.sub(r'(\D)\d{1,2}$', r'\1', s)
    s = re.sub(r'[^\w\s]', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()

title_norm = {norm(t): t for t in titles}
title_norm[norm('Калимат-ул-хақ')] = 'Калимат-ул-ҳақ'

# ---------- 3. walk body ----------
chapters = []
cur_ch = None
cur_sec = None
mode = 'p'  # p | translit | tr
pending_quran_sub = None

def new_section(title, kind='text', surah=None):
    global cur_sec, mode
    cur_sec = {'title': title, 'kind': kind, 'surah': surah, 'raw': []}
    cur_ch['sections'].append(cur_sec)
    mode = 'p'

def surah_no(t):
    m = re.match(r'^(\d+)\.', t.strip())
    return int(m.group(1)) if m else None

last_surah = {}
i = 0
footnotes = []
while i < len(body):
    l = body[i]
    s = l.strip()
    i += 1
    if s.startswith('@@PAGE'):
        continue
    if not s:
        continue
    if re.match(r'^БОБИ\s+[А-ЯӮҲҚҶҒӢЁ]+$', s):
        cur_ch = {'title': s, 'subtitle': '', 'sections': []}
        chapters.append(cur_ch)
        cur_sec = None
        # subtitle line
        nxt = body[i].strip()
        if nxt.isupper() or norm(nxt) in title_norm:
            cur_ch['subtitle'] = nxt
            i += 1
            if norm(nxt) not in title_norm or cur_ch['title'] == 'БОБИ АВВАЛ':
                pass
        continue
    if cur_ch is None:
        continue
    # glossary / sources
    if s in ('Луғат', 'ЛУҒАТ') or s.startswith('Сарчашмаҳои'):
        cur_ch = {'title': s, 'subtitle': '', 'sections': []}
        chapters.append(cur_ch)
        new_section(s)
        continue
    # quran surah heading
    if re.match(r'^(\d+\.\s*)?Сураи\s', s) and len(s) < 50 and cur_ch['title'] == 'БОБИ ДУЮМ':
        no = surah_no(s)
        name = re.sub(r'^\d+\.\s*', '', s)
        key = name.split('(')[0].strip()
        if key in last_surah:
            no = last_surah[key]
        last_surah[name.split('(')[0].strip()] = no
        sub = ''
        if body[i].strip().startswith('Ояи') or body[i].strip().startswith('Оят-'):
            sub = body[i].strip()
            i += 1
        new_section(name + (' — ' + sub if sub else ''), 'quran', no)
        continue
    if s.rstrip(':').strip() == 'Кириллик':
        mode = 'translit'
        cur_sec['raw'].append(('mark', 'translit'))
        continue
    if s.rstrip(':').strip() == 'Тарҷума':
        mode = 'tr'
        cur_sec['raw'].append(('mark', 'tr'))
        continue
    if norm(s) in title_norm and len(s) < 70:
        new_section(title_norm[norm(s)])
        continue
    if cur_sec is None:
        new_section(cur_ch.get('subtitle') or cur_ch['title'])
    # footnote line: starts with small number + space + capital, near page end
    if re.match(r'^\d{1,2}\s*[А-ЯӮҲҚҶҒӢЁA-Z«]', s) and (cur_sec['kind'] != 'quran' or 'Тарҷума:' in s):
        cur_sec['raw'].append(('note', s))
        # continuation lines of footnote until page marker
        while i < len(body) and not body[i].startswith('@@PAGE') and body[i].strip():
            cur_sec['raw'][-1] = ('note', cur_sec['raw'][-1][1] + ' ' + body[i].strip())
            i += 1
        continue
    cur_sec['raw'].append((mode, l.rstrip()))

# ---------- 4. build blocks ----------
END = re.compile(r'[.!?»):;]["»)]*$')
def blocks_of(raw, kind):
    out = []
    cur = None
    def push():
        nonlocal cur
        if cur and cur['text'].strip():
            if cur['t'] != 'note':
                cur['text'] = re.sub(r'([^\W\d_])(\d{1,2})(?=[\s.,]|$)', r'\1', cur['text'])
                cur['text'] = re.sub(r'([.»!?])(\d{1,2})(?=\s|$)', r'\1', cur['text'])
            out.append(cur)
        cur = None
    mode = 'p'
    for t, s in raw:
        if t == 'mark':
            push(); mode = s; continue
        if t == 'note':
            push(); out.append({'t': 'note', 'text': s}); continue
        line = s.strip()
        btype = {'translit': 'translit', 'tr': 'p', 'p': 'p'}[mode]
        is_verse = len(line) < 50 and not re.match(r'^\(', line)
        if kind == 'quran':
            # one block per translit / translation run
            if cur and cur['t'] == btype:
                cur['text'] = join(cur['text'], line)
            else:
                push(); cur = {'t': btype, 'text': line}
            continue
        if line.startswith('(') and (line.endswith(')') or line.endswith(').')) and (cur is None or cur.get('closed') or cur.get('verse')):
            push(); out.append({'t': 'rubric', 'text': line}); continue
        short_end = len(line) < 50 and re.search(r'[.!?»:)]["»)]?$', line)
        verse_like = len(line) < 47 and re.search(r'[,.!?»:;)]["»)]?$', line)
        if cur is not None and cur.get('verse'):
            if verse_like and btype == cur['t']:
                cur['text'] += '\n' + line; continue
            push()
        elif cur is not None and not cur.get('closed') and btype == cur['t']:
            cur['text'] = join(cur['text'], line)
            if short_end:
                cur['closed'] = True
            continue
        else:
            push()
        # start new block
        if verse_like:
            cur = {'t': btype, 'text': line, 'verse': True}
        else:
            cur = {'t': btype, 'text': line, 'verse': False}
            if short_end:
                cur['closed'] = True
    push()
    for b in out:
        b.pop('closed', None)
        if b.pop('verse', False) and '\n' in b['text']:
            b['t'] = 'verse' if b['t'] == 'p' else b['t']
        b['text'] = b['text'].replace('\n', '\n')
    return out

def join(a, b):
    if a.endswith('-') and not a.endswith(' -'):
        return a + b
    return a + ' ' + b

book = []
for ci, ch in enumerate(chapters):
    secs = []
    for si, sec in enumerate(ch['sections']):
        bl = blocks_of(sec['raw'], sec['kind'])
        if not bl:
            continue
        secs.append({'id': f'c{ci+1}s{len(secs)+1}', 'title': sec['title'], 'kind': sec['kind'],
                     'surah': sec['surah'], 'blocks': bl})
    book.append({'id': f'c{ci+1}', 'title': ch['title'], 'subtitle': ch['subtitle'], 'sections': secs})

json.dump(book, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
with open(sys.argv[3], 'w') as f:
    for ch in book:
        f.write(f"\n######## {ch['id']} {ch['title']} | {ch['subtitle']}\n")
        for s in ch['sections']:
            f.write(f"\n## {s['id']} [{s['kind']}{' '+str(s['surah']) if s['surah'] else ''}] {s['title']}\n")
            for bi, b in enumerate(s['blocks']):
                txt = b['text'] if b['t'] != 'translit' or s['kind'] != 'quran' else b['text'][:80] + '…'
                f.write(f"{bi} {b['t']}: {txt}\n")
print(len(book), 'chapters', sum(len(c['sections']) for c in book), 'sections')
