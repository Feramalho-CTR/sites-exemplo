/* Agendamento simulado e comportamento comum. Cada página define window.SITE antes. Nada é enviado. */
(() => {
  const C = window.SITE, $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const guarda = { le: k => { try { return localStorage.getItem(k); } catch { return null; } }, grava: (k, v) => { try { localStorage.setItem(k, v); } catch { /* sem armazenamento */ } } };

  /* ---------- datas ---------- */
  const curto = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], longo = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const feriados = ['25/12', '01/01'], dois = n => String(n).padStart(2, '0');
  const falada = h => h.replace(/^0/, '').replace(':00', 'h').replace(':', 'h');
  const reais = n => 'R$\u00a0' + n, dias = [];
  for (let i = new Date().getHours() < 18 ? 1 : 2; dias.length < 5 && i < 20; i++) {
    const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i);
    const dm = dois(d.getDate()) + '/' + dois(d.getMonth() + 1);
    if (!C.fecha.includes(d.getDay()) && !feriados.includes(dm)) dias.push({ v: dm, n: dois(d.getDate()), c: curto[d.getDay()], l: longo[d.getDay()], sab: d.getDay() === 6 });
  }
  const horasDe = v => { const i = dias.findIndex(d => d.v === v); return (dias[i].sab ? C.sabado : C.semana).map((h, j) => ({ h, cheio: (i * 2 + j) % 4 === 0 })); };
  const livresDe = v => horasDe(v).filter(x => !x.cheio).map(x => x.h);

  /* ---------- estado ---------- */
  const nome = $('#nome'), s = { nome: nome.value, dia: dias[0].v, hora: livresDe(dias[0].v)[0], ok: null };
  C.campos.forEach(c => { s[c.k] = c.padrao; });
  const op = k => { const c = C.campos.find(x => x.k === k); return c.ops.find(o => o.v === s[k]); };
  const pedido = () => {
    const d = dias.find(x => x.v === s.dia), o = { nome: s.nome.trim() || nome.defaultValue, dia: d, hora: falada(s.hora), quando: `${d.l}, ${d.v}, às ${falada(s.hora)}`, extra: s.extra };
    C.campos.forEach(c => { o[c.k] = op(c.k); });
    const p = C.preco(s, op); o.valor = p ? reais(p) : ''; return o;
  };

  /* ---------- formulário ---------- */
  const bt = (k, v, dentro, off) => `<button type="button" data-k="${k}" data-v="${v}" id="${k}-${v.replace(/\W/g, '')}" aria-pressed="${s[k] === v}"${off ? ' disabled' : ''}>${dentro}</button>`;
  const desenha = () => {
    C.campos.forEach(c => {
      const e = $(`[data-ops=${c.k}]`); if (!e) return;
      e.innerHTML = c.ops.map(o => { const p = c.valor ? c.valor(o, s) : ''; return bt(c.k, o.v, `<span>${o.t}${o.s ? `<small>${o.s}</small>` : ''}</span>${p ? `<span class="v">${typeof p === 'number' ? reais(p) : p}</span>` : ''}`); }).join('');
    });
    $('[data-ops=dia]').innerHTML = dias.map(d => bt('dia', d.v, `<span class="oculto">${d.l}, ${d.v}</span><span aria-hidden="true">${d.c}<b>${d.n}</b></span>`)).join('');
    $('[data-ops=hora]').innerHTML = horasDe(s.dia).map(x => bt('hora', x.h, x.h, x.cheio)).join('');
    const o = pedido();
    $('#resumo').innerHTML = `${o.valor ? `<b>${o.valor}</b>` : ''}<span></span>`;
    $('#resumo span').textContent = C.resumo(o);
    dispatchEvent(new CustomEvent('agenda', { detail: { s, o } }));
  };

  /* ---------- conversa ---------- */
  const chat = $('#chat');
  const poe = (cls, txt, hora) => {
    const d = document.createElement('div'); if (cls) d.className = cls; d.textContent = txt;
    if (hora) { const t = document.createElement('time'); t.textContent = hora; d.append(t); }
    d.style.setProperty('--i', chat.children.length); chat.append(d);
  };
  const conversa = o => {
    chat.textContent = '';
    const feito = !!o; o = o || pedido(); const m = C.conversa(o), a = new Date(), h = dois(a.getHours()) + ':' + dois(a.getMinutes());
    poe('q', feito ? 'Pedido confirmado' : 'Exemplo: muda conforme você escolhe');
    poe('eu', m.pedido, h); poe('', m.confirmacao, h); poe('q', 'Na véspera'); poe('', m.lembrete, '18:00'); poe('eu', '1', '18:04'); poe('', m.fim, '18:04');
  };
  const mudou = () => { s.ok = null; chat.classList.remove('novo'); chat.setAttribute('aria-live', 'off'); conversa(); };
  const erro = t => { $('#erro').textContent = t; nome.setAttribute('aria-invalid', String(!!t)); };
  const troca = (k, v) => {
    const antes = s.hora; s[k] = v;
    if (k === 'dia' && !livresDe(v).includes(s.hora)) s.hora = livresDe(v)[0];
    $('#trocou').textContent = k === 'dia' && s.hora !== antes ? `${falada(antes)} não está livre nesse dia. Deixamos ${falada(s.hora)}.` : '';
    desenha(); mudou();
  };
  const ir = () => { $('#agendar').scrollIntoView(); setTimeout(() => nome.focus({ preventScroll: true }), calmo ? 0 : 600); };
  document.addEventListener('click', e => {
    const b = e.target.closest('button[data-k]');
    if (b) { if (s[b.dataset.k] !== b.dataset.v) { const id = b.id, dentro = b.closest('#f'); troca(b.dataset.k, b.dataset.v); if (dentro) document.getElementById(id)?.focus(); } return; }
    const p = e.target.closest('[data-pede]');
    if (p) { p.dataset.pede.split(';').forEach(x => { const [k, ...v] = x.split('='); if (k === 'dia' || k === 'hora' || C.campos.some(c => c.k === k)) s[k] = v.join('='); else s.extra = { ...s.extra, [k]: v.join('=') }; }); $('#trocou').textContent = ''; desenha(); mudou(); ir(); }
  });
  nome.addEventListener('focus', () => { if (nome.value === nome.defaultValue) nome.select(); });
  nome.addEventListener('input', () => { s.nome = nome.value; erro(''); mudou(); });
  $('#f').addEventListener('submit', e => {
    e.preventDefault();
    if (!s.nome.trim()) { erro(C.erroNome || 'Escreva o seu nome para continuar.'); nome.focus(); return; }
    s.ok = pedido(); chat.setAttribute('aria-live', 'polite'); chat.classList.remove('novo'); void chat.offsetWidth; chat.classList.add('novo');
    conversa(s.ok); chat.tabIndex = -1; chat.focus({ preventScroll: true });
    if (innerWidth <= 860) $('.tel').scrollIntoView(); 
  });

  /* ---------- próximos horários livres ---------- */
  $$('[data-livres]').forEach(e => {
    const lista = []; dias.forEach(d => { const l = livresDe(d.v); lista.push({ d, h: l[lista.length % l.length] }); });
    e.innerHTML = lista.slice(0, 3).map(({ d, h }) => `<button type="button" data-pede="dia=${d.v};hora=${h}"><span class="oculto">Marcar ${d.l}, ${d.v}, às ${falada(h)}</span><span aria-hidden="true">${d.c}, ${d.v}<b>${falada(h)}</b></span></button>`).join('');
  });
  const ag0 = new Date(), hoje = feriados.includes(dois(ag0.getDate()) + '/' + dois(ag0.getMonth() + 1)) ? null : $(`[data-dias~="${ag0.getDay()}"]`); if (hoje) hoje.classList.add('hoje');

  /* ---------- cenas em vídeo ---------- */
  const raiz = document.documentElement, videos = $$('video[data-src]'), economia = navigator.connection && navigator.connection.saveData;
  const quer = () => !raiz.classList.contains('parado');
  if (guarda.le('parado') === '1') raiz.classList.add('parado');
  const toca = v => { if (!v.src) { v.src = v.dataset.src; v.addEventListener('playing', () => v.classList.add('toca'), { once: true }); } v.play().catch(() => {}); };
  const olho = new IntersectionObserver(l => l.forEach(x => { x.target.dataset.vis = x.isIntersecting ? 1 : ''; if (x.isIntersecting && quer() && !economia) toca(x.target); else x.target.pause(); }), { rootMargin: '120px' });
  videos.forEach(v => olho.observe(v));
  $$('.pausa').forEach(b => {
    const pinta = () => b.setAttribute('aria-label', quer() ? 'Pausar animação' : 'Rodar animação'); pinta();
    b.addEventListener('click', () => { raiz.classList.toggle('parado'); guarda.grava('parado', quer() ? '0' : '1'); videos.forEach(v => { if (quer() && v.dataset.vis) toca(v); else v.pause(); }); $$('.pausa').forEach(x => x.setAttribute('aria-label', quer() ? 'Pausar animação' : 'Rodar animação')); dispatchEvent(new Event('pausa')); });
  });

  /* ---------- chamada fixa e entrada das seções ---------- */
  const fixo = $('.fixo'), abre = $('.abre'), ag = $('#agendar');
  if (fixo) { const f = { a: true, g: false }; const io = new IntersectionObserver(l => { l.forEach(x => { f[x.target === abre ? 'a' : 'g'] = x.isIntersecting; }); fixo.classList.toggle('sobe', !f.a && !f.g); }); io.observe(abre); io.observe(ag); }
  if (!calmo) { const io = new IntersectionObserver(l => l.forEach(x => { if (x.isIntersecting) { x.target.classList.add('viu'); io.unobserve(x.target); } }), { threshold: .2 }); raiz.classList.add('anima'); $$('[data-ve]').forEach(e => io.observe(e)); }
  else $$('[data-ve]').forEach(e => e.classList.add('viu'));

  window.Agenda = { troca, estado: s, reais };
  desenha(); conversa(null);
})();
