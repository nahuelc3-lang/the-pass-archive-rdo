const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const MES = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const fmt = d => d ? MES[+d.slice(5, 7) - 1] + ' ' + d.slice(0, 4) : 'sin fecha';
const lv = r => r.level ?? (r.level_range ? +r.level_range.split('-')[0] : 1e9);
const nm = r => r.names.official_es || r.names.excel_es;
const pic = (o, alt) => o.image ? `<img src="${esc(o.image)}" alt="${esc(alt)}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'img',textContent:'Imagen pendiente'}))">` : '<div class="img">Imagen pendiente</div>';
function rcard(r, D, showPass) {
  const p = D.pmap[r.pass_id], ev = D.ev[r.id] || [];
  return `<article class="card">${pic(r, nm(r))}<b>${esc(nm(r))}</b>${r.names.en ? '<br><span class="m">' + esc(r.names.en) + '</span>' : ''}<br><span class="m">${esc(D.cmap[r.category].name)}${showPass ? ' · <a href="pase.html?id=' + p.id + '">' + esc(p.name) + '</a>' : ''}</span><br>` +
    `<span class="tag">${r.level ? 'Nivel ' + r.level : r.level_range ? 'Niveles ' + r.level_range : 'Nivel: pendiente'}</span>${r.tier ? `<span class="tag">${r.tier === 'gratis' ? 'Gratis' : 'Prémium'}</span>` : ''}` +
    `${r.names.verification === 'verificado' ? '' : '<span class="tag gray">Nombre sin verificar</span>'}` +
    (showPass ? `<br><span class="m">${ev.length ? 'Regresó: ' + ev.map(e => esc(e.event) + ' (' + esc(e.date) + ')').join(', ') : 'Sin regresos registrados'}</span>` : '') + '</article>';
}
async function load() {
  const get = n => fetch('data/' + n + '.json').then(r => { if (!r.ok) throw new Error(n); return r.json(); });
  const [passes, rewards, categories, events, site] = await Promise.all(['passes','rewards','categories','events','site'].map(get));
  passes.sort((a, b) => a.start.localeCompare(b.start) || a.number - b.number);
  const D = {passes, rewards, categories, events, site, pmap: {}, cmap: {}, ev: {}};
  passes.forEach(p => D.pmap[p.id] = p); categories.forEach(c => D.cmap[c.id] = c);
  events.forEach(e => (D.ev[e.reward_id] = D.ev[e.reward_id] || []).push(e));
  return D;
}
function shell() {
  $('#hdr').innerHTML = '<header class="bar"><div class="w"><a class="logo" href="index.html">The Pass Archive</a><nav><a href="index.html#pases">Pases</a><a href="buscar.html">Catálogo</a><a href="eventos.html">Eventos mensuales</a><a href="acerca.html">Acerca de</a></nav><form action="buscar.html"><label for="gq" class="sr">Buscar recompensa</label><input id="gq" name="q" placeholder="Buscar recompensa…"><button class="chip">Buscar</button></form></div></header>';
  $('#ftr').innerHTML = '<footer class="bar"><div class="w small">Proyecto independiente y no oficial, sin afiliación con Rockstar Games. Red Dead Online, Red Dead Redemption y sus marcas pertenecen a sus respectivos propietarios.</div></footer>';
}
const PAGES = {
  index(D) {
    const ps = D.passes.filter(p => p.has_data), n = D.site.news || [];
    $('#app').innerHTML = `<section class="hero"><p class="m kick">ARCHIVO COMUNITARIO · RED DEAD ONLINE</p><h1>Catálogo histórico de pases</h1><p>Todas las recompensas de los pases de Red Dead Online, reunidas en un solo lugar. Buscá un objeto y descubrí a qué pase perteneció.</p><form action="buscar.html" class="srch"><label for="hq" class="sr">Buscar recompensa</label><input id="hq" name="q" placeholder="Buscar una recompensa…"><button class="chip on">Buscar</button></form></section>` +
      `<section id="pases"><h2>Los pases</h2><p class="m">En orden cronológico · fechas aproximadas</p><div class="grid">${ps.map(p => `<a class="card" href="pase.html?id=${p.id}">${pic(p, p.name)}<b>${esc(p.name)}</b><br><span class="m">Pase ${p.number} · ${fmt(p.start)}</span><br><span class="m">${p.reward_count} recompensas</span></a>`).join('')}</div></section>` +
      `<section><div class="card"><h3>Novedades</h3>${n.length ? n.map(x => `<p><b>${esc(x.date)}</b> — ${esc(x.text)}</p>`).join('') : '<p class="m">Todavía no hay novedades.</p>'}</div></section>`;
  },
  pase(D) {
    const p = D.pmap[new URLSearchParams(location.search).get('id')];
    if (!p || !p.has_data) { $('#app').innerHTML = '<p>Pase no encontrado. <a href="index.html">Volver al inicio</a></p>'; return; }
    document.title = p.name + ' — The Pass Archive';
    const rs = D.rewards.filter(r => r.pass_id === p.id).sort((a, b) => lv(a) - lv(b));
    const cs = D.categories.filter(c => rs.some(r => r.category === c.id));
    $('#app').innerHTML = `<a href="index.html" class="m">← Todos los pases</a><h1 style="margin-top:12px">${esc(p.name)}</h1><p class="m">Pase ${p.number} · ${fmt(p.start)} (aprox.) · ${rs.length} recompensas registradas · niveles: ${p.levels || 'pendiente'}</p><div id="chips"><button class="chip on" data-c="">Todas (${rs.length})</button>${cs.map(c => `<button class="chip" data-c="${c.id}">${esc(c.name)} (${rs.filter(r => r.category === c.id).length})</button>`).join('')}</div><div class="grid" id="grid"></div>`;
    const draw = c => { $('#grid').innerHTML = rs.filter(r => !c || r.category === c).map(r => rcard(r, D, false)).join(''); };
    $('#chips').onclick = e => { const b = e.target.closest('button'); if (!b) return; document.querySelectorAll('#chips .chip').forEach(x => x.classList.toggle('on', x === b)); draw(b.dataset.c); };
    draw('');
  },
  buscar(D) {
    const q0 = new URLSearchParams(location.search).get('q') || '';
    $('#app').innerHTML = `<h1>Catálogo y buscador</h1><div class="filters" style="margin-top:16px"><label class="sr" for="q">Buscar</label><input id="q" value="${esc(q0)}" placeholder="Nombre en español o en inglés…"><label class="sr" for="fc">Categoría</label><select id="fc"><option value="">Todas las categorías</option>${D.categories.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select><label class="sr" for="fp">Pase</label><select id="fp"><option value="">Todos los pases</option>${D.passes.filter(p => p.has_data).map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></div><p class="m" id="cnt"></p><div class="grid" id="grid"></div>`;
    const hay = D.rewards.map(r => [r, norm([r.names.excel_es, r.names.official_es, r.names.en, ...r.names.aliases, r.notes].join(' '))]);
    const run = () => {
      const t = norm($('#q').value).split(' ').filter(Boolean), c = $('#fc').value, p = $('#fp').value;
      const out = hay.filter(([r, h]) => (!c || r.category === c) && (!p || r.pass_id === p) && t.every(w => h.includes(w))).map(x => x[0]);
      $('#cnt').textContent = out.length + (out.length === 1 ? ' resultado' : ' resultados');
      $('#grid').innerHTML = out.map(r => rcard(r, D, true)).join('') || '<p>Sin resultados.</p>';
    };
    ['q', 'fc', 'fp'].forEach(i => $('#' + i).addEventListener('input', run)); run();
  },
  eventos(D) {
    const rm = {}; D.rewards.forEach(r => rm[r.id] = r);
    $('#app').innerHTML = '<h1>Eventos mensuales</h1><p class="m">Recompensas de pases anteriores que volvieron en eventos mensuales de Rockstar.</p>' + (D.events.length ?
      `<div class="tw"><table><tr><th>Objeto</th><th>Pase original</th><th>Evento</th><th>Fecha</th><th>Fuente</th></tr>${D.events.map(e => { const r = rm[e.reward_id]; return `<tr><td>${r ? esc(nm(r)) : esc(e.reward_id)}</td><td>${r ? esc(D.pmap[r.pass_id].name) : ''}</td><td>${esc(e.event)}</td><td>${esc(e.date)}</td><td>${esc(e.source)}</td></tr>`; }).join('')}</table></div>` :
      '<div class="card"><p>Todavía no hay eventos registrados. Esta sección está pendiente de completar con datos verificados.</p></div>');
  },
  acerca(D) {
    const d = D.site.donations || [];
    $('#app').innerHTML = '<h1>Acerca de</h1><section><p>The Pass Archive es un proyecto comunitario, gratuito y sin registro, que reúne las recompensas de los pases históricos de Red Dead Online.</p><p>Es independiente y no oficial: no tiene afiliación con Rockstar Games. Red Dead Online, Red Dead Redemption y sus marcas pertenecen a sus respectivos propietarios. Esta página no recopila datos personales.</p><p>Los nombres se muestran tal como figuran en el registro original hasta que se verifiquen; pueden contener traducciones no oficiales.</p></section>' +
      (d.length ? `<section><h2>Apoyar el proyecto</h2><p>Las donaciones son voluntarias y no desbloquean nada.</p>${d.map(x => `<a class="chip" href="${esc(x.url)}" rel="noopener" target="_blank">${esc(x.name)}</a> `).join('')}</section>` : '');
  }
};
shell();
load().then(D => PAGES[document.body.dataset.page](D)).catch(() => { $('#app').innerHTML = '<p>No se pudieron cargar los datos. Si abriste el archivo con doble clic, usá un servidor local (ver README).</p>'; });
