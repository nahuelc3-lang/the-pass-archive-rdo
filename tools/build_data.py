"""Convierte source/RDO.xlsx a data/*.json. No modifica el Excel.
Uso:  python tools/build_data.py   (requiere: pip install openpyxl)
OJO: reescribe rewards.json y passes.json; usalo solo para regenerar desde el Excel."""
import json, re, unicodedata, pathlib, collections, openpyxl
ROOT = pathlib.Path(__file__).resolve().parent.parent
wb = openpyxl.load_workbook(ROOT / 'source' / 'RDO.xlsx')
def slug(s):
    s = unicodedata.normalize('NFD', s.lower()); s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')
clean = lambda s: re.sub(r'\s+', ' ', s).strip()
# Marcas manuales de la auditoría (hoja, celda) -> aviso. No cambian ningún nombre.
MANUAL = {('Outlaw Pass Nº4', 'R13'): 'categoria_dudosa', ('Outlaw Pass Nº3', 'M10'): 'no_parece_objeto',
          ('Outlaw Pass Nº3', 'M9'): 'traduccion_dudosa', ('Outlaw Pass Nº4', 'M5'): 'traduccion_dudosa',
          ('Outlaw Pass Nº4', 'M10'): 'traduccion_dudosa', ('Outlaw Pass Nº5', 'M8'): 'traduccion_dudosa',
          ('Outlaw Pass Nº2', 'L3'): 'traduccion_dudosa', ('Quick Draw Club Nº1', 'K4'): 'traduccion_dudosa',
          ('Outlaw Pass Nº5', 'K8'): 'traduccion_dudosa'}
passes = []
for num, name, date, upd in wb['Pases'].iter_rows(min_row=3, min_col=2, max_col=5, values_only=True):
    name = re.sub(r'^[^\w]+', '', name).strip()
    passes.append({'id': slug(name.replace('Nº', '')), 'number': num, 'name': name, 'start': date.strftime('%Y-%m'),
                   'end': None, 'levels': None, 'related_update': upd, 'image': None, 'date_status': 'aproximada',
                   'has_data': False, 'reward_count': 0})
bysheet = {p['name']: p for p in passes}
cats, rewards = {}, []
for ws in wb.worksheets[1:]:
    p = bysheet[ws.title]
    for col in range(2, ws.max_column + 1):
        h = ws.cell(2, col).value
        if not h: continue
        cid = slug(h); cats.setdefault(cid, {'id': cid, 'name': h, 'order': len(cats)})
        n = 0
        for row in range(3, ws.max_row + 1):
            c = ws.cell(row, col)
            if c.value is None: continue
            n += 1; raw = str(c.value); name = clean(raw); flags = []
            if raw != name: flags.append('espacios_limpiados')
            if '(' in name: flags.append('nota_en_parentesis')
            if '?' in name: flags.append('duda_en_nombre')
            if (ws.title, c.coordinate) in MANUAL: flags.append(MANUAL[(ws.title, c.coordinate)])
            rewards.append({'id': f"{p['id']}-{cid}-{n:02d}", 'pass_id': p['id'], 'category': cid, 'subcategory': None,
                'set_id': None, 'level': None, 'tier': None,
                'names': {'excel_es': name, 'official_es': None, 'en': None, 'aliases': [], 'verification': 'pendiente'},
                'notes': None, 'image': None, 'source': {'sheet': ws.title, 'cell': c.coordinate}, 'flags': flags})
            p['reward_count'] += 1
        p['has_data'] = p['reward_count'] > 0
cnt = collections.Counter((r['pass_id'], r['category'], re.sub(r'\W+', '', r['names']['excel_es'].lower())) for r in rewards)
for r in rewards:
    if cnt[(r['pass_id'], r['category'], re.sub(r'\W+', '', r['names']['excel_es'].lower()))] > 1: r['flags'].append('posible_duplicado')
def dump(name, obj): (ROOT / 'data' / f'{name}.json').write_text(json.dumps(obj, ensure_ascii=False, indent=1), encoding='utf-8')
dump('passes', passes); dump('rewards', rewards); dump('categories', list(cats.values()))
if not (ROOT / 'data' / 'events.json').exists(): dump('events', [])
if not (ROOT / 'data' / 'site.json').exists(): dump('site', {'donations': [], 'news': []})
print(len(passes), 'pases;', len(rewards), 'recompensas;', len(cats), 'categorías')
