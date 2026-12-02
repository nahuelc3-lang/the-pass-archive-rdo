# The Pass Archive (RDO)
Archivo comunitario y no oficial de los pases de Red Dead Online. Sin afiliación con Rockstar Games.
Community-made, unofficial archive of Red Dead Online passes. Not affiliated with Rockstar Games.

## Probar en tu PC
En esta carpeta: `python -m http.server 8000` y abrí http://localhost:8000 (con doble clic no carga los datos).

## Estructura
- `data/` datos (passes, rewards, categories, events, site) · `js/app.js` lógica · `css/style.css` estilos
- `img/rewards/<id>.webp` imagen de cada recompensa (luego `python tools/scan_images.py`)
- `source/RDO.xlsx` Excel original, intacto · `tools/build_data.py` lo convierte a JSON (solo para regenerar)
