/* Agendamento simulado. Cada página define window.SITE antes deste arquivo. Nada é enviado. */
{
  const C = window.SITE, $ = i => document.getElementById(i);
  const sem = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], feriados = ['25/12', '01/01'];
  const nomes = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const dois = n => String(n).padStart(2, '0'), falada = h => h.replace(/^0/, '').replace(':00', 'h').replace(':', 'h'), reais = n => 'R$\u00a0' + n, dias = [];
  for (let i = new Date().getHours() < 18 ? 1 : 2; dias.length < 5 && i < 20; i++) {
    const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i);
    const dm = dois(d.getDate()) + '/' + dois(d.getMonth() + 1);
    if (!C.fecha.includes(d.getDay()) && !feriados.includes(dm)) dias.push([dm, sem[d.getDay()], d.getDay() === 6, nomes[d.getDay()]]);
  }
  const s = { nome: $('nome').value, escolha: C.escolha.padrao, serv: C.padrao, dia: dias[0][0], hora: '', ok: null };
  const horas = () => { const i = dias.findIndex(d => d[0] === s.dia); return (dias[i][2] ? C.sabado : C.semana).map((h, j) => [h, (i * 2 + j) % 4 === 0]); };
  const livre = () => horas().find(h => !h[1])[0];
  s.hora = livre();
  const serv = () => C.servicos.find(x => x.id === s.serv);
  const caixa = k => document.querySelector(`[data-k=${k}]`);
  const bt = (k, v, t, sub, off) => `<button type="button" id="${k}-${v.replace(/\W/g, '')}" data-v="${v}" aria-pressed="${s[k] === v}" ${off ? 'disabled' : ''}>${t}${sub ? `<small>${sub}</small>` : ''}</button>`;
  const desenha = () => {
    caixa('escolha').innerHTML = C.escolha.opcoes.map(o => bt('escolha', o[0], o[1], o[2])).join('');
    caixa('serv').innerHTML = C.servicos.map(x => bt('serv', x.id, x.nome, x.preco ? reais(x.preco) : x.tempo)).join('');
    caixa('dia').innerHTML = dias.map(d => bt('dia', d[0], d[1], d[0])).join('');
    caixa('hora').innerHTML = horas().map(h => bt('hora', h[0], h[0], '', h[1])).join('');
    const t = $('total'); t.textContent = serv().preco ? reais(serv().preco) : C.semPreco; t.classList.toggle('frase', !serv().preco);
  };
  const msg = (c, t) => { const d = document.createElement('div'); if (c) d.className = c; d.textContent = t; d.style.setProperty('--i', $('chat').children.length); $('chat').append(d); };
  const pedido = () => { const d = dias.find(x => x[0] === s.dia); return { nome: s.nome.trim() || $('nome').defaultValue, serv: serv(), escolha: C.escolha.opcoes.find(o => o[0] === s.escolha), quando: `${d[3]}, ${d[0]}, às ${falada(s.hora)}`, hora: falada(s.hora), valor: serv().preco ? reais(serv().preco) : '' }; };
  const conversa = o => {
    $('chat').textContent = '';
    if (o) msg('q', 'Agendamento confirmado'); else { o = pedido(); msg('q', 'Exemplo. Confirme e veja com o seu nome.'); }
    const m = C.conversa(o);
    msg('eu', m.pedido); msg('', m.confirmacao); msg('q', 'Na véspera, às 18h'); msg('', m.lembrete); msg('eu', '1'); msg('', m.fim);
  };
  const erro = t => { $('erro').textContent = t; $('nome').setAttribute('aria-invalid', !!t); };
  const mudou = () => { s.ok = null; $('chat').classList.remove('novo'); $('chat').setAttribute('aria-live', 'off'); conversa(); };
  $('f').addEventListener('click', e => {
    const t = e.target.closest('button[data-v]'); if (!t || s[t.parentNode.dataset.k] === t.dataset.v) return;
    const k = t.parentNode.dataset.k, antes = s.hora; s[k] = t.dataset.v;
    if (k === 'dia' && !horas().some(h => h[0] === s.hora && !h[1])) s.hora = livre();
    $('trocou').textContent = k === 'dia' && s.hora !== antes ? `${antes} não está livre nesse dia. Selecionamos ${s.hora}.` : '';
    desenha(); mudou(); $(t.id)?.focus();
  });
  $('nome').addEventListener('focus', e => e.target.select());
  $('nome').addEventListener('input', e => { s.nome = e.target.value; erro(''); mudou(); });
  $('f').addEventListener('submit', e => {
    e.preventDefault();
    if (!s.nome.trim()) { erro('Escreva o seu nome para continuar.'); $('nome').focus(); return; }
    s.ok = pedido(); $('chat').setAttribute('aria-live', 'polite'); $('chat').classList.add('novo');
    conversa(s.ok); $('chat').tabIndex = -1; $('chat').focus({ preventScroll: true }); $('chat').parentNode.scrollIntoView({ block: 'start' });
  });
  const lista = $('lista');
  if (lista) lista.innerHTML = C.servicos.map(x => `<article><h3>${x.nome}</h3><p>${x.desc}</p><span class="tempo">${x.tempo}</span>${x.preco ? `<b class="preco">${reais(x.preco)}</b>` : ''}</article>`).join('');
  desenha(); conversa(null);
}
