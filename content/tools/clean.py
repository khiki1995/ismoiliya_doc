import re,sys
src=open(sys.argv[1]).read()
tr=str.maketrans({'њ':'ҳ','Њ':'Ҳ','ќ':'қ','Ќ':'Қ','љ':'ҷ','Љ':'Ҷ','ї':'ӣ','Ї':'Ӣ','ў':'ӯ','Ў':'Ӯ','ѓ':'ғ','Ѓ':'Ғ','ѐ':'ё','Ѐ':'Ё'})
src=src.translate(tr)
out=[]
for line in src.split('\n'):
    s=line.strip()
    if s.startswith('«Аллоҳумма салли ало Муҳаммадин ва Оли Муҳаммад»') and len(s)<60: continue
    if s and set(s)<=set('_'): continue
    if re.search('[؀-ۿ]',line): continue
    if s and re.fullmatch(r'[\s\(\)\dً-ٟ]*',s) and not s.isdigit(): continue
    out.append(line)
open(sys.argv[2],'w').write('\n'.join(out))
