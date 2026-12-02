"""Enlaza imágenes: si existe img/rewards/<id>.webp, la asigna en rewards.json. Uso: python tools/scan_images.py"""
import json, pathlib
R = pathlib.Path(__file__).resolve().parent.parent; d = R / 'data' / 'rewards.json'
rs = json.loads(d.read_text(encoding='utf-8')); n = 0
for r in rs:
    f = R / 'img' / 'rewards' / (r['id'] + '.webp'); r['image'] = f'img/rewards/{f.name}' if f.exists() else None; n += bool(r['image'])
d.write_text(json.dumps(rs, ensure_ascii=False, indent=1), encoding='utf-8'); print(n, 'imágenes enlazadas')
