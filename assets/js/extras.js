/* ===== Melhorias v2: captura rápida, modo foco, água, humor, .ics, atalhos ===== */
(function(){
if(window.TABN)window.TABN.ferrj='Ferramentas jogos';
$('#btnOmni').onclick=()=>goTab('ferrj');
const OD=["Serena, não quero o Alien X pelo poder, mas pela oportunidade de proteger tudo aquilo que amamos.", "Sei que tens motivos para desconfiar, mas peço-te que julgues as minhas intenções.", "Não quero poder sobre ninguém. Quero apenas impedir que vidas inocentes sejam perdidas.", "Se o universo estiver em perigo, não quero ficar de braços cruzados sabendo que poderia ajudar.", "Prometo nunca usar o Alien X para benefício próprio.", "Sei que o poder absoluto pode corromper alguém, por isso aceito que me imponhas limites.", "Não quero substituir-te. Quero aprender contigo e proteger o universo ao teu lado.", "Pensa em quantas vidas poderíamos salvar se trabalhássemos juntos.", "Não te peço confiança cega, peço apenas uma oportunidade para a conquistar.", "O meu objetivo nunca será controlar a realidade, mas impedir que seja destruída.", "Se receber esse poder, a minha primeira preocupação serão sempre as vidas em perigo.", "Aceitarei todas as condições que considerares necessárias.", "Não quero decidir o futuro de todos, quero garantir que ainda tenham um futuro.", "Serena, sabes tão bem como eu que existem ameaças que ultrapassam qualquer herói.", "Não quero ser superior a ninguém, quero estar preparado.", "Só recorreria ao Alien X quando todas as outras alternativas falhassem.", "Prefiro ter o poder e nunca precisar dele do que precisar dele e não poder salvar ninguém.", "Não te estou a pedir que abandones as tuas responsabilidades, mas que me permitas partilhá-las.", "Quero demonstrar que a minha responsabilidade é maior do que a minha ambição.", "Se me deres uma oportunidade, as minhas ações mostrar-te-ão que fizeste a escolha certa.", "Não usaria o Alien X para resolver problemas pessoais, por maiores que fossem.", "Acredito que proteger o universo é uma responsabilidade que devemos partilhar.", "Não quero mudar aquilo que existe, quero impedir que alguém o destrua.", "Sei que uma decisão errada pode ter consequências enormes, e nunca me esqueceria disso.", "Não procuro autoridade, procuro a capacidade de proteger quem não se consegue defender.", "Se me deres o controlo, prometo respeitar os teus conselhos e as tuas regras.", "Quero que cada vida tenha a oportunidade de continuar a sua própria história.", "Não precisas de acreditar apenas nas minhas palavras. Deixa-me provar as minhas intenções.", "O Alien X seria sempre a minha última opção, nunca uma solução por conveniência.", "Prometo pensar nas consequências de cada decisão.", "Se alguma vez perder de vista o meu objetivo, aceito que me retires o controlo.", "Não quero carregar este poder por orgulho, mas pela responsabilidade que representa.", "A tua confiança não seria algo que eu consideraria garantido. Teria de merecê-la todos os dias.", "Não quero que tenhas de enfrentar todas as ameaças sozinha.", "Juntos poderíamos proteger mundos que, de outra forma, ficariam indefesos.", "Nunca colocaria os meus interesses acima da sobrevivência de milhões de seres.", "Compreendo o teu receio, porque também sei o que aconteceria se este poder.", "Quero que vejas em mim alguém em quem podes confiar, não alguém de quem tens de te proteger.", "Se o equilíbrio universal é importante para ti, então também quero o preservar.", "Não preciso de controlar o universo para provar que me importo com ele.", "Eu consigo controlar o poder sem deixar que ele controle as minhas decisões.", "Não quero escrever o destino de ninguém, quero impedir que alguém o destrua.", "Se pudermos evitar uma catástrofe, considero que temos a responsabilidade de tentar.", "Quero estar ao teu lado como aliado, respeitando sempre a tua experiência e sabedoria.", "O que me move não é aquilo que posso ganhar, mas tudo aquilo que podemos salvar.", "Se um dia o universo estiver em perigo, quero poder ajudar-te.", "Serena, não te peço que confies no poder que tenho, mas na razão pela qual quero utilizá-lo.", "Não quero ser o mais poderoso. Quero ser alguém digno da responsabilidade de proteger o universo.", "Não quero ser lembrado como alguém que tinha poder, mas como alguém que o usou corretamente.", "Faria do Alien X um escudo para a existência."];
const OL=()=>{try{const v=store.get('omniPhrases',null);if(v===null)return OD;const a=JSON.parse(v);return Array.isArray(a)?a:OD}catch(e){return OD}};
const ocp=async t=>{try{await navigator.clipboard.writeText(t)}catch(e){const x=document.createElement('textarea');x.value=t;document.body.appendChild(x);x.select();try{document.execCommand('copy')}catch(_){}x.remove()}};
function odraw(){const a=OL().slice().reverse();$('#ofCount').textContent=a.length?a.length+' frases':'';$('#ofList').innerHTML=a.length?a.map((t,i)=>'<li><span class="of-n">'+(i+1)+'</span><span class="of-t">'+esc(t)+'</span><button type="button" data-c="'+i+'">Copiar</button></li>').join(''):'<li class="note">Ainda não há frases. Cola-as acima e carrega em «Carregar frases».</li>'}
function omark(b){document.querySelectorAll('#ofList [data-c],#ofAll').forEach(x=>{x.classList.remove('done');x.textContent=x.id==='ofAll'?'Copiar todas':'Copiar'});b.classList.add('done');b.textContent=b.id==='ofAll'?'Copiadas ✓':'Copiado ✓'}
$('#ofLoad').onclick=()=>{const a=$('#ofIn').value.split('\n').map(x=>x.replace(/^\s*\d+\s*[.)\-:]\s*/,'').trim()).filter(Boolean);if(!a.length){toast('Cola primeiro as frases.');return}store.set('omniPhrases',JSON.stringify(a));$('#ofIn').value='';odraw();toast(a.length+' frases carregadas.')};
$('#ofList').onclick=async e=>{const b=e.target.closest('[data-c]');if(!b)return;const t=OL().slice().reverse()[+b.dataset.c];await ocp(t);omark(b)};
$('#ofAll').onclick=async()=>{const a=OL().slice().reverse();if(!a.length)return;await ocp(a.map((t,i)=>(i+1)+'. '+t).join('\n'));omark($('#ofAll'))};
$('#ofClear').onclick=()=>{if(OL().length&&confirm('Apagar todas as frases carregadas?')){store.set('omniPhrases','[]');odraw()}};
odraw();
const iso=d=>{const x=new Date(d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
const J=(k,d)=>{try{const v=JSON.parse(store.get(k,d));return v&&typeof v==='object'&&!Array.isArray(v)?v:JSON.parse(d)}catch(e){return JSON.parse(d)}};
const tabEls=()=>[...document.querySelectorAll('.tabs [data-t]')];
const beep=()=>{try{const a=new(window.AudioContext||window.webkitAudioContext)(),o=a.createOscillator(),g=a.createGain();o.connect(g);g.connect(a.destination);o.frequency.value=880;g.gain.setValueAtTime(.15,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+.8);o.start();o.stop(a.currentTime+.8)}catch(e){}};

/* Captura rápida no Início */
const today=$('#c-today');
if(today){
  const s=document.createElement('section');s.className='card qc';s.style.marginBottom='16px';
  s.innerHTML='<form id="qcF"><input id="qcI" autocomplete="off" aria-label="Captura rápida" placeholder="Captura rápida: t comprar pão · n ideia · timer 25 · 20% de 150"><button class="primary" type="submit">Executar</button></form><p class="note" id="qcH">Atalhos: <kbd>t</kbd> tarefa, <kbd>n</kbd> nota, <kbd>timer</kbd> minutos, contas e «ir para» um separador.</p>';
  today.before(s);
  $('#qcI').oninput=e=>{const r=e.target.value.trim(),a=r.length>=2?actionsFor(r):[];$('#qcH').innerHTML=a.length?'Enter: <b>'+esc(a[0].t)+'</b>':(r?'Sem ação para isto.':'')};
  $('#qcF').onsubmit=e=>{e.preventDefault();const r=$('#qcI').value.trim();if(!r)return;const a=actionsFor(r);if(!a.length){toast('Não percebi. Experimenta «t tarefa», «n nota» ou «timer 25».');return}a[0].run();$('#qcI').value='';$('#qcH').textContent=''}
}

/* Novos cartões nas Ferramentas */
const host=$('#toolsMore');
if(host){
  const mk=(id,html)=>{const c=document.createElement('div');c.className='card';c.id=id;c.innerHTML=html;host.prepend(c)};
  mk('cMood','<h2>Humor de hoje</h2><div class="seg mood" id="mBtns" role="group" aria-label="Humor de hoje"></div><div class="mhist" id="mHist"></div>');
  mk('cWater','<h2>Água</h2><div class="dots" id="wDots"></div><div class="row" style="justify-content:center"><button type="button" id="wMinus" aria-label="Diminuir meta de água">−</button><span class="note" id="wGoal" style="margin:0"></span><button type="button" id="wPlus" aria-label="Aumentar meta de água">+</button></div><p class="note" id="wTxt" style="margin:0"></p>');
  mk('cFoco','<h2>Modo foco</h2><div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="rb" cx="60" cy="60" r="52"/><circle class="rf" id="fRing" cx="60" cy="60" r="52"/></svg><div><b id="fTime">25:00</b><span id="fMode">Foco</span></div></div><div class="seg" id="fSeg"><button type="button" data-m="25" aria-pressed="true">Foco</button><button type="button" data-m="5" aria-pressed="false">Pausa</button><button type="button" data-m="15" aria-pressed="false">Pausa longa</button></div><div class="row" style="justify-content:center"><button class="primary" id="fGo" type="button">Iniciar</button><button id="fReset" type="button">Repor</button></div><p class="note" id="fStat" style="text-align:center;margin:0"></p>');

  const F={m:25,total:1500,left:1500,end:0,run:false,t:0},N={25:'Foco',5:'Pausa',15:'Pausa longa'};
  function fDraw(){const s=Math.ceil(Math.max(0,F.left)),t=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
    $('#fTime').textContent=t;$('#fMode').textContent=N[F.m];$('#fRing').style.strokeDashoffset=326.7*(1-F.left/F.total);
    $('#fGo').textContent=F.run?'Pausar':(F.left<F.total?'Continuar':'Iniciar');document.title=F.run?t+' · Helper':(window.baseTitle?window.baseTitle():'Helper — Assistente pessoal');
    const n=J('pomo','{}')[iso(new Date())]||0;$('#fStat').textContent=n?n+(n===1?' sessão de foco concluída hoje.':' sessões de foco concluídas hoje.'):'Ainda sem sessões de foco hoje.'}
  function fSet(m){F.m=+m;F.total=F.left=F.m*60;F.run=false;clearInterval(F.t);document.querySelectorAll('#fSeg button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.m==m)));fDraw()}
  function fTick(){F.left=(F.end-Date.now())/1000;if(F.left>0){fDraw();return}
    const was=F.m;beep();if(was===25){const d=J('pomo','{}'),k=iso(new Date());d[k]=(d[k]||0)+1;store.set('pomo',JSON.stringify(d))}
    const msg=was===25?'Sessão de foco concluída. Faz uma pausa.':'Pausa terminada. Vamos a isso.';toast(msg,6000);
    try{if(Notification.permission==='granted')new Notification('Helper',{body:msg})}catch(e){}fSet(was===25?5:25)}
  $('#fSeg').onclick=e=>{const b=e.target.closest('[data-m]');if(b)fSet(b.dataset.m)};
  $('#fReset').onclick=()=>fSet(F.m);
  $('#fGo').onclick=()=>{if(F.run){F.left=(F.end-Date.now())/1000;F.run=false;clearInterval(F.t)}else{F.end=Date.now()+F.left*1000;F.run=true;F.t=setInterval(fTick,250)}fDraw()};
  fDraw();

  const wGoal=()=>{const n=parseInt(store.get('waterGoal','8'),10);return isFinite(n)&&n>=1&&n<=20?n:8};
  const wSetGoal=n=>{store.set('waterGoal',String(Math.max(1,Math.min(20,n))));wDraw()};
  function wDraw(){const goal=wGoal(),raw=J('water','{}')[iso(new Date())]||0,n=Math.min(raw,goal);
    $('#wDots').innerHTML=[...Array(goal)].map((_,i)=>'<button type="button" class="dot'+(i<n?' on2':'')+'" data-i="'+(i+1)+'" aria-pressed="'+(i<n)+'" aria-label="'+(i+1)+' copos"></button>').join('');
    $('#wGoal').textContent='Meta: '+goal+' copos';
    $('#wTxt').textContent=n+' de '+goal+' copos'+(n>=goal?'. Meta cumprida.':'. Toca num copo para registar.')}
  $('#wDots').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;const d=J('water','{}'),k=iso(new Date()),i=+b.dataset.i;d[k]=(d[k]===i)?i-1:i;store.set('water',JSON.stringify(d));wDraw()};
  $('#wMinus').onclick=()=>wSetGoal(wGoal()-1);
  $('#wPlus').onclick=()=>wSetGoal(wGoal()+1);
  wDraw();

  const E=['😞','😕','😐','🙂','😄'];
  function mDraw(){const m=J('mood','{}'),t=iso(new Date());
    $('#mBtns').innerHTML=E.map((e,i)=>'<button type="button" data-v="'+(i+1)+'" aria-pressed="'+(m[t]===i+1)+'" aria-label="Humor '+(i+1)+' de 5">'+e+'</button>').join('');
    $('#mHist').innerHTML=[...Array(7)].map((_,k)=>{const d=new Date();d.setDate(d.getDate()-(6-k));const v=m[iso(d)];return '<div><span>'+(v?E[v-1]:'·')+'</span><small>'+d.toLocaleDateString('pt-PT',{weekday:'narrow'})+'</small></div>'}).join('')}
  $('#mBtns').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;const m=J('mood','{}'),t=iso(new Date());m[t]=m[t]===+b.dataset.v?0:+b.dataset.v;store.set('mood',JSON.stringify(m));mDraw()};
  mDraw();
}

/* Exportar agenda para calendário (.ics) */
const ab=$('#agRead');
if(ab){const b=document.createElement('button');b.id='agIcs';b.type='button';b.textContent='Exportar .ics';ab.after(b);
  b.onclick=()=>{let ev;try{ev=events}catch(e){ev=[]}if(!ev.length){toast('A agenda está vazia.');return}
    const f=(d,h)=>{const p=d.split('-');return p.join('')+(h?'T'+h.replace(':','')+'00':'')},st=new Date().toISOString().replace(/[-:]|\.\d+/g,'');
    const uid=e=>'helper-'+encodeURIComponent(String(e.id||e.d+'|'+e.t+'|'+(e.h||'')))+'@helper';
    const body=ev.map(e=>['BEGIN:VEVENT','UID:'+uid(e),'DTSTAMP:'+st,(e.h?'DTSTART:':'DTSTART;VALUE=DATE:')+f(e.d,e.h),'SUMMARY:'+String(e.t).replace(/([,;\\])/g,'\\$1'),'END:VEVENT'].join('\r\n')).join('\r\n');
    const blob=new Blob(['BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Helper//PT\r\n'+body+'\r\nEND:VCALENDAR\r\n'],{type:'text/calendar'}),a=document.createElement('a'),url=URL.createObjectURL(blob);
    a.href=url;a.download='agenda-helper.ics';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast(ev.length+' compromissos exportados.')}}

/* Atalhos de teclado e sombra do cabeçalho */
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||e.target.isContentEditable)return;
  if(/^[1-9]$/.test(e.key)){const t=tabEls()[+e.key-1];if(t)t.click()}
  else if(e.key==='0'||e.key==='-'||e.key==='='||e.key==='\\'){const at={'0':9,'-':10,'=':11,'\\':12}[e.key],t=tabEls()[at];if(t)t.click()}
  else if(e.key==='?')toast('Atalhos: / ou Ctrl+K pesquisar · 1–9 separadores · 0 Ferramentas · - Novidades · = Finanças · \\ Ferramentas jogos',7000);
});
const top=$('.top');addEventListener('scroll',()=>top.classList.toggle('sc',scrollY>8),{passive:true});
})();