const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v===null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
/* Dados guardados com forma inesperada não podem partir a página ao arrancar. */
const asArr=(k,d)=>{try{const v=JSON.parse(store.get(k,JSON.stringify(d)));return Array.isArray(v)?v:d.slice()}catch(e){return d.slice()}};
const asObj=(k,d)=>{try{const v=JSON.parse(store.get(k,JSON.stringify(d)));return v&&typeof v==='object'&&!Array.isArray(v)?v:{...d}}catch(e){return {...d}}};

/* ---- Relógio ---- */
const GREET={pt:['Boa noite','Bom dia','Boa tarde','Boa noite'],en:['Good evening','Good morning','Good afternoon','Good evening'],es:['Buenas noches','Buenos días','Buenas tardes','Buenas noches'],fr:['Bonsoir','Bonjour','Bon après-midi','Bonsoir']};
const greeting=()=>{const h=new Date().getHours(),g=GREET[window.LANG||'pt']||GREET.pt;return h<6?g[0]:h<13?g[1]:h<20?g[2]:g[0]};
const baseTitle=()=>window.LANG==='en'?'Helper — Personal assistant':window.LANG==='es'?'Helper — Asistente personal':window.LANG==='fr'?'Helper — Assistant personnel':'Helper — Assistente pessoal';
window.baseTitle=baseTitle;
function tick(){const d=new Date();$('#clock').textContent=d.toLocaleTimeString(window.LOC||'pt-PT');$('#date').textContent=d.toLocaleDateString(window.LOC||'pt-PT',{weekday:'long',day:'numeric',month:'long',year:'numeric'});$('#greet').textContent=greeting()+(window.UNAME?', '+window.UNAME:'')+'.'}
setInterval(tick,1000);tick();

/* ---- Voz (homem / mulher) ---- */
let voiceOn=store.get('voice2','0')==='1';
let gender=store.get('gender','m');
const synth=window.speechSynthesis;
const orb=on=>$('#orb').classList.toggle('talking',on);
const MALE=/duarte|daniel|ricardo|ant[oó]nio|jo[aã]o|cristiano|luciano|felipe|fernando|tiago|donato|f[aá]bio|humberto|j[uú]lio|nicolau|david|\bmark\b|\bguy\b|ryan|george|james|thomas|\bfred\b|\balex\b|pablo|jorge|diego|oliver|\bmale\b|\bmasc/i;
const FEM=/h[eé]lia|raquel|maria|francisca|joana|catarina|luciana|fernanda|thalita|brenda|elza|giovanna|leila|let[ií]cia|manuela|val[eé]rie|yara|zira|hazel|susan|helena|laura|sabina|paulina|female|femin/i;
const isPt=v=>/^pt/i.test(v.lang);
const isMale=v=>!!v&&MALE.test(v.name)&&!FEM.test(v.name);
const sc=v=>(v.localService?2:0)+(v.lang==='pt-PT'?1:0)-(/online|natural/i.test(v.name)?1:0);
let voices=[];
function pick(g){
  if(!voices.length)return -1;
  const idx=voices.map((v,i)=>i);
  let pool=g==='m'?idx.filter(i=>isPt(voices[i])&&isMale(voices[i])):idx.filter(i=>isPt(voices[i])&&!isMale(voices[i]));
  if(g==='m'&&!pool.length)pool=idx.filter(i=>!isPt(voices[i]));
  if(!pool.length)pool=idx.filter(i=>isPt(voices[i]));
  if(!pool.length)pool=idx;
  return pool.reduce((b,i)=>sc(voices[i])>sc(voices[b])?i:b,pool[0]);
}
function vinfo(){
  const v=voices[+$('#vsel').value],edge=/Edg\//.test(navigator.userAgent);let t;
  if(!v)t='Este aparelho não tem vozes em português, por isso aqui o Helper fica sem voz.';
  else if(gender==='f')t='Voz feminina: '+v.name+'.';
  else if(isMale(v)&&isPt(v))t='Voz masculina: '+v.name+'.';
  else if(isMale(v))t='Voz masculina de outro idioma: '+v.name+'. A pronúncia em português é pior.';
  else t='Este aparelho só tem vozes femininas em português. Uso «'+v.name+'» com o tom bem grave.'+(edge?' No Edge costuma haver a voz Duarte: procura-a na lista «Voz do aparelho».':' Abre este site no Microsoft Edge, que costuma trazer a voz masculina Duarte, ou marca «Permitir voz masculina de outro idioma».');
  $('#vinfo').textContent=t;
}
function applyGender(){
  document.querySelectorAll('[data-g]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.g===gender)));
  const i=pick(gender);if(i>=0)$('#vsel').value=String(i);
  $('#pitch').value=gender==='f'?1.05:(isMale(voices[i])?0.9:0.55);
  $('#rate').value=gender==='f'?1:0.92;
  vinfo();
}
function loadVoices(){
  const all=synth?synth.getVoices():[];
  const xm=$('#chkAnyMale').checked?all.filter(v=>!isPt(v)&&isMale(v)):[];
  voices=[...all.filter(isPt),...xm];
  $('#vsel').innerHTML=voices.map((v,i)=>`<option value="${i}">${esc(v.name)} (${esc(v.lang)})</option>`).join('')||'<option value="-1">Sem vozes em português</option>';
  applyGender();
}
$('#chkRobot').checked=store.get('robot','1')==='1';
$('#chkRobot').onchange=()=>store.set('robot',$('#chkRobot').checked?'1':'0');
$('#chkAnyMale').checked=store.get('anymale','0')==='1';
$('#chkAnyMale').onchange=()=>{store.set('anymale',$('#chkAnyMale').checked?'1':'0');loadVoices()};
$('#vsel').onchange=vinfo;
if(synth){loadVoices();synth.onvoiceschanged=loadVoices}else applyGender();
function speak(t,force){
  if((!voiceOn&&!force)||!synth||!t)return;
  synth.cancel();
  const robot=$('#chkRobot').checked;
  const parts=robot?(t.match(/[^.!?;:,]+[.!?;:,]?/g)||[t]).flatMap(s=>{const w=s.trim().split(/\s+/).filter(Boolean),o=[];for(let i=0;i<w.length;i+=3)o.push(w.slice(i,i+3).join(' '));return o}):[t];
  const v=voices[+$('#vsel').value],p=Math.max(0.1,+$('#pitch').value*(robot?0.88:1)),r=+$('#rate').value*(robot?0.92:1);
  parts.forEach((x,k)=>{
    const u=new SpeechSynthesisUtterance(x);u.lang=v?v.lang:'pt-PT';if(v)u.voice=v;u.pitch=p;u.rate=r;
    if(k===0)u.onstart=()=>orb(true);
    if(k===parts.length-1)u.onend=u.onerror=()=>orb(false);
    synth.speak(u);
  });
}
const speakNow=t=>speak(t,true);
const stopSpeaking=()=>{if(synth)synth.cancel();orb(false)};
function renderVoice(){const b=$('#btnVoice');b.textContent=voiceOn?'Voz ligada':'Voz desligada';b.className=voiceOn?'on':'off'}
$('#btnVoice').onclick=()=>{voiceOn=!voiceOn;store.set('voice2',voiceOn?'1':'0');if(!voiceOn)stopSpeaking();renderVoice()};
$('#btnStop').onclick=stopSpeaking;
$('#btnTest').onclick=()=>{speakNow('Olá. Sou o Helper. Todos os sistemas estão operacionais.')};
document.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{gender=b.dataset.g;store.set('gender',gender);applyGender();speakNow(gender==='m'?'Voz masculina ativada.':'Voz feminina ativada.')});
renderVoice();

/* ---- Perguntar ao Helper ---- */
let SYS='És o Helper, um assistente pessoal. Responde em português de Portugal, de forma clara e curta. Se tiveres ferramentas de pesquisa, usa-as; caso contrário, avisa com honestidade que podes não ter dados atuais (tempo, notícias, resultados) e nunca inventes. Tens acesso à agenda e às tarefas do utilizador (indicadas abaixo): usa-as quando a pergunta for sobre compromissos, tarefas ou o que vem a seguir.';
let sample=null,ctl=null,hist=[];
const sampleReady=(async()=>{try{const s=await window.claude?.use('sample');if(s)sample=s}catch(e){}if(!sample&&window.claude)$('#aiNote').hidden=false})();
const fmt=t=>esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
function attachCopy(out,text){
  const host=$(out);if(!host||!text)return;
  host.querySelectorAll('.copyans').forEach(b=>b.remove());
  const b=document.createElement('button');b.type='button';b.className='mini copyans';b.textContent='Copiar resposta';
  b.onclick=async()=>{const ok=await copyText(String(text).replace(/\*\*/g,''));toast(ok?'Resposta copiada.':'Não consegui copiar sozinho. Seleciona o texto e usa Ctrl+C.')};
  host.appendChild(b);
}
async function ask(q,out='#ans'){
  if(!q)return;
  await sampleReady;
  if(!sample){$('#aiNote').hidden=false;return}
  if(ctl)ctl.abort();ctl=new AbortController();stopSpeaking();
  hist.push({role:'user',content:q});hist=hist.slice(-6);while(hist[0]&&hist[0].role!=='user')hist.shift();
  const input=hist.map((m,i)=>i===0?{...m,content:SYS+'\n\n'+ctxAgenda()+'\n\nPergunta: '+m.content}:m);
  $(out).innerHTML='<span class="note">A pensar...</span>';
  try{
    const r=await sample(input,{cache:false,signal:ctl.signal,onText:({text})=>{$(out).innerHTML=fmt(text)}});
    $(out).innerHTML=fmt(r.text);hist.push({role:'assistant',content:r.text});speak(r.text.replace(/\*\*/g,''));attachCopy(out,r.text);
  }catch(e){
    hist.pop();if(e&&e.name==='AbortError')return;
    $(out).innerHTML='<span class="err">'+(e&&e.code==='rate_limited'?'Muitos pedidos seguidos. Espera um pouco e tenta outra vez.':e&&e.code==='not_granted'?'Sem permissão para usar a IA. Aceita o pedido de autorização e tenta de novo.':e&&/demorou/.test(e.message||'')?esc(e.message):'Não consegui responder agora. Tenta outra vez.')+'</span>';
  }
}
$('#form').onsubmit=e=>{e.preventDefault();const q=$('#q').value.trim();if(q){window.lastAsk=q;pushRecent(q);ask(q);$('#q').value='';setWeb()}};
const setWeb=()=>{$('#web').href='https://duckduckgo.com/?q='+encodeURIComponent(($('#q').value.trim()||window.lastAsk||''));if(window.setAis)setAis()};
$('#q').oninput=setWeb;
['Explica-me como funciona um buraco negro','Ideias para o jantar de hoje','Como se diz «bom dia» em japonês?'].forEach(t=>{
  const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=()=>ask(t);$('#chips').appendChild(b)});

/* ---- Dados de referência (recolhidos em outubro de 2026; podem estar desatualizados) ---- */
const DATA={atualizado:'17/10/2026',
tempo:{local:'Lisboa',agora:17,cond:'céu limpo',dias:[['Qui 15',23,15,10],['Sex 16',22,14,60],['Sáb 17',18,9,20],['Dom 18',14,6,5],['Seg 19',13,5,10],['Ter 20',11,6,10],['Qua 21',11,6,15],['Qui 22',13,6,10]]},
noticias:[
 {t:'Orçamento do Estado para 2027 já está no Parlamento',r:'O Governo entregou a proposta a 8 de outubro. O debate na generalidade é a 27 e 28 de outubro e a votação final global está marcada para 24 de novembro.',f:'Dnoticias',d:'8 out',u:'https://www.dnoticias.pt/2026/10/8/508217-governo-aprovou-proposta-em-conselho-de-ministros/'},
 {t:'Abstenção do PS garante a viabilização do Orçamento',r:'O Chega critica duramente o documento e a oposição aponta a falta de medidas contra o aumento do custo de vida.',f:'Dnoticias',d:'9 out',u:'https://www.dnoticias.pt/2026/10/9/508327-primeiro-ministro-regressa-hoje-ao-parlamento-um-dia-depois-da-entrega-do-oe2027/'},
 {t:'Contas: crescimento de 2,1% e excedente em 2027',r:'A proposta prevê que a economia cresça 2,3% este ano e 2,1% em 2027, com um excedente orçamental de 0,1% no próximo ano.',f:'Dnoticias',d:'9 out',u:'https://www.dnoticias.pt/2026/10/9/508327-primeiro-ministro-regressa-hoje-ao-parlamento-um-dia-depois-da-entrega-do-oe2027/'},
 {t:'Visita rápida de Marco Rubio a Portugal',r:'O secretário de Estado norte-americano reuniu-se com o primeiro-ministro e com o ministro dos Negócios Estrangeiros, na véspera do debate quinzenal.',f:'Dnoticias',d:'9 out',u:'https://www.dnoticias.pt/2026/10/9/508327-primeiro-ministro-regressa-hoje-ao-parlamento-um-dia-depois-da-entrega-do-oe2027/'}
],
gratis:[
 {n:'Out of Sight',w:'Epic Games Store (PC)',i:'Grátis até quinta, 15 de outubro, às 16:00 (hora de Lisboa). Valia cerca de 14 €.'},
 {n:'TerraScape',w:'Epic Games Store (PC)',i:'Grátis até quinta, 15 de outubro, às 16:00 (hora de Lisboa). Valia cerca de 15 €.'},
 {n:'The Big Con',w:'Epic Games Store (telemóvel)',i:'Grátis no telemóvel até 15 de outubro.'},
 {n:'Agent A: A puzzle in disguise e Bad Cheese',w:'Epic Games Store (PC)',i:'São os próximos grátis, de 15 a 22 de outubro.'},
 {n:'Prime Gaming',w:'Amazon (conforme a região)',i:'Saem jogos novos todas as quintas. Previstos: Vampire: The Masquerade – Swansong a 15 de outubro e Ad Infinitum a 22.'}
],
fontes:{noticias:'https://www.dnoticias.pt',jogos:'https://www.videogameschronicle.com/guide/upcoming-game-release-dates-schedule/',gratis:'https://www.talkesport.com/guides/free-games-october-2026-epic-steam-prime-luna/'}};

/* ---- Separadores ---- */
const stamp=`<p class="stamp">Dados de referência de ${DATA.atualizado} (podem estar desatualizados). Para obter informação atual, carrega em «Atualizar» ou escreve no chat: «atualiza o Helper».</p>`;
const T=DATA.tempo;
$('#h-tempo').textContent='Tempo em '+T.local;
$('#c-tempo').innerHTML=`<div class="big">${T.agora}°C</div><p class="note" style="margin-top:6px">${esc(T.cond)} neste momento</p><div class="days">${T.dias.map(d=>`<div class="day"><b>${d[0]}</b>${d[1]}° / ${d[2]}°<br><small>chuva ${d[3]}%</small></div>`).join('')}</div>${stamp}`;
$('#c-noticias').innerHTML=`<p class="note" style="margin:0 0 4px">Não consegui confirmar as manchetes de hoje. Estas são as notícias mais recentes que verifiquei (8 e 9 de outubro).</p>`+DATA.noticias.map(n=>`<div class="item"><b>${esc(n.t)}</b><p>${esc(n.r)}</p><small>${esc(n.f)}, ${esc(n.d)} · <a href="${esc(n.u)}" target="_blank" rel="noopener">ler a fonte</a></small></div>`).join('')+stamp;
const iso=d=>d.toLocaleDateString('sv-SE');
const isoOf=iso;
const MN=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const KEYS=['2026-06','2026-07','2026-08','2026-09','2026-10','2026-11','2026-12','2027-01','2027-02','2027-03','tbc'];
const REL={
'2026-06':['3|Final Fantasy VII Rebirth|Switch 2','4|The 7th Guest Remake|PC, PS5, Xbox, Switch, Switch 2','8|Solarpunk|PC, PS5, Xbox, Switch 2','23|Wanderstop|Switch, Switch 2','25|Dead or Alive 6 Last Round|PS5, Xbox, PC','25|Star Fox|Switch 2','3|eFootball Kick Off!|Switch 2','4|House Flipper Remastered Collection|PC, PS5, Xbox','4|River City Saga: Journey to the West|PC, PS5, Switch','11|Frog Sqwad|Xbox, PC','17|Denshattack!|PC, PS5, Xbox, Switch 2','18|And Roger|Switch 2','18|The Adventures of Elliot: The Millennium Tales|Switch 2','18|R-Type Tactics I – II Cosmos|Xbox, PS5, PS4, Switch, Switch 2, PC','18|Soccer Kid Collection|Xbox, PS5, PS4, Switch, PC','23|Destroy All Humans! (2020)|Switch 2'],
'2026-07':['1|High on Life 2|Switch 2','2|Avatar Legends: The Fighting Game|PS5, Xbox, Switch, Switch 2, PC','9|Assassin’s Creed Black Flag Resynced|PS5, Xbox, PC','9|Granblue Fantasy: Relink – Endless Ragnarok|PS5, Switch 2, PC','10|Digimon Story Time Stranger|Switch, Switch 2','23|Splatoon Raiders|Switch 2','23|Disgaea Mayhem|PS5, Switch, Switch 2, PC','2|Rhythm Heaven Groove|Switch 2','13|Ascend to Zero|Xbox, PC','14|D-Topia|PC, PS5, Switch, Switch 2, Xbox','14|Wabisabi SushiDerby|PC, Switch','16|Culdcept Begins|Switch 2, PC','16|Warhammer 40,000: Speed Freaks|Xbox, PS5'],
'2026-08':['4|Beast of Reincarnation|PS5, Xbox, PC','6|Marvel Tokon: Fighting Souls|PS5, PC','13|Wild Blue Skies|PS5, Xbox, PC','14|Grave Seasons|PS5, Xbox, Switch, PC','27|Metal Gear Solid: Master Collection Vol. 2|PS5, Xbox, Switch, Switch 2, PC','28|Captain Tsubasa II: World Fighters|PS5, Xbox, Switch, PC'],
'2026-09':['3|The Blood of the Dawnwalker|PS5, Xbox, PC','8|Halloween: The Game|PS5, Xbox, PC','15|Marvel’s Wolverine|PS5','22|Dune: Awakening|PS5, Xbox','24|Control Resonant|PS5, Xbox, PC','24|Silent Hill Townfall|PS5, PC','25|Onimusha: Way of the Sword|PS5, Xbox, PC','28|Ace Combat 8: Wings of Theve|PS5, Xbox, PC','15|Destroy All Humans 2: Reprobed|Switch 2','24|Dragon Quest XI S: Echoes of an Elusive Age – Definitive Edition|Switch 2','24|Hell is Us|Switch 2'],
'2026-10':['1|Dynasty Warriors 3: Complete Edition Remastered|PS5, Xbox, Switch 2, PC','1|End of Abyss|PS5, Xbox, PC','1|Ghost of Yotei – Echoes of Sekigahara|PS5','1|Octopath Traveler 1 & 2|Switch 2','6|Disney Epic Mickey: Rebrushed|Switch 2','6|Gears of War: E-Day|Xbox, PC','6|Star Wars: Galactic Racer|PS5, Xbox, PC','8|Clive Barker’s Hellraiser: Revival|PS5, Xbox, PC','8|Forever Ago|PS5, Xbox, PC, Switch 2','8|Kingdom Hearts Collection|PS5, Xbox, PC, Switch 2','9|Dragon’s Dogma 2: Dark Arisen|PS5, Xbox, PC, Switch 2','13|SpongeBob SquarePants: Titans of the Tide|Switch','13|Planet Zoo 2|PS5, Xbox, PC','13|Valor Mortis|PS5, Xbox, PC','15|Bluey’s Happy Snaps|PS5, PS4, Xbox, PC, Switch, Switch 2','15|Castlevania: Belmont’s Curse|PS5, Xbox, PC','15|It Takes Two|Switch 2','15|Ratatan|PS5, PS4, Xbox, Switch 2','15|Toy Story 3 Complete Edition|PS5, PS4, Xbox, PC, Switch, Switch 2','15|Toy Story: Retro Roundup!|PS5, PS4, Xbox, PC, Switch, Switch 2','16|Resident Evil 2, 3 e 4|Switch 2','16|Tales of Eternia Remastered|PS5, PS4, Xbox, PC, Switch, Switch 2','21|Stupid Never Dies|PS5, PC','22|Fatal Fury: City of the Wolves|Switch 2','22|Final Fantasy Resonance|PS5, Xbox, PC, Switch, Switch 2','22|Nintendo Switch Sports Resort|Switch 2','23|Call of Duty: Modern Warfare 4|PS5, Xbox, PC, Switch 2','23|One Piece: Grand Gourmet|PC, Switch, Switch 2','27|Minecraft|Switch 2','29|Hello Kitty Party Land|Switch, Switch 2','29|Phantom Blade Zero|PS5, PC','29|The Wolf Among Us Remastered|PS5, Xbox, PC, Switch, Switch 2'],
'2026-11':['5|The Legend of Zelda: Ocarina of Time (remake)|Switch 2','5|Edge of Memories|PS5, Xbox, PC','5|Marvel’s Guardians of the Galaxy Encore Edition|Switch 2','6|Stellar Blade|Switch 2','12|Metaphor: ReFantazio|Switch 2','12|Pikmin 4: Edição Switch 2 + Dandori Academy|Switch 2','12|Sonic Pico Park|PS5, Xbox, PC, Switch, Switch 2','19|Grand Theft Auto 6|PS5, Xbox'],
'2026-12':['1|Hela|PS5, Xbox, PC, Switch 2','2|The Ascent Ultimate Edition|Switch 2','3|Aeterna Lucis|PS5, Xbox, PC, Switch','3|Dragon Quest Monsters: The Withered World|PS5, Xbox, PC, Switch, Switch 2','3|Rayman Legends Retold|PS5, Xbox, PC, Switch 2','3|Warhammer 40,000: Dawn of War IV|PC','3|Xenoblade Chronicles 3 – Edição Switch 2|Switch 2','4|Monster Hunter Wilds|Switch 2','10|Attack on Titan 3|PS5, Xbox, PC, Switch 2','10|Professor Layton and the New World of Steam|PS5, PC, Switch, Switch 2','10|Stage Tour|PS5, Xbox, PC, Switch 2','11|Path of Exile II|PS5, Xbox, PC'],
'2027-01':['28|Metroid Ravenous|Switch 2'],'2027-02':[],'2027-03':['|Kirby and the World Beyond (primavera de 2027)|Switch 2'],
'tbc':['|At Fate’s End|PS5, Xbox, PC','|The Duskbloods|Switch 2','|The Eternal Life of Goldman|PS5, Xbox, PC, Switch','|Fate Trigger|PS5, Xbox, PC','|Kena: Scars of Kosmora|PS5, PC','|Mudang: Two Hearts|PS5, Xbox, PC','|Vaunted|Xbox, PC','|Warhammer Survivors|PC','|Witchbrook|Xbox, PC, Switch']};
const PASSADO='Datas previstas quando recolhi a informação (junho). Algumas podem ter mudado, e só listo os títulos principais.';
const NOTAS={'2026-06':PASSADO,'2026-07':PASSADO,'2026-08':PASSADO,'2026-09':PASSADO,'2026-10':'Lista recolhida a 28 de setembro. Datas podem mudar.','2026-11':'As datas podem mudar, sobretudo a do GTA 6.','2026-12':'As datas podem mudar.','2027-01':'Metroid Ravenous foi anunciado no Nintendo Direct de setembro. As datas podem mudar.','2027-02':'Ainda sem datas confirmadas.','2027-03':'Ainda sem datas confirmadas. Segundo rumores, o GTA 6 chega ao PC até ao fim de março de 2027 (não confirmado).','tbc':'Jogos previstos para 2026 mas sem dia anunciado.'};
const label=k=>k==='tbc'?'Sem data confirmada (2026)':MN[+k.slice(5)-1][0].toUpperCase()+MN[+k.slice(5)-1].slice(1)+' '+k.slice(0,4);
let mi=Math.max(0,KEYS.indexOf(iso(new Date()).slice(0,7)));
$('#msel').innerHTML=KEYS.map((k,i)=>`<option value="${i}">${label(k)}</option>`).join('');
let relF=store.get('relf','all');const RE={ps:/PS/,xb:/Xbox/,nx:/Switch/,pc:/PC/};const relOk=p=>relF==='all'||RE[relF].test(p);
const PER=10;let pg=0;
const chips=p=>p.split(', ').map(x=>`<span class="pl ${/PS/.test(x)?'ps':/Xbox/.test(x)?'xb':/Switch/.test(x)?'nx':/PC/.test(x)?'pc':''}">${esc(x)}</span>`).join('');
function renderJogos(){
  const k=KEYS[mi],hoje=iso(new Date());
  $('#msel').value=String(mi);$('#mprev').disabled=mi===0;$('#mnext').disabled=mi===KEYS.length-1;
  const all=REL[k].map(s=>s.split('|')).filter(x=>relOk(x[2])).sort((a,b)=>(+a[0]||99)-(+b[0]||99));
  const pages=Math.max(1,Math.ceil(all.length/PER));pg=Math.min(pg,pages-1);
  const rows=all.slice(pg*PER,pg*PER+PER).map(([d,n,p])=>{
    const dt=d?k+'-'+d.padStart(2,'0'):'',past=dt&&dt<hoje;
    return `<div class="item rel${past?' past':''}"><div class="dbox">${d?`<b>${+d}</b><span>${MN[+k.slice(5)-1].slice(0,3)}</span>`:'<b>?</b><span>data</span>'}</div><div><b>${esc(n)}</b><div>${chips(p)}${past?'<span class="tag">já saiu</span>':''}</div></div></div>`}).join('');
  $('#c-jogos').innerHTML=`<h3 class="mt">${label(k)} <span class="cnt">${all.length} lançamentos</span></h3>`+(rows||'<p class="note">Ainda não há datas confirmadas para este mês.</p>');
  $('#pager').hidden=pages<2;$('#pginfo').textContent=`Página ${pg+1} de ${pages}`;$('#pgprev').disabled=pg===0;$('#pgnext').disabled=pg>=pages-1;
  $('#c-jnote').innerHTML=`<p class="note">${esc(NOTAS[k])} <a href="https://www.videogameschronicle.com/guide/upcoming-game-release-dates-schedule/" target="_blank" rel="noopener">Fonte: VGC</a></p>`+stamp;
}
const go=f=>{pg=0;f();renderJogos()};
$('#mprev').onclick=()=>go(()=>{mi=Math.max(0,mi-1)});
$('#mnext').onclick=()=>go(()=>{mi=Math.min(KEYS.length-1,mi+1)});
$('#msel').onchange=()=>go(()=>{mi=+$('#msel').value});
$('#mhoje').onclick=()=>go(()=>{mi=Math.max(0,KEYS.indexOf(iso(new Date()).slice(0,7)))});
$('#pgprev').onclick=()=>{pg=Math.max(0,pg-1);renderJogos()};
$('#pgnext').onclick=()=>{pg++;renderJogos()};
renderJogos();
$('#c-gratis').innerHTML=DATA.gratis.map(g=>`<div class="item"><b>${esc(g.n)}</b><small>${esc(g.w)}</small><p>${esc(g.i)}</p></div>`).join('')+`<p class="note"><a href="${esc(DATA.fontes.gratis)}" target="_blank" rel="noopener">Ver a lista completa</a>. As ofertas mudam à quinta-feira.</p>`+stamp;

const TXT={
 tempo:()=>{const s=T.dias.find(x=>x[0].startsWith('Sáb')),m=T.dias.find(x=>x[0].startsWith('Dom'));return `Tempo em ${T.local}. Neste momento, ${T.cond} e ${T.agora} graus. Hoje, máxima de ${T.dias[0][1]} e mínima de ${T.dias[0][2]}, com ${T.dias[0][3]} por cento de probabilidade de chuva.`+(s?` Sábado fica mais fresco, com ${s[1]} graus e ${s[3]} por cento de chuva.`:'')+(m?` No domingo a mínima desce aos ${m[2]} graus.`:'')},
 noticias:()=>'Notícias mais recentes que verifiquei. '+DATA.noticias.map(n=>n.t+'. '+n.r).join(' '),
 jogos:()=>{const k=KEYS[mi];return label(k)+'. '+REL[k].filter(s=>relOk(s.split('|')[2])).slice(0,12).map(s=>{const[d,n]=s.split('|');return (d?'dia '+d+': ':'')+n}).join('. ')+'.'},
 gratis:()=>'Jogos grátis. '+DATA.gratis.map(g=>`${g.n}, ${g.w}. ${g.i}`).join(' ')
};
const UPD={
consolas:[
 {p:['ps'],c:'PlayStation 5',v:'26.06-14.00.00',d:'16 set 2026',t:'A opção de qualidade de imagem PSSR melhorada passa a vir ligada por defeito na PS5 Pro. Em todas as PS5 aparece o nome de quem fala no chat de voz, há um widget de Atividade da Comunidade (Em alta e Top 10) e, nalgumas regiões, uma opção para desligar o Bluetooth.',u:'https://www.slashgear.com/2274264/playstation-5-new-features-september-2026-update/'},
 {p:['xb'],c:'Xbox',v:'Atualização de agosto',d:'12 ago 2026',t:'Dá para começar a jogar pela nuvem enquanto o jogo atualiza, restaurar saves da nuvem, ver pop-ups de conquistas do Xbox 360 e gerir melhor a lista de desejos.',u:'https://bgr.com/2236577/new-xbox-features-august-2026-update'},
 {p:['xb'],c:'Xbox',v:'Atualização de julho (10.0.26100.8866)',d:'jul 2026',t:'Gamertags com até 15 caracteres, mais personalização da biblioteca e do perfil e notas de versão acessíveis no ecrã inicial.',u:'https://www.neowin.net/news/new-xbox-console-update-brings-longer-gamertags-library-customization-and-more/'},
 {p:['xb'],c:'Xbox',v:'Atualização de outubro (em teste)',d:'Insiders',t:'Em teste para os Insiders: Remote Play em 1440p e escolha da animação de arranque. Ainda não é a versão final.',u:'https://playday.one/2026/09/09/1440p-remote-play-ability-to-choose-boot-animation-more-coming-to-xbox/'},
 {p:['nx'],c:'Nintendo Switch e Switch 2',v:'22.1.0',d:'7 abr 2026',t:'Correções de erros e mais estabilidade. É a versão mais recente que consegui confirmar, pode já haver uma mais nova.',u:'https://www.nintendo.com/en-gb/Support/Troubleshooting/Nintendo-Switch-System-Update-Information-1445507.html'}
],
jogos:[
 {p:['nx'],c:'Mario Kart World',v:'Atualização gratuita',d:'set 2026',t:'Chegam pistas clássicas da SNES, segundo as notícias do Nintendo Direct de setembro.',u:'https://pulse.byoviral.com/trend/2026-09-09/every-new-announcement-at-the-september-2026-nintendo-direct'},
 {p:['pc','ps','xb','nx'],c:'The Witcher 3',v:'Atualização Remastered',d:'há cerca de 2 semanas',t:'Para PC, PS5, Xbox e Switch 2. O VGC publicou um guia com as horas de lançamento e o tamanho do ficheiro.',u:'https://www.videogameschronicle.com/guide/witcher-3-remastered-release-times-in-your-time-zone-and-update-file-size/'},
 {p:['pc','ps','xb','nx'],c:'Dragon’s Dogma 2',v:'Expansão Dark Arisen',d:'9 out 2026',t:'Nova expansão para PC, PS5, Xbox e Switch 2.',u:'https://www.videogameschronicle.com/guide/dragons-dogma-2-guides-hub/'},
 {p:['xb','pc'],c:'Gears of War: E-Day',v:'Problemas de ligação',d:'out 2026',t:'A Coalition disse que o jogo teve problemas de ligação depois de um ataque DDoS.',u:'https://www.videogameschronicle.com/news/gears-of-war-e-day-suffered-connection-issues-after-being-hit-by-a-ddos-attack-the-coalition-says/'}
]};
const updCard=x=>`<div class="item"><div class="uh"><b>${esc(x.c)}</b><span class="tag">${esc(x.v)}</span><span class="tag">${esc(x.d)}</span></div><p>${esc(x.t)}</p><small><a href="${esc(x.u)}" target="_blank" rel="noopener">ler a fonte</a></small></div>`;
let updF=store.get('updf','all');
const updOk=x=>updF==='all'||x.p.includes(updF);
function renderUpd(){
  const cs=UPD.consolas.filter(updOk),js=UPD.jogos.filter(updOk);
  $('#c-upd').innerHTML='<h3 class="mt">Consolas</h3>'+(cs.length?cs.map(updCard).join(''):'<p class="note">Sem atualizações de consola para esta plataforma.</p>')+'<h3 class="mt">Jogos</h3>'+(js.length?js.map(updCard).join(''):'<p class="note">Sem atualizações de jogos para esta plataforma.</p>')+'<p class="note">São as atualizações mais relevantes que consegui confirmar. Para ver todos os patches, abre as notas de versão oficiais de cada jogo ou consola.</p>'+stamp;
}
renderUpd();
TXT.upd=()=>'Atualizações de consolas. '+UPD.consolas.filter(updOk).map(x=>`${x.c}: ${x.v}. ${x.t}`).join(' ')+' Atualizações de jogos. '+UPD.jogos.filter(updOk).map(x=>`${x.c}: ${x.v}. ${x.t}`).join(' ');
let pcDone=asObj('pcdone',{});
const STC={Confirmado:'ok',Verificar:'vf',Cuidado:'cd'};
let devs=asArr('devs',[]);
let curDev=store.get('curdev','');
const TIPOS={pc:'Portátil ou PC',tel:'Telemóvel',tab:'Tablet',con:'Consola',rot:'Router',out:'Outro'};
const DEV_ICON={pc:'💻',tel:'📱',tab:'📟',con:'🎮',rot:'📶',out:'🔧'};
const dnorm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const DEV_CAT=[
 {n:'iPhone 15',t:'tel',m:'Apple iPhone 15',s:'iOS 18'},
 {n:'iPhone 16',t:'tel',m:'Apple iPhone 16',s:'iOS 18'},
 {n:'Samsung Galaxy S24',t:'tel',m:'Samsung Galaxy S24',s:'Android 15 · One UI'},
 {n:'Samsung Galaxy S23',t:'tel',m:'Samsung Galaxy S23',s:'Android 15 · One UI'},
 {n:'Samsung Galaxy A55',t:'tel',m:'Samsung Galaxy A55',s:'Android 15 · One UI'},
 {n:'Google Pixel 8',t:'tel',m:'Google Pixel 8',s:'Android 15'},
 {n:'Google Pixel 8a',t:'tel',m:'Google Pixel 8a',s:'Android 15'},
 {n:'Xiaomi Redmi Note 14',t:'tel',m:'Xiaomi Redmi Note 14',s:'HyperOS · Android 15'},
 {n:'Xiaomi Redmi Note 15 Pro',t:'tel',m:'Xiaomi Redmi Note 15 Pro',s:'HyperOS 3 · Android 16'},
 {n:'OnePlus 12',t:'tel',m:'OnePlus 12',s:'OxygenOS · Android 15'},
 {n:'Motorola Edge 50',t:'tel',m:'Motorola Edge 50',s:'Android 15'},
 {n:'iPad (10.ª geração)',t:'tab',m:'Apple iPad 10.ª geração',s:'iPadOS 18'},
 {n:'iPad Air (M2)',t:'tab',m:'Apple iPad Air M2',s:'iPadOS 18'},
 {n:'Samsung Galaxy Tab S9',t:'tab',m:'Samsung Galaxy Tab S9',s:'Android 15 · One UI'},
 {n:'Xiaomi Pad 6',t:'tab',m:'Xiaomi Pad 6',s:'HyperOS · Android 15'},
 {n:'PlayStation 5',t:'con',m:'Sony PlayStation 5',s:'System software atual'},
 {n:'PlayStation 5 Pro',t:'con',m:'Sony PlayStation 5 Pro',s:'System software atual'},
 {n:'Xbox Series X',t:'con',m:'Microsoft Xbox Series X',s:'Dashboard atual'},
 {n:'Xbox Series S',t:'con',m:'Microsoft Xbox Series S',s:'Dashboard atual'},
 {n:'Nintendo Switch 2',t:'con',m:'Nintendo Switch 2',s:'System software atual'},
 {n:'Nintendo Switch OLED',t:'con',m:'Nintendo Switch OLED',s:'System software atual'},
 {n:'Steam Deck OLED',t:'con',m:'Valve Steam Deck OLED',s:'SteamOS'},
 {n:'ASUS ROG Ally',t:'con',m:'ASUS ROG Ally',s:'Windows 11'},
 {n:'HP Victus 15',t:'pc',m:'HP Victus 15',s:'Windows 11'},
 {n:'Lenovo IdeaPad 3',t:'pc',m:'Lenovo IdeaPad 3',s:'Windows 11'},
 {n:'Lenovo Legion 5',t:'pc',m:'Lenovo Legion 5',s:'Windows 11'},
 {n:'ASUS Vivobook 15',t:'pc',m:'ASUS Vivobook 15',s:'Windows 11'},
 {n:'Acer Aspire 5',t:'pc',m:'Acer Aspire 5',s:'Windows 11'},
 {n:'MacBook Air (M3)',t:'pc',m:'Apple MacBook Air M3',s:'macOS Sonoma'},
 {n:'MacBook Pro (M4)',t:'pc',m:'Apple MacBook Pro M4',s:'macOS Sequoia'},
 {n:'Desktop com Windows 11',t:'pc',m:'PC desktop',s:'Windows 11'},
 {n:'Router TP-Link Archer',t:'rot',m:'TP-Link Archer',s:'Firmware do router'},
 {n:'Router ASUS RT',t:'rot',m:'ASUS RT',s:'Firmware do router'},
 {n:'Router Vodafone',t:'rot',m:'Router Vodafone',s:'Firmware do router'},
 {n:'Router MEO',t:'rot',m:'Router MEO',s:'Firmware do router'},
 {n:'Router NOS',t:'rot',m:'Router NOS',s:'Firmware do router'},
 {n:'Smart TV',t:'out',m:'Televisão inteligente',s:'Firmware do fabricante'},
 {n:'Impressora',t:'out',m:'Impressora',s:'Firmware do fabricante'},
 {n:'Relógio inteligente',t:'out',m:'Smartwatch',s:'Sistema do relógio'}
];
let dvF=store.get('dvf','all');if(!['all','pc','tel','tab','con','rot','out'].includes(dvF))dvF='all';
const TEL=[['Sistema','Procura a atualização do sistema.','Definições, Sobre o telefone, Atualização do sistema.'],['Patch de segurança','Vê a data do patch instalado.','Definições, Sobre o telefone, Versão do Android.'],['Aplicações','Atualiza as apps na loja.','Loja de apps, o teu perfil, Atualizar tudo.'],['Cópia de segurança','Faz uma cópia antes de atualizações grandes.','Definições, Contas e sincronização, Cópia de segurança.']];
const GEN={
 pc:[['Sistema operativo','Procura atualizações do Windows (ou do teu sistema).','Definições, Windows Update, Procurar atualizações.'],['Placa gráfica','Instala o driver mais recente do fabricante da placa.','Abre a aplicação do fabricante (NVIDIA, AMD ou Intel) e vê a versão.'],['Drivers do fabricante','Áudio, Wi-Fi, Bluetooth e chipset.','Usa a ferramenta de suporte do fabricante do portátil.'],['BIOS','Só se o fabricante a recomendar.','Liga o carregador e não desligues durante o processo.']],
 tel:TEL,tab:TEL,
 con:[['Sistema da consola','Atualiza o sistema.','Definições, Sistema, Atualização do sistema.'],['Jogos','Ativa as atualizações automáticas.','Definições, Armazenamento e transferências.'],['Espaço livre','Deixa espaço para patches grandes.','Definições, Armazenamento.']],
 rot:[['Firmware do router','Procura a versão nova no painel do router.','Abre o endereço do router (muitas vezes 192.168.1.1) com a palavra-passe do router.'],['Palavra-passe','Muda a palavra-passe de administração por defeito.','No painel do router, secção Administração.']],
 out:[['Atualizações oficiais','Procura firmware ou software novo.','Site de suporte do fabricante.'],['Notas de versão','Lê o que muda antes de atualizar.','Na página da atualização.']]
};
const srch=m=>'https://duckduckgo.com/?q='+encodeURIComponent(m);
const genItems=d=>GEN[d.tipo].map((g,i)=>({id:'g'+i,n:g[0],v:d.modelo||d.nome,d:'verificar',tag:'Verificar',t:g[1],c:g[2],l:[['Procurar no site oficial',srch((d.modelo||d.nome)+' atualização suporte oficial')]]}));
const allDevs=()=>devs.map(d=>({...d,custom:true,items:genItems(d)}));
const dkey=(dv,id)=>dv.id+':'+id;
function renderPC(){
  const list=allDevs();
  if(!list.length){
    $('#c-pc').innerHTML='<div class="pcn"><h3>Ainda não tens dispositivos</h3><p class="note" style="margin:6px 0 0">Usa a lista acima para adicionar o teu portátil, telemóvel, tablet, consola ou router. As verificações aparecem aqui e ficam guardadas só neste aparelho.</p></div>'+stamp;
    return;
  }
  if(!list.some(d=>d.id===curDev)){curDev=list[0].id;store.set('curdev',curDev)}
  const dv=list.find(d=>d.id===curDev);
  const shown=dvF==='all'?list:list.filter(d=>d.tipo===dvF);
  const pills=shown.length?shown.map(d=>`<button type="button" data-dv="${d.id}" aria-pressed="${d.id===curDev}">${DEV_ICON[d.tipo]||'🔧'} ${esc(d.nome)}</button>`).join(''):'<p class="note" style="margin:0">Ainda não há dispositivos deste tipo. Adiciona um na lista de cima.</p>';
  const intro=dv.custom
   ?`<p class="note" style="margin:0 0 12px">${esc(TIPOS[dv.tipo])}${dv.modelo?' · '+esc(dv.modelo):''}${dv.so?' · '+esc(dv.so):''}. Não tenho versões confirmadas para este dispositivo. Usa as verificações abaixo e pede ao Helper que explique como atualizar.</p><div class="lk" style="margin:0 0 12px"><button type="button" id="devAsk" class="primary">Perguntar ao Helper como atualizar</button><button type="button" id="devDel">Remover dispositivo</button></div><div id="devAns" class="ansbox" aria-live="polite"></div>`
   :'<p class="note" style="margin:0 0 12px">O Helper não vê o que tens instalado, porque um site não tem acesso ao teu dispositivo. Mostro as versões mais recentes que confirmei e como ver a tua.</p>';
  const SI={ok:'M20 6L9 17l-5-5',vf:'M12 8v5M12 16h.01M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0',cd:'M12 3L2 21h20L12 3zM12 10v5M12 18h.01'};
  const cards=dv.items.map(x=>{const k=dkey(dv,x.id),s=STC[x.tag];return `<div class="dc s-${s}"><div class="dc-h"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${SI[s]}"/></svg><div><h3>${esc(x.n)}</h3><div class="dc-m"><span class="dc-s">${x.tag}</span>${esc(x.v)} · ${esc(x.d)}</div></div></div><p class="note">${esc(x.t)}</p><div class="how"><b>Como ver a tua versão:</b> ${esc(x.c)}</div>${x.l.length?`<div class="lk">${x.l.map(l=>`<a class="btn" href="${esc(l[1])}" target="_blank" rel="noopener">${esc(l[0])}</a>`).join('')}</div>`:''}<label class="chk" style="margin-top:10px"><input type="checkbox" data-pc="${k}" ${pcDone[k]?'checked':''}> ${pcDone[k]?'Verificado a '+esc(pcDone[k]):'Marcar como verificado'}</label></div>`}).join('');

  const tips=dv.tipo==='pc'?'<li>Descarrega só dos sites oficiais do fabricante do equipamento ou dos componentes.</li><li>Evita programas «atualizadores de drivers» de terceiros.</li><li>Cria um ponto de restauro e reinicia no fim.</li><li>Faz tudo com o portátil ligado à corrente.</li>':'<li>Atualiza só pelas definições do próprio aparelho ou pelas lojas oficiais.</li><li>Evita instalar ficheiros de atualização de sites desconhecidos.</li><li>Faz uma cópia de segurança antes de mudanças grandes.</li>';
  $('#c-pc').innerHTML=`<div class="devs">${pills}</div>`+intro+cards+`<div class="pcn"><h3>Antes de atualizar</h3><ul class="note" style="margin:6px 0 0;padding-left:18px">${tips}</ul></div>`+stamp;
}
function addDevice(d){
  if(!d)return;
  const dev={id:'d'+Date.now().toString(36),nome:d.nome||d.n,tipo:d.tipo||d.t,modelo:d.modelo||d.m||'',so:d.so||d.s||''};
  devs.push(dev);store.set('devs',JSON.stringify(devs));curDev=dev.id;store.set('curdev',curDev);
  $('#dvCat').value='';$('#dvCatOut').innerHTML='';$('#dvBox').open=false;renderPC();if(typeof renderHome==='function')renderHome();
}
function renderCat(q){
  const box=$('#dvCatOut');if(!box)return;
  const k=dnorm(q||'');
  const list=DEV_CAT.map((d,i)=>({d,i})).filter(x=>!k||dnorm([x.d.n,x.d.m,x.d.s,TIPOS[x.d.t]].join(' ')).includes(k)).slice(0,12);
  box.innerHTML=list.length?list.map(x=>`<button type="button" class="devpick" data-dvp="${x.i}"><span class="dpi" aria-hidden="true">${DEV_ICON[x.d.t]}</span><span class="dpn"><b>${esc(x.d.n)}</b><small>${esc(TIPOS[x.d.t])}${x.d.s?' · '+esc(x.d.s):''}</small></span><span class="dpp">Adicionar</span></button>`).join(''):'<p class="note" style="margin:0">Não encontrei esse modelo. Podes adicioná-lo à mão em baixo.</p>';
}
$('#c-pc').onchange=e=>{const id=e.target.dataset.pc;if(!id)return;if(e.target.checked)pcDone[id]=new Date().toLocaleDateString('pt-PT');else delete pcDone[id];store.set('pcdone',JSON.stringify(pcDone));renderPC();if(typeof renderHome==='function')renderHome()};
$('#c-pc').onclick=e=>{
  const b=e.target.closest('[data-dv]');
  if(b){curDev=b.dataset.dv;store.set('curdev',curDev);renderPC();return}
  if(e.target.id==='devDel'){devs=devs.filter(d=>d.id!==curDev);store.set('devs',JSON.stringify(devs));curDev=devs[0]?.id||'';store.set('curdev',curDev);renderPC();if(typeof renderHome==='function')renderHome();return}
  if(e.target.id==='devAsk'){const d=devs.find(x=>x.id===curDev);if(d)ask(`Como atualizo o meu dispositivo (${TIPOS[d.tipo]}): ${d.modelo||d.nome}${d.so?', sistema '+d.so:''}? Explica em passos curtos, em português de Portugal, como ver a versão instalada e como atualizar com segurança. Diz com honestidade que não sabes qual é a versão mais recente.`,'#devAns')}
};
$('#dvAdd').onclick=()=>{
  const nome=$('#dvNome').value.trim();if(!nome)return;
  addDevice({nome,tipo:$('#dvTipo').value,modelo:$('#dvModelo').value.trim(),so:$('#dvSo').value.trim()});
  ['dvNome','dvModelo','dvSo'].forEach(i=>$('#'+i).value='');
};
$('#dvCatGo').onclick=()=>renderCat($('#dvCat').value);
$('#dvCat').oninput=()=>renderCat($('#dvCat').value);
$('#dvCat').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();renderCat($('#dvCat').value)}};
$('#dvCatOut').onclick=e=>{const b=e.target.closest('[data-dvp]');if(b)addDevice(DEV_CAT[+b.dataset.dvp])};
$('#dvF').onclick=e=>{const b=e.target.closest('[data-df]');if(!b)return;dvF=b.dataset.df;store.set('dvf',dvF);document.querySelectorAll('#dvF [data-df]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.df===dvF)));renderPC()};
document.querySelectorAll('#dvF [data-df]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.df===dvF)));
renderCat('');
renderPC();
TXT.pc=()=>{const dv=allDevs().find(d=>d.id===curDev);return dv?dv.nome+'. '+dv.items.map(x=>`${x.n}: ${x.v}. ${x.t}`).join(' '):'Ainda não adicionei dispositivos. Podes adicionar um na aba Dispositivos.'};
const NJ=[
 {t:'Xbox cria o Xbox Labs',r:'A CEO da Xbox, Asha Sharma, anunciou uma equipa nova para experimentar ideias diferentes, em resposta à vaga de portes e mods feitos com ajuda de IA.',f:'This Week in Video Games',d:'14 out',u:'https://thisweekinvideogames.com/news/'},
 {t:'Showcase ID@Xbox marcado para 20 de outubro',r:'A apresentação de jogos independentes da Xbox vai ser transmitida pela IGN.',f:'This Week in Video Games',d:'14 out',u:'https://thisweekinvideogames.com/news/'},
 {t:'A Nintendo diz que não vai abandonar os jogos físicos',r:'Um responsável da empresa garantiu que não há planos para deixar de lançar jogos em formato físico.',f:'This Week in Video Games',d:'13 out',u:'https://thisweekinvideogames.com/news/'},
 {t:'Xbox sonda a hipótese de exclusivos de consola',r:'Segundo capturas verificadas pelo Windows Central, a Xbox perguntou a alguns Insiders se comprariam mais se os próximos Fallout, The Elder Scrolls e Minecraft fossem exclusivos de consola Xbox.',f:'Gaming Route',d:'15 out',u:'https://gamingroute.com/gaming-news-today/'},
 {t:'Jogos grátis no Game Pass até domingo',r:'Crusader Kings III, Bus Simulator 21 Next Stop, Soccer Story e Ravenswatch ficam grátis até 18 de outubro. NBA 2K27 junta-se a 16 de outubro e The Alters tem um teste grátis de 3 horas.',f:'Gaming Route',d:'15 out',u:'https://gamingroute.com/gaming-news-today/'},
 {t:'PS Plus: jogos de outubro e testes Premium',r:'Entram, entre outros, Mafia: The Old Country, Horizon Forbidden West e Mycopunk. Os assinantes Premium podem experimentar Resonance: A Plague Tale Legacy e Mortal Shell II a partir de 20 de outubro.',f:'GameRant',d:'out',u:'https://gamerant.com/ps-plus-extra-premium-games-october-2026-list'},
 {t:'Steam Next Fest volta a 19 de outubro',r:'Vai haver uma semana inteira de demos grátis.',f:'Gaming Route',d:'15 out',u:'https://gamingroute.com/gaming-news-today/'},
 {t:'Peak chega à PS5, Xbox e Switch 2 a 22 de outubro',r:'A versão de consola traz crossplay e todas as atualizações já lançadas.',f:'Gaming Route',d:'15 out',u:'https://gamingroute.com/gaming-news-today/'},
 {t:'Fire Emblem: Fortune’s Weave ganha passe de expansão',r:'A primeira parte já pode ser comprada na eShop da Switch 2.',f:'Instant Gaming',d:'15 out',u:'https://news.instant-gaming.com/en'},
 {t:'Final Fantasy Resonance tem boa receção',r:'O site Instant Gaming deu 9 em 10 e fala numa campanha de cerca de 25 horas. O pré-carregamento é de 11,8 GB.',f:'Instant Gaming',d:'15 out',u:'https://news.instant-gaming.com/en'},
 {t:'Números: Phasmophobia e Ace Combat 8',r:'O Phasmophobia já vendeu 30 milhões de cópias e o Ace Combat 8 passou o milhão em pouco mais de uma semana.',f:'This Week in Video Games',d:'10 a 12 out',u:'https://thisweekinvideogames.com/news/'}
];
$('#c-gnews').innerHTML=NJ.map(n=>`<div class="item"><b>${esc(n.t)}</b><p>${esc(n.r)}</p><small>${esc(n.f)}, ${esc(n.d)} · <a href="${esc(n.u)}" target="_blank" rel="noopener">ler a fonte</a></small></div>`).join('')+'<p class="note">Notícias recolhidas a 15 de outubro. Resumi cada uma por palavras minhas, o texto completo está na fonte.</p>'+stamp;
TXT.gnews=()=>'Notícias de jogos. '+NJ.slice(0,6).map(n=>n.t+'. '+n.r).join(' ');
TXT.mini=()=>'Arcade do Helper. Onze jogos para jogar no navegador, sem descarregar nada: corrida e luta com o boneco Helper, serpente, memória, pedra papel e tesoura, reação, quiz que gera perguntas uma a uma, adivinha o número, Simon, defesa espacial e dados. Os recordes ficam guardados neste aparelho.';
document.querySelectorAll('.rd').forEach(b=>b.onclick=()=>{speakNow(TXT[b.dataset.r]())});
const tabs=[...document.querySelectorAll('[role=tab]')];
tabs.forEach(b=>{
  if(!b.id)b.id='tab-'+b.dataset.t;
  const panel=document.getElementById('p-'+b.dataset.t);
  if(panel){
    b.setAttribute('aria-controls',panel.id);panel.setAttribute('aria-labelledby',b.id);
    if(!panel.querySelector('.rd')&&!panel.querySelector('#homeRead')){
      const rd=document.createElement('button');rd.type='button';rd.className='rd';rd.textContent='Ler esta aba';
      rd.onclick=()=>{const t=(panel.innerText||'').replace(/\s+/g,' ').trim().slice(0,900);speakNow(t||'Esta aba não tem texto para ler.')};
      const phr=panel.querySelector('.phr')||panel.querySelector('.ph');
      if(phr)phr.appendChild(rd);else panel.insertBefore(rd,panel.firstChild);
    }
  }
  b.tabIndex=b.getAttribute('aria-selected')==='true'?0:-1;
  b.onclick=()=>{tabs.forEach(x=>{const on=x===b;x.setAttribute('aria-selected',String(on));x.tabIndex=on?0:-1});document.querySelectorAll('.panel').forEach(p=>p.hidden=p.id!=='p-'+b.dataset.t);stopSpeaking()};
});

/* ---- Tarefas ---- */
let tasks=asArr('tasks',[]).map(t=>({t:String(t&&t.t||''),d:!!(t&&t.d),due:String(t&&t.due||'')})).filter(t=>t.t);
let tFilter='all',tQ='';
let events=asArr('agenda',[]).map(e=>({id:String(e&&e.id||''),d:String(e&&e.d||''),h:String(e&&e.h||''),t:String(e&&e.t||'')})).filter(e=>e.d&&e.t);
function renderTasks(){
  const t0=isoOf(new Date()),q=dnorm(tQ);
  const list=tasks.map((t,i)=>({t,i})).filter(x=>{
    if(tFilter==='todo')return !x.t.d;
    if(tFilter==='done')return x.t.d;
    return true;
  }).filter(x=>!q||dnorm(x.t.t).includes(q));
  $('#tasks').innerHTML=list.map(x=>`<li${x.t.due&&x.t.due<t0&&!x.t.d?' class="over"':''}><label><input type="checkbox" data-i="${x.i}" ${x.t.d?'checked':''}><span class="${x.t.d?'done':''}">${esc(x.t.t)}</span>${x.t.due?'<span class="tag">'+esc(x.t.due.slice(8)+'/'+x.t.due.slice(5,7))+'</span>':''}</label><button data-x="${x.i}" aria-label="Apagar tarefa">×</button></li>`).join('')||'<li class="note">'+(tasks.length?'Nada corresponde ao filtro ou à pesquisa.':'Sem tarefas. Adiciona a primeira.')+'</li>';
  const todo=tasks.filter(x=>!x.d).length,done=tasks.filter(x=>x.d).length;
  $('#tCount').textContent=todo+' por fazer'+(done?' · '+done+' feitas':'')+(list.length!==tasks.length?' · a mostrar '+list.length:'');
  document.querySelectorAll('#tFilter [data-tf]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tf===tFilter)));
  store.set('tasks',JSON.stringify(tasks));try{renderCal()}catch(e){}if(typeof renderToday==='function')renderToday();
}
const addTask=()=>{const t=$('#tin').value.trim();if(!t)return;tasks.push({t,d:false,due:$('#tdue').value});$('#tin').value='';$('#tdue').value='';renderTasks()};
$('#tadd').onclick=addTask;$('#tin').onkeydown=e=>{if(e.key==='Enter')addTask()};
$('#tasks').onclick=e=>{const x=e.target.dataset.x;if(x!==undefined){tasks.splice(+x,1);renderTasks()}};
$('#tasks').onchange=e=>{const i=e.target.dataset.i;if(i!==undefined){tasks[+i].d=e.target.checked;renderTasks()}};
$('#tFilter').onclick=e=>{const b=e.target.closest('[data-tf]');if(b){tFilter=b.dataset.tf;renderTasks()}};
$('#tSearch').oninput=e=>{tQ=e.target.value;renderTasks()};
$('#tClear').onclick=()=>{const n=tasks.filter(x=>x.d).length;if(!n){toast('Não há tarefas concluídas para limpar.');return}tasks=tasks.filter(x=>!x.d);renderTasks();toast(n===1?'1 tarefa concluída removida.':n+' tarefas concluídas removidas.')};
$('#tSort').onclick=()=>{tasks.sort((a,b)=>{if(!!a.d!==!!b.d)return a.d?1:-1;const ad=a.due||'9999-99-99',bd=b.due||'9999-99-99';return ad.localeCompare(bd)||a.t.localeCompare(b.t,'pt-PT')});renderTasks();toast('Tarefas ordenadas por prazo.')};
$('#tCopy').onclick=async()=>{const t0=isoOf(new Date()),q=dnorm(tQ);
  const list=tasks.filter(t=>tFilter==='todo'?!t.d:tFilter==='done'?t.d:true).filter(t=>!q||dnorm(t.t).includes(q));
  const txt=list.map(t=>(t.d?'[x] ':'[ ] ')+t.t+(t.due?' ('+t.due.split('-').reverse().join('/')+(t.due<t0&&!t.d?', em atraso':'')+')':'')).join('\n')||'Sem tarefas para copiar.';
  const ok=typeof copyText==='function'?await copyText(txt):false;
  toast(ok?(list.length===1?'1 tarefa copiada.':list.length+' tarefas copiadas.'):'Não consegui copiar as tarefas.')};
try{renderTasks()}catch(e){}

/* ---- Temporizador ---- */
let tm=null;
function beep(){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=new C(),o=c.createOscillator();o.connect(c.destination);o.frequency.value=880;o.start();setTimeout(()=>{o.stop();c.close()},600)}catch(e){}}
$('#tstart').onclick=()=>{
  const m=+$('#tmin').value;if(!(m>0))return;clearInterval(tm);const end=Date.now()+m*60000;
  tm=setInterval(()=>{const s=Math.max(0,Math.round((end-Date.now())/1000));$('#tout').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
    if(!s){
      clearInterval(tm);beep();
      const msg='O temporizador de '+m+' minutos terminou.';
      speak(msg);toast(msg,6000);
      try{if(Notification.permission==='granted')new Notification('Helper',{body:msg})}catch(e){}
    }},500);
};
$('#tstop').onclick=()=>{clearInterval(tm);$('#tout').textContent='0:00'};
/* ---- Agenda ---- */
if(!Array.isArray(events))events=[];
const saveEv=()=>store.set('agenda',JSON.stringify(events));
let cm=new Date();cm.setDate(1);let selDay=iso(new Date()),evQ='';
const fmtD=d=>new Date(d+'T12:00').toLocaleDateString('pt-PT',{weekday:'long',day:'numeric',month:'long'});
function renderCal(){
  const y=cm.getFullYear(),m=cm.getMonth();
  $('#ctitle').textContent=MN[m]+' '+y;
  const first=(new Date(y,m,1).getDay()+6)%7,dim=new Date(y,m+1,0).getDate(),hoje=iso(new Date());
  let h=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map(d=>`<div class="ch">${d}</div>`).join('')+'<div></div>'.repeat(first);
  for(let d=1;d<=dim;d++){
    const k=`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const n=events.filter(e=>e.d===k).length+tasks.filter(t=>!t.d&&t.due===k).length;
    h+=`<button type="button" class="cd${k===hoje?' today':''}${k===selDay?' sel':''}" data-k="${k}">${d}${n?'<i></i>':''}</button>`;
  }
  $('#cgrid').innerHTML=h;renderDay();renderEvSearch();
}
function renderEvSearch(){
  const box=$('#evResults');if(!box)return;
  const q=dnorm(evQ);
  if(!q){box.innerHTML='';return}
  const hoje=iso(new Date());
  const all=events.filter(e=>dnorm(e.t||'').includes(q)).sort((a,b)=>(a.d+(a.h||'')).localeCompare(b.d+(b.h||'')));
  const res=all.slice(0,8);
  box.innerHTML=res.length?'<div class="evres">'+res.map(e=>`<button type="button" class="evhit" data-egd="${esc(e.d)}"><b>${esc(e.t)}</b><span>${esc(e.d.split('-').reverse().join('/'))}${e.h?' '+esc(e.h):''}${e.d<hoje?' · passado':''}</span></button>`).join('')+'</div><p class="note" style="margin:4px 0 0">'+all.length+' compromisso'+(all.length===1?' encontrado':'s encontrados')+(all.length>8?' · a mostrar os primeiros 8':'')+'.</p>':'<span>Nenhum compromisso corresponde à pesquisa.</span>';
}
function renderDay(){
  $('#dayt').textContent=fmtD(selDay);
  const evs=events.filter(e=>e.d===selDay).sort((a,b)=>(a.h||'').localeCompare(b.h||''));
  const ts=tasks.filter(t=>!t.d&&t.due===selDay);
  $('#dayev').innerHTML=evs.map(e=>`<li><span>${e.h?`<b>${e.h}</b> `:''}${esc(e.t)}</span><button data-x="${e.id}" aria-label="Apagar">×</button></li>`).join('')+ts.map(t=>`<li><span><span class="tag">tarefa</span>${esc(t.t)}</span></li>`).join('')||'<li class="note">Nada marcado para este dia.</li>';
}
$('#cgrid').onclick=e=>{const k=e.target.closest('[data-k]')?.dataset.k;if(k){selDay=k;$('#evd').value=k;renderCal()}};
$('#cprev').onclick=()=>{cm.setMonth(cm.getMonth()-1);renderCal()};
$('#cnext').onclick=()=>{cm.setMonth(cm.getMonth()+1);renderCal()};
$('#ctoday').onclick=()=>{cm=new Date();cm.setDate(1);selDay=iso(new Date());$('#evd').value=selDay;renderCal()};
$('#dayev').onclick=e=>{const x=e.target.dataset.x;if(x){events=events.filter(v=>v.id!==x);saveEv();renderCal()}};
$('#evSearch').oninput=e=>{evQ=e.target.value;renderEvSearch()};
$('#evResults').onclick=e=>{const b=e.target.closest('[data-egd]');if(!b)return;selDay=b.dataset.egd;cm=new Date(selDay+'T12:00');cm.setDate(1);$('#evd').value=selDay;renderCal()};
$('#evCopy').onclick=async()=>{const list=proximos(12);const txt=list.map(x=>`${x.d.split('-').reverse().join('/')}${x.h?' '+x.h:''} — ${x.t}`).join('\n')||'Sem compromissos próximos.';const ok=typeof copyText==='function'?await copyText(txt):false;toast(ok?(list.length?list.length+' próximos compromissos copiados.':'Sem compromissos para copiar.'):'Não consegui copiar.')};
function addEv(){
  const t=$('#evt').value.trim(),d=$('#evd').value||selDay;if(!t)return;
  events.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),d,h:$('#evh').value,t});
  saveEv();$('#evt').value='';$('#evh').value='';selDay=d;cm=new Date(d+'T12:00');cm.setDate(1);renderCal();
}
$('#evadd').onclick=addEv;$('#evt').onkeydown=e=>{if(e.key==='Enter')addEv()};
function proximos(n=8){
  const hoje=iso(new Date());
  return [...events.filter(e=>e.d>=hoje).map(e=>({d:e.d,h:e.h||'',t:e.t})),...tasks.filter(t=>!t.d&&t.due&&t.due>=hoje).map(t=>({d:t.due,h:'',t:'(tarefa) '+t.t}))].sort((a,b)=>(a.d+a.h).localeCompare(b.d+b.h)).slice(0,n);
}
function textoProximos(){
  const p=proximos(),sem=tasks.filter(t=>!t.d&&!t.due).map(t=>t.t);
  let s=p.length?'Próximos compromissos. '+p.map(x=>`${fmtD(x.d)}${x.h?' às '+x.h:''}: ${x.t}`).join('. ')+'.':'Não tens compromissos marcados.';
  if(sem.length)s+=' Tarefas sem data: '+sem.join(', ')+'.';
  return s;
}
function ctxAgenda(){
  const hoje=iso(new Date());
  const ev=events.filter(e=>e.d>=hoje).sort((a,b)=>(a.d+(a.h||'')).localeCompare(b.d+(b.h||''))).slice(0,40).map(e=>`${e.d}${e.h?' '+e.h:''}: ${e.t}`);
  const ts=tasks.filter(t=>!t.d).map(t=>t.t+(t.due?' (prazo '+t.due+')':''));
  return `Hoje é ${new Date().toLocaleDateString('pt-PT',{weekday:'long',day:'numeric',month:'long',year:'numeric'})} (${hoje}).\nAgenda do utilizador (próximos eventos):\n${ev.join('\n')||'nenhum'}\nTarefas por fazer:\n${ts.join('\n')||'nenhuma'}`;
}
$('#agRead').onclick=()=>{const t=textoProximos();$('#agans').textContent=t;speakNow(t);attachCopy('#agans',t)};
async function agAsk(){
  const q=$('#agq').value.trim();if(!q)return;$('#agq').value='';
  if(!sample){const t=textoProximos();$('#agans').textContent=t;speak(t);attachCopy('#agans',t);return}
  await ask(q,'#agans');
}
$('#agask').onclick=agAsk;$('#agq').onkeydown=e=>{if(e.key==='Enter')agAsk()};
$('#evd').value=selDay;renderCal();
/* ---- Ícones, tema e Início ---- */
const IC={home:'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',tempo:'M7 18a4 4 0 1 1 .9-7.9A5.5 5.5 0 0 1 18.5 11 3.5 3.5 0 0 1 18 18z',mundo:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.5 4 5.6 4 9s-1.5 6.5-4 9c-2.5-2.5-4-5.6-4-9s1.5-6.5 4-9z',noticias:'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M8 9h5M8 13h5',jogos:'M6 9h12a3 3 0 0 1 3 3v3a3 3 0 0 1-5 2l-1-1H9l-1 1a3 3 0 0 1-5-2v-3a3 3 0 0 1 3-3zM8 11v4M6 13h4',upd:'M21 12a9 9 0 1 1-3-6.7M21 4v5h-5',gnews:'M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM16 8a5 5 0 0 1 0 8',gratis:'M3 9h18v4H3zM5 13v8h14v-8M12 9v12',pc:'M3 5h18v11H3zM8 21h8M12 16v5',ferr:'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',desporto:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8l3.5 2.5-1.3 4.1H9.8L8.5 10.5zM12 3v5M15.5 10.5L20 9M14.2 14.6l2.6 3.8M9.8 14.6l-2.6 3.8M8.5 10.5L4 9',build:'M3 21h18M5 21V10M10 21V10M14 21V10M19 21V10M2 10l10-6 10 6z',live:'M3 5h18v12H3zM8 21h8M12 17v4M10 9l5 3-5 3z',nov:'M4 4h16v16H4zM8 8h8M8 12h8M8 16h5',fin:'M3 6h18v12H3zM3 10h18M7 15h4',mini:'M7 8h10a5 5 0 0 1 5 5v2a3 3 0 0 1-5.4 1.8L15 15H9l-1.6 1.8A3 3 0 0 1 2 15v-2a5 5 0 0 1 5-5zM7 11v3M5.5 12.5h3M16 11.5h.01M18 13.5h.01'};
IC.ferrj="M6 12h4M8 10v4M15 13h.01M18 11h.01M17.3 5H6.7a4 4 0 0 0-3.9 3.2l-1.6 7.5A2.5 2.5 0 0 0 5.6 18l1.9-2.1h9l1.9 2.1a2.5 2.5 0 0 0 4.4-2.3l-1.6-7.5A4 4 0 0 0 17.3 5z";
const I=k=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[k]}"/></svg>`;
tabs.forEach(b=>b.insertAdjacentHTML('afterbegin',I(b.dataset.t)));
(function(){const root=document.documentElement,s=store.get('theme','');if(s)root.dataset.theme=s;
 $('#btnTheme').onclick=()=>{const dark=root.dataset.theme?root.dataset.theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches;const n=dark?'light':'dark';root.dataset.theme=n;store.set('theme',n)}})();
const goTab=t=>{const [a,b]=t.split(':');tabs.find(x=>x.dataset.t===a).click();if(b&&window.setNSub)setNSub(b)};
const short=d=>new Date(d+'T12:00').toLocaleDateString('pt-PT',{day:'numeric',month:'short'});
function wxIcon(){const h=new Date().getHours();return `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${h>=7&&h<19?'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>':'<path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/>'}</svg>`}
function proxLanc(n){const hoje=iso(new Date()),o=[];KEYS.forEach(k=>{if(k==='tbc')return;REL[k].forEach(s=>{const[d,nm]=s.split('|');if(d){const dt=k+'-'+d.padStart(2,'0');if(dt>=hoje)o.push([dt,nm])}})});return o.sort((a,b)=>a[0].localeCompare(b[0])).slice(0,n)}
function renderHome(){
  const pr=proximos(3),lc=proxLanc(3),n0=DATA.noticias[0];
  const W=(go,ico,t,body,hk)=>{if((window.HW||[]).includes(hk||go))return '';const primary=!hk&&['tempo','ferr','noticias','desporto'].includes(go);return `<button type="button" class="w${primary?' w-primary':''}" data-go="${go}"><div class="wh">${ico}${esc(t)}</div>${body}</button>`};
  $('#c-home').innerHTML=
   W('tempo',wxIcon(),T.local,`<div class="wv">${T.agora}°C</div><small>${esc(T.cond)} · hoje ${T.dias[0][1]}°/${T.dias[0][2]}° · chuva ${T.dias[0][3]}%</small>`)
  +W('ferr',I('ferr'),'Próximos compromissos',pr.length?`<ul>${pr.map(x=>`<li>${short(x.d)}${x.h?' '+x.h:''} · ${esc(x.t)}</li>`).join('')}</ul>`:'<small>Nada marcado. Abre a agenda para adicionar.</small>')
  +W('ferrj',I('ferrj'),'Omini-X Frases Alien X','<b>50 frases</b><small>Com botão para copiar cada uma</small>')
  +W('noticias',I('noticias'),'Notícia em destaque',`<b>${esc(n0.t)}</b><small>${esc(n0.f)}, ${esc(n0.d)}</small>`)
  +W('jogos',I('jogos'),'Próximos lançamentos',`<ul>${lc.map(x=>`<li>${short(x[0])} · ${esc(x[1])}</li>`).join('')}</ul>`)
  +W('noticias:jogos',I('gnews'),'Notícias de jogos',`<b>${esc(NJ[0].t)}</b><small>${esc(NJ[0].f)}, ${esc(NJ[0].d)}</small>`)
  +W('desporto',I('desporto'),'Desporto',window.spWidget?window.spWidget():'<small>A carregar...</small>')
  +(window.cdWidget&&window.cdWidget()?W('ferr',I('ferr'),'Contagens',window.cdWidget(),'cont'):'')
  +W('gratis',I('gratis'),'Jogos grátis',`<ul>${DATA.gratis.slice(0,3).map(g=>`<li>${esc(g.n)}</li>`).join('')}</ul>`)
  +W('mini',I('mini'),'Arcade','<b>11 jogos</b><small>Corrida, luta, serpente, memória, RPS, reação, quiz, adivinha, Simon, espaço e dados</small>');
  document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>goTab(b.dataset.go));
}
$('#homeRead').onclick=()=>{speakNow(TXT.tempo()+' '+textoProximos()+' Notícia em destaque: '+DATA.noticias[0].t+'.')};
renderHome();
/* ---- Perguntar a outras IAs ---- */
const AIS=[['Perplexity','https://www.perplexity.ai/search?q='],['ChatGPT','https://chatgpt.com/?q='],['Claude','https://claude.ai/new?q='],['Copilot','https://copilot.microsoft.com/?q='],['Mistral','https://chat.mistral.ai/chat?q='],['Gemini','https://gemini.google.com/app']];
const aiQ=()=>($('#q').value.trim()||window.lastAsk||'');
const aiUrl=(n,u,q)=>n==='Gemini'?u:u+encodeURIComponent(q);
function setAis(){
  const q=aiQ();
  $('#ais').innerHTML='<span class="note" style="margin:0">Perguntar também a:</span>'+AIS.map(([n,u])=>`<a class="btn" href="${esc(aiUrl(n,u,q))}" target="_blank" rel="noopener">${n}</a>`).join('')+'<button type="button" id="aisAll">Abrir todas</button><span class="note" id="aisHint" style="margin:0"></span>';
}
$('#ais').onclick=e=>{
  const q=aiQ();
  if(e.target.closest('a')&&q){try{navigator.clipboard.writeText(q)}catch(x){}}
  if(e.target.id==='aisAll'){
    if(!q){$('#aisHint').textContent='Escreve primeiro a pergunta.';return}
    try{navigator.clipboard.writeText(q)}catch(x){}
    let ok=0;AIS.forEach(([n,u])=>{const w=window.open(aiUrl(n,u,q),'_blank');if(w){w.opener=null;ok++}});
    $('#aisHint').textContent=ok<AIS.length?'O navegador bloqueou algumas janelas. Permite pop-ups para este site.':'Abri as '+ok+' IAs.';
  }
};
setAis();
/* ---- Imagens, banners, lives, sub-separadores ---- */
let cid=0;
const hueOf=s=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))%360;return h};
function kindOf(t){const s=t.toLowerCase();const G=[[/brawl/,48],[/clash/,215],[/cookie/,22],[/pok[eé]mon/,355],[/roblox/,200],[/minecraft/,120]];for(const [re,hh] of G)if(re.test(s))return[hh,'jogos'];
  return /xbox|game pass|gears|halo|forza|asha/.test(s)?[140,'jogos']:/playstation|ps5|ps plus|sony|horizon|wolverine|ghost of/.test(s)?[215,'jogos']:/nintendo|switch|mario|zelda|kirby|metroid|splatoon|fire emblem|star fox/.test(s)?[352,'jogos']:/steam|epic|valve/.test(s)?[195,'pc']:/orçamento|governo|parlamento|rubio|chega|excedente|abstenção/.test(s)?[265,'build']:/nvidia|windows|driver|hyperos|xiaomi|redmi|bios/.test(s)?[190,'pc']:/showcase|live|awards|paris|gamescom|next fest/.test(s)?[320,'live']:[hueOf(t),'jogos']}
function pat(h){const k=h%4;let s='<g fill="none" stroke="#fff" stroke-width="5" opacity=".09">';
  if(k===0)for(let i=-2;i<9;i++)s+=`<path d="M${i*22} 100L${i*22+60} 0"/>`;
  else if(k===1){s='<g fill="#fff" opacity=".12">';for(let x=0;x<8;x++)for(let y=0;y<5;y++)s+=`<circle cx="${12+x*22}" cy="${12+y*22}" r="2.5"/>`}
  else if(k===2)for(let q=20;q<130;q+=24)s+=`<circle cx="130" cy="24" r="${q}"/>`;
  else for(let y=18;y<100;y+=22)s+=`<path d="M0 ${y}q20-14 40 0t40 0t40 0t40 0"/>`;
  return s+'</g>'}
function cover(t){
  const [h,ic]=kindOf(t),id='cv'+(++cid),ini=t.replace(/[^\p{L}\p{N} ]/gu,'').split(' ').filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase();
  return `<svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Capa ilustrada"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h} 75% 52%)"/><stop offset="1" stop-color="hsl(${(h+50)%360} 70% 26%)"/></linearGradient></defs><rect width="160" height="100" fill="url(#${id})"/>${pat(h)}<g transform="translate(86 12) scale(3)" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity=".3"><path d="${IC[ic]||IC.jogos}"/></g><text x="12" y="86" font-family="Exo 2,Segoe UI,sans-serif" font-size="32" font-weight="700" fill="#fff" opacity=".93">${esc(ini)}</text></svg>`;
}
function deco(sel,sm){
  const root=$(sel);if(!root)return;
  const run=()=>root.querySelectorAll('.item:not(.hasimg)').forEach(it=>{const bs=it.querySelectorAll('b'),t=(bs[bs.length-1]||{}).textContent||'';it.classList.add('hasimg');it.innerHTML=`<div class="thumb${sm?' sm':''}">${cover(t)}</div><div class="ib">${it.innerHTML}</div>`});
  new MutationObserver(run).observe(root,{childList:true});run();
}
const BAN={home:[215,'home','Tempo, agenda, notícias e jogos num só sítio'],tempo:[200,'tempo','A previsão para os próximos dias'],mundo:[188,'mundo','A hora certa em qualquer país'],noticias:[265,'noticias','Portugal, mundo, jogos e lives'],desporto:[150,'desporto','Resultados e próximos jogos'],jogos:[352,'jogos','Mês a mês, para trás e para a frente'],upd:[140,'upd','Consolas e jogos'],gratis:[30,'gratis','As ofertas desta semana'],pc:[180,'pc','Portátil, telemóvel e o que quiseres juntar'],ferr:[300,'ferr','Agenda, tarefas e temporizador'],nov:[275,'nov','Traduzir, dicionário, RSS, IMC e imagens'],fin:[152,'fin','Receitas, despesas e saldo do mês'],mini:[325,'mini','Onze jogos para descomprimir'],ferrj:[342,'ferrj','Frases, dados e jogos de palavras']};
tabs.forEach(b=>{const c=BAN[b.dataset.t],p=$('#p-'+b.dataset.t);if(c&&p)p.querySelector('.ph').insertAdjacentHTML('afterend',`<div class="banner" style="--h:${c[0]}"><div class="bt">${esc(c[2])}</div>${I(c[1])}</div>`)});

/* sub-separadores das notícias */
let nsub='geral';
function setNSub(s){nsub=s;document.querySelectorAll('[data-ns]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ns===s)));$('#ns-geral').hidden=s!=='geral';$('#ns-jogos').hidden=s!=='jogos';$('#ns-porjogo').hidden=s!=='porjogo'}
document.querySelectorAll('[data-ns]').forEach(b=>b.onclick=()=>{setNSub(b.dataset.ns);stopSpeaking()});

/* próximas lives e anúncios */
const LV=[
 {d:'2026-10-15',t:'Galaxies Autumn Showcase 2026',r:'Jogos de ficção científica e simulação espacial, com datas de lançamento para o fim de 2026 e 2027.',u:'https://www.gamespot.com/gallery/every-video-game-showcase-to-watch-in-2026/2900-7446/'},
 {d:'2026-10-19',e:'2026-10-26',t:'Steam Next Fest',r:'Uma semana de demos grátis na Steam.',u:'https://gamingroute.com/gaming-news-today/'},
 {d:'2026-10-20',t:'Showcase ID@Xbox',r:'Apresentação de jogos independentes da Xbox, transmitida pela IGN.',u:'https://thisweekinvideogames.com/news/'},
 {d:'2026-10-22',e:'2026-10-25',t:'Paris Games Week 2026',r:'Showcases em direto durante o evento.',u:'https://www.gamespot.com/gallery/every-video-game-showcase-to-watch-in-2026/2900-7446/'},
 {d:'2026-10-29',e:'2026-11-01',t:'Gamescom Asia x Thailand Game Show',r:'Evento satélite da Gamescom, com anúncios e estreias da região Ásia-Pacífico.',u:'https://www.gamespot.com/gallery/every-video-game-showcase-to-watch-in-2026/2900-7446/'},
 {d:'2026-12-10',t:'The Game Awards 2026',r:'Em direto do Peacock Theater, em Los Angeles. Os bilhetes públicos saem a 29 de outubro.',u:'https://thegameawards.com/'}
];
function dleft(d,e){const t=new Date();t.setHours(0,0,0,0);const a=Math.round((new Date(d+'T00:00')-t)/864e5),b=e?Math.round((new Date(e+'T00:00')-t)/864e5):a;return b<0?['terminou','done']:a<=0?['hoje ou a decorrer','now']:[a===1?'amanhã':'faltam '+a+' dias','soon']}
function renderLives(){
  $('#c-lives').innerHTML='<h3 class="mt">Próximas lives e anúncios</h3>'+LV.map((x,i)=>{const [c,k]=dleft(x.d,x.e);
    return `<div class="item rel${k==='done'?' past':''}"><div class="dbox"><b>${+x.d.slice(8)}</b><span>${MN[+x.d.slice(5,7)-1].slice(0,3)}</span></div><div><b>${esc(x.t)}</b><p>${esc(x.r)}</p><div><span class="tag live-${k}">${c}</span>${x.e?`<span class="tag">até ${short(x.e)}</span>`:''}<button type="button" class="mini" data-lv="${i}">Adicionar à agenda</button> <a href="${esc(x.u)}" target="_blank" rel="noopener" class="note">ver a fonte</a></div></div></div>`}).join('')+'<p class="note">Não consegui confirmar as horas, vê a transmissão oficial. Ainda não encontrei nenhum State of Play nem Nintendo Direct novo marcado.</p>';
}
$('#c-lives').onclick=e=>{const i=e.target.dataset.lv;if(i===undefined)return;const x=LV[+i],t=x.t+' (live)';
  if(!events.some(v=>v.d===x.d&&v.t===t)){events.push({id:Date.now().toString(36)+i,d:x.d,h:'',t});saveEv();renderCal();renderHome()}
  e.target.textContent='Adicionado à agenda';e.target.disabled=true};
TXT.lives=()=>'Próximas lives e anúncios. '+LV.filter(x=>dleft(x.d,x.e)[1]!=='done').map(x=>`${short(x.d)}: ${x.t}`).join('. ')+'.';
const _tn=TXT.noticias;TXT.noticias=()=>nsub==='porjogo'?TXT.porjogo():nsub==='jogos'?TXT.lives()+' '+TXT.gnews():_tn();
renderLives();

/* comparar respostas de outras IAs */
$('#cmpGo').onclick=()=>{
  const r=$('#cmpIn').value.trim();if(!r){$('#cmpAns').textContent='Cola primeiro as respostas das outras IAs.';return}
  const q=window.lastAsk||$('#q').value.trim()||'(a pergunta não foi indicada)';
  ask(`Pergunta original: ${q}\n\nRespostas de outras IAs:\n${r}\n\nCompara as respostas: em que concordam, onde divergem, o que parece duvidoso ou desatualizado, e dá uma resposta final curta e honesta. Não inventes factos.`,'#cmpAns');
};

/* imagens nas listas */
deco('#c-noticias');deco('#c-gnews');deco('#c-lives',true);deco('#c-jogos',true);deco('#c-gratis');deco('#c-upd');
/* ---- Etiquetas dos separadores, cena do Início, modo local ---- */
tabs.forEach(b=>[...b.childNodes].forEach(n=>{if(n.nodeType===3&&n.textContent.trim()){const s=document.createElement('span');s.textContent=n.textContent.trim();b.replaceChild(s,n)}}));
function scene(){
  const d=new Date(),h=d.getHours()+d.getMinutes()/60,night=h<6||h>=20;
  const sky=night?['#0b1630','#243b7d']:h<9?['#f4a261','#5b8fd1']:h<17?['#3d9be9','#b4dfff']:['#ff8a5c','#5b3d8f'];
  const p=Math.min(1,Math.max(0,(h-6)/14)),x=night?470:60+p*480,y=night?44:110-Math.sin(p*Math.PI)*85;
  let stars='';if(night)for(let i=0;i<22;i++)stars+=`<circle cx="${(i*83)%600}" cy="${8+(i*37)%70}" r="${i%3?1:1.6}" fill="#fff" opacity=".7"/>`;
  return `<div class="scene"><svg viewBox="0 0 600 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs><rect width="600" height="150" fill="url(#sk)"/>${stars}<circle cx="${x}" cy="${y}" r="30" fill="#fff" opacity=".18"/><circle cx="${x}" cy="${y}" r="15" fill="${night?'#fdf3c4':'#ffe9a8'}"/><path d="M0 150V118C70 92 150 104 230 118S400 96 600 112V150Z" fill="#000" opacity=".28"/><path d="M0 150V132C90 116 190 130 290 134S470 118 600 130V150Z" fill="#000" opacity=".4"/></svg><div class="sct"><b>${greeting()}${window.UNAME?', '+esc(window.UNAME):''}.</b><span>${T.agora}°C · ${esc(T.cond)} · ${esc(T.local)}</span></div></div>`;
}
const hb=$('#p-home .banner');if(hb)hb.outerHTML=scene();

const LOCALMODE=!window.claude;
if(!LOCALMODE)$('#cmpNote').insertAdjacentHTML('afterend','<p class="note">As IAs gratuitas (GPT, Gemini, Grok...) a funcionar dentro do site só existem na versão para descarregar.</p>');
const PUTER_MODELS=['gpt-5-nano','claude-sonnet-4-5','gemini-2.5-flash','grok-3-mini'];
function loadPuter(){return new Promise((ok,no)=>{if(window.puter)return ok(window.puter);const s=document.createElement('script');s.src='https://js.puter.com/v2/';s.onload=()=>ok(window.puter);s.onerror=()=>no(new Error('Não consegui carregar o Puter. Verifica a internet.'));document.head.appendChild(s)})}
const ptxt=r=>typeof r==='string'?r:(r?.message?.content?.[0]?.text||(typeof r?.message?.content==='string'?r.message.content:'')||r?.text||'');
async function puterAsk(messages,model){const p=await loadPuter();return ptxt(await p.ai.chat(messages,{model}))}
async function pollAsk(messages,signal,model){
  // Tempo máximo de espera: se o serviço não responder, avisamos em vez de
  // deixar o «A pensar...» para sempre. O modelo rápido responde em ~1 s;
  // o modelo completo fica como reserva (ver sample()).
  const useModel=model||'openai-fast';
  const c=new AbortController();let timedOut=false;
  const timer=setTimeout(()=>{timedOut=true;c.abort()},18000);
  const onAbort=()=>c.abort();
  if(signal){if(signal.aborted)c.abort();else signal.addEventListener('abort',onAbort,{once:true})}
  try{
    const r=await fetch('https://text.pollinations.ai/openai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:useModel,messages}),signal:c.signal});
    if(!r.ok)throw new Error('Pollinations '+r.status);
    const j=await r.json();
    return j.choices?.[0]?.message?.content||'';
  }catch(e){
    if(timedOut)throw new Error('A IA demorou demasiado a responder. Tenta outra vez.');
    throw e;
  }finally{
    clearTimeout(timer);
    if(signal)signal.removeEventListener('abort',onAbort);
  }
}
const errTxt=e=>String(e?.message||e?.error?.message||(typeof e==='string'?e:'erro'));
if(LOCALMODE){
  if(!sample)sample=async(input,o={})=>{
    const msgs=input.map(m=>({role:m.role,content:m.content}));let t='';
    // Primeiro a IA gratuita que não pede conta (Pollinations), no modelo rápido.
    // Se falhar, tenta o modelo completo; o Puter só entra como última reserva
    // e apenas se já estiver carregado, para não abrir o pedido de login.
    try{t=await pollAsk(msgs,o.signal,'openai-fast')}catch(e){
      if(e&&e.name==='AbortError')throw e;
      try{t=await pollAsk(msgs,o.signal,'openai')}catch(e2){
        if(e2&&e2.name==='AbortError')throw e2;
        if(window.puter)t=await puterAsk(msgs,($('#multiModels').value.split(',')[0].trim()||PUTER_MODELS[0]));else throw e2;
      }
    }
    if(!t)throw new Error('Sem resposta');if(o.onText)o.onText({text:t});return {text:t};
  };
  $('#aiNote').hidden=true;$('#multiBox').hidden=false;
  $('#multiGo').onclick=async()=>{
    const q=aiQ();if(!q){$('#multiOut').textContent='Escreve primeiro a pergunta.';return}
    const models=$('#multiModels').value.split(',').map(s=>s.trim()).filter(Boolean),res=[];
    $('#multiOut').innerHTML=models.map((m,i)=>`<div class="mcard"><b>${esc(m)}</b><div id="mc${i}" class="note">À espera...</div></div>`).join('');
    for(let i=0;i<models.length;i++){
      const el=$('#mc'+i);el.textContent='A pensar...';
      try{const t=await puterAsk([{role:'user',content:q+'\n\nResponde em português de Portugal, de forma curta.'}],models[i]);el.className='';el.textContent=t||'(sem resposta)';if(t)res.push(models[i]+':\n'+t)}
      catch(e){el.innerHTML='<span class="err">Não consegui usar este modelo: '+esc(errTxt(e))+'. Confirma o nome do modelo ou inicia sessão no Puter.</span>'}
    }
    window.multiRes=res.join('\n\n');$('#multiCmp').hidden=!window.multiRes;
  };
  $('#multiCmp').onclick=()=>ask(`Pergunta original: ${aiQ()}\n\nRespostas de várias IAs:\n${window.multiRes}\n\nCompara: em que concordam, onde divergem, o que parece duvidoso, e dá uma resposta final curta e honesta. Não inventes factos.`,'#multiAns');
  /* imagens reais da Wikipédia (só no modo local) */
  const wk={};
  const WK_ALIAS={'The Ascent Ultimate Edition':'The Ascent (video game)','Xenoblade Chronicles 3 – Edição Switch 2':'Xenoblade Chronicles 3'};
  const WK_SKIP=new Set(['TerraScape','Agent A: A puzzle in disguise e Bad Cheese']);
  const wikiImg=async t=>{
    if(t in wk)return wk[t];
    if(WK_SKIP.has(t))return wk[t]=null;
    try{
      const q=(WK_ALIAS[t]||t.replace(/ \(.*\)$/,'')).replace(/ /g,'_');
      const r=await fetch('https://en.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(q),{cache:'force-cache'});
      if(!r.ok)throw 0;
      return wk[t]=(await r.json()).thumbnail?.source||null
    }catch(e){return wk[t]=null}
  };
  const realImgs=sel=>{const root=$(sel),run=()=>root.querySelectorAll('.item.hasimg:not(.wk)').forEach(async it=>{it.classList.add('wk');const bs=it.querySelectorAll('.ib b'),t=(bs[bs.length-1]||{}).textContent;if(!t)return;const u=await wikiImg(t),th=it.querySelector('.thumb');if(u&&th)th.innerHTML=`<img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer">`});new MutationObserver(run).observe(root,{childList:true});setTimeout(run,400)};
  realImgs('#c-jogos');realImgs('#c-gratis');
}
/* ---- Idiomas ---- */
const TR=[
["Início","Home","Inicio","Accueil"],["Tempo","Weather","El tiempo","Météo"],["Notícias","News","Noticias","Actualités"],["Lançamentos","Releases","Lanzamientos","Sorties"],["Atualizações","Updates","Actualizaciones","Mises à jour"],["Jogos grátis","Free games","Juegos gratis","Jeux gratuits"],["Dispositivos","Devices","Dispositivos","Appareils"],["Ferramentas","Tools","Herramientas","Outils"],
["Perguntar","Ask","Preguntar","Demander"],["Pesquisar na web","Search the web","Buscar en la web","Chercher sur le web"],["Pergunta","Question","Pregunta","Question"],
["Pergunta o que quiseres ao Helper...","Ask Helper anything...","Pregunta lo que quieras a Helper...","Demande ce que tu veux à Helper..."],
["O Helper responde com o conhecimento de uma IA e pode não ter dados em tempo real. Para isso vê os separadores abaixo ou usa «Pesquisar na web».","Helper answers from an AI's knowledge and may not have real-time data. For that, check the tabs below or use «Search the web».","Helper responde con el conocimiento de una IA y puede no tener datos en tiempo real. Para eso mira las pestañas de abajo o usa «Buscar en la web».","Helper répond avec les connaissances d'une IA et peut ne pas avoir de données en temps réel. Pour cela, regarde les onglets ci-dessous ou utilise « Chercher sur le web »."],
["A IA não está disponível nesta página. Podes sempre usar «Pesquisar na web».","The AI isn't available on this page. You can always use «Search the web».","La IA no está disponible en esta página. Siempre puedes usar «Buscar en la web».","L'IA n'est pas disponible sur cette page. Tu peux toujours utiliser « Chercher sur le web »."],
["Perguntar também a:","Ask also:","Preguntar también a:","Demander aussi à :"],["Abrir todas","Open all","Abrir todas","Tout ouvrir"],
["Comparar as respostas das outras IAs","Compare answers from other AIs","Comparar las respuestas de otras IA","Comparer les réponses des autres IA"],
["Os sites das outras IAs não deixam ser abertos aqui dentro nem partilhar as respostas com esta página. Abre-as com os botões acima, copia as respostas e cola-as aqui. O Helper compara-as.","Other AIs' sites can't be opened inside this page or share their answers with it. Open them with the buttons above, copy the answers and paste them here. Helper will compare them.","Los sitios de las otras IA no se pueden abrir aquí dentro ni compartir sus respuestas con esta página. Ábrelas con los botones de arriba, copia las respuestas y pégalas aquí. Helper las compara.","Les sites des autres IA ne peuvent pas être ouverts ici ni partager leurs réponses avec cette page. Ouvre-les avec les boutons ci-dessus, copie les réponses et colle-les ici. Helper les compare."],
["As IAs gratuitas (GPT, Gemini, Grok...) a funcionar dentro do site só existem na versão para descarregar.","Free AIs (GPT, Gemini, Grok...) working inside the site only exist in the downloadable version.","Las IA gratuitas (GPT, Gemini, Grok...) funcionando dentro del sitio solo existen en la versión descargable.","Les IA gratuites (GPT, Gemini, Grok...) fonctionnant dans le site n'existent que dans la version téléchargeable."],
["Cola aqui as respostas, com o nome de cada IA antes de cada uma...","Paste the answers here, with each AI's name before its answer...","Pega aquí las respuestas, con el nombre de cada IA antes de cada una...","Colle ici les réponses, avec le nom de chaque IA avant chacune..."],
["Respostas das outras IAs","Answers from other AIs","Respuestas de las otras IA","Réponses des autres IA"],["Comparar","Compare","Comparar","Comparer"],
["Perguntar a várias IAs gratuitas ao mesmo tempo (versão para descarregar)","Ask several free AIs at once (downloadable version)","Preguntar a varias IA gratuitas a la vez (versión descargable)","Interroger plusieurs IA gratuites à la fois (version téléchargeable)"],
["Usa o Puter, que dá acesso grátis a vários modelos sem chave. Na primeira vez abre-se uma janela para iniciares sessão numa conta Puter gratuita. A pergunta vai para esses serviços.","Uses Puter, which gives free access to several models without a key. The first time, a window opens to sign in to a free Puter account. Your question goes to those services.","Usa Puter, que da acceso gratis a varios modelos sin clave. La primera vez se abre una ventana para iniciar sesión en una cuenta Puter gratuita. La pregunta va a esos servicios.","Utilise Puter, qui donne un accès gratuit à plusieurs modèles sans clé. La première fois, une fenêtre s'ouvre pour te connecter à un compte Puter gratuit. La question est envoyée à ces services."],
["Perguntar a todas","Ask all","Preguntar a todas","Demander à toutes"],["Comparar com o Helper","Compare with Helper","Comparar con Helper","Comparer avec Helper"],["Modelos separados por vírgulas","Models separated by commas","Modelos separados por comas","Modèles séparés par des virgules"],
["Homem","Man","Hombre","Homme"],["Mulher","Woman","Mujer","Femme"],["Tipo de voz","Voice type","Tipo de voz","Type de voix"],["Voz ligada","Voice on","Voz activada","Voix activée"],["Voz desligada","Voice off","Voz desactivada","Voix désactivée"],["Calar agora","Mute now","Silenciar ahora","Couper maintenant"],["Testar voz","Test voice","Probar voz","Tester la voix"],["Efeito robô","Robot effect","Efecto robot","Effet robot"],["Afinar a voz","Tune the voice","Ajustar la voz","Régler la voix"],["Voz do aparelho","Device voice","Voz del dispositivo","Voix de l'appareil"],["Grave ↔ agudo","Low ↔ high","Grave ↔ agudo","Grave ↔ aigu"],["Velocidade","Speed","Velocidad","Vitesse"],
["Permitir voz masculina de outro idioma (a pronúncia em português é pior)","Allow a male voice from another language (Portuguese pronunciation is worse)","Permitir voz masculina de otro idioma (la pronunciación en portugués es peor)","Autoriser une voix masculine d'une autre langue (la prononciation en portugais est moins bonne)"],
["Resumo de hoje","Today's summary","Resumen de hoy","Résumé du jour"],["Ler resumo","Read summary","Leer resumen","Lire le résumé"],["Ler em voz alta","Read aloud","Leer en voz alta","Lire à voix haute"],
["Videojogos: lançamentos","Video games: releases","Videojuegos: lanzamientos","Jeux vidéo : sorties"],["Atualizações de consolas e jogos","Console and game updates","Actualizaciones de consolas y juegos","Mises à jour des consoles et des jeux"],["Atualizações dos dispositivos","Device updates","Actualizaciones de los dispositivos","Mises à jour des appareils"],
["Portugal e mundo","Portugal and world","Portugal y mundo","Portugal et monde"],["Jogos","Games","Juegos","Jeux"],["Tipo de notícias","News type","Tipo de noticias","Type d'actualités"],["Notícias de jogos","Game news","Noticias de juegos","Actualités des jeux"],
["‹ Anterior","‹ Previous","‹ Anterior","‹ Précédent"],["Seguinte ›","Next ›","Siguiente ›","Suivant ›"],["Este mês","This month","Este mes","Ce mois-ci"],["Mês","Month","Mes","Mois"],["Mês anterior","Previous month","Mes anterior","Mois précédent"],["Mês seguinte","Next month","Mes siguiente","Mois suivant"],["‹ Página anterior","‹ Previous page","‹ Página anterior","‹ Page précédente"],["Página seguinte ›","Next page ›","Página siguiente ›","Page suivante ›"],
["Adicionar dispositivo","Add device","Añadir dispositivo","Ajouter un appareil"],["Nome (ex.: Telemóvel da Ana)","Name (e.g. Ana's phone)","Nombre (p. ej.: Móvil de Ana)","Nom (ex. : Téléphone d'Ana)"],["Nome do dispositivo","Device name","Nombre del dispositivo","Nom de l'appareil"],["Tipo de dispositivo","Device type","Tipo de dispositivo","Type d'appareil"],
["Portátil ou PC","Laptop or PC","Portátil o PC","Portable ou PC"],["Telemóvel","Phone","Móvil","Téléphone"],["Tablet","Tablet","Tableta","Tablette"],["Consola","Console","Consola","Console"],["Router","Router","Router","Routeur"],["Outro","Other","Otro","Autre"],
["Marca e modelo","Brand and model","Marca y modelo","Marque et modèle"],["Marca e modelo (ex.: Samsung Galaxy S24)","Brand and model (e.g. Samsung Galaxy S24)","Marca y modelo (p. ej.: Samsung Galaxy S24)","Marque et modèle (ex. : Samsung Galaxy S24)"],["Sistema (opcional)","System (optional)","Sistema (opcional)","Système (facultatif)"],["Sistema","System","Sistema","Système"],["Adicionar","Add","Añadir","Ajouter"],
["Agenda","Calendar","Agenda","Agenda"],["Ler próximos compromissos","Read upcoming events","Leer próximos compromisos","Lire les prochains rendez-vous"],["Compromisso","Event","Compromiso","Rendez-vous"],["Data","Date","Fecha","Date"],["Hora","Time","Hora","Heure"],["Novo compromisso...","New event...","Nuevo compromiso...","Nouveau rendez-vous..."],
["Pergunta à agenda","Ask the calendar","Pregunta a la agenda","Demande à l'agenda"],["Pergunta à agenda: quais são as minhas próximas tarefas?","Ask the calendar: what are my next tasks?","Pregunta a la agenda: ¿cuáles son mis próximas tareas?","Demande à l'agenda : quelles sont mes prochaines tâches ?"],
["A agenda e as tarefas ficam guardadas só neste navegador e neste aparelho.","The calendar and tasks are saved only in this browser on this device.","La agenda y las tareas se guardan solo en este navegador y en este dispositivo.","L'agenda et les tâches sont enregistrés uniquement dans ce navigateur, sur cet appareil."],
["Tarefas","Tasks","Tareas","Tâches"],["Nova tarefa","New task","Nueva tarea","Nouvelle tâche"],["Nova tarefa...","New task...","Nueva tarea...","Nouvelle tâche..."],["Prazo (opcional)","Deadline (optional)","Plazo (opcional)","Échéance (facultatif)"],["Temporizador","Timer","Temporizador","Minuteur"],["Minutos","Minutes","Minutos","Minutes"],["Iniciar (min)","Start (min)","Iniciar (min)","Démarrer (min)"],["Parar","Stop","Parar","Arrêter"],
["Mudar entre tema claro e escuro","Switch between light and dark theme","Cambiar entre tema claro y oscuro","Basculer entre thème clair et sombre"],["Hoje","Today","Hoy","Aujourd'hui"],["Olá.","Hello.","Hola.","Bonjour."],["Bom dia.","Good morning.","Buenos días.","Bonjour."],["Boa tarde.","Good afternoon.","Buenas tardes.","Bon après-midi."],["Boa noite.","Good evening.","Buenas noches.","Bonsoir."],
["Marcar como verificado","Mark as checked","Marcar como verificado","Marquer comme vérifié"],["Como ver a tua versão:","How to check your version:","Cómo ver tu versión:","Comment voir ta version :"],["ler a fonte","read the source","leer la fuente","lire la source"],["já saiu","already out","ya salió","déjà sorti"],["Adicionar à agenda","Add to calendar","Añadir a la agenda","Ajouter à l'agenda"],["Adicionado à agenda","Added to calendar","Añadido a la agenda","Ajouté à l'agenda"],
["Confirmado","Confirmed","Confirmado","Confirmé"],["Verificar","Check","Verificar","Vérifier"],["Cuidado","Careful","Cuidado","Attention"],["Antes de atualizar","Before updating","Antes de actualizar","Avant de mettre à jour"],["Remover dispositivo","Remove device","Quitar dispositivo","Supprimer l'appareil"],["Perguntar ao Helper como atualizar","Ask Helper how to update","Preguntar a Helper cómo actualizar","Demander à Helper comment mettre à jour"],
["Próximos compromissos","Upcoming events","Próximos compromisos","Prochains rendez-vous"],["Notícia em destaque","Featured story","Noticia destacada","À la une"],["Próximos lançamentos","Upcoming releases","Próximos lanzamientos","Prochaines sorties"],["Os teus dispositivos","Your devices","Tus dispositivos","Tes appareils"],["Próximas lives e anúncios","Upcoming livestreams and announcements","Próximos directos y anuncios","Prochains directs et annonces"],
["Nada marcado para este dia.","Nothing scheduled for this day.","Nada programado para este día.","Rien de prévu ce jour-là."],["Sem tarefas. Adiciona a primeira.","No tasks. Add the first one.","Sin tareas. Añade la primera.","Aucune tâche. Ajoute la première."],["A pensar...","Thinking...","Pensando...","Réflexion..."],["terminou","ended","terminó","terminé"],["amanhã","tomorrow","mañana","demain"],["hoje ou a decorrer","today or ongoing","hoy o en curso","aujourd'hui ou en cours"],
["Tempo, agenda, notícias e jogos num só sítio","Weather, calendar, news and games in one place","Tiempo, agenda, noticias y juegos en un solo sitio","Météo, agenda, actualités et jeux au même endroit"],["A previsão para os próximos dias","A previsão para os próximos dias","La previsión para los próximos días","La prévision pour les prochains jours"],["Portugal, mundo, jogos e lives","Portugal, world, games and livestreams","Portugal, mundo, juegos y directos","Portugal, monde, jeux et directs"],["Mês a mês, para trás e para a frente","Month by month, back and forward","Mes a mes, hacia atrás y hacia delante","Mois par mois, en arrière et en avant"],["Consolas e jogos","Consoles and games","Consolas y juegos","Consoles et jeux"],["As ofertas desta semana","This week's deals","Las ofertas de esta semana","Les offres de la semaine"],["Portátil, telemóvel e o que quiseres juntar","Laptop, phone and anything else you add","Portátil, móvil y lo que quieras añadir","Portable, téléphone et tout ce que tu veux ajouter"],["Agenda, tarefas e temporizador","Calendar, tasks and timer","Agenda, tareas y temporizador","Agenda, tâches et minuteur"],
["Definições","Settings","Ajustes","Réglages"],["Idioma","Language","Idioma","Langue"],["Aspeto","Appearance","Aspecto","Apparence"],["Automático","Auto","Automático","Auto"],["Claro","Light","Claro","Clair"],["Escuro","Dark","Oscuro","Sombre"],["Cor do tema","Theme color","Color del tema","Couleur du thème"],
["Oceano","Ocean","Océano","Océan"],["Floresta","Forest","Bosque","Forêt"],["Pôr do sol","Sunset","Atardecer","Coucher de soleil"],["Rosa","Rose","Rosa","Rose"],["Violeta","Violet","Violeta","Violet"],["Dourado","Gold","Dorado","Or"],["Grafite","Graphite","Grafito","Graphite"],
["Separadores anteriores","Previous tabs","Pestañas anteriores","Onglets précédents"],["Separadores seguintes","Next tabs","Pestañas siguientes","Onglets suivants"],["Voltar ao topo","Back to top","Volver arriba","Retour en haut"],
["Mais informação","More information","Más información","Plus d'informations"],["Consolas","Consoles","Consolas","Consoles"],["Fonte: VGC","Source: VGC","Fuente: VGC","Source : VGC"],["Próxima","Next","Siguiente","Suivante"]
];
const DYN=[[/^faltam (\d+) dias$/,{en:'$1 days left',es:'faltan $1 días',fr:'dans $1 jours'}],[/^Página (\d+) de (\d+)$/,{en:'Page $1 of $2',es:'Página $1 de $2',fr:'Page $1 sur $2'}],[/^(\d+) lançamentos$/,{en:'$1 releases',es:'$1 lanzamientos',fr:'$1 sorties'}],[/^Verificado a (.+)$/,{en:'Checked on $1',es:'Verificado el $1',fr:'Vérifié le $1'}],[/^até (.+)$/,{en:'until $1',es:'hasta $1',fr:"jusqu'au $1"}],[/^(\d+) de (\d+) itens verificados$/,{en:'$1 of $2 items checked',es:'$1 de $2 elementos verificados',fr:'$1 sur $2 éléments vérifiés'}]];
const DICT={en:{},es:{},fr:{}};TR.forEach(r=>{DICT.en[r[0]]=r[1];DICT.es[r[0]]=r[2];DICT.fr[r[0]]=r[3]});
const LN={pt:'português de Portugal',en:'English',es:'español',fr:'français'},LOCS={pt:'pt-PT',en:'en-GB',es:'es-ES',fr:'fr-FR'};
const SYS0=SYS;let LANG=store.get('lang','pt'),trDone=false;
const oT=new WeakMap();
function trKey(k){if(LANG==='pt')return k;const d=DICT[LANG];if(k in d)return d[k];for(const [re,m] of DYN)if(re.test(k))return k.replace(re,m[LANG]);return k}
function trAll(){
  if(LANG==='pt'&&!trDone)return;
  const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,{acceptNode:n=>{const p=n.parentNode&&n.parentNode.nodeName;return p==='SCRIPT'||p==='STYLE'||p==='TEXTAREA'?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT}});
  let n;while(n=w.nextNode()){
    const r=oT.get(n),pt=(r&&n.nodeValue===r.s)?r.p:n.nodeValue,m=pt.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if(!m[2]){continue}
    const v=m[1]+trKey(m[2])+m[3];if(v!==n.nodeValue){n.nodeValue=v;trDone=true}
    oT.set(n,{p:pt,s:v});
  }
  document.querySelectorAll('[placeholder],[aria-label],[title]').forEach(el=>{
    ['placeholder','aria-label','title'].forEach(a=>{
      if(!el.hasAttribute(a))return;el._o=el._o||{};el._s=el._s||{};
      const cur=el.getAttribute(a),pt=(a in el._s&&cur===el._s[a])?el._o[a]:cur,v=trKey(pt);
      el._o[a]=pt;el._s[a]=v;if(v!==cur){el.setAttribute(a,v);trDone=true}
    });
  });
  document.title=baseTitle();
  obs.takeRecords();
}
let rafT=0;
const obs=new MutationObserver(ms=>{
  if(LANG==='pt'&&!trDone)return;
  if(ms.every(m=>{const e=m.target.nodeType===1?m.target:m.target.parentElement;return e&&e.closest('#clock,#date,#tout')}))return;
  cancelAnimationFrame(rafT);rafT=requestAnimationFrame(trAll);
});
obs.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['placeholder','aria-label','title']});
function setLang(l){
  LANG=l;window.LANG=l;store.set('lang',l);document.documentElement.lang=LOCS[l];window.LOC=LOCS[l];
  SYS=SYS0.replace(/português de Portugal/g,LN[l]);
  $('#langSel').value=l;trAll();tick();
}

/* ---- Definições: idioma, aspeto e cores ---- */
const root=document.documentElement;
const PAL=[['','Oceano',210,265,80,70],['forest','Floresta',152,95,70,60],['sunset','Pôr do sol',18,340,90,80],['rose','Rosa',335,285,80,70],['violet','Violeta',265,215,75,75],['gold','Dourado',42,12,90,80],['mono','Grafite',215,215,8,8]];
function setPal(k){
  const p=PAL.find(x=>x[0]===k)||PAL[0];store.set('pal',p[0]);
  if(!p[0]){root.removeAttribute('data-pal');['--ah','--bh','--as','--bs'].forEach(v=>root.style.removeProperty(v))}
  else{root.dataset.pal=p[0];root.style.setProperty('--ah',p[2]);root.style.setProperty('--bh',p[3]);root.style.setProperty('--as',p[4]+'%');root.style.setProperty('--bs',p[5]+'%')}
  document.querySelectorAll('.swb').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.p===p[0])));
}
function setMode(m){
  store.set('theme',m==='auto'?'':m);
  if(m==='auto')root.removeAttribute('data-theme');else root.dataset.theme=m;
  document.querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.m===m)));
}
$('#sw').innerHTML=PAL.map(p=>`<button type="button" class="swb" data-p="${p[0]}" aria-pressed="false" aria-label="${p[1]}" title="${p[1]}" style="background:linear-gradient(135deg,hsl(${p[2]} ${p[4]}% 50%),hsl(${p[3]} ${p[5]}% 60%))"></button>`).join('');
$('#sw').onclick=e=>{const b=e.target.closest('.swb');if(b)setPal(b.dataset.p)};
$('#modeSeg').onclick=e=>{const b=e.target.closest('[data-m]');if(b)setMode(b.dataset.m)};
$('#btnTheme').onclick=()=>{const dark=root.dataset.theme?root.dataset.theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches;setMode(dark?'light':'dark')};
$('#langSel').onchange=()=>setLang($('#langSel').value);
const popClose=()=>{dlgClose('#pop');$('#btnSet').setAttribute('aria-expanded','false')};
/* Diálogos: foco preso, Esc para fechar e devolução do foco ao botão de abertura. */
const DLG={};
function dlgOpen(id,opener,focusId){
  const el=$(id);if(!el)return;
  const d=el.querySelector('[role=dialog]')||el;
  d.setAttribute('aria-modal','true');
  DLG[id]={opener:opener||document.activeElement,focus:focusId};
  el.hidden=false;
  const f=focusId?$(focusId):d.querySelector('input,button,textarea,select,[tabindex]:not([tabindex="-1"])');
  if(f)setTimeout(()=>{if(!el.hidden)f.focus()},30);
}
function dlgClose(id){
  const el=$(id);if(!el||el.hidden)return;
  const s=DLG[id];el.hidden=true;
  if(s&&s.opener&&document.contains(s.opener))s.opener.focus();
  delete DLG[id];
}
const dlgActive=()=>Object.keys(DLG).find(id=>!$(id).hidden);
document.addEventListener('keydown',e=>{
  const id=dlgActive();if(!id)return;
  if(e.key==='Escape'){e.preventDefault();if(id==='#pop')popClose();else if(id==='#ovl')closeFind();else dlgClose(id);return}
  if(e.key!=='Tab')return;
  const d=$(id).querySelector('[role=dialog]')||$(id);
  const f=[...d.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(x=>x.getClientRects().length);
  if(!f.length)return;
  const first=f[0],last=f[f.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
});
$('#btnSet').onclick=()=>{const o=$('#pop').hidden;if(o)dlgOpen('#pop',$('#btnSet'));else popClose();$('#btnSet').setAttribute('aria-expanded',String(o))};
document.addEventListener('click',e=>{if(!$('#pop').hidden&&!e.target.closest('#pop,#btnSet'))popClose()});
setPal(store.get('pal',''));setMode(store.get('theme','')||'auto');

/* ---- Setas nos separadores e voltar ao topo ---- */
(function(){
  const tb=document.querySelector('.tabs'),wrap=document.createElement('div');wrap.className='tabwrap';tb.parentNode.insertBefore(wrap,tb);
  const mk=(d,l)=>{const b=document.createElement('button');b.type='button';b.className='arr';b.setAttribute('aria-label',l);b.innerHTML=`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;return b};
  const L=mk('M15 18l-6-6 6-6','Separadores anteriores'),R=mk('M9 18l6-6-6-6','Separadores seguintes');
  wrap.append(L,tb,R);
  const upd=()=>{wrap.classList.toggle('noarr',tb.scrollWidth<=tb.clientWidth+2);L.disabled=tb.scrollLeft<=2;R.disabled=tb.scrollLeft+tb.clientWidth>=tb.scrollWidth-2};
  L.onclick=()=>tb.scrollBy({left:-tb.clientWidth*.6,behavior:'smooth'});
  R.onclick=()=>tb.scrollBy({left:tb.clientWidth*.6,behavior:'smooth'});
  tb.addEventListener('scroll',upd,{passive:true});addEventListener('resize',upd);
  tabs.forEach(b=>b.addEventListener('click',()=>b.scrollIntoView({inline:'center',block:'nearest',behavior:'smooth'})));
  tb.addEventListener('keydown',e=>{if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;const i=tabs.indexOf(document.activeElement);if(i<0)return;const n=tabs[(i+(e.key==='ArrowRight'?1:tabs.length-1))%tabs.length];n.focus();n.click()});
  setTimeout(upd,50);upd();
  const up=$('#toTop');up.onclick=()=>scrollTo({top:0,behavior:'smooth'});
  addEventListener('scroll',()=>{up.hidden=scrollY<500},{passive:true});
})();
setLang(LANG);
/* ---- Filtros (atualizações e lançamentos) ---- */
function bindFilter(id,get,set,after){const el=$(id),sync=()=>el.querySelectorAll('[data-f]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.f===get())));el.onclick=e=>{const b=e.target.closest('[data-f]');if(b){set(b.dataset.f);sync();after()}};sync()}
bindFilter('#updF',()=>updF,v=>{updF=v;store.set('updf',v)},renderUpd);
bindFilter('#relF',()=>relF,v=>{relF=v;store.set('relf',v);pg=0},renderJogos);

/* ---- Tempo: várias localidades ---- */
const WLOCS=[
 {id:'lx',nome:'Lisboa',lat:38.72,lon:-9.14,tz:'Europe/Lisbon',base:[24,17]},
 {id:'cv',nome:'Covilhã',lat:40.28,lon:-7.50,tz:'Europe/Lisbon',base:[24,14]},
 {id:'cb',nome:'Castelo Branco',lat:39.82,lon:-7.49,tz:'Europe/Lisbon',base:[27,16]},
 {id:'po',nome:'Porto',lat:41.15,lon:-8.61,tz:'Europe/Lisbon',base:[22,14]},
 {id:'fa',nome:'Faro',lat:37.02,lon:-7.93,tz:'Europe/Lisbon',base:[25,17]},
 {id:'co',nome:'Coimbra',lat:40.21,lon:-8.43,tz:'Europe/Lisbon',base:[23,14]},
 {id:'br',nome:'Braga',lat:41.55,lon:-8.42,tz:'Europe/Lisbon',base:[22,13]},
 {id:'av',nome:'Aveiro',lat:40.64,lon:-8.65,tz:'Europe/Lisbon',base:[22,14]},
 {id:'ev',nome:'Évora',lat:38.57,lon:-7.91,tz:'Europe/Lisbon',base:[27,15]},
 {id:'fu',nome:'Funchal',lat:32.65,lon:-16.91,tz:'Atlantic/Madeira',base:[24,18]},
 {id:'pd',nome:'Ponta Delgada',lat:37.74,lon:-25.67,tz:'Atlantic/Azores',base:[22,16]},
 {id:'vi',nome:'Viseu',lat:40.66,lon:-7.91,tz:'Europe/Lisbon',base:[23,13]},
 {id:'le',nome:'Leiria',lat:39.74,lon:-8.81,tz:'Europe/Lisbon',base:[23,14]},
 {id:'st',nome:'Setúbal',lat:38.52,lon:-8.89,tz:'Europe/Lisbon',base:[25,16]},
 {id:'gu',nome:'Guimarães',lat:41.44,lon:-8.29,tz:'Europe/Lisbon',base:[22,13]},
 {id:'vct',nome:'Viana do Castelo',lat:41.69,lon:-8.83,tz:'Europe/Lisbon',base:[21,13]},
 {id:'bga',nome:'Bragança',lat:41.81,lon:-6.76,tz:'Europe/Lisbon',base:[21,10]},
 {id:'vr',nome:'Vila Real',lat:41.30,lon:-7.74,tz:'Europe/Lisbon',base:[22,11]},
 {id:'sa',nome:'Santarém',lat:39.23,lon:-8.68,tz:'Europe/Lisbon',base:[26,15]},
 {id:'be',nome:'Beja',lat:38.02,lon:-7.86,tz:'Europe/Lisbon',base:[27,15]},
 {id:'pm',nome:'Portimão',lat:37.14,lon:-8.54,tz:'Europe/Lisbon',base:[24,17]},
 {id:'ca',nome:'Cascais',lat:38.70,lon:-9.42,tz:'Europe/Lisbon',base:[23,16]},
 {id:'si',nome:'Sintra',lat:38.80,lon:-9.39,tz:'Europe/Lisbon',base:[23,15]}
];
let wCustom=asArr('wlocs',[]);
let wCur=store.get('wloc','lx');
const DN=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
const addD=(s,n)=>{const d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return d};
const toT=l=>({local:l.nome,agora:l.agora,cond:l.cond||'céu limpo',dias:l.dias.map((x,i)=>{const d=addD(l.d0,i);return [DN[d.getDay()]+' '+d.getDate(),x[0],x[1],x[2]]})});
const WMOC=c=>c===0?'céu limpo':c<=2?'pouco nublado':c===3?'nublado':c<=48?'nevoeiro':c<=57?'chuvisco':c<=67?'chuva':c<=77?'neve':c<=82?'aguaceiros':'trovoada';
const wxKind=(code,isDay)=>isDay===0?'noite':code===0||code===1?'sol':code<=3?'nuvens':code<=48?'nevoeiro':code<=77?'chuva':code<=82?'chuva':'trovao';
const WXEMO={sol:'☀️',nuvens:'⛅',chuva:'🌧️',neve:'🌨️',trovao:'⛈️',nevoeiro:'🌫️',noite:'🌙'};
const WXTH=[['auto','Automático'],['sol','Sol'],['nuvens','Nuvens'],['chuva','Chuva'],['neve','Neve'],['trovao','Trovoada'],['nevoeiro','Nevoeiro'],['noite','Noite']];
const flagOf=cc=>cc?String.fromCodePoint(...String(cc).toUpperCase().split('').map(c=>127397+c.charCodeAt(0))):'🌍';
const lnorm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
function ensureDays(l){
  if(l.dias)return l;
  const base=l.base||[22,14];let h=0;for(const c of l.id)h=(h*31+c.charCodeAt(0))%997;
  const rnd=()=>{h=(h*1103515245+12345)%2147483648;return h/2147483648};
  const dias=[...Array(8)].map((_,i)=>{const t=Math.sin(i*1.1)*1.4+i*.15;return [Math.round(base[0]+t+(rnd()*2-1)),Math.round(base[1]+t*.7+(rnd()*2-1)),Math.round(rnd()*65)]});
  l.d0=iso(new Date());l.agora=Math.round((base[0]+base[1])/2);l.cond='céu limpo';l.dias=dias;l.example=true;
  return l;
}
async function liveLoc(l){
  const j=await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${l.lat}&longitude=${l.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,is_day&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,sunrise,sunset,weather_code&hourly=temperature_2m,weather_code,precipitation_probability&timezone=auto&forecast_days=8`,{cache:'no-store'})).json();
  if(!j.current||!j.daily)throw new Error('sem dados');
  const c=j.current;
  l.agora=Math.round(c.temperature_2m);l.cond=WMOC(c.weather_code);l.code=c.weather_code;l.isDay=c.is_day;
  l.feels=Math.round(c.apparent_temperature);l.hum=Math.round(c.relative_humidity_2m);l.wind=Math.round(c.wind_speed_10m);l.rain=c.precipitation||0;
  l.uv=j.daily.uv_index_max&&j.daily.uv_index_max[0];l.sunrise=j.daily.sunrise&&j.daily.sunrise[0];l.sunset=j.daily.sunset&&j.daily.sunset[0];
  l.d0=j.daily.time[0];l.dcodes=j.daily.weather_code||[];
  l.dias=j.daily.time.map((_,i)=>[Math.round(j.daily.temperature_2m_max[i]),Math.round(j.daily.temperature_2m_min[i]),j.daily.precipitation_probability_max[i]??0]);
  if(j.hourly&&j.hourly.time){
    const now=Date.now();let st=j.hourly.time.findIndex(t=>new Date(t).getTime()>=now-30*60*1000);if(st<0)st=0;
    l.hours=j.hourly.time.slice(st,st+12).map((t,i)=>({h:t.slice(11,13),temp:Math.round(j.hourly.temperature_2m[st+i]),code:j.hourly.weather_code[st+i],rain:j.hourly.precipitation_probability[st+i]??0}));
  }
  l.live=true;l.example=false;l.ts=Date.now();
}
async function geos(q){
  const j=await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=pt&format=json`,{cache:'no-store'})).json();
  return (j.results||[]).map(r=>({
    id:'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),
    nome:r.name,curto:r.name,detalhe:[r.admin1&&r.admin1!==r.name?r.admin1:'',r.country||''].filter(Boolean).join(' · '),
    lat:r.latitude,lon:r.longitude,tz:r.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone,cc:r.country_code,base:[24,15]
  }));
}
const saveW=()=>store.set('wlocs',JSON.stringify(wCustom.map(({id,nome,curto,detalhe,lat,lon,tz,cc})=>({id,nome,curto,detalhe,lat,lon,tz,cc}))));
const refreshScene=()=>{const s=$('#p-home .scene');if(s)s.outerHTML=scene()};
const curLoc=()=>{const all=[...WLOCS,...wCustom];return all.find(x=>x.id===wCur)||all[0]};
function tempChart(ds){
  const W=640,H=160,P=28,n=ds.length,x=i=>P+i*(W-2*P)/(n-1);
  const hi=Math.max(...ds.map(d=>d[1]))+2,lo=Math.min(...ds.map(d=>d[2]))-2,y=v=>H-34-(v-lo)/(hi-lo)*(H-70);
  const line=k=>ds.map((d,i)=>`${i?'L':'M'}${x(i).toFixed(1)} ${y(d[k]).toFixed(1)}`).join('');
  const bars=ds.map((d,i)=>`<rect x="${(x(i)-9).toFixed(1)}" y="${(H-22-d[3]*.3).toFixed(1)}" width="18" height="${(d[3]*.3).toFixed(1)}" rx="3" fill="var(--accent2)" opacity=".3"/>`).join('');
  const pts=ds.map((d,i)=>`<circle cx="${x(i).toFixed(1)}" cy="${y(d[1]).toFixed(1)}" r="3.5" fill="var(--accent)"/><text x="${x(i).toFixed(1)}" y="${(y(d[1])-8).toFixed(1)}" text-anchor="middle" font-size="11" fill="currentColor">${d[1]}°</text><circle cx="${x(i).toFixed(1)}" cy="${y(d[2]).toFixed(1)}" r="3" fill="var(--accent2)"/><text x="${x(i).toFixed(1)}" y="${(y(d[2])+16).toFixed(1)}" text-anchor="middle" font-size="11" fill="var(--dim)">${d[2]}°</text><text x="${x(i).toFixed(1)}" y="${H-5}" text-anchor="middle" font-size="10" fill="var(--dim)">${esc(d[0].split(' ')[0])}</text>`).join('');
  return `<svg class="tchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico das temperaturas máximas e mínimas e da probabilidade de chuva"><defs><linearGradient id="tg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".35"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>${bars}<path d="${line(1)}L${x(n-1).toFixed(1)} ${H-34}L${x(0).toFixed(1)} ${H-34}Z" fill="url(#tg)"/><path d="${line(1)}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round"/><path d="${line(2)}" fill="none" stroke="var(--accent2)" stroke-width="2.5" stroke-linejoin="round"/>${pts}</svg>`;
}
function renderTempo(){
  const all=[...WLOCS,...wCustom];const l=curLoc();wCur=l.id;
  ensureDays(l);Object.assign(T,toT(l));
  const th=store.get('wxtheme','auto'),kind=th!=='auto'?th:wxKind(l.code,l.isDay);
  const pills=all.map(x=>`<button type="button" data-wl="${x.id}" aria-pressed="${x.id===wCur}">${esc(x.nome)}</button>`).join('');
  const themes=WXTH.map(t=>`<button type="button" data-wxth="${t[0]}" aria-pressed="${th===t[0]}">${esc(t[1])}</button>`).join('');
  $('#h-tempo').textContent='Tempo em '+l.nome;
  const details=(l.live&&l.feels!==undefined)?`<div class="wxgrid"><div><b>${l.feels}°</b><span>Sensação</span></div><div><b>${l.wind} km/h</b><span>Vento</span></div><div><b>${l.hum}%</b><span>Humidade</span></div><div><b>${l.uv===undefined||l.uv===null?'—':Math.round(l.uv)}</b><span>Índice UV</span></div><div><b>${Math.round((l.rain||0)*10)/10} mm</b><span>Chuva agora</span></div></div>`:'';
  const hero=`<div class="wxhero wx-${kind}"><div class="wxmain"><span class="wxemoji" aria-hidden="true">${WXEMO[kind]||'🌤️'}</span><div><div class="big">${l.agora}°C</div><p class="wxcond">${esc(l.cond||'céu limpo')}</p><small class="wxplace">${esc(l.nome)}${l.live?' · em direto':''}</small></div></div>${details}</div>`;
  const hours=l.hours?`<h3 class="mt">Próximas horas</h3><div class="wxhours" role="list">${l.hours.map(h=>`<div class="wxh" role="listitem"><span>${esc(h.h)}h</span><b aria-hidden="true">${WXEMO[wxKind(h.code,1)]||'🌤️'}</b><strong>${h.temp}°</strong><small>${h.rain}%</small></div>`).join('')}</div>`:'';
  const days=`<h3 class="mt">Próximos dias</h3><div class="days">${T.dias.map((d,i)=>`<div class="day"><b>${d[0]}</b>${l.dcodes?`<span class="wxdayi" aria-hidden="true">${WXEMO[wxKind(l.dcodes[i],1)]||'🌤️'}</span>`:''}${d[1]}° / ${d[2]}°<br><small>chuva ${d[3]}%</small></div>`).join('')}</div>`;
  const body=hero+hours+tempChart(T.dias)+days+sunMoon(l);
  const foot=l.live?`<p class="stamp">Dados em direto (Open-Meteo) · atualizado ${new Date(l.ts||Date.now()).toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'})}.</p>`:`<p class="stamp">Sem ligação aos dados em direto. Os valores são só um exemplo. Carrega em «Atualizar previsão» para tentar outra vez.</p>`;
  const del=wCustom.some(x=>x.id===wCur)?'<button type="button" id="wlDel">Remover localidade</button>':'';
  $('#c-tempo').innerHTML=`<div class="locs wxlocs">${pills}</div><div class="wxth" role="group" aria-label="Tema visual do tempo">${themes}</div>`+body+foot+`<div class="lk"><button type="button" id="wxRefresh">Atualizar previsão</button>${del}</div>`;
}
window.getWLoc=()=>{const l=curLoc();return l?{id:l.id,nome:l.nome,lat:l.lat,lon:l.lon}:null};
function wlAir(){if(typeof window.airLoad==='function')setTimeout(window.airLoad,450)}
async function loadLoc(l,msg){
  if(!l)return;
  if(msg)$('#wlNote').textContent=msg;
  try{await liveLoc(l);$('#wlNote').textContent='';}
  catch(e){$('#wlNote').textContent='Não consegui obter os dados em direto. Tenta outra vez mais tarde.'}
  renderTempo();renderHome();refreshScene();wlAir();
}
async function addLoc(l){
  const all=[...WLOCS,...wCustom];
  let ex=all.find(x=>x.id===l.id)||all.find(x=>Math.abs(x.lat-l.lat)<.01&&Math.abs(x.lon-l.lon)<.01)||all.find(x=>lnorm(x.nome)===lnorm(l.nome));
  if(!ex){wCustom.push(l);ex=l;saveW()}
  wCur=ex.id;store.set('wloc',wCur);$('#wlResults').innerHTML='';$('#wlIn').value='';
  await loadLoc(ex,'A obter o tempo de '+ex.nome+'...');
}
async function wlSearch(){
  const q=$('#wlIn').value.trim();
  if(!q){$('#wlNote').textContent='Escreve o nome de uma localidade.';return}
  if(!LOCALMODE){const u='https://duckduckgo.com/?q='+encodeURIComponent('tempo '+q);$('#wlNote').innerHTML='Neste endereço não consigo ir buscar o tempo de sítios novos. <a href="'+esc(u)+'" target="_blank" rel="noopener">Ver o tempo de «'+esc(q)+'» numa nova aba</a>.';return}
  $('#wlNote').textContent='A procurar localidades...';$('#wlResults').innerHTML='';
  try{
    const rs=await geos(q);wlFound=rs;
    if(!rs.length){$('#wlNote').textContent='Não encontrei «'+q+'». Tenta escrever de outra forma.';return}
    $('#wlNote').textContent=rs.length+(rs.length===1?' resultado. Escolhe a localidade.':' resultados. Escolhe a localidade.');
    $('#wlResults').innerHTML=rs.map((r,i)=>`<button type="button" class="wlpick" data-wadd="${i}"><span class="wflag" aria-hidden="true">${flagOf(r.cc)}</span><span class="wlname"><b>${esc(r.curto)}</b><small>${esc(r.detalhe||r.tz||'')}</small></span><span class="wlplus">Adicionar</span></button>`).join('');
  }catch(e){$('#wlNote').textContent='Não consegui procurar localidades. Verifica a ligação e tenta outra vez.'}
}
let wlFound=[];
function wlGeo(){
  if(!navigator.geolocation){$('#wlNote').textContent='Este navegador não deixa usar a localização. Escreve o nome da localidade.';return}
  $('#wlNote').textContent='A pedir a localização ao aparelho...';
  navigator.geolocation.getCurrentPosition(async p=>{
    try{
      const lat=p.coords.latitude,lon=p.coords.longitude;
      let nome='A minha localização',detalhe='',cc='';
      try{
        const j=await (await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=pt`,{cache:'no-store'})).json();
        const city=j.city||j.locality||j.principalSubdivision||'';
        const reg=j.principalSubdivision||'',pais=j.countryName||'';
        nome=city||'A minha localização';cc=j.countryCode||'';
        detalhe=[reg&&reg!==city?reg:'',pais].filter(Boolean).join(' · ');
      }catch(e){}
      const l={id:'g'+Date.now().toString(36),nome,curto:nome,detalhe,lat,lon,tz:Intl.DateTimeFormat().resolvedOptions().timeZone,cc,base:[22,14]};
      await addLoc(l);
    }catch(e){$('#wlNote').textContent='Não consegui obter os dados desta localização. Tenta escrever o nome da localidade.'}
  },err=>{
    $('#wlNote').textContent=err&&err.code===1?'Não autorizaste a localização. Podes escrever o nome da localidade na pesquisa.':'Não consegui obter a localização. Tenta escrever o nome da localidade.';
  },{enableHighAccuracy:false,timeout:12000,maximumAge:600000});
}
$('#c-tempo').onclick=e=>{
  const b=e.target.closest('[data-wl]');
  if(b){
    wCur=b.dataset.wl;store.set('wloc',wCur);renderTempo();renderHome();refreshScene();
    const l=curLoc();if(LOCALMODE&&l&&!l.live)loadLoc(l,'A obter o tempo de '+l.nome+'...');
    wlAir();return;
  }
  if(e.target.id==='wlDel'){wCustom=wCustom.filter(x=>x.id!==wCur);saveW();wCur='lx';store.set('wloc','lx');renderTempo();renderHome();refreshScene();wlAir();return}
  if(e.target.id==='wxRefresh'){const l=curLoc();if(l)loadLoc(l,'A atualizar a previsão...');return}
  const t=e.target.closest('[data-wxth]');
  if(t){store.set('wxtheme',t.dataset.wxth);renderTempo()}
};
$('#wlSearch').onclick=wlSearch;
$('#wlIn').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();wlSearch()}};
$('#wlGeo').onclick=wlGeo;
$('#wlResults').onclick=e=>{const b=e.target.closest('[data-wadd]');if(b)addLoc(wlFound[+b.dataset.wadd])};
renderTempo();renderHome();refreshScene();
loadLoc(curLoc());

/* traduções das novidades */
[["Todas","All","Todas","Toutes"],["Plataforma","Platform","Plataforma","Plateforme"],["Adicionar localidade","Add location","Añadir localidad","Ajouter un lieu"],["Localidade (ex.: Lisboa)","Location (e.g. Lisbon)","Localidad (p. ej.: Lisboa)","Lieu (ex. : Lisbonne)"],["Localidade","Location","Localidad","Lieu"],["Remover localidade","Remove location","Quitar localidad","Supprimer le lieu"],["A obter o tempo...","Getting the weather...","Obteniendo el tiempo...","Récupération de la météo..."],["Dados em direto (Open-Meteo).","Live data (Open-Meteo).","Datos en directo (Open-Meteo).","Données en direct (Open-Meteo)."],["Sem atualizações de consola para esta plataforma.","No console updates for this platform.","Sin actualizaciones de consola para esta plataforma.","Aucune mise à jour de console pour cette plateforme."],["Sem atualizações de jogos para esta plataforma.","No game updates for this platform.","Sin actualizaciones de juegos para esta plataforma.","Aucune mise à jour de jeu pour cette plateforme."],["Ainda não há datas confirmadas para este mês.","No confirmed dates for this month yet.","Aún no hay fechas confirmadas para este mes.","Pas encore de dates confirmées pour ce mois."]].forEach(r=>{DICT.en[r[0]]=r[1];DICT.es[r[0]]=r[2];DICT.fr[r[0]]=r[3]});
[["Partilhar com amigos","Share with friends","Compartir con amigos","Partager avec des amis"],["Se os teus amigos não conseguem abrir este endereço, envia-lhes o ficheiro helper-local.html. Abre com duplo clique, sem conta.","If your friends can't open this address, send them the file helper-local.html. It opens with a double click, no account needed.","Si tus amigos no pueden abrir esta dirección, envíales el archivo helper-local.html. Se abre con doble clic, sin cuenta.","Si tes amis n'arrivent pas à ouvrir cette adresse, envoie-leur le fichier helper-local.html. Il s'ouvre en double-cliquant, sans compte."]].forEach(r=>{DICT.en[r[0]]=r[1];DICT.es[r[0]]=r[2];DICT.fr[r[0]]=r[3]});
DYN.push([/^Tempo em (.+)$/,{en:'Weather in $1',es:'El tiempo en $1',fr:'Météo à $1'}]);
trAll();
/* ---- Notícias por jogo ---- */
const GN={
 'Brawl Stars':[
  {t:'Brawl-O-Ween: a temporada 55 já está a decorrer',r:'Começou a 1 de outubro e deve durar até ao início de novembro. Traz eventos de Halloween, uma história em fases com o Gus, skins exclusivas e um ajuste de equilíbrio que incluiu um nerf ao Shade.',d:'1 out',f:'TimeSaver',u:'https://timesaver.gg/blog/brawl-stars-brawl-o-ween-update-season-55-october-2026'},
  {t:'Vince, o novo brawler mítico',r:'É um Damage Dealer mítico com tema de barista do Creepy Cafe. Chega em acesso antecipado durante outubro e desbloqueia-se pelo Brawler Blast, com créditos.',d:'out',f:'TimeSaver',u:'https://timesaver.gg/blog/brawl-stars-brawl-o-ween-update-season-55-october-2026'},
  {t:'O Brawler Blast substituiu a Starr Road',r:'Desde a temporada 54 (3 de setembro) há um novo sistema para desbloquear brawlers. Veio com o Cosmo, o primeiro mítico de setembro, e um grande rebalanceamento que remodelou o Chuck.',d:'3 set',f:'TrophyCoach',u:'https://trophycoach.com/brawl-stars/guides/brawl-stars-september-2026-update'},
  {t:'Finais mundiais em Tóquio, de 20 a 22 de novembro',r:'Antes disso há o Last Chance Qualifier, a 17 e 18 de outubro, em Guangzhou.',d:'17 out a 22 nov',f:'Fragster',u:'https://www.fragster.com/brawl-stars-august-brawl-talk-2026/'}],
 'Clash Royale':[
  {t:'Temporada 88 «Shocktober» começou a 5 de outubro',r:'Chega o Hero Electro Wizard, há um Evo Electro Giant grátis ao completar o álbum Shocktober, a Chaos Season 3 com 20 cartas novas e o regresso do desafio CRL de 20 vitórias.',d:'5 out',f:'RoyaleTracker',u:'https://royaletracker.gg/news/clash-royale-update-october-2026'},
  {t:'Atualização de equilíbrio de 6 de outubro',r:'Foram reduzidos o Hero Ice Wizard (dano de congelamento -49%), o Cannon evoluído, o Barbarian Barrel, o Elixir Collector, o Minion Giant, o Royal Ghost e os Skeletons. Segundo a publicação oficial reproduzida por vários sites, cartas como o Goblin Barrel e o Lava Hound também foram melhoradas, mas há sites que falam só em nerfs, por isso confirma no jogo.',d:'6 out',f:'AccountShark',u:'https://accountshark.net/blog/clash-royale-october-2026-balance-changes-guide'}],
 'Cookie Run: Kingdom':[
  {t:'Não encontrei notícias recentes confirmadas',r:'A lista de novidades mais recente que vi fala de duas cookies novas, a Fire Spirit Cookie (lendária) e a Agar Agar Cookie (épica), mas sem data confirmada. Vê as notícias oficiais da Devsisters para teres a certeza.',d:'sem data',f:'Apptopia',u:'https://apptopia.com/google-play/app/com.devsisters.ck/about'}],
 'Pokémon GO':[
  {t:'Dia de Eclosão a 17 de outubro',r:'Sábado, 17 de outubro, com a Sandile em destaque, a partir das 11:00 (hora local).',d:'17 out',f:'Pokémon GO Hub',u:'https://pokemongohub.net/post/event/october-2026-events/'},
  {t:'Dialga nas incursões, Palkia a seguir',r:'Dialga está nas incursões de 14 a 20 de outubro e Palkia de 21 a 27. As Raid Hours de quarta-feira são Dialga a 14, Palkia a 21 e Giratina (Forma Original) a 28.',d:'14 a 28 out',f:'Mein-MMO',u:'https://mein-mmo.de/en/pokemon-go-all-events-in-october-2026-spotlight-raid-hours-dynamax-in-the-list,1588850/'},
  {t:'Max Battle Day a 24 de outubro',r:'Uxie, Mesprit e Azelf em versão Dynamax estreiam-se no sábado, 24 de outubro, a partir das 14:00 locais.',d:'24 out',f:'Pokémon GO Hub',u:'https://pokemongohub.net/post/event/october-2026-events/'},
  {t:'Halloween a partir de 27 de outubro',r:'A primeira parte começa a 27 de outubro às 10:00 e há Super Mega Raid Day a 31 de outubro. A comunidade não gostou muito do anúncio da primeira parte.',d:'27 out',f:'Mein-MMO',u:'https://mein-mmo.de/pokemon-go-halloween-event-2026/'}],
 'Roblox':[
  {t:'Verificação de idade obrigatória para usar o chat',r:'Desde janeiro de 2026, quem quer usar o chat tem de fazer uma verificação de idade (estimativa facial ou documento). Abaixo dos 9 anos o chat vem desligado, a não ser que os pais autorizem.',d:'jan 2026',f:'Business Wire',u:'https://secure.businesswire.com/news/home/20260107986568/en/Roblox-Requires-Users-Worldwide-to-Age-Check-to-Access-Chat'},
  {t:'Contas Roblox Kids e Roblox Select',r:'Dos 5 aos 8 anos as contas são Kids e dos 9 aos 15 são Select, com limites de conteúdo e de comunicação. Estava previsto chegarem a todo o mundo no início de junho de 2026.',d:'jun 2026',f:'Techloy',u:'https://www.techloy.com/roblox-to-launch-kids-accounts-in-major-pivot-following-child-safety-pressure/'},
  {t:'Roblox Plus e verificação dos criadores',r:'Segundo a Techloy, o plano Roblox Plus (4,99 $ por mês, a partir de 30 de abril de 2026) substitui o Premium, e os criadores de jogos passam a precisar de identidade verificada. Não encontrei novidades específicas de outubro.',d:'abr 2026',f:'Techloy',u:'https://www.techloy.com/roblox-to-launch-kids-accounts-in-major-pivot-following-child-safety-pressure/'}],
 'Minecraft':[
  {t:'Chaos Cubed saiu a 16 de junho',r:'A versão Java 26.2 trouxe cavernas de enxofre, o cubo de enxofre (um mob novo) e um renderizador Vulkan experimental. A Bedrock 26.32 saiu a 27 de junho.',d:'16 jun',f:'Comic Shop Locator',u:'https://www.comicshoplocator.com/games/minecraft/'},
  {t:'Terceiro drop de 2026 em testes',r:'Previsto para o 3.º trimestre, traz o bioma floresta salpicada com arbustos vermelhos, cogumelos de prateleira, camas de palha e uma nova estrutura de acampamento abandonado. As últimas funcionalidades entraram em testes a 5 de agosto. Não consegui confirmar se já foi lançado.',d:'ago',f:'Minecraft Feedback',u:'https://feedback.minecraft.net/hc/en-us/articles/47907593889677'},
  {t:'Nova numeração das versões',r:'Desde 2026 as versões seguem o padrão ano.drop. A 26.1 «Tiny Takeover» saiu a 24 de março e foi a primeira a exigir Java 25.',d:'24 mar',f:'VPSServer',u:'https://www.vpsserver.com/minecraft-updates-2026/'}]
};
const gnorm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
$('#gcards').innerHTML=Object.keys(GN).map(n=>`<button type="button" class="gc" data-g2="${esc(n)}" aria-pressed="false"><div class="thumb">${cover(n)}</div><span>${esc(n)}</span></button>`).join('');
const gItem=x=>`<div class="item"><b>${esc(x.t)}</b>${x.r?`<p>${esc(x.r)}</p>`:''}<small>${esc(x.f)}${x.d?', '+esc(x.d):''} · <a href="${esc(x.u)}" target="_blank" rel="noopener">ler a fonte</a></small></div>`;
let gcur=null;
function showGame(n){
  gcur=n;showSocial(n);document.querySelectorAll('.gc').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.g2===n)));
  $('#c-porjogo').innerHTML=`<h3 class="mt">${esc(n)}</h3>`+GN[n].map(gItem).join('')+'<p class="note">Cada resumo é meu e o texto completo está na fonte.</p>'+stamp;
}
async function liveGameNews(q){
  const rss='https://news.google.com/rss/search?q='+encodeURIComponent(q+' jogo')+'&hl=pt-PT&gl=PT&ceid=PT:pt-150';
  const j=await (await fetch('https://api.rss2json.com/v1/api.json?rss_url='+encodeURIComponent(rss))).json();
  return (j.items||[]).slice(0,8).map(i=>({t:i.title.replace(/ - [^-]+$/,''),r:'',d:(i.pubDate||'').slice(0,10),f:((i.title.match(/ - ([^-]+)$/)||[])[1]||'Google News'),u:i.link}));
}
async function searchGame(q){
  q=q.trim();if(!q)return;const nq=gnorm(q);
  const hit=Object.keys(GN).find(n=>{const k=gnorm(n);return k.includes(nq)||nq.includes(k)||k.replace(/ /g,'').includes(nq.replace(/ /g,''))});
  if(hit){showGame(hit);return}
  gcur=null;document.querySelectorAll('.gc').forEach(b=>b.setAttribute('aria-pressed','false'));showSocial(q);
  const u='https://duckduckgo.com/?q='+encodeURIComponent(q+' notícias')+'&iar=news&ia=news',more=`<p class="note"><a href="${esc(u)}" target="_blank" rel="noopener">Ver mais numa nova aba</a></p>`;
  if(LOCALMODE){
    $('#c-porjogo').innerHTML='<p class="note">A procurar notícias...</p>';
    try{const a=await liveGameNews(q);$('#c-porjogo').innerHTML=`<h3 class="mt">${esc(q)}</h3>`+(a.length?a.map(gItem).join(''):'<p class="note">Sem resultados.</p>')+more;return}catch(e){}
  }
  $('#c-porjogo').innerHTML=`<h3 class="mt">${esc(q)}</h3><p class="note">Ainda não tenho notícias guardadas deste jogo. <a href="${esc(u)}" target="_blank" rel="noopener">Ver as notícias de «${esc(q)}» numa nova aba</a>. Na versão para descarregar a pesquisa é feita em direto.</p>`;
}
$('#gcards').onclick=e=>{const b=e.target.closest('.gc');if(b)showGame(b.dataset.g2)};
$('#gGo').onclick=()=>searchGame($('#gq').value);
$('#gq').onkeydown=e=>{if(e.key==='Enter')searchGame($('#gq').value)};
TXT.porjogo=()=>gcur?gcur+'. '+GN[gcur].map(x=>x.t+'. '+(x.r||'')).join(' '):'Escolhe primeiro um jogo.';
deco('#c-porjogo');
[["Por jogo","By game","Por juego","Par jeu"],["Pesquisar","Search","Buscar","Chercher"],["Pesquisar um jogo (ex.: Brawl Stars)...","Search a game (e.g. Brawl Stars)...","Buscar un juego (p. ej.: Brawl Stars)...","Chercher un jeu (ex. : Brawl Stars)..."],["Pesquisar um jogo","Search a game","Buscar un juego","Chercher un jeu"],["Escolhe um jogo ou escreve o nome.","Pick a game or type its name.","Elige un juego o escribe su nombre.","Choisis un jeu ou écris son nom."],["Voz do Helper","Helper's voice","Voz de Helper","Voix de Helper"],["O Helper está sempre calado. Só fala se ativares a voz aqui.","Helper is always silent. It only speaks if you turn the voice on here.","Helper siempre está callado. Solo habla si activas la voz aquí.","Helper reste muet. Il ne parle que si tu actives la voix ici."],["Cada resumo é meu e o texto completo está na fonte.","Each summary is my own; the full text is at the source.","Cada resumen es mío y el texto completo está en la fuente.","Chaque résumé est de moi ; le texte complet est à la source."],["Ver mais numa nova aba","See more in a new tab","Ver más en una pestaña nueva","Voir plus dans un nouvel onglet"]].forEach(r=>{DICT.en[r[0]]=r[1];DICT.es[r[0]]=r[2];DICT.fr[r[0]]=r[3]});
trAll();
/* ---- Desporto ---- */
const SP={
 'Liga Portugal':{res:[['11 out','Benfica','Vitória SC',2,0],['9 out','SC Braga','Sporting',1,3],['20 set','FC Porto','Benfica',3,1]],prox:[],tab:[[1,'FC Porto',8,24],[2,'Benfica',8,19],[3,'Sporting',8,18],[4,'Santa Clara',8,18]],nota:'Só consegui confirmar a 8.ª jornada e a classificação até 11 de outubro (Sporting e Santa Clara estão empatados com 18 pontos). Não encontrei os jogos da 9.ª jornada. O FC Porto joga na terça-feira, 20 de outubro, contra o PSV, na Liga dos Campeões.'},
 'Premier League':{res:[['12 out','Coventry City','Newcastle United',4,1],['11 out','Liverpool','Manchester City',0,3],['11 out','Hull City','Everton',2,2],['11 out','Crystal Palace','Nottingham Forest',3,1],['10 out','Manchester United','Tottenham',1,1],['10 out','Sunderland','Brighton',0,2],['10 out','Ipswich Town','Fulham',2,1],['10 out','Chelsea','Bournemouth',5,1],['10 out','Aston Villa','Brentford',2,2],['10 out','Arsenal','Leeds United',2,1]],
  prox:[['Sáb 17 · 12:30','Everton','Chelsea'],['Sáb 17 · 15:00','Brentford','Liverpool'],['Sáb 17 · 15:00','Fulham','Hull City'],['Sáb 17 · 15:00','Manchester City','Ipswich Town'],['Sáb 17 · 17:30','Newcastle United','Aston Villa'],['Dom 18 · 14:00','Bournemouth','Sunderland'],['Dom 18 · 14:00','Brighton','Crystal Palace'],['Dom 18 · 14:00','Leeds United','Manchester United'],['Dom 18 · 16:30','Nottingham Forest','Arsenal'],['Seg 19 · 20:00','Tottenham','Coventry City'],['Sex 23 · 20:00','Ipswich Town','Nottingham Forest']]},
 'La Liga':{res:[['16 out','Deportivo','Levante',1,1],['12 out','Levante','Sevilha',3,3],['11 out','Racing Santander','Valência',2,2],['11 out','Betis','Osasuna',5,2],['11 out','Real Sociedad','Deportivo',3,2],['11 out','Elche','Celta',0,0],['10 out','Real Madrid','Villarreal',1,0],['10 out','Barcelona','Getafe',3,0],['10 out','Alavés','Atlético de Madrid',1,2],['9 out','Málaga','Espanyol',1,1]],
  prox:[['Sáb 17 · 13:00','Espanyol','Atlético de Madrid'],['Sáb 17 · 15:15','Villarreal','Elche'],['Sáb 17 · 17:30','Betis','Barcelona'],['Sáb 17 · 20:00','Valência','Athletic Bilbau'],['Dom 18 · 13:00','Osasuna','Racing Santander'],['Dom 18 · 15:15','Celta','Alavés'],['Dom 18 · 17:30','Málaga','Real Sociedad'],['Dom 18 · 20:00','Real Madrid','Sevilha'],['Seg 19 · 20:00','Getafe','Rayo Vallecano'],['Qua 21 · 19:00','Levante','Athletic Bilbau'],['Sex 23 · 20:00','Alavés','Málaga']]},
 'Serie A':{res:[['16 out','Frosinone','Sassuolo',4,2],['12 out','Torino','Udinese',2,1],['12 out','Atalanta','Venezia',3,1],['11 out','Cagliari','Juventus',1,1],['11 out','Sassuolo','Milan',1,1],['11 out','Lecce','Bolonha',1,2],['11 out','Lazio','Monza',3,1],['11 out','Como','Roma',0,0],['10 out','Nápoles','Frosinone',3,0],['10 out','Inter','Parma',3,0]],
  prox:[['Sáb 17 · 14:00','Venezia','Nápoles'],['Sáb 17 · 17:00','Bolonha','Inter'],['Sáb 17 · 19:45','Roma','Génova'],['Dom 18 · 11:30','Udinese','Lecce'],['Dom 18 · 14:00','Fiorentina','Como'],['Dom 18 · 17:00','Milan','Atalanta'],['Dom 18 · 19:45','Juventus','Lazio'],['Seg 19 · 17:30','Monza','Cagliari'],['Seg 19 · 19:45','Parma','Torino'],['Sex 23 · 19:45','Torino','Monza']]},
 'Bundesliga':{res:[['16 out','Eintracht Frankfurt','Colónia',1,0],['11 out','Friburgo','Schalke 04',2,1],['11 out','Colónia','Mönchengladbach',2,1],['10 out','RB Leipzig','Eintracht Frankfurt',6,0],['10 out','Paderborn','Estugarda',0,2],['10 out','Union Berlim','Elversberg',1,0],['10 out','Mainz','Bayer Leverkusen',3,4],['10 out','Augsburgo','Bayern de Munique',2,2],['10 out','Hoffenheim','Hamburgo',2,3],['9 out','Borussia Dortmund','Werder Bremen',2,2]],
  prox:[['Sáb 17 · 14:30','Union Berlim','Borussia Dortmund'],['Sáb 17 · 14:30','Hamburgo','Estugarda'],['Sáb 17 · 14:30','Werder Bremen','Paderborn'],['Sáb 17 · 14:30','Schalke 04','Mainz'],['Sáb 17 · 14:30','Elversberg','Augsburgo'],['Sáb 17 · 17:30','Bayern de Munique','RB Leipzig'],['Dom 18 · 14:30','Bayer Leverkusen','Friburgo'],['Dom 18 · 16:30','Mönchengladbach','Hoffenheim'],['Sex 23 · 19:30','Estugarda','Mönchengladbach'],['Sáb 24 · 14:30','RB Leipzig','Elversberg']]},
 'Champions League':{res:[['13 out','Villarreal','Nápoles',3,1],['14 out','Feyenoord','Como',3,2],['14 out','LASK','Liverpool',3,6],['14 out','Roma','Real Madrid',3,4],['14 out','Aston Villa','Fenerbahçe',6,0],['14 out','Shakhtar','AEK Atenas',3,1],['14 out','Bodø/Glimt','Borussia Dortmund',1,0],['14 out','Manchester City','PSG',2,4],['14 out','Betis','FC Porto',3,2],['14 out','Slovan Bratislava','Estugarda',0,3]],
  prox:[['Ter 20 · 17:45','Fenerbahçe','Slavia Praga'],['Ter 20 · 17:45','Sabah Masazir','Borussia Dortmund'],['Ter 20 · 20:00','Roma','Slovan Bratislava'],['Ter 20 · 20:00','FC Porto','PSV'],['Ter 20 · 20:00','Liverpool','Villarreal'],['Ter 20 · 20:00','Manchester City','AEK Atenas'],['Ter 20 · 20:00','PSG','Barcelona'],['Ter 20 · 20:00','Nápoles','Bodø/Glimt'],['Ter 20 · 20:00','Estugarda','Atlético de Madrid'],['Qua 21 · 17:45','Como','Manchester United']]}
};
window.SPDATA=SP;
/* Países e competições. Os dados em direto vêm da ESPN (resultados,
   classificação e notícias). A lista de reserva é a que já está no site. */
const SPCOUNTRIES=[
 {id:'pt',nome:'Portugal',flag:'🇵🇹'},
 {id:'gb',nome:'Inglaterra',flag:'🇬🇧'},
 {id:'es',nome:'Espanha',flag:'🇪🇸'},
 {id:'it',nome:'Itália',flag:'🇮🇹'},
 {id:'de',nome:'Alemanha',flag:'🇩🇪'},
 {id:'fr',nome:'França',flag:'🇫🇷'},
 {id:'br',nome:'Brasil',flag:'🇧🇷'},
 {id:'us',nome:'EUA',flag:'🇺🇸'},
 {id:'nl',nome:'Países Baixos',flag:'🇳🇱'},
 {id:'ar',nome:'Argentina',flag:'🇦🇷'},
 {id:'mx',nome:'México',flag:'🇲🇽'},
 {id:'tr',nome:'Turquia',flag:'🇹🇷'},
 {id:'sco',nome:'Escócia',flag:'🏴'},
 {id:'eu',nome:'Europa',flag:'🇪🇺'}
];
const SPLEAGUES={
 'Liga Portugal':{pais:'pt',espn:'por.1',q:'Liga Portugal futebol'},
 'Taça de Portugal':{pais:'pt',espn:'por.taca.portugal',q:'Taça de Portugal futebol'},
 'Premier League':{pais:'gb',espn:'eng.1',q:'Premier League futebol'},
 'Championship':{pais:'gb',espn:'eng.2',q:'Championship Inglaterra futebol'},
 'La Liga':{pais:'es',espn:'esp.1',q:'La Liga futebol'},
 'Serie A':{pais:'it',espn:'ita.1',q:'Serie A futebol'},
 'Bundesliga':{pais:'de',espn:'ger.1',q:'Bundesliga futebol'},
 'Ligue 1':{pais:'fr',espn:'fra.1',q:'Ligue 1 futebol'},
 'Brasileirão':{pais:'br',espn:'bra.1',q:'Brasileirão futebol'},
 'MLS':{pais:'us',espn:'usa.1',q:'MLS futebol'},
 'Eredivisie':{pais:'nl',espn:'ned.1',q:'Eredivisie futebol'},
 'Liga Argentina':{pais:'ar',espn:'arg.1',q:'Liga Profesional Argentina futebol'},
 'Liga MX':{pais:'mx',espn:'mex.1',q:'Liga MX futebol'},
 'Süper Lig':{pais:'tr',espn:'tur.1',q:'Süper Lig futebol'},
 'Scottish Premiership':{pais:'sco',espn:'sco.1',q:'Scottish Premiership futebol'},
 'Champions League':{pais:'eu',espn:'uefa.champions',q:'Champions League futebol'},
 'Europa League':{pais:'eu',espn:'uefa.europa',q:'Europa League futebol'}
};
Object.keys(SPLEAGUES).forEach(n=>{if(!SP[n])SP[n]={res:[],prox:[],tab:[],live:false,nota:''}});
const leaguesOf=c=>Object.keys(SPLEAGUES).filter(n=>SPLEAGUES[n].pais===c);
/* Clubes que não aparecem todos os dias na Liga Portugal, mas que devem
   poder ser escolhidos como equipa favorita e encontrados na pesquisa. */
const SPTEAMS=['Sporting da Covilhã','Académica','Belenenses','Leixões','Penafiel','Chaves','Rio Ave','Farense','Moreirense','Arouca','Estoril','Gil Vicente','Casa Pia','Estrela da Amadora','AVS','Tondela','Torreense','Alverca','Oliveirense','Feirense','União de Leiria','Marítimo','Nacional','Santa Clara','Vitória SC','SC Braga','Sporting','Benfica','FC Porto'];
const SPSPORTS=[
 {id:'soccer',nome:'Futebol',icon:'⚽'},
 {id:'basketball',nome:'Basquetebol',icon:'🏀'},
 {id:'football',nome:'Futebol americano',icon:'🏈'},
 {id:'hockey',nome:'Hóquei no gelo',icon:'🏒'},
 {id:'baseball',nome:'Beisebol',icon:'⚾'},
 {id:'tennis',nome:'Ténis',icon:'🎾'},
 {id:'golf',nome:'Golfe',icon:'⛳'},
 {id:'mma',nome:'Artes marciais',icon:'🥊'},
 {id:'racing',nome:'Fórmula 1',icon:'🏎️'}
];
const SPEX={
 basketball:{pais:'us',liga:'NBA',espn:'basketball/nba',label:'NBA'},
 football:{pais:'us',liga:'NFL',espn:'football/nfl',label:'NFL'},
 hockey:{pais:'us',liga:'NHL',espn:'hockey/nhl',label:'NHL'},
 baseball:{pais:'us',liga:'MLB',espn:'baseball/mlb',label:'MLB'},
 tennis:{pais:'eu',liga:'ATP',espn:'tennis/atp',label:'ATP'},
 golf:{pais:'us',liga:'PGA',espn:'golf/pga',label:'PGA Tour'},
 mma:{pais:'us',liga:'UFC',espn:'mma/ufc',label:'UFC'},
 racing:{pais:'eu',liga:'Fórmula 1',espn:'racing/f1',label:'Fórmula 1'}
};
const SPIND={tennis:1,racing:1,golf:1,mma:1};
let spSport=store.get('sps','soccer');if(!SPSPORTS.some(s=>s.id===spSport))spSport='soccer';
const spLogoC={};
let spCountry=store.get('spc','pt');if(!SPCOUNTRIES.some(c=>c.id===spCountry))spCountry='pt';
let spCur=store.get('spl','Liga Portugal');
if(!SPLEAGUES[spCur]||SPLEAGUES[spCur].pais!==spCountry)spCur=leaguesOf(spCountry)[0]||'Liga Portugal';
const ESPN_API='https://site.api.espn.com/apis/site/v2/sports/soccer/';
const ESPN_ST='https://site.api.espn.com/apis/v2/sports/soccer/';
const spDate=d=>new Date(d).toLocaleDateString('pt-PT',{day:'numeric',month:'short'});
const spDateT=d=>new Date(d).toLocaleString('pt-PT',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const spScore=v=>{if(v==null||v==='')return undefined;if(typeof v==='object')v=v.value!==undefined?v.value:v.displayValue;if(v==null||v===''||isNaN(+v))return undefined;return +v};
const spState=(e,c)=>(e.status&&e.status.type&&e.status.type.state)||(c&&c.status&&c.status.type&&c.status.type.state)||'';
function spParse(e){
  const c=e.competitions&&e.competitions[0];if(!c)return null;
  const h=(c.competitors||[]).find(x=>x.homeAway==='home'),a=(c.competitors||[]).find(x=>x.homeAway==='away');
  if(!h||!a)return null;
  return {id:e.id,date:e.date,state:spState(e,c),h:h.team.displayName,a:a.team.displayName,hs:spScore(h.score),as:spScore(a.score)};
}
async function spMonth(id,ym){
  const j=await (await fetch(ESPN_API+id+'/scoreboard?dates='+ym,{cache:'no-store'})).json();
  return (j.events||[]).map(spParse).filter(Boolean);
}
async function spStandings(id){
  const j=await (await fetch(ESPN_ST+id+'/standings',{cache:'no-store'})).json();
  const ch=(j.children||[]).find(x=>x.standings&&x.standings.entries)||(j.children||[])[0];
  const en=(ch&&ch.standings&&ch.standings.entries)||[];
  return en.map(x=>{const s={};(x.stats||[]).forEach(v=>s[v.name]=v.value);return [Math.round(s.rank||0),x.team&&x.team.displayName||'',Math.round(s.gamesPlayed||0),Math.round(s.points||0)]}).filter(r=>r[1]).sort((a,b)=>a[0]-b[0]);
}
async function spNews(n){
  const conf=SPLEAGUES[n],L=SP[n];L.news=[];
  try{
    const j=await (await fetch(ESPN_API+conf.espn+'/news',{cache:'no-store'})).json();
    L.news=(j.articles||[]).slice(0,6).map(a=>{const im=(a.images||[])[0]||{};return {t:a.headline||'',r:a.description||'',d:a.published?new Date(a.published).toLocaleDateString('pt-PT',{day:'numeric',month:'short'}):'',f:'ESPN',u:(a.links&&a.links.web&&a.links.web.href)||(a.links&&a.links.mobile&&a.links.mobile.href)||'#',img:im.url||'',alt:im.alt||im.caption||''}}).filter(x=>x.t&&x.u!=='#');
  }catch(e){}
  if(!L.news.length){
    try{
      const rss='https://news.google.com/rss/search?q='+encodeURIComponent(conf.q)+'&hl=pt-PT&gl=PT&ceid=PT:pt-150';
      const j=await (await fetch('https://api.rss2json.com/v1/api.json?rss_url='+encodeURIComponent(rss),{cache:'no-store'})).json();
      L.news=(j.items||[]).slice(0,6).map(i=>{const m=String(i.title||'').match(/^(.*)\s+[-–—]\s+([^-–—]{2,42})$/);return {t:m?m[1]:i.title,r:'',d:(i.pubDate||'').slice(0,10),f:m?m[2]:'Google News',u:i.link||'#'}}).filter(x=>x.t&&x.u!=='#');
    }catch(e){}
  }
  return L.news;
}
async function liveSport(n,force){
  const conf=SPLEAGUES[n];if(!conf)return;
  const L=SP[n]||(SP[n]={res:[],prox:[],tab:[],live:false,nota:''});
  if(L.busy)return L.busy;
  if(!force&&L.live&&Date.now()-(L.ts||0)<10*60*1000)return;
  L.loading=true;
  L.busy=(async()=>{
    const now=new Date(),ym=m=>{const d=new Date(now.getFullYear(),now.getMonth()+m,1);return d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')};
    const months=[-1,0,1].map(ym);
    const [ms,tab]=await Promise.all([
      Promise.all(months.map(mo=>spMonth(conf.espn,mo).catch(()=>[]))),
      spStandings(conf.espn).catch(()=>[])
    ]);
    const seen={},all=[];ms.flat().forEach(e=>{if(!seen[e.id]){seen[e.id]=1;all.push(e)}});
    const done=all.filter(e=>e.state==='post'&&e.hs!==undefined&&e.as!==undefined).sort((a,b)=>new Date(a.date)-new Date(b.date));
    const pre=all.filter(e=>e.state==='pre').sort((a,b)=>new Date(a.date)-new Date(b.date));
    L.res=done.slice(-12).reverse().map(e=>[spDate(e.date),e.h,e.a,e.hs,e.as]);
    L.prox=pre.slice(0,12).map(e=>[spDateT(e.date),e.h,e.a]);
    L.tab=tab;
    const ok=all.length>0;
    L.live=ok;L.ts=ok?Date.now():L.ts;
    L.nota=ok?'':'Não encontrei dados em direto para esta competição. Tenta outra vez mais tarde.';
    await spNews(n);
    if(typeof fillFav==='function')fillFav();
  })().catch(()=>{L.live=false;L.nota='Não consegui obter os dados em direto desta competição. Tenta outra vez mais tarde.'}).then(()=>{L.loading=false;L.busy=null});
  return L.busy;
}

/* ---- Redes sociais dos jogos ---- */
const SOC={'Brawl Stars':{x:'BrawlStars',rd:'Brawlstars',yt:'@brawlstars'},'Clash Royale':{x:'ClashRoyale',rd:'ClashRoyale',yt:'@clashroyale'},'Cookie Run: Kingdom':{rd:'CookieRunKingdom'},'Pokémon GO':{x:'PokemonGoApp',rd:'pokemongo'},'Roblox':{x:'Roblox',rd:'roblox',yt:'@Roblox'},'Minecraft':{x:'Minecraft',rd:'Minecraft',yt:'@Minecraft'}};
async function redditPosts(sub){
  const j=await (await fetch(`https://www.reddit.com/r/${sub}/hot.json?limit=8&raw_json=1`)).json();
  return j.data.children.filter(c=>!c.data.stickied).slice(0,5).map(c=>({t:c.data.title,s:c.data.score,u:'https://www.reddit.com'+c.data.permalink}));
}
function showSocial(n){
  const q=encodeURIComponent(n),s=SOC[n]||{};
  const L=[s.x&&['X oficial','https://x.com/'+s.x],s.rd&&['Reddit oficial','https://www.reddit.com/r/'+s.rd+'/'],s.yt&&['YouTube oficial','https://www.youtube.com/'+s.yt],['Procurar no X','https://x.com/search?q='+q+'&f=live'],['Reddit: mais recentes','https://www.reddit.com/search/?q='+q+'&sort=new'],['YouTube: vídeos recentes','https://www.youtube.com/results?search_query='+q+'+news&sp=CAI%3D']].filter(Boolean);
  $('#c-social').innerHTML='<h3 class="mt">Redes sociais</h3><div class="lk">'+L.map(l=>`<a class="btn" href="${esc(l[1])}" target="_blank" rel="noopener">${esc(l[0])}</a>`).join('')+'</div><p class="note">Não consigo ler as publicações das redes sociais por ti, porque exigem conta. Abre as ligações para ver as mais recentes.</p>';
  $('#c-reddit').innerHTML='';
  if(LOCALMODE&&s.rd){
    redditPosts(s.rd).then(a=>{$('#c-reddit').innerHTML='<h3 class="mt">Reddit em direto</h3>'+a.map(p=>`<div class="item"><b>${esc(p.t)}</b><small>${p.s} votos · <a href="${esc(p.u)}" target="_blank" rel="noopener">abrir no Reddit</a></small></div>`).join('')}).catch(()=>{});
  }
}
[["Desporto","Sport","Deportes","Sport"],["Resultados e próximos jogos","Results and upcoming matches","Resultados y próximos partidos","Résultats et prochains matchs"],["Resultados recentes","Recent results","Resultados recientes","Résultats récents"],["Próximos jogos","Upcoming matches","Próximos partidos","Prochains matchs"],["Classificação","Standings","Clasificación","Classement"],["Redes sociais","Social media","Redes sociales","Réseaux sociaux"],["Reddit em direto","Live Reddit","Reddit en directo","Reddit en direct"],["Procurar no X","Search on X","Buscar en X","Chercher sur X"],["Não encontrei os próximos jogos.","I couldn't find the upcoming matches.","No encontré los próximos partidos.","Je n'ai pas trouvé les prochains matchs."],["Dados em direto (ESPN).","Live data (ESPN).","Datos en directo (ESPN).","Données en direct (ESPN)."]].forEach(r=>{DICT.en[r[0]]=r[1];DICT.es[r[0]]=r[2];DICT.fr[r[0]]=r[3]});
trAll();
/* ---- Desporto: emblemas, estatísticas e gráficos ---- */
function sig(n){const w=n.replace(/[^\p{L}\p{N} ]/gu,' ').split(/\s+/).filter(Boolean),k=w.filter(x=>!/^(fc|sc|sl|cp|rb|ac|as|ss|us|1\.?)$/i.test(x));return k.length?k:w}
function code(n){const w=sig(n);return (w[0]||n).slice(0,3).toUpperCase()}
function crest(n){const w=sig(n),ini=w.length>1?(w[0][0]+w[1][0]):(w[0]||n).slice(0,2);return `<span class="cr" style="--h:${hueOf(n)}" aria-hidden="true">${esc(ini.toUpperCase())}</span>`}
function isFavT(n){const f=store.get('spfav','');return !!f&&gnorm(f)===gnorm(n)}
function mrow2(d,h,a,hs,as){
  const ok=typeof hs==='number'&&!isNaN(hs),fav=isFavT(h)||isFavT(a);
  return `<div class="mrow${fav?' fav':''}"><span class="md">${esc(d)}</span><span class="mh${ok&&hs>as?' win':''}"><span class="tn">${esc(h)}</span>${spCrest(h)}</span><b class="ms">${ok?hs+' – '+as:'vs'}</b><span class="ma${ok&&as>hs?' win':''}">${spCrest(a)}<span class="tn">${esc(a)}</span></span></div>`;
}
function fixtures(prox,f){let cur='',out='';prox.filter(f).forEach(r=>{const p=r[0].split(' · '),d=p[0],t=p[1]||'';if(d!==cur){cur=d;out+=`<div class="dayh">${esc(d)}</div>`}out+=mrow2(t,r[1],r[2])});return out}
function sstats(res){let g=0,hw=0,dr=0,aw=0,big=null;res.forEach(r=>{g+=r[3]+r[4];if(r[3]>r[4])hw++;else if(r[3]<r[4])aw++;else dr++;if(!big||Math.abs(r[3]-r[4])>Math.abs(big[3]-big[4]))big=r});return {n:res.length,g,hw,dr,aw,big}}
function donut(a,b,c){
  const t=a+b+c||1,R=42,C=2*Math.PI*R;let off=0;
  const seg=(v,col)=>{const l=v/t*C,s=`<circle r="${R}" cx="60" cy="60" fill="none" stroke="${col}" stroke-width="16" stroke-dasharray="${l.toFixed(1)} ${(C-l).toFixed(1)}" stroke-dashoffset="${(-off).toFixed(1)}" transform="rotate(-90 60 60)"/>`;off+=l;return s};
  return `<svg class="donut" viewBox="0 0 120 120" role="img" aria-label="Distribuição dos resultados: casa, empate e fora"><circle r="${R}" cx="60" cy="60" fill="none" stroke="var(--line)" stroke-width="16"/>${seg(a,'var(--accent)')}${seg(b,'var(--dim)')}${seg(c,'var(--accent2)')}<text x="60" y="60" text-anchor="middle" font-size="22" font-weight="700" fill="currentColor">${a+b+c}</text><text x="60" y="76" text-anchor="middle" font-size="9" fill="var(--dim)">jogos</text></svg>`;
}
function goalsChart(res){
  const ds=res.slice().reverse(),n=ds.length,W=640,H=176,P=22,bw=Math.min(34,(W-2*P)/n-12),mx=Math.max(4,...ds.map(r=>r[3]+r[4])),u=(H-70)/mx,base=H-36;
  const bars=ds.map((r,i)=>{const cx=P+(i+.5)*(W-2*P)/n,hh=r[3]*u,aa=r[4]*u,x=(cx-bw/2).toFixed(1);
    return `<rect x="${x}" y="${(base-hh).toFixed(1)}" width="${bw.toFixed(1)}" height="${hh.toFixed(1)}" rx="3" fill="var(--accent)"/><rect x="${x}" y="${(base-hh-aa).toFixed(1)}" width="${bw.toFixed(1)}" height="${aa.toFixed(1)}" rx="3" fill="var(--accent2)"/><text x="${cx.toFixed(1)}" y="${(base-hh-aa-5).toFixed(1)}" text-anchor="middle" font-size="11" fill="currentColor">${r[3]+r[4]}</text><text x="${cx.toFixed(1)}" y="${H-19}" text-anchor="middle" font-size="9" fill="var(--dim)">${esc(code(r[1]))}</text><text x="${cx.toFixed(1)}" y="${H-8}" text-anchor="middle" font-size="9" fill="var(--dim)">${esc(code(r[2]))}</text>`}).join('');
  return `<svg class="tchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Golos por jogo, casa e fora">${bars}</svg>`;
}
function fillFav(){
  const teams=[...new Set(SPTEAMS.concat(Object.values(SP).flatMap(L=>(L.res||[]).concat(L.prox||[]).flatMap(r=>[r[1],r[2]]))))].filter(Boolean).sort((a,b)=>a.localeCompare(b,'pt'));
  const cur=store.get('spfav','');
  $('#spfav').innerHTML='<option value="">—</option>'+teams.map(t=>`<option${t===cur?' selected':''}>${esc(t)}</option>`).join('');
}
function renderSp(){
  const L=SP[spCur]||{res:[],prox:[],tab:[],news:[]};
  const q=gnorm($('#spq').value||''),sóFav=!!($('#spOnlyFav')&&$('#spOnlyFav').checked);
  const f=r=>(!q||gnorm(r[1]+' '+r[2]).includes(q))&&(!sóFav||isFavT(r[1])||isFavT(r[2]));
  const isExt=!!(SPEX[spSport]&&SPEX[spSport].liga===spCur);
  $('#spCountries').innerHTML=isExt?'':SPCOUNTRIES.map(c=>`<button type="button" data-spc="${c.id}" aria-pressed="${c.id===spCountry}">${c.flag} ${esc(c.nome)}</button>`).join('');
  $('#spPills').innerHTML=isExt?`<button type="button" data-sp="${esc(spCur)}" aria-pressed="true">${esc(spCur)}</button>`:leaguesOf(spCountry).map(n=>`<button type="button" data-sp="${esc(n)}" aria-pressed="${n===spCur}">${esc(n)}</button>`).join('');
  renderSpSports();
  if(isExt){
    $('#c-desporto').innerHTML=L.html||(L.loading?'<div class="skel" aria-hidden="true"><span></span><span></span><span></span></div>':'<p class="note">A carregar os dados desta modalidade…</p>');
    return;
  }
  const done=(L.res||[]).filter(r=>typeof r[3]==='number'&&!isNaN(r[3])&&!isNaN(r[4])),s=sstats(done);
  const cards=s.n?`<div class="stats"><div class="sc"><b>${s.n}</b><span>Jogos analisados</span></div><div class="sc"><b>${s.g}</b><span>Golos</span></div><div class="sc"><b>${(s.g/s.n).toFixed(1)}</b><span>Média por jogo</span></div><div class="sc"><b>${Math.round(s.hw/s.n*100)}%</b><span>Vitórias da casa</span></div>${s.big?`<div class="sc wide2"><b>${esc(s.big[1])} ${s.big[3]}–${s.big[4]} ${esc(s.big[2])}</b><span>Maior goleada</span></div>`:''}</div>`:'';
  const charts=s.n>1?`<div class="chrow"><div class="chd">${donut(s.hw,s.dr,s.aw)}<div class="lg"><span><i style="background:var(--accent)"></i>Casa ${s.hw}</span><span><i style="background:var(--dim)"></i>Empate ${s.dr}</span><span><i style="background:var(--accent2)"></i>Fora ${s.aw}</span></div></div><div class="chg"><h3 class="mt" style="margin-top:0">Golos por jogo</h3>${goalsChart(done)}<div class="lg"><span><i style="background:var(--accent)"></i>Casa</span><span><i style="background:var(--accent2)"></i>Fora</span></div></div></div>`:'';
  const res=(L.res||[]).filter(f),prox=(L.prox||[]).filter(f);
  const tab=(L.tab&&L.tab.length)?`<h3 class="mt">Classificação</h3>`+L.tab.map(r=>{const mx=Math.max(...L.tab.map(x=>x[3]))||1;return `<div class="crow${isFavT(r[1])?' fav':''}"><span class="md">${r[0]}º</span><span class="win">${spCrest(r[1])} ${esc(r[1])}</span><span class="md">${r[2]} jogos</span><b>${r[3]} pts</b><div class="tbar"><i style="width:${(r[3]/mx*100).toFixed(0)}%"></i></div></div>`}).join(''):'';
  const news=spNewsHTML(L.news,spCur);
  const empty=!res.length&&!prox.length?`<h3 class="mt">Resultados recentes</h3>${L.loading?'<div class="skel" aria-hidden="true"><span></span><span></span><span></span></div>':'<p class="note">Ainda não tenho resultados guardados desta competição. A versão em direto vai buscá-los automaticamente.</p>'}<h3 class="mt">Próximos jogos</h3>${L.loading?'<div class="skel" aria-hidden="true"><span></span><span></span></div>':'<p class="note">Ainda não tenho os próximos jogos desta competição.</p>'}`:'';
  const body=empty||(`<h3 class="mt">Resultados recentes</h3>`+(res.length?res.map(r=>mrow2(r[0],r[1],r[2],r[3],r[4])).join(''):'<p class="note">Sem resultados.</p>')+`<h3 class="mt">Próximos jogos</h3>`+(prox.length?fixtures(prox,f):'<p class="note">Não encontrei os próximos jogos.</p>')+tab);
  const foot=L.live?`<p class="stamp">Dados em direto (ESPN)${L.ts?' · atualizado '+new Date(L.ts).toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'}):''}.</p>`:'<p class="stamp">Dados guardados no site. Escolhe um país e uma competição para tentar obter resultados em direto.</p>';
  $('#c-desporto').innerHTML=cards+charts+body+news+foot+`<div class="lk"><button type="button" id="spRefresh">Atualizar resultados</button><a class="btn" href="${esc('https://www.google.com/search?q='+encodeURIComponent(spCur+' resultados'))}" target="_blank" rel="noopener">Ver no Google</a></div>`;
}
function spLoad(){
  if(!LOCALMODE)return;
  const p=liveSport(spCur);renderSp();
  if(p&&p.then)p.then(()=>{fillFav();renderSp()}).catch(()=>renderSp());
}
$('#spCountries').onclick=e=>{
  const b=e.target.closest('[data-spc]');if(!b)return;
  spCountry=b.dataset.spc;store.set('spc',spCountry);
  const ls=leaguesOf(spCountry);spCur=ls[0]||spCur;store.set('spl',spCur);
  spSport='soccer';store.set('sps','soccer');
  renderSp();spLoad();
};
$('#spPills').onclick=e=>{
  const b=e.target.closest('[data-sp]');if(!b)return;
  spCur=b.dataset.sp;
  const ext=!!(SPEX[spSport]&&SPEX[spSport].liga===spCur);
  if(!ext)store.set('spl',spCur);
  renderSp();
  if(LOCALMODE&&!ext&&!SP[spCur].live)spLoad();
};
$('#c-desporto').onclick=e=>{
  if(e.target.id!=='spRefresh')return;
  SP[spCur].live=false;
  renderSp();
  liveSport(spCur,true).then(()=>{fillFav();renderSp()}).catch(()=>renderSp());
};
$('#spfav').onchange=()=>{store.set('spfav',$('#spfav').value);renderSp();renderHome()};
$('#spOnlyFav').onchange=renderSp;
TXT.desporto=()=>{const L=SP[spCur]||{res:[],prox:[],ext:null};const nome=(SPEX[spSport]&&SPEX[spSport].liga===spCur)?SPEX[spSport].label:spCur;
  if(L.ext){const r=L.ext.done||[],p=L.ext.pre||[];return nome+'. Resultados recentes: '+(r.slice(0,5).map(e=>(e.name||'')+(e.people&&e.people[0]?' — '+e.people.slice(0,3).map(x=>x.n).join(', '):'')).join('; ')||'não encontrei.')+'. Próximos eventos: '+(p.slice(0,5).map(e=>e.name||'').join('; ')||'não encontrei.')}
  if(!L.res.length&&!L.prox.length)return nome+'. Ainda não tenho dados desta competição.';return nome+'. Resultados recentes: '+L.res.slice(0,5).map(r=>`${r[1]} ${r[3]}, ${r[2]} ${r[4]}`).join('; ')+'. Próximos jogos: '+(L.prox.slice(0,5).map(r=>`${r[0]}, ${r[1]} contra ${r[2]}`).join('; ')||'não encontrei.')};
window.spWidget=()=>{
  const fav=store.get('spfav',''),all=[];
  if(!fav)return '<b>Escolhe a tua equipa</b><small>Abre o Desporto e escolhe a equipa que queres seguir. Fica guardada só neste aparelho.</small>';
  Object.keys(SP).forEach(l=>(SP[l].prox||[]).forEach(r=>all.push([l,r])));
  const x=all.find(([l,r])=>gnorm(r[1])===gnorm(fav)||gnorm(r[2])===gnorm(fav));
  return x?`<b>${esc(x[1][1])} – ${esc(x[1][2])}</b><small>${esc(x[1][0])} · ${esc(x[0])}</small>`:`<b>${esc(fav)}</b><small>Sem próximo jogo nos dados. Procura a equipa no Desporto para abrir os jogos.</small>`;
};
fillFav();
if(spSport==='soccer'){renderSp();spLoad()}
else{renderSp();spSportLoad(spSport)}
renderHome();

/* ---- Desporto: mais modalidades, pesquisa de equipas e emblemas ---- */
function spLogoOf(n){return spLogoC[gnorm(n)]||''}
function spCrest(n){
  const u=spLogoOf(n),w=sig(n),ini=(w.length>1?(w[0][0]+w[1][0]):(w[0]||n).slice(0,2)).toUpperCase();
  return u?`<span class="crlimg" style="--h:${hueOf(n)}" aria-hidden="true"><span class="crfb">${esc(ini)}</span><img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none'"></span>`:crest(n);
}
const spWkC={};
async function spWikiLogo(n){
  const k=gnorm(n);if(k in spWkC)return spWkC[k];
  try{
    for(const lang of ['en','pt']){
      const r=await fetch('https://'+lang+'.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(String(n).replace(/ /g,'_')),{cache:'force-cache'});
      if(!r.ok)continue;
      const j=await r.json();
      if(j.thumbnail&&j.thumbnail.source)return spWkC[k]=j.thumbnail.source;
    }
  }catch(e){}
  return spWkC[k]=null;
}
function spCrestLazy(n){
  const u=spLogoOf(n),w=sig(n),ini=(w.length>1?(w[0][0]+w[1][0]):(w[0]||n).slice(0,2)).toUpperCase();
  return `<span class="crlimg" style="--h:${hueOf(n)}"${u?'':` data-wk="${esc(n)}"`} aria-hidden="true"><span class="crfb">${esc(ini)}</span>${u?`<img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none'">`:''}</span>`;
}
function spPaintWikiLogos(root){
  root.querySelectorAll('[data-wk]').forEach(async el=>{
    if(el.dataset.wkDone)return;el.dataset.wkDone='1';
    const u=await spWikiLogo(el.dataset.wk);
    if(u)el.insertAdjacentHTML('beforeend',`<img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none'">`);
  });
}
function spTeamSearch(q){
  const box=$('#spTeamHits');if(!box)return;
  const s=String(q||'').trim();
  if(s.length<2){box.innerHTML='';box.hidden=true;$('#spq').setAttribute('aria-expanded','false');return}
  clearTimeout(spTeamSearch._t);
  box.hidden=false;$('#spq').setAttribute('aria-expanded','true');
  box.innerHTML='<p class="note" style="margin:0">A procurar equipas…</p>';
  spTeamSearch._t=setTimeout(async()=>{
    try{
      const r=await fetch('https://site.api.espn.com/apis/common/v3/search?query='+encodeURIComponent(s)+'&limit=12',{cache:'no-store'});
      const j=await r.json();
      const teams=(j.items||[]).filter(x=>x.type==='team'&&x.sport&&x.league).slice(0,10);
      if(!teams.length){box.innerHTML='<p class="note" style="margin:0">Nenhuma equipa encontrada.</p>';return}
      box.innerHTML=teams.map(t=>{
        const lg=SPLEAGUES[t.league]?t.league:(SPEX[t.sport]&&SPEX[t.sport].liga)||t.league;
        const logo=(t.logos&&t.logos[0]&&t.logos[0].href)||(t.logo||'');
        if(logo)spLogoC[gnorm(t.displayName)]=logo;
        return `<button type="button" class="teamhit" data-team="${esc(t.id)}" data-tname="${esc(t.displayName)}" data-tleague="${esc(t.league)}" data-tsport="${esc(t.sport)}">${spCrestLazy(t.displayName)}<span><b>${esc(t.displayName)}</b><small>${esc(lg||t.sport)}</small></span></button>`;
      }).join('');
      spPaintWikiLogos(box);
    }catch(e){box.innerHTML='<p class="note" style="margin:0">Não consegui procurar equipas agora. Verifica a ligação.</p>'}
  },280);
}
async function spTeamOpen(id,name,league,sport){
  const box=$('#c-desporto');if(!box)return;
  $('#spTeamHits').hidden=true;$('#spq').setAttribute('aria-expanded','false');
  const slug=league||(SPEX[sport]&&SPEX[sport].liga);
  box.innerHTML='<h3 class="mt">'+esc(name)+'</h3><div class="skel" aria-hidden="true"><span></span><span></span><span></span></div>';
  if(!slug){box.innerHTML='<h3 class="mt">'+esc(name)+'</h3><p class="note">Não sei em que competição procurar esta equipa. Tenta outra vez noutra modalidade.</p>';return}
  try{
    const r=await fetch('https://site.api.espn.com/apis/site/v2/sports/'+encodeURIComponent(sport||'soccer')+'/'+encodeURIComponent(slug)+'/teams/'+encodeURIComponent(id)+'/schedule',{cache:'no-store'});
    const j=await r.json();
    const evs=(j.events||[]).map(e=>{
      const c=e.competitions&&e.competitions[0];if(!c)return null;
      const comps=c.competitors||[],h=comps.find(x=>x.homeAway==='home'),a=comps.find(x=>x.homeAway==='away');
      if(!h||!a)return null;
      const st=spState(e,c);
      return {d:e.date,h:h.team.displayName,a:a.team.displayName,hs:spScore(h.score),as:spScore(a.score),state:st};
    }).filter(Boolean).sort((x,y)=>new Date(x.d)-new Date(y.d));
    const done=evs.filter(e=>e.state==='post'&&e.hs!==undefined).slice(-8).reverse(),pre=evs.filter(e=>e.state==='pre').slice(0,8);
    const row=e=>`<div class="mrow"><span class="md">${esc(spDate(e.d))}</span><span class="mh"><span class="tn">${esc(e.h)}</span>${spCrest(e.h)}</span><b class="ms">${e.hs!==undefined?e.hs+' – '+e.as:'vs'}</b><span class="ma">${spCrest(e.a)}<span class="tn">${esc(e.a)}</span></span></div>`;
    box.innerHTML='<h3 class="mt">'+spCrestLazy(name)+' '+esc(name)+'</h3><p class="note">Resultados e jogos recentes obtidos da ESPN. Podes voltar às competições no seletor acima.</p>'+
      '<h3 class="mt">Resultados recentes</h3>'+(done.length?done.map(row).join(''):'<p class="note">Sem resultados recentes.</p>')+
      '<h3 class="mt">Próximos jogos</h3>'+(pre.length?pre.map(row).join(''):'<p class="note">Sem próximos jogos nos dados.</p>')+
      '<div class="lk"><button type="button" id="spTeamBack">Voltar às competições</button></div>';
    spPaintWikiLogos(box);
    const b=document.getElementById('spTeamBack');if(b)b.onclick=spReturn;
  }catch(e){box.innerHTML='<h3 class="mt">'+spCrestLazy(name)+' '+esc(name)+'</h3><p class="note">Não consegui obter os jogos desta equipa. Verifica a ligação.</p><div class="lk"><button type="button" id="spTeamBack">Voltar às competições</button></div>';spPaintWikiLogos(box);const b=document.getElementById('spTeamBack');if(b)b.onclick=spReturn}
}
function spReturn(){renderSp();if(spSport==='soccer')spLoad();else spSportLoad(spSport)}
function spExtEvents(s,j){
  const evs=(j.events||[]).map(e=>{
    const comps=e.competitions||[],state=e.status&&e.status.type&&e.status.type.state;
    if(s==='mma'){
      const bouts=comps.slice(0,6).map(c=>({
        label:(c.type&&(c.type.abbreviation||c.type.text))||'Combate',
        people:(c.competitors||[]).map(x=>({n:(x.athlete&&x.athlete.displayName)||(x.team&&x.team.displayName)||'',o:x.order,w:!!x.winner,s:x.score&&(typeof x.score==='object'?(x.score.displayValue||''):x.score)}))
      })).filter(b=>b.people.length);
      return bouts.length?{id:e.id,date:e.date,name:e.name,state,bouts}:null;
    }
    const c=comps[0]||{};
    return {id:e.id,date:e.date,name:e.name,state,label:(c.type&&(c.type.text||c.type.abbreviation))||'',
      people:(c.competitors||[]).slice(0,12).map(x=>({n:(x.athlete&&x.athlete.displayName)||(x.team&&x.team.displayName)||'',o:x.order,w:!!x.winner,s:x.score&&(typeof x.score==='object'?(x.score.displayValue||''):x.score)}))};
  }).filter(e=>e&&((e.people&&e.people.length)||(e.bouts&&e.bouts.length)))
   .sort((a,b)=>new Date(a.date)-new Date(b.date));
  return {done:evs.filter(e=>e.state==='post').slice(-8).reverse(),pre:evs.filter(e=>e.state==='pre').slice(0,8)};
}
function spEventHTML(e){
  const ppl=ps=>ps.map(p=>`<span${p.w?' class="win"':''}>${p.o?p.o+'. ':''}${esc(p.n)}${p.s?' · '+esc(p.s):''}</span>`).join('');
  if(e.bouts)return `<div class="spEv"><b>${esc(e.name||'Evento')}</b><small>${esc(spDateT(e.date))}</small>${e.bouts.map(b=>`<div class="bout"><span class="md">${esc(b.label)}</span><div class="ppl">${ppl(b.people)}</div></div>`).join('')}</div>`;
  return `<div class="spEv"><b>${esc(e.name||'Evento')}</b><small>${esc(spDateT(e.date))}${e.label?' · '+esc(e.label):''}</small><div class="ppl">${ppl(e.people||[])}</div></div>`;
}
function spNewsHTML(list,titulo){
  if(!list||!list.length)return '';
  return `<h3 class="mt">Notícias de ${esc(titulo)}</h3><div class="spnews">`+list.map(x=>`<div class="item${x.img?' hasimg':''}">${x.img?`<div class="thumb sm"><img src="${esc(x.img)}" alt="${esc(x.alt||x.t)}" loading="lazy" referrerpolicy="no-referrer"></div>`:''}<div class="ib"><b>${esc(x.t)}</b>${x.r?`<p>${esc(x.r)}</p>`:''}<small>${esc(x.f)}${x.d?', '+esc(x.d):''} · <a href="${esc(x.u)}" target="_blank" rel="noopener">ler a fonte</a></small></div></div>`).join('')+'</div>';
}
async function spExtNews(spec){
  try{
    const j=await (await fetch('https://site.api.espn.com/apis/site/v2/sports/'+spec.espn+'/news',{cache:'no-store'})).json();
    return (j.articles||[]).slice(0,4).map(a=>{const im=(a.images||[])[0]||{};return {t:a.headline||'',r:a.description||'',d:a.published?new Date(a.published).toLocaleDateString('pt-PT',{day:'numeric',month:'short'}):'',f:'ESPN',u:(a.links&&a.links.web&&a.links.web.href)||(a.links&&a.links.mobile&&a.links.mobile.href)||'#',img:im.url||'',alt:im.alt||im.caption||''}}).filter(x=>x.t&&x.u!=='#');
  }catch(e){return []}
}
function spSportLoad(s){
  spSport=s;store.set('sps',s);
  const spec=SPEX[s];
  if(!spec){renderSp();spLoad();return}
  const L=SP[spec.liga]||(SP[spec.liga]={res:[],prox:[],tab:[],live:false,nota:''});
  spCur=spec.liga;
  L.kind=s;L.html='';L.loading=true;renderSp();
  (async()=>{
    try{
      const r=await fetch('https://site.api.espn.com/apis/site/v2/sports/'+spec.espn+'/scoreboard',{cache:'no-store'});
      if(!r.ok)throw new Error('HTTP '+r.status);
      const j=await r.json();
      if(SPIND[s]){
        const {done,pre}=spExtEvents(s,j);
        L.ext={done,pre};L.live=true;L.ts=Date.now();
        L.html='<h3 class="mt">'+esc(spec.label)+'</h3>'+
          (done.length?'<h3 class="mt">Resultados recentes</h3>'+done.map(spEventHTML).join(''):'')+
          (pre.length?'<h3 class="mt">Próximos eventos</h3>'+pre.map(spEventHTML).join(''):'')+
          (!done.length&&!pre.length?'<p class="note">Sem eventos nos dados da ESPN neste momento.</p>':'')+
          '<p class="stamp">Dados em direto (ESPN)'+(L.ts?' · atualizado '+new Date(L.ts).toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'}):'')+'.</p>';
      }else{
        const evs=(j.events||[]).map(e=>{
          const c=e.competitions&&e.competitions[0];if(!c)return null;
          const comps=c.competitors||[],h=comps.find(x=>x.homeAway==='home'),a=comps.find(x=>x.homeAway==='away');
          if(!h||!a)return null;
          const hl=(h.team.logo||(h.team.logos&&h.team.logos[0]&&h.team.logos[0].href)||''),al=(a.team.logo||(a.team.logos&&a.team.logos[0]&&a.team.logos[0].href)||'');
          if(hl)spLogoC[gnorm(h.team.displayName)]=hl;if(al)spLogoC[gnorm(a.team.displayName)]=al;
          return {id:e.id,date:e.date,h:h.team.displayName,a:a.team.displayName,hs:spScore(h.score),as:spScore(a.score),state:spState(e,c)};
        }).filter(Boolean);
        const done=evs.filter(e=>e.state==='post'&&e.hs!==undefined).sort((a,b)=>new Date(a.date)-new Date(b.date)).slice(-12).reverse();
        const pre=evs.filter(e=>e.state==='pre').sort((a,b)=>new Date(a.date)-new Date(b.date)).slice(0,12);
        L.res=done.map(e=>[spDate(e.date),e.h,e.a,e.hs,e.as]);
        L.prox=pre.map(e=>[spDateT(e.date),e.h,e.a]);
        L.tab=[];L.live=true;L.ts=Date.now();
        const row=(e,pre)=>`<div class="mrow"><span class="md">${esc(pre?spDateT(e.date):spDate(e.date))}</span><span class="mh"><span class="tn">${esc(e.h)}</span>${spCrest(e.h)}</span><b class="ms">${pre?'vs':(e.hs!==undefined?e.hs+' – '+e.as:'vs')}</b><span class="ma">${spCrest(e.a)}<span class="tn">${esc(e.a)}</span></span></div>`;
        L.html='<h3 class="mt">'+esc(spec.label)+'</h3><h3 class="mt">Resultados recentes</h3>'+
          (done.length?done.map(e=>row(e)).join(''):'<p class="note">Sem resultados recentes.</p>')+
          '<h3 class="mt">Próximos jogos</h3>'+(pre.length?pre.map(e=>row(e,1)).join(''):'<p class="note">Sem próximos jogos nos dados.</p>')+
          '<p class="stamp">Dados em direto (ESPN)'+(L.ts?' · atualizado '+new Date(L.ts).toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'}):'')+'.</p>';
      }
      const nw=await spExtNews(spec);
      if(nw.length)L.html+=spNewsHTML(nw,spec.label);
    }catch(e){L.live=false;L.html='<p class="note">Não consegui obter os dados desta modalidade agora. Verifica a ligação e tenta outra vez.</p>'}
    L.loading=false;renderSp();renderSpSports();fillFav();
  })();
}
function renderSpSports(){
  const box=$('#spSports');if(!box)return;
  const active=spSport==='soccer'?'soccer':(SPEX[spSport]&&SPEX[spSport].liga===spCur?spSport:'soccer');
  box.innerHTML=SPSPORTS.map(s=>`<button type="button" data-sps="${s.id}" aria-pressed="${s.id===active}">${s.icon} ${esc(s.nome)}</button>`).join('');
}
$('#spSports').onclick=e=>{
  const b=e.target.closest('[data-sps]');if(!b)return;
  const s=b.dataset.sps;
  if(s==='soccer'){spSport='soccer';store.set('sps','soccer');spCur=store.get('spl','Liga Portugal');if(!SPLEAGUES[spCur])spCur='Liga Portugal';renderSp();spLoad();renderSpSports();return}
  spSportLoad(s);renderSpSports();
};
$('#spTeamHits').onclick=e=>{const b=e.target.closest('[data-team]');if(!b)return;spTeamOpen(b.dataset.team,b.dataset.tname,b.dataset.tleague,b.dataset.tsport)};
$('#spq').oninput=e=>{spTeamSearch(e.target.value);if(spCur)renderSp()};
$('#spq').onkeydown=e=>{if(e.key==='Escape'){$('#spTeamHits').innerHTML='';$('#spTeamHits').hidden=true;$('#spq').setAttribute('aria-expanded','false')}};

/* ---- Pesquisa em todo o site (Ctrl+K ou /) ---- */
const goTab2=t=>{
  if(t.startsWith('desporto::team:')){
    const nome=t.slice('desporto::team:'.length);
    tabs.find(x=>x.dataset.t==='desporto').click();
    const q=$('#spq');if(q){q.value=nome;spTeamSearch(nome);q.focus()}
    scrollTo({top:0,behavior:'smooth'});return;
  }
  const [a,b]=t.split(':');tabs.find(x=>x.dataset.t===a).click();
  if(a==='noticias'&&b)setNSub(b);
  if(a==='desporto'&&b&&SP[b]){spCur=b;spCountry=SPLEAGUES[b]?SPLEAGUES[b].pais:spCountry;store.set('spl',b);store.set('spc',spCountry);renderSp();spLoad()}
  if(a==='pc'&&b){curDev=b;store.set('curdev',b);renderPC()}
  if(a==='mini'&&b&&window.setMiniGame)window.setMiniGame(b,true);
  if(a==='mundo'&&b&&typeof mzInfo==='function'){
    const info=mzInfo(b),q=$('#mzSearch');
    if(mzFavs.includes(b)){
      setTimeout(()=>mzShow(b),90);
    }else if(q){q.value=info.n;mzSearch();q.focus()}
  }
  scrollTo({top:0,behavior:'smooth'})};
function buildIndex(){
  const o=[],add=(tipo,t,s,go)=>o.push({tipo,t,s:s||'',go,k:gnorm(t+' '+(s||'')+' '+tipo)});
  DATA.noticias.forEach(n=>add('Notícias',n.t,n.r,'noticias'));
  NJ.forEach(n=>add('Notícias de jogos',n.t,n.r,'noticias:jogos'));
  Object.keys(GN).forEach(g=>GN[g].forEach(n=>add('Por jogo · '+g,n.t,n.r,'noticias:porjogo')));
  KEYS.forEach(k=>REL[k].forEach(s=>{const [d,n,p]=s.split('|');add('Lançamentos · '+label(k),n,p+(d?' · dia '+d:''),'jogos')}));
  LV.forEach(x=>add('Lives',x.t,x.r,'noticias:jogos'));
  UPD.consolas.concat(UPD.jogos).forEach(x=>add('Atualizações',x.c+' · '+x.v,x.t,'upd'));
  DATA.gratis.forEach(g=>add('Jogos grátis',g.n,g.i,'gratis'));
  Object.keys(SP).forEach(l=>SP[l].res.concat(SP[l].prox).forEach(r=>add('Desporto · '+l,r[1]+' – '+r[2],r[0]+(typeof r[3]==='number'?' · '+r[3]+'–'+r[4]:''),'desporto:'+l)));
  SPTEAMS.forEach(t=>add('Equipas',t,'Abrir os jogos desta equipa no Desporto','desporto::team:'+t));
  if(typeof MZ_CITIES!=='undefined')MZ_CITIES.forEach(c=>add('Horas',c.n,c.c+' · '+c.r+' · '+c.tz,'mundo:'+c.tz));
  allDevs().forEach(d=>d.items.forEach(x=>add('Dispositivos · '+d.nome,x.n,x.t,'pc:'+d.id)));
  [['dino','Corrida do Helper','Salta obstáculos com o boneco Helper'],['fight','Luta do Helper','Soco, chute, defesa e especial'],['snake','Serpente','Come e cresce sem bater nas paredes'],['mem','Memória','Encontra os pares'],['rps','Pedra, papel e tesoura','Vence o Helper'],['react','Reação','Toca no verde o mais depressa possível'],['quiz','Quiz','Perguntas geradas uma a uma'],['guess','Adivinha o número','Entre 1 e 100'],['simon','Simon','Repete a sequência de cores'],['space','Defesa espacial','Abate meteoros'],['dice','Dados','Rolagem rápida']].forEach(g=>add('Arcade',g[1],g[2],'mini:'+g[0]));
  return o;
}
let gIdx=[],gRes=[];
function findRender(){
  const q=gnorm($('#gs').value),tk=q.split(' ').filter(Boolean);
  gRes=tk.length?gIdx.filter(x=>tk.every(t=>x.k.includes(t))).slice(0,40):[];
  $('#gsr').innerHTML=!tk.length?'<p class="note">Escreve para pesquisar nas notícias, nos lançamentos, no desporto, nas atualizações e nos dispositivos.</p>':gRes.length?gRes.map((x,i)=>`<button type="button" class="gr" data-gs="${i}"><span class="tg">${esc(x.tipo)}</span><b>${esc(x.t)}</b><small>${esc(x.s.slice(0,110))}</small></button>`).join(''):'<p class="note">Sem resultados.</p>';
}
function openFind(){gIdx=buildIndex();dlgOpen('#ovl',$('#btnFind'),'#gs');$('#gs').value='';findRender()}
const closeFind=()=>dlgClose('#ovl');
$('#btnFind').onclick=openFind;
$('#gs').oninput=findRender;
$('#gsr').onclick=e=>{const b=e.target.closest('[data-gs]');if(!b)return;const x=gRes[+b.dataset.gs];closeFind();goTab2(x.go)};
$('#ovl').onclick=e=>{if(e.target.id==='ovl')closeFind()};
addEventListener('keydown',e=>{
  const typing=/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||'');
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openFind();return}
  if(e.key==='/'&&!typing){e.preventDefault();openFind()}
  if(e.key==='Escape'&&!$('#ovl').hidden)closeFind();
});
[["Pesquisar no site","Search the site","Buscar en el sitio","Chercher sur le site"],["Pesquisar no site: notícias, jogos, equipas, dispositivos...","Search the site: news, games, teams, devices...","Buscar en el sitio: noticias, juegos, equipos, dispositivos...","Chercher sur le site : actualités, jeux, équipes, appareils..."],["Escreve para pesquisar nas notícias, nos lançamentos, no desporto, nas atualizações e nos dispositivos.","Type to search news, releases, sport, updates and devices.","Escribe para buscar en noticias, lanzamientos, deportes, actualizaciones y dispositivos.","Écris pour chercher dans les actualités, les sorties, le sport, les mises à jour et les appareils."],["Atalhos: Ctrl+K ou «/» para abrir, Esc para fechar.","Shortcuts: Ctrl+K or «/» to open, Esc to close.","Atajos: Ctrl+K o «/» para abrir, Esc para cerrar.","Raccourcis : Ctrl+K ou « / » pour ouvrir, Échap pour fermer."],["Sem resultados.","No results.","Sin resultados.","Aucun résultat."],["Procurar equipa...","Search team...","Buscar equipo...","Chercher une équipe..."],["Procurar equipa","Search team","Buscar equipo","Chercher une équipe"],["A minha equipa","My team","Mi equipo","Mon équipe"],["Jogos analisados","Matches analysed","Partidos analizados","Matchs analysés"],["Golos","Goals","Goles","Buts"],["Média por jogo","Average per match","Media por partido","Moyenne par match"],["Vitórias da casa","Home wins","Victorias locales","Victoires à domicile"],["Maior goleada","Biggest win","Mayor goleada","Plus large victoire"],["Golos por jogo","Goals per match","Goles por partido","Buts par match"],["jogos","matches","partidos","matchs"]].forEach(r=>{DICT.en[r[0]]=r[1];DICT.es[r[0]]=r[2];DICT.fr[r[0]]=r[3]});
trAll();
/* ====== Novas funções: Hoje, Guardados, Notas, Contagens, Relógios, Calculadora, Partilha, Backup, Personalizar ====== */
window.HW=asArr('hw',[]);
HW=window.HW;
// isoOf definido no topo (alias de iso)
const MES={jan:1,fev:2,mar:3,abr:4,mai:5,jun:6,jul:7,ago:8,set:9,out:10,nov:11,dez:12};
function spISO(dl){
  const s=String(dl||'');
  const named=s.match(/(\d{1,2})\s+(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)/i);
  if(named)return `2026-${String(MES[named[2].toLowerCase()]).padStart(2,'0')}-${String(+named[1]).padStart(2,'0')}`;
  const day=s.match(/\d+/);
  return day?`2026-10-${String(+day[0]).padStart(2,'0')}`:'';
}
const relDay=(d,t0)=>{const n=Math.round((new Date(d+'T00:00')-new Date(t0+'T00:00'))/864e5);return n===0?'Hoje':n===1?'Amanhã':new Date(d+'T12:00').toLocaleDateString('pt-PT',{weekday:'long',day:'numeric',month:'long'})};

/* ---- Próximas 48 horas ---- */
function renderToday(){
  const box=$('#c-today');if(!box)return;
  if(!Array.isArray(window.HW))window.HW=asArr('hw',[]);HW=window.HW;
  if(HW.includes('today')){box.innerHTML='';return}
  const now=new Date(),t0=isoOf(now),t2=isoOf(new Date(now.getTime()+2*864e5)),it=[];
  const add=(d,h,t,k,go)=>{if(d>=t0&&d<=t2)it.push({d,h:h||'',t,k,go})};
  events.forEach(e=>add(e.d,e.h,e.t,'agenda','ferr'));
  tasks.filter(x=>!x.d&&x.due).forEach(x=>add(x.due,'',x.t,'tarefa','ferr'));
  LV.forEach(x=>{const e=x.e||x.d;if(e>=t0&&x.d<=t2)it.push({d:x.d<t0?t0:x.d,h:'',t:x.t+(x.e?' (até '+short(x.e)+')':''),k:'live',go:'noticias:jogos'})});
  KEYS.forEach(k=>{if(k==='tbc')return;REL[k].forEach(s=>{const [d,n]=s.split('|');if(d)add(k+'-'+d.padStart(2,'0'),'',n,'lanc','jogos')})});
  const fav=store.get('spfav','');
  Object.keys(SP).forEach(l=>SP[l].prox.forEach(r=>{if(fav&&(gnorm(r[1])===gnorm(fav)||gnorm(r[2])===gnorm(fav))){const [dl,tm]=r[0].split(' · ');add(spISO(dl),tm,r[1]+' – '+r[2]+' ('+l+')','jogo','desporto:'+l)}}));
  const wl=[...WLOCS,...wCustom].find(x=>x.id===wCur);
  if(wl&&wl.dias&&wl.d0===t0)add(t0,'',`Tempo em ${wl.nome}: máx. ${wl.dias[0][0]}°, mín. ${wl.dias[0][1]}°, chuva ${wl.dias[0][2]}%`,'tempo','tempo');
  it.sort((a,b)=>(a.d+a.h).localeCompare(b.d+b.h));
  const KN={agenda:'Agenda',tarefa:'Tarefa',live:'Live',lanc:'Lançamento',jogo:'Jogo',tempo:'Tempo'};
  let cur='',out='';
  it.slice(0,14).forEach((x,i)=>{if(x.d!==cur){cur=x.d;out+=`<div class="tld">${esc(relDay(x.d,t0))}</div>`}out+=`<button type="button" class="tli k-${x.k}" data-tgo="${esc(x.go)}"><span class="dot"></span><span class="md">${esc(x.h)}</span><span>${esc(x.t)}</span><span class="tag">${KN[x.k]||''}</span></button>`});
  box.innerHTML=`<section class="card tl"><div class="ph"><h2>Próximas 48 horas</h2></div>${out||'<p class="note" style="margin:0">Nada marcado para as próximas 48 horas.</p>'}</section>`;
}
$('#c-today').onclick=e=>{const b=e.target.closest('[data-tgo]');if(b)goTab2(b.dataset.tgo)};

/* ---- Guardados (estrelas) ---- */
const SVMAP={'#c-noticias':['Notícias','noticias'],'#c-gnews':['Notícias de jogos','noticias:jogos'],'#c-lives':['Live','noticias:jogos'],'#c-jogos':['Lançamento','jogos'],'#c-gratis':['Jogo grátis','gratis'],'#c-upd':['Atualização','upd'],'#c-porjogo':['Por jogo','noticias:porjogo']};
let saved=asArr('saved',[]);
const svSave=()=>store.set('saved',JSON.stringify(saved));
function itemInfo(sel,el){
  const bs=el.querySelectorAll('b'),title=(bs[bs.length-1]||{}).textContent||'',[tipo,go]=SVMAP[sel];let date='';
  if(sel==='#c-jogos'){const d=(el.querySelector('.dbox b')||{}).textContent;if(d&&!isNaN(+d))date=KEYS[mi]+'-'+String(+d).padStart(2,'0')}
  if(sel==='#c-lives'){const x=LV.find(v=>v.t===title);if(x)date=x.d}
  return {id:tipo+'|'+title,t:title,tipo,go,date};
}
function starify(sel){
  const root=$(sel);if(!root)return;
  const run=()=>root.querySelectorAll('.item.hasimg:not(.sv)').forEach(el=>{
    el.classList.add('sv');const info=itemInfo(sel,el),on=saved.some(s=>s.id===info.id);el._info=info;
    el.insertAdjacentHTML('beforeend',`<button type="button" class="star" aria-pressed="${on}" aria-label="Guardar" data-sid="${esc(info.id)}">${on?'★':'☆'}</button>`);
  });
  new MutationObserver(run).observe(root,{childList:true});run();
  root.addEventListener('click',e=>{const b=e.target.closest('.star');if(!b)return;const el=b.closest('.item'),info=el&&el._info;if(!info)return;
    const i=saved.findIndex(s=>s.id===info.id);if(i>=0)saved.splice(i,1);else saved.push(info);svSave();renderSaved()});
}
let svQ='',svOrder='guardado';
function renderSaved(){
  const box=$('#c-saved');
  document.querySelectorAll('.star').forEach(b=>{const on=saved.some(s=>s.id===b.dataset.sid);b.setAttribute('aria-pressed',String(on));b.textContent=on?'★':'☆'});
  if(HW.includes('saved')){box.innerHTML='';return}
  const t0=new Date();t0.setHours(0,0,0,0),q=dnorm(svQ);
  let list=saved.map((s,i)=>({s,i})).filter(x=>!q||dnorm(x.s.t+' '+x.s.tipo).includes(q));
  if(svOrder==='titulo')list.sort((a,b)=>a.s.t.localeCompare(b.s.t,'pt-PT'));
  else if(svOrder==='tipo')list.sort((a,b)=>a.s.tipo.localeCompare(b.s.tipo,'pt-PT')||a.s.t.localeCompare(b.s.t,'pt-PT'));
  else if(svOrder==='data')list.sort((a,b)=>String(b.s.date||'').localeCompare(String(a.s.date||''))||b.i-a.i);
  else list.sort((a,b)=>b.i-a.i);
  const rows=list.map(({s,i})=>{let cd='';if(s.date){const n=Math.round((new Date(s.date+'T00:00')-t0)/864e5);cd=n>1?' · faltam '+n+' dias':n===1?' · amanhã':n===0?' · hoje':' · já saiu'}return `<div class="svr"><button type="button" class="svb" data-sgo="${i}"><b>${esc(s.t)}</b><small>${esc(s.tipo)}${cd}</small></button><button type="button" class="svx" data-sdel="${i}" aria-label="Remover dos guardados">×</button></div>`}).join('');
  box.innerHTML=`<section class="card" style="margin-top:16px"><div class="ph"><h2>Guardados <span class="cnt">${saved.length}</span></h2></div>`+
    `<div class="row wrap svtools"><input id="svFilter" type="search" placeholder="Procurar nos guardados" aria-label="Procurar nos guardados" value="${esc(svQ)}"><select id="svOrder" aria-label="Ordenar guardados"><option value="guardado">Mais recentes</option><option value="titulo">Por título</option><option value="tipo">Por tipo</option><option value="data">Por data</option></select></div>`+
    (rows||'<p class="note" style="margin:0">'+(saved.length?'Nada corresponde à pesquisa.':'Toca na estrela de uma notícia, lançamento ou live para a guardares aqui.')+'</p>')+'</section>';
  const fi=$('#svFilter');if(fi){fi.oninput=()=>{svQ=fi.value;renderSaved();const n=$('#svFilter');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}}}
  const so=$('#svOrder');if(so){so.value=svOrder;so.onchange=()=>{svOrder=so.value;renderSaved()}}
}
$('#c-saved').onclick=e=>{const g=e.target.closest('[data-sgo]'),d=e.target.closest('[data-sdel]');if(g){const s=saved[+g.dataset.sgo];if(s)goTab2(s.go)}if(d){saved.splice(+d.dataset.sdel,1);svSave();renderSaved()}};
Object.keys(SVMAP).forEach(starify);

/* ---- Partilhar resumo ---- */
function shareText(){
  const n=new Date(),L=[],pr=proximos(4),lc=proxLanc(2),fav=store.get('spfav','');
  L.push('Helper · '+n.toLocaleDateString('pt-PT',{weekday:'long',day:'numeric',month:'long'}));
  L.push(`Tempo em ${T.local}: ${T.agora}°C, ${T.cond}. Máx. ${T.dias[0][1]}°, mín. ${T.dias[0][2]}°, chuva ${T.dias[0][3]}%.`);
  if(pr.length)L.push('Agenda: '+pr.map(x=>`${short(x.d)}${x.h?' '+x.h:''} ${x.t}`).join('; ')+'.');
  L.push('Notícia: '+DATA.noticias[0].t+'.');
  if(lc.length)L.push('Próximos lançamentos: '+lc.map(x=>`${short(x[0])} ${x[1]}`).join('; ')+'.');
  const sp=[];Object.keys(SP).forEach(l=>SP[l].prox.forEach(r=>{if(!sp.length&&(gnorm(r[1])===gnorm(fav)||gnorm(r[2])===gnorm(fav)))sp.push(`${r[0]}: ${r[1]} – ${r[2]} (${l})`)}));
  if(sp.length)L.push('Jogo: '+sp[0]+'.');
  return L.join('\n');
}
$('#homeShare').onclick=()=>{$('#shareTxt').value=shareText();$('#shareNote').textContent='';$('#shareNative').hidden=!navigator.share;dlgOpen('#shareOv',$('#homeShare'),'#shareTxt')};
$('#shareClose').onclick=()=>dlgClose('#shareOv');
$('#shareOv').onclick=e=>{if(e.target.id==='shareOv')dlgClose('#shareOv')};
$('#shareCopy').onclick=async()=>{const t=$('#shareTxt');t.select();let ok=false;try{await navigator.clipboard.writeText(t.value);ok=true}catch(e){try{ok=document.execCommand('copy')}catch(x){}}$('#shareNote').textContent=ok?'Copiado. Cola numa mensagem para os teus amigos.':'Não consegui copiar sozinho. O texto está selecionado: usa Ctrl+C.'};
const copyText=async t=>{try{await navigator.clipboard.writeText(t);return true}catch(e){const x=document.createElement('textarea');x.value=t;x.style.position='fixed';x.style.opacity='0';document.body.appendChild(x);x.select();let ok=false;try{ok=document.execCommand('copy')}catch(_){}x.remove();return ok}};
$('#shareLink').onclick=async()=>{const ok=await copyText(location.href);$('#shareNote').textContent=ok?'Link copiado. Envia-o a quem quiseres: abre diretamente esta aba do Helper.':'Não consegui copiar o link. Copia o endereço da barra do navegador.'};
$('#shareNative').onclick=()=>{try{navigator.share({text:$('#shareTxt').value,url:location.href,title:'Helper'})}catch(e){}};

/* ---- Notas rápidas ---- */
$('#notes').value=store.get('notes','');
const notesMeta=()=>{const t=$('#notes').value,lines=t?t.split(/\n/).length:0,words=(t.trim().match(/\S+/g)||[]).length,q=dnorm($('#notesSearch').value||'');let m=t.length+' carateres · '+words+' palavras · '+lines+' linhas';if(q){const nq=dnorm(t);let hits=0,pos=0;while((pos=nq.indexOf(q,pos))!==-1){hits++;pos+=q.length||1}m+=hits?' · '+hits+' ocorrência'+(hits===1?'':'s'):' · não encontrado'}$('#notesMeta').textContent=m};
$('#notes').oninput=()=>{store.set('notes',$('#notes').value);notesMeta()};
$('#notesCopy').onclick=async()=>{const v=$('#notes').value;if(!v.trim()){toast('Não há notas para copiar.');return}const ok=typeof copyText==='function'?await copyText(v):false;if(!ok)$('#notes').select();toast(ok?'Notas copiadas.':'Não consegui copiar sozinho.')};
$('#notesClear').onclick=()=>{if($('#notes').value&&$('#notesClear').dataset.c!=='1'){$('#notesClear').dataset.c='1';$('#notesClear').textContent='Confirmar';setTimeout(()=>{$('#notesClear').dataset.c='';$('#notesClear').textContent='Limpar'},3000);return}$('#notes').value='';store.set('notes','');$('#notesClear').dataset.c='';$('#notesClear').textContent='Limpar';notesMeta();toast('Notas limpas.')};
$('#notesStamp').onclick=()=>{const d=new Date().toLocaleString('pt-PT',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});const n=$('#notes');const sep=n.value&&!n.value.endsWith('\n')?'\n':'';n.value+=sep+'['+d+'] ';store.set('notes',n.value);n.focus();notesMeta()};
$('#notesSearch').oninput=notesMeta;notesMeta();

/* ---- Contagens decrescentes ---- */
let cds=asArr('cds',[]);
const cdSave=()=>store.set('cds',JSON.stringify(cds));
const cdDays=d=>{const t=new Date();t.setHours(0,0,0,0);return Math.round((new Date(d+'T00:00')-t)/864e5)};
function renderCds(){
  $('#cdList').innerHTML=cds.slice().sort((a,b)=>a.d.localeCompare(b.d)).map(c=>{const n=cdDays(c.d);return `<li><span><b>${esc(c.n)}</b><br><small class="note">${c.d.split('-').reverse().join('/')} · ${n>1?'faltam '+n+' dias':n===1?'amanhã':n===0?'hoje':'há '+(-n)+' dias'}</small></span><button type="button" data-cd="${c.id}" aria-label="Remover">×</button></li>`}).join('')||'<li class="note">Sem contagens. Adiciona uma data importante.</li>';
}
window.cdWidget=()=>{const f=cds.filter(c=>cdDays(c.d)>=0).sort((a,b)=>a.d.localeCompare(b.d))[0];if(!f)return '';const n=cdDays(f.d);return `<b>${esc(f.n)}</b><small>${n===0?'hoje':n===1?'amanhã':'faltam '+n+' dias'}</small>`};
$('#cdAdd').onclick=()=>{const n=$('#cdName').value.trim(),d=$('#cdDate').value;if(!n||!d)return;cds.push({id:Date.now().toString(36),n,d});cdSave();$('#cdName').value='';renderCds();renderHome()};
$('#cdList').onclick=e=>{const id=e.target.dataset.cd;if(id){cds=cds.filter(c=>c.id!==id);cdSave();renderCds();renderHome()}};

/* ---- Horas pelo mundo ---- */
const MZ_CITIES=[
 {f:'🇵🇹',c:'Portugal',n:'Lisboa',tz:'Europe/Lisbon',r:'Europa'},
 {f:'🇬🇧',c:'Reino Unido',n:'Londres',tz:'Europe/London',r:'Europa'},
 {f:'🇪🇸',c:'Espanha',n:'Madrid',tz:'Europe/Madrid',r:'Europa'},
 {f:'🇫🇷',c:'França',n:'Paris',tz:'Europe/Paris',r:'Europa'},
 {f:'🇩🇪',c:'Alemanha',n:'Berlim',tz:'Europe/Berlin',r:'Europa'},
 {f:'🇮🇹',c:'Itália',n:'Roma',tz:'Europe/Rome',r:'Europa'},
 {f:'🇳🇱',c:'Países Baixos',n:'Amesterdão',tz:'Europe/Amsterdam',r:'Europa'},
 {f:'🇧🇪',c:'Bélgica',n:'Bruxelas',tz:'Europe/Brussels',r:'Europa'},
 {f:'🇨🇭',c:'Suíça',n:'Zurique',tz:'Europe/Zurich',r:'Europa'},
 {f:'🇦🇹',c:'Áustria',n:'Viena',tz:'Europe/Vienna',r:'Europa'},
 {f:'🇸🇪',c:'Suécia',n:'Estocolmo',tz:'Europe/Stockholm',r:'Europa'},
 {f:'🇳🇴',c:'Noruega',n:'Oslo',tz:'Europe/Oslo',r:'Europa'},
 {f:'🇩🇰',c:'Dinamarca',n:'Copenhaga',tz:'Europe/Copenhagen',r:'Europa'},
 {f:'🇫🇮',c:'Finlândia',n:'Helsínquia',tz:'Europe/Helsinki',r:'Europa'},
 {f:'🇵🇱',c:'Polónia',n:'Varsóvia',tz:'Europe/Warsaw',r:'Europa'},
 {f:'🇬🇷',c:'Grécia',n:'Atenas',tz:'Europe/Athens',r:'Europa'},
 {f:'🇮🇪',c:'Irlanda',n:'Dublin',tz:'Europe/Dublin',r:'Europa'},
 {f:'🇮🇸',c:'Islândia',n:'Reiquiavique',tz:'Atlantic/Reykjavik',r:'Europa'},
 {f:'🇷🇺',c:'Rússia',n:'Moscovo',tz:'Europe/Moscow',r:'Europa'},
 {f:'🇹🇷',c:'Turquia',n:'Istambul',tz:'Europe/Istanbul',r:'Europa'},
 {f:'🇺🇦',c:'Ucrânia',n:'Kiev',tz:'Europe/Kyiv',r:'Europa'},
 {f:'🇦🇴',c:'Angola',n:'Luanda',tz:'Africa/Luanda',r:'África'},
 {f:'🇲🇿',c:'Moçambique',n:'Maputo',tz:'Africa/Maputo',r:'África'},
 {f:'🇨🇻',c:'Cabo Verde',n:'Praia',tz:'Atlantic/Cape_Verde',r:'África'},
 {f:'🇬🇼',c:'Guiné-Bissau',n:'Bissau',tz:'Africa/Bissau',r:'África'},
 {f:'🇸🇹',c:'São Tomé e Príncipe',n:'São Tomé',tz:'Africa/Sao_Tome',r:'África'},
 {f:'🇲🇦',c:'Marrocos',n:'Casablanca',tz:'Africa/Casablanca',r:'África'},
 {f:'🇩🇿',c:'Argélia',n:'Argel',tz:'Africa/Algiers',r:'África'},
 {f:'🇪🇬',c:'Egito',n:'Cairo',tz:'Africa/Cairo',r:'África'},
 {f:'🇳🇬',c:'Nigéria',n:'Lagos',tz:'Africa/Lagos',r:'África'},
 {f:'🇬🇭',c:'Gana',n:'Acra',tz:'Africa/Accra',r:'África'},
 {f:'🇰🇪',c:'Quénia',n:'Nairobi',tz:'Africa/Nairobi',r:'África'},
 {f:'🇪🇹',c:'Etiópia',n:'Adis Abeba',tz:'Africa/Addis_Ababa',r:'África'},
 {f:'🇿🇦',c:'África do Sul',n:'Joanesburgo',tz:'Africa/Johannesburg',r:'África'},
 {f:'🇸🇳',c:'Senegal',n:'Dacar',tz:'Africa/Dakar',r:'África'},
 {f:'🇹🇿',c:'Tanzânia',n:'Dar es Salaam',tz:'Africa/Dar_es_Salaam',r:'África'},
 {f:'🇺🇸',c:'Estados Unidos',n:'Nova Iorque',tz:'America/New_York',r:'América'},
 {f:'🇺🇸',c:'Estados Unidos',n:'Chicago',tz:'America/Chicago',r:'América'},
 {f:'🇺🇸',c:'Estados Unidos',n:'Denver',tz:'America/Denver',r:'América'},
 {f:'🇺🇸',c:'Estados Unidos',n:'Los Angeles',tz:'America/Los_Angeles',r:'América'},
 {f:'🇺🇸',c:'Estados Unidos',n:'Anchorage',tz:'America/Anchorage',r:'América'},
 {f:'🇺🇸',c:'Estados Unidos',n:'Honolulu',tz:'Pacific/Honolulu',r:'América'},
 {f:'🇨🇦',c:'Canadá',n:'Toronto',tz:'America/Toronto',r:'América'},
 {f:'🇨🇦',c:'Canadá',n:'Vancouver',tz:'America/Vancouver',r:'América'},
 {f:'🇲🇽',c:'México',n:'Cidade do México',tz:'America/Mexico_City',r:'América'},
 {f:'🇨🇺',c:'Cuba',n:'Havana',tz:'America/Havana',r:'América'},
 {f:'🇯🇲',c:'Jamaica',n:'Kingston',tz:'America/Jamaica',r:'América'},
 {f:'🇵🇦',c:'Panamá',n:'Cidade do Panamá',tz:'America/Panama',r:'América'},
 {f:'🇨🇷',c:'Costa Rica',n:'San José',tz:'America/Costa_Rica',r:'América'},
 {f:'🇧🇷',c:'Brasil',n:'São Paulo',tz:'America/Sao_Paulo',r:'América'},
 {f:'🇧🇷',c:'Brasil',n:'Manaus',tz:'America/Manaus',r:'América'},
 {f:'🇧🇷',c:'Brasil',n:'Fernando de Noronha',tz:'America/Noronha',r:'América'},
 {f:'🇦🇷',c:'Argentina',n:'Buenos Aires',tz:'America/Argentina/Buenos_Aires',r:'América'},
 {f:'🇨🇱',c:'Chile',n:'Santiago',tz:'America/Santiago',r:'América'},
 {f:'🇨🇴',c:'Colômbia',n:'Bogotá',tz:'America/Bogota',r:'América'},
 {f:'🇵🇪',c:'Peru',n:'Lima',tz:'America/Lima',r:'América'},
 {f:'🇻🇪',c:'Venezuela',n:'Caracas',tz:'America/Caracas',r:'América'},
 {f:'🇺🇾',c:'Uruguai',n:'Montevideu',tz:'America/Montevideo',r:'América'},
 {f:'🇪🇨',c:'Equador',n:'Quito',tz:'America/Guayaquil',r:'América'},
 {f:'🇧🇴',c:'Bolívia',n:'La Paz',tz:'America/La_Paz',r:'América'},
 {f:'🇵🇾',c:'Paraguai',n:'Assunção',tz:'America/Asuncion',r:'América'},
 {f:'🇦🇪',c:'Emirados Árabes Unidos',n:'Dubai',tz:'Asia/Dubai',r:'Ásia'},
 {f:'🇸🇦',c:'Arábia Saudita',n:'Riade',tz:'Asia/Riyadh',r:'Ásia'},
 {f:'🇮🇱',c:'Israel',n:'Telavive',tz:'Asia/Jerusalem',r:'Ásia'},
 {f:'🇮🇳',c:'Índia',n:'Deli',tz:'Asia/Kolkata',r:'Ásia'},
 {f:'🇵🇰',c:'Paquistão',n:'Karachi',tz:'Asia/Karachi',r:'Ásia'},
 {f:'🇧🇩',c:'Bangladesh',n:'Daca',tz:'Asia/Dhaka',r:'Ásia'},
 {f:'🇹🇭',c:'Tailândia',n:'Banguecoque',tz:'Asia/Bangkok',r:'Ásia'},
 {f:'🇻🇳',c:'Vietname',n:'Hanói',tz:'Asia/Ho_Chi_Minh',r:'Ásia'},
 {f:'🇸🇬',c:'Singapura',n:'Singapura',tz:'Asia/Singapore',r:'Ásia'},
 {f:'🇲🇾',c:'Malásia',n:'Kuala Lumpur',tz:'Asia/Kuala_Lumpur',r:'Ásia'},
 {f:'🇮🇩',c:'Indonésia',n:'Jacarta',tz:'Asia/Jakarta',r:'Ásia'},
 {f:'🇵🇭',c:'Filipinas',n:'Manila',tz:'Asia/Manila',r:'Ásia'},
 {f:'🇨🇳',c:'China',n:'Pequim',tz:'Asia/Shanghai',r:'Ásia'},
 {f:'🇭🇰',c:'Hong Kong',n:'Hong Kong',tz:'Asia/Hong_Kong',r:'Ásia'},
 {f:'🇹🇼',c:'Taiwan',n:'Taipé',tz:'Asia/Taipei',r:'Ásia'},
 {f:'🇯🇵',c:'Japão',n:'Tóquio',tz:'Asia/Tokyo',r:'Ásia'},
 {f:'🇰🇷',c:'Coreia do Sul',n:'Seul',tz:'Asia/Seoul',r:'Ásia'},
 {f:'🇰🇿',c:'Cazaquistão',n:'Almaty',tz:'Asia/Almaty',r:'Ásia'},
 {f:'🇮🇷',c:'Irão',n:'Teerão',tz:'Asia/Tehran',r:'Ásia'},
 {f:'🇮🇶',c:'Iraque',n:'Bagdade',tz:'Asia/Baghdad',r:'Ásia'},
 {f:'🇦🇺',c:'Austrália',n:'Sydney',tz:'Australia/Sydney',r:'Oceania'},
 {f:'🇦🇺',c:'Austrália',n:'Perth',tz:'Australia/Perth',r:'Oceania'},
 {f:'🇦🇺',c:'Austrália',n:'Darwin',tz:'Australia/Darwin',r:'Oceania'},
 {f:'🇳🇿',c:'Nova Zelândia',n:'Auckland',tz:'Pacific/Auckland',r:'Oceania'},
 {f:'🇫🇯',c:'Fiji',n:'Suva',tz:'Pacific/Fiji',r:'Oceania'}
];
const MZ_DEFAULT=['Europe/Lisbon','Europe/London','Africa/Luanda','America/Sao_Paulo','America/New_York','Asia/Tokyo'];
const MZ_LOCAL=Intl.DateTimeFormat().resolvedOptions().timeZone;
const MZ_BY=Object.fromEntries(MZ_CITIES.map(x=>[x.tz,x]));
const mzValid=tz=>{try{new Intl.DateTimeFormat('pt-PT',{timeZone:tz}).format(new Date());return true}catch(e){return false}};
const mzInfo=tz=>MZ_BY[tz]||{f:'🌍',c:'',n:tz.split('/').pop().replace(/_/g,' '),tz};
let mzFavs=[...new Set(asArr('mzFavs',asArr('zones',MZ_DEFAULT)))].filter(mzValid);
const mzSave=()=>store.set('mzFavs',JSON.stringify(mzFavs));
const mzPad=n=>String(n).padStart(2,'0');
const mzFmtTime=(d,tz)=>new Intl.DateTimeFormat('pt-PT',{timeZone:tz,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(d);
const mzFmtDate=(d,tz)=>new Intl.DateTimeFormat('pt-PT',{timeZone:tz,weekday:'short',day:'numeric',month:'short'}).format(d);
const mzFmtLong=(d,tz)=>new Intl.DateTimeFormat('pt-PT',{timeZone:tz,weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(d);
function mzOffset(d,tz){const p=new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}).formatToParts(d).reduce((a,x)=>(a[x.type]=x.value,a),{});const u=Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second);return Math.round((u-d.getTime())/60000)}
function mzDiff(d,tz){const diff=mzOffset(d,tz)-mzOffset(d,MZ_LOCAL);if(!diff)return 'Mesma hora';const a=Math.abs(diff),h=Math.floor(a/60),m=a%60,label=h+'h'+(m?mzPad(m):'');return label+(diff>0?' à frente':' atrás')}
function mzUtc(d,tz){const o=mzOffset(d,tz),a=Math.abs(o);return 'UTC'+(o<0?'−':'+')+Math.floor(a/60)+(a%60?':'+mzPad(a%60):'')}
function mzZonedToUtc(y,mo,day,h,mi,tz){const base=Date.UTC(y,mo-1,day,h,mi);let ts=base-mzOffset(new Date(base),tz)*60000;ts=base-mzOffset(new Date(ts),tz)*60000;return new Date(ts)}
function mzSetNow(){const n=new Date();$('#mzDate').value=isoOf(n);$('#mzTime').value=mzPad(n.getHours())+':'+mzPad(n.getMinutes())}
function mzFillFrom(){
  const sel=$('#mzFrom');if(!sel)return;const cur=sel.value;
  const opts=[{tz:MZ_LOCAL,n:'A tua hora local'}].concat(mzFavs.map(tz=>({tz,n:mzInfo(tz).n})));
  sel.innerHTML=opts.map(o=>`<option value="${esc(o.tz)}">${esc(o.n)}${o.tz===MZ_LOCAL?' (tu)':''}</option>`).join('');
  sel.value=opts.some(o=>o.tz===cur)?cur:MZ_LOCAL;
}
function mzRenderLocal(now){
  const t=$('#mzLocalTime');if(!t)return;
  t.textContent=now.toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  $('#mzLocalDate').textContent=mzFmtLong(now,MZ_LOCAL);
  $('#mzLocalZone').textContent=MZ_LOCAL.replace(/_/g,' ');
  $('#mzLocalOffset').textContent=mzUtc(now,MZ_LOCAL);
}
function mzRenderConv(){
  const d=$('#mzDate'),t=$('#mzTime'),from=$('#mzFrom'),out=$('#mzConvOut');if(!d||!t||!from||!out)return;
  if(!d.value||!t.value){out.innerHTML='<p class="note" style="margin:0">Escolhe uma data e uma hora.</p>';return}
  const [y,mo,day]=d.value.split('-').map(Number),[h,mi]=t.value.split(':').map(Number);
  const instant=mzZonedToUtc(y,mo,day,h,mi,from.value||MZ_LOCAL);
  const rows=[...new Set([MZ_LOCAL,...mzFavs])];
  out.innerHTML=`<p class="note" style="margin:0 0 8px">${mzPad(h)}:${mzPad(mi)} em ${esc(mzInfo(from.value).n)} corresponde a:</p>`+
    rows.map(tz=>{const i=mzInfo(tz),same=tz===(from.value||MZ_LOCAL),local=tz===MZ_LOCAL;return `<div class="mzr2${same?' origin':''}"><span class="mzr2name">${i.f} ${esc(i.n)}${local?' <small>(tu)</small>':''}</span><b>${mzFmtTime(instant,tz)}</b><span class="mzr2date">${esc(mzFmtDate(instant,tz))}</span></div>`}).join('');
}
function mzRender(){
  const now=new Date();
  mzRenderLocal(now);
  const grid=$('#mzGrid');if(!grid)return;
  grid.innerHTML=mzFavs.map(tz=>{
    const i=mzInfo(tz),hour=+new Intl.DateTimeFormat('en-GB',{timeZone:tz,hour:'2-digit',hourCycle:'h23'}).format(now),night=hour<6||hour>=20;
    return `<article class="mzcard${night?' night':''}" data-tz="${esc(tz)}">
      <button class="mzdel" type="button" data-mzdel="${esc(tz)}" aria-label="Remover ${esc(i.n)}">×</button>
      <div class="mzflag" aria-hidden="true">${i.f}</div>
      <div class="mzcity"><b>${esc(i.n)}</b><small>${esc(i.c)}</small></div>
      <div class="mztime">${mzFmtTime(now,tz)}</div>
      <div class="mzday">${esc(mzFmtDate(now,tz))}</div>
      <div class="mzdiff">${esc(mzDiff(now,tz))} · ${esc(mzUtc(now,tz))}</div>
    </article>`}).join('')||'<p class="note" style="margin:0">Ainda não tens cidades. Usa a pesquisa acima para adicionar.</p>';
  $('#mzNote').textContent=mzFavs.length?'A hora atualiza sozinha. Remove uma cidade com o ×.':'';
  mzRenderConv();
}
function mzSearch(){
  const input=$('#mzSearch'),hits=$('#mzHits');if(!input||!hits)return;
  const q=dnorm(input.value);
  const list=(q?MZ_CITIES.filter(c=>dnorm(c.n+' '+c.c+' '+c.r).includes(q)):MZ_CITIES.filter(c=>!mzFavs.includes(c.tz))).slice(0,8);
  hits.innerHTML=list.map(c=>{
    const name=`<span class="mzhitflag" aria-hidden="true">${c.f}</span><span class="mzhitname"><b>${esc(c.n)}</b><small>${esc(c.c)} · ${esc(c.r)}</small></span>`;
    return mzFavs.includes(c.tz)
      ? `<button type="button" class="mzhit added" data-mzhas="${esc(c.tz)}" aria-label="${esc(c.n)} já está nos teus relógios. Ver relógio.">${name}<span class="mzhitplus" aria-hidden="true">✓</span></button>`
      : `<button type="button" class="mzhit" data-mzadd="${esc(c.tz)}">${name}<span class="mzhitplus" aria-hidden="true">+</span></button>`;
  }).join('')||`<p class="note" style="margin:0">${q?'Nenhuma cidade encontrada.':'Todas as cidades sugeridas já estão nos teus relógios.'}</p>`;
}
function mzShow(tz){
  const card=[...document.querySelectorAll('.mzcard')].find(c=>c.dataset.tz===tz);
  if(!card)return;
  card.scrollIntoView({behavior:'smooth',block:'center'});
  card.classList.add('mzflash');
  setTimeout(()=>card.classList.remove('mzflash'),1600);
}
function mzAdd(tz){
  if(!mzValid(tz)||mzFavs.includes(tz))return;
  mzFavs.push(tz);mzSave();$('#mzSearch').value='';mzFillFrom();mzRender();mzSearch();
  const i=mzInfo(tz);toast(i.n+' adicionada aos relógios.');
}
function mzResetFavs(){mzFavs=[...MZ_DEFAULT].filter(mzValid);mzSave();$('#mzSearch').value='';mzFillFrom();mzRender();mzSearch();toast('Cidades predefinidas repostas.')}
if($('#p-mundo')){
  mzFillFrom();mzSetNow();
  $('#mzSearch').oninput=mzSearch;
  $('#mzSearch').onkeydown=e=>{if(e.key==='Enter'){const b=$('#mzHits [data-mzadd]');if(b){e.preventDefault();b.click()}}};
  $('#mzHits').onclick=e=>{const b=e.target.closest('[data-mzadd],[data-mzhas]');if(!b)return;if(b.dataset.mzhas)mzShow(b.dataset.mzhas);else mzAdd(b.dataset.mzadd)};
  $('#mzGrid').onclick=e=>{const b=e.target.closest('[data-mzdel]');if(b){const tz=b.dataset.mzdel;mzFavs=mzFavs.filter(x=>x!==tz);mzSave();mzFillFrom();mzRender();mzSearch();const i=mzInfo(tz);toast(i.n+' removida dos relógios.')}};
  $('#mzReset').onclick=mzResetFavs;
  $('#mzFrom').onchange=mzRenderConv;
  $('#mzDate').oninput=mzRenderConv;$('#mzTime').oninput=mzRenderConv;
  $('#mzNow').onclick=()=>{mzSetNow();mzRenderConv()};
  mzRender();mzSearch();
  setInterval(()=>{if(!document.hidden)mzRenderLocal(new Date())},1000);
  setInterval(()=>{if(!document.hidden)mzRender()},15000);
}
TXT.mundo=()=>'Horas pelo mundo. '+mzFavs.map(tz=>`${mzInfo(tz).n}: ${mzFmtTime(new Date(),tz)}`).join('. ')+'.';

/* ---- Calculadora ---- */
function calcRun(){
  const e=$('#calcIn').value.trim();if(!e)return;
  const x=e.toLowerCase().replace(/,/g,'.').replace(/(\d+(?:\.\d+)?)\s*%\s*de\s*(\d+(?:\.\d+)?)/g,'($1/100*$2)').replace(/(\d+(?:\.\d+)?)\s*%/g,'($1/100)').replace(/\^/g,'**').replace(/[x×]/g,'*').replace(/÷/g,'/');
  if(!/^[0-9+\-*/().\s]+$/.test(x)){$('#calcOut').textContent='Só aceito números e as operações + - x ÷ ( ) % ^.';return}
  try{const r=Function('"use strict";return ('+x+')')();if(typeof r!=='number'||!isFinite(r))throw 0;$('#calcOut').textContent=e+' = '+(Math.round(r*1e9)/1e9).toLocaleString('pt-PT',{maximumFractionDigits:9})}catch(err){$('#calcOut').textContent='Não consegui calcular isso.'}
}
$('#calcGo').onclick=calcRun;$('#calcIn').onkeydown=e=>{if(e.key==='Enter')calcRun()};

/* ---- Temporizador: atalhos ---- */
document.querySelectorAll('[data-tm]').forEach(b=>b.onclick=()=>{$('#tmin').value=b.dataset.tm;$('#tstart').click()});

/* ---- Cópia de segurança ---- */
const bkStamp=()=>store.set('bkLast',String(Date.now()));
$('#bkCopy').onclick=async()=>{
  let o={};try{Object.keys(localStorage).forEach(k=>o[k]=localStorage.getItem(k))}catch(e){}
  const t=JSON.stringify(o);$('#bkText').value=t;$('#bkText').select();let ok=false;
  try{await navigator.clipboard.writeText(t);ok=true}catch(e){try{ok=document.execCommand('copy')}catch(x){}}
  if(ok)bkStamp();
  $('#bkNote').textContent=ok?'Dados copiados. Guarda o texto num sítio seguro (por exemplo, numa mensagem para ti).':'O texto está selecionado: usa Ctrl+C para o copiar.';
};
const bkDump=()=>{const o={};try{Object.keys(localStorage).forEach(k=>{o[k]=localStorage.getItem(k)})}catch(e){}return JSON.stringify(o,null,1)};
$('#bkFile').onclick=()=>{
  const txt=bkDump(),blob=new Blob([txt],{type:'application/json'}),a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download='helper-copia-'+isoOf(new Date())+'.json';
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  bkStamp();$('#bkNote').textContent='Ficheiro guardado. Guarda-o num sítio seguro.';
};
$('#bkInput').onchange=e=>{
  const f=e.target.files&&e.target.files[0];if(!f)return;
  const r=new FileReader();
  r.onload=()=>{$('#bkText').value=String(r.result||'');$('#bkNote').textContent='Ficheiro lido. Carrega em «Restaurar» e confirma para aplicar os dados.';e.target.value=''};
  r.onerror=()=>{$('#bkNote').textContent='Não consegui ler esse ficheiro.';e.target.value=''};
  r.readAsText(f);
};
$('#bkRestore').onclick=()=>{
  const b=$('#bkRestore');
  if(b.dataset.c!=='1'){b.dataset.c='1';b.textContent='Confirmar restauro';$('#bkNote').textContent='Isto substitui os dados deste aparelho pelos do texto colado. Carrega outra vez para confirmar.';setTimeout(()=>{b.dataset.c='';b.textContent='Restaurar'},5000);return}
  try{const o=JSON.parse($('#bkText').value);Object.entries(o).forEach(([k,v])=>localStorage.setItem(k,v));$('#bkNote').textContent='Restaurado. A recarregar...';setTimeout(()=>location.reload(),500)}
  catch(e){const cheio=e&&(/quota/i.test(e.name||'')||e.code===22);$('#bkNote').textContent=cheio?'Não há espaço no aparelho para restaurar todos os dados.':'Esse texto não é uma cópia válida.';b.dataset.c='';b.textContent='Restaurar'}
};
(function(){const t=+(store.get('bkLast','0')||0),dias=t?Math.floor((Date.now()-t)/864e5):null;
  if(dias===null||dias>30){const n=$('#bkNote');if(n&&!n.textContent)n.textContent=dias===null?'Ainda não fizeste uma cópia de segurança. Usa «Copiar dados» ou «Guardar ficheiro».':'A última cópia de segurança foi há '+dias+' dias. Vale a pena guardar outra.'}
})();

/* ---- Personalizar o Início e tamanho do texto ---- */
const HWL=[['today','Próximas 48 horas'],['week','A tua semana'],['saved','Guardados'],['tempo','Tempo'],['ferr','Agenda'],['ferrj','Frases Alien X'],['noticias','Notícia em destaque'],['jogos','Próximos lançamentos'],['noticias:jogos','Notícias de jogos'],['desporto','Desporto'],['gratis','Jogos grátis'],['cont','Contagens']];
$('#hwBox').innerHTML=HWL.map(([k,l])=>`<label class="chk"><input type="checkbox" data-hw="${k}" ${HW.includes(k)?'':'checked'}> ${l}</label>`).join('');
$('#hwBox').onchange=e=>{const k=e.target.dataset.hw;if(!k)return;HW=HW.filter(x=>x!==k);if(!e.target.checked)HW.push(k);window.HW=HW;store.set('hw',JSON.stringify(HW));renderHome();renderToday();renderSaved()};
$('#fsSel').value=store.get('fs','16');document.documentElement.style.fontSize=$('#fsSel').value+'px';
$('#fsSel').onchange=()=>{store.set('fs',$('#fsSel').value);document.documentElement.style.fontSize=$('#fsSel').value+'px'};

/* ---- Arranque das novas partes ---- */
renderCds();renderToday();renderSaved();renderHome();
[["Próximas 48 horas","Next 48 hours","Próximas 48 horas","48 prochaines heures"],["Nada marcado para as próximas 48 horas.","Nothing scheduled for the next 48 hours.","Nada programado para las próximas 48 horas.","Rien de prévu pour les 48 prochaines heures."],["Guardados","Saved","Guardados","Enregistrés"],["Toca na estrela de uma notícia, lançamento ou live para a guardares aqui.","Tap the star on a news item, release or livestream to save it here.","Toca la estrella de una noticia, lanzamiento o directo para guardarlo aquí.","Touche l'étoile d'une actualité, d'une sortie ou d'un direct pour l'enregistrer ici."],["Partilhar resumo","Share summary","Compartir resumen","Partager le résumé"],["Partilhar…","Share…","Compartir…","Partager…"],["Fechar","Close","Cerrar","Fermer"],["Copiar","Copy","Copiar","Copier"],["Limpar","Clear","Borrar","Effacer"],["Confirmar","Confirm","Confirmar","Confirmer"],
["Notas rápidas","Quick notes","Notas rápidas","Notes rapides"],["Escreve aqui...","Write here...","Escribe aquí...","Écris ici..."],["Contagens decrescentes","Countdowns","Cuentas atrás","Comptes à rebours"],["Nome (ex.: Férias)","Name (e.g. Holiday)","Nombre (p. ej.: Vacaciones)","Nom (ex. : Vacances)"],["Sem contagens. Adiciona uma data importante.","No countdowns. Add an important date.","Sin cuentas atrás. Añade una fecha importante.","Aucun compte à rebours. Ajoute une date importante."],["Contagens","Countdowns","Cuentas atrás","Comptes à rebours"],
["Relógios mundiais","World clocks","Relojes del mundo","Horloges du monde"],["Adiciona uma cidade.","Add a city.","Añade una ciudad.","Ajoute une ville."],["Calculadora","Calculator","Calculadora","Calculatrice"],["Cópia de segurança","Backup","Copia de seguridad","Sauvegarde"],["Copiar dados","Copy data","Copiar datos","Copier les données"],["Restaurar","Restore","Restaurar","Restaurer"],
["Cartões do Início","Home cards","Tarjetas de inicio","Cartes de l'accueil"],["Tamanho do texto","Text size","Tamaño del texto","Taille du texte"],["Pequeno","Small","Pequeño","Petit"],["Normal","Normal","Normal","Normal"],["Grande","Large","Grande","Grand"],["Muito grande","Extra large","Muy grande","Très grand"],["Agenda","Calendar","Agenda","Agenda"],["Os teus dispositivos","Your devices","Tus dispositivos","Tes appareils"],["Notícia em destaque","Featured story","Noticia destacada","À la une"],["Próximos lançamentos","Upcoming releases","Próximos lanzamientos","Prochaines sorties"],
["Hoje","Today","Hoy","Aujourd'hui"],["Amanhã","Tomorrow","Mañana","Demain"],["Cidade","City","Ciudad","Ville"],["Nome","Name","Nombre","Nom"],["Tarefa","Task","Tarea","Tâche"],["Live","Live","Directo","Direct"],["Lançamento","Release","Lanzamiento","Sortie"],["Jogo","Match","Partido","Match"]].forEach(r=>{DICT.en[r[0]]=r[1];DICT.es[r[0]]=r[2];DICT.fr[r[0]]=r[3]});
trAll();
/* ====== Mais funções: hábitos, adicionar depressa, recentes, avisos, boas-vindas ====== */

/* Hábitos */
let habs=asArr('habs',[]).filter(h=>h&&typeof h==='object'&&Array.isArray(h.days));
const habSave=()=>store.set('habs',JSON.stringify(habs));
function habStreak(h){const s=new Set(h.days);let n=0,d=new Date();if(!s.has(isoOf(d)))d.setDate(d.getDate()-1);while(s.has(isoOf(d))){n++;d.setDate(d.getDate()-1)}return n}
function renderHabs(){
  const t=isoOf(new Date());
  $('#habList').innerHTML=habs.map(h=>{
    const dots=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return `<span class="hd${h.days.includes(isoOf(d))?' on':''}"></span>`}).join(''),done=h.days.includes(t),n=habStreak(h);
    return `<div class="hab"><span><b>${esc(h.n)}</b><br><small class="note">${n} ${n===1?'dia seguido':'dias seguidos'}</small></span><span aria-label="Últimos 7 dias">${dots}</span><span><button type="button" data-hd="${h.id}" aria-pressed="${done}">${done?'Feito':'Hoje'}</button><button type="button" data-hx="${h.id}" aria-label="Remover">×</button></span></div>`}).join('')||'<p class="note">Adiciona um hábito (ex.: beber água, ler 10 minutos).</p>';
}
function habAdd(){const n=$('#habIn').value.trim();if(!n)return;habs.push({id:Date.now().toString(36),n,days:[]});habSave();$('#habIn').value='';renderHabs()}
$('#habAdd').onclick=habAdd;$('#habIn').onkeydown=e=>{if(e.key==='Enter')habAdd()};
$('#habList').onclick=e=>{
  const d=e.target.dataset.hd,x=e.target.dataset.hx;
  if(d){const h=habs.find(v=>v.id===d),t=isoOf(new Date());h.days=h.days.includes(t)?h.days.filter(v=>v!==t):[...h.days,t];habSave();renderHabs()}
  if(x){habs=habs.filter(v=>v.id!==x);habSave();renderHabs()}
};
renderHabs();

/* Adicionar depressa (Início) */
$('#qaForm').onsubmit=e=>{
  e.preventDefault();const t=$('#qaIn').value.trim(),k=$('#qaType').value;if(!t)return;let msg='';
  if(k==='t'){tasks.push({t,d:false,due:''});renderTasks();msg='Tarefa adicionada.'}
  if(k==='n'){$('#notes').value=($('#notes').value?$('#notes').value+'\n':'')+t;store.set('notes',$('#notes').value);msg='Nota guardada.'}
  if(k==='e'){events.push({id:Date.now().toString(36),d:isoOf(new Date()),h:'',t});saveEv();renderCal();msg='Compromisso de hoje adicionado.'}
  $('#qaIn').value='';$('#qaNote').textContent=msg;renderToday();renderHome();setTimeout(()=>{$('#qaNote').textContent=''},2500);
};

/* Perguntas recentes */
let recent=asArr('recent',[]).filter(x=>typeof x==='string');
function renderRecent(){
  $('#recent').innerHTML=recent.length?'<span class="note" style="margin:0">Recentes:</span>'+recent.map((q,i)=>`<button type="button" data-rq="${i}" title="${esc(q)}">↺ ${esc(q.length>38?q.slice(0,36)+'…':q)}</button>`).join('')+'<button type="button" data-rq="clear">Limpar</button>':'';
}
function pushRecent(q){recent=[q,...recent.filter(x=>x!==q)].slice(0,6);store.set('recent',JSON.stringify(recent));renderRecent()}
$('#recent').onclick=e=>{const b=e.target.closest('[data-rq]');if(!b)return;if(b.dataset.rq==='clear'){recent=[];store.set('recent','[]');renderRecent();return}const q=recent[+b.dataset.rq];if(q){window.lastAsk=q;pushRecent(q);ask(q)}};
renderRecent();

/* Avisos do tempo nas próximas 48 horas */
(function(){
  const old=renderToday;
  renderToday=function(){
    old();
    const wl=[...WLOCS,...wCustom].find(x=>x.id===wCur);if(!wl||!wl.dias||!wl.d0||HW.includes('today'))return;
    const now=new Date(),t0=isoOf(now),t2=isoOf(new Date(now.getTime()+2*864e5)),al=[];
    wl.dias.forEach((x,i)=>{const d=isoOf(addD(wl.d0,i));if(d<t0||d>t2)return;
      if(x[2]>=60)al.push(`${relDay(d,t0)}: chuva provável em ${wl.nome} (${x[2]}%)`);
      if(x[0]>=33)al.push(`${relDay(d,t0)}: calor em ${wl.nome} (máx. ${x[0]}°)`);
      if(x[1]<=3)al.push(`${relDay(d,t0)}: frio em ${wl.nome} (mín. ${x[1]}°)`)});
    if(al.length){const c=$('#c-today .tl');if(c)c.insertAdjacentHTML('afterbegin',`<p class="note" style="margin:0 0 8px;color:var(--warn)"><b>Aviso do tempo.</b> ${al.map(esc).join(' · ')}</p>`)}
  };
  renderToday();
})();

/* Boas-vindas */
function renderWelcome(){
  const b=$('#c-welcome');if(store.get('welcome','')==='1'){b.innerHTML='';return}
  b.innerHTML='<div class="welcome"><h3>Bem-vindo ao Helper</h3><ul><li>Pesquisa em todo o site com Ctrl+K ou com a tecla «/».</li><li>Guarda o que te interessa com a estrela ☆.</li><li>Partilha o resumo do dia com os teus amigos em «Partilhar resumo».</li><li>Nas Definições mudas o idioma, as cores, o tamanho do texto e os cartões do Início.</li></ul><button type="button" id="wOk" class="primary">Percebi</button></div>';
  $('#wOk').onclick=()=>{store.set('welcome','1');renderWelcome()};
}
renderWelcome();

[["Limpar concluídas","Clear completed","Borrar completadas","Effacer les terminées"],["Hábitos","Habits","Hábitos","Habitudes"],["Hoje","Today","Hoy","Aujourd'hui"],["Feito","Done","Hecho","Fait"],["Adiciona um hábito (ex.: beber água, ler 10 minutos).","Add a habit (e.g. drink water, read 10 minutes).","Añade un hábito (p. ej.: beber agua, leer 10 minutos).","Ajoute une habitude (ex. : boire de l'eau, lire 10 minutes)."],["Novo hábito...","New habit...","Nuevo hábito...","Nouvelle habitude..."],["Adicionar depressa: tarefa, nota ou compromisso...","Quick add: task, note or event...","Añadir rápido: tarea, nota o compromiso...","Ajout rapide : tâche, note ou rendez-vous..."],["Compromisso hoje","Event today","Compromiso hoy","Rendez-vous aujourd'hui"],["Recentes:","Recent:","Recientes:","Récents :"],["Perguntas recentes","Recent questions","Preguntas recientes","Questions récentes"],["Bem-vindo ao Helper","Welcome to Helper","Bienvenido a Helper","Bienvenue sur Helper"],["Pesquisa em todo o site com Ctrl+K ou com a tecla «/».","Search the whole site with Ctrl+K or the «/» key.","Busca en todo el sitio con Ctrl+K o con la tecla «/».","Cherche dans tout le site avec Ctrl+K ou la touche « / »."],["Guarda o que te interessa com a estrela ☆.","Save what interests you with the star ☆.","Guarda lo que te interesa con la estrella ☆.","Enregistre ce qui t'intéresse avec l'étoile ☆."],["Partilha o resumo do dia com os teus amigos em «Partilhar resumo».","Share the daily summary with your friends using «Share summary».","Comparte el resumen del día con tus amigos en «Compartir resumen».","Partage le résumé du jour avec tes amis via « Partager le résumé »."],["Nas Definições mudas o idioma, as cores, o tamanho do texto e os cartões do Início.","In Settings you change the language, colours, text size and Home cards.","En Ajustes cambias el idioma, los colores, el tamaño del texto y las tarjetas de inicio.","Dans Réglages tu changes la langue, les couleurs, la taille du texte et les cartes de l'accueil."],["Percebi","Got it","Entendido","Compris"]].forEach(r=>{DICT.en[r[0]]=r[1];DICT.es[r[0]]=r[2];DICT.fr[r[0]]=r[3]});
trAll();
/* ====== Estilo, nome, estado da rede, lembretes, ferramentas extra, sol e lua, código das definições, paleta de comandos, semana ====== */
const toast=(m,ms=2800)=>{const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toast._t);toast._t=setTimeout(()=>{t.hidden=true},ms)};

/* ---- Estilo visual ---- */
function setUI(v){store.set('ui',v);document.documentElement.classList.toggle('fx',v!=='classic');$('#uiSel').value=v==='classic'?'classic':'fx'}
$('#uiSel').onchange=()=>setUI($('#uiSel').value);setUI(store.get('ui','fx'));

/* ---- Nome ---- */
window.UNAME=store.get('uname','');$('#nameIn').value=window.UNAME;
$('#nameIn').oninput=()=>{window.UNAME=$('#nameIn').value.trim().slice(0,30);store.set('uname',window.UNAME);tick();refreshScene()};

/* ---- Estado da rede ---- */
const netChip=()=>{$('#net').hidden=navigator.onLine!==false};
addEventListener('online',()=>{$('#net').hidden=true;toast('Estás online outra vez.')});addEventListener('offline',()=>{$('#net').hidden=false;toast('Estás offline: as funções em direto não funcionam.')});
$('#net').hidden=navigator.onLine!==false;

/* ---- Lembretes da agenda ---- */
let remDone=asArr('remdone',[]).filter(x=>typeof x==='string');
function checkReminders(){
  const n=new Date(),d=isoOf(n),mins=n.getHours()*60+n.getMinutes();
  remDone=remDone.filter(x=>x.endsWith(d));
  events.forEach(e=>{
    if(e.d!==d||!e.h)return;const id=e.id+'|'+d,at=+e.h.slice(0,2)*60+ +e.h.slice(3,5),diff=mins-at;
    if(diff>=0&&diff<=2&&!remDone.includes(id)){
      remDone.push(id);store.set('remdone',JSON.stringify(remDone));
      toast('Lembrete: '+e.t+' ('+e.h+')',9000);try{beep()}catch(x){}
      try{if(window.Notification&&Notification.permission==='granted')new Notification('Helper',{body:e.t+' às '+e.h})}catch(x){}
    }
  });
}
setInterval(checkReminders,20000);
$('#notifBtn').onclick=async()=>{
  try{const p=await Notification.requestPermission();$('#notifNote').textContent=p==='granted'?'Notificações ativas.':'Sem permissão para notificações. Os lembretes aparecem na página.'}
  catch(e){$('#notifNote').textContent='Este navegador não deixa ativar notificações aqui. Os lembretes aparecem na página.'}
};

/* ---- Cronómetro ---- */
let swT=0,swS=0,swI=null;
const swFmt=ms=>{const s=ms/1000,m=Math.floor(s/60);return String(m).padStart(2,'0')+':'+(s%60).toFixed(1).padStart(4,'0')};
const swNow=()=>swT+(swI?performance.now()-swS:0);
const swTick=()=>{$('#swOut').textContent=swFmt(swNow())};
$('#swGo').onclick=()=>{if(swI){swT+=performance.now()-swS;clearInterval(swI);swI=null;$('#swGo').textContent='Continuar'}else{swS=performance.now();swI=setInterval(swTick,100);$('#swGo').textContent='Parar'}swTick()};
$('#swLap').onclick=()=>{const t=swNow();if(t>0)$('#swLaps').insertAdjacentHTML('afterbegin',`<li>${swFmt(t)}</li>`)};
$('#swReset').onclick=()=>{clearInterval(swI);swI=null;swT=0;$('#swGo').textContent='Iniciar';$('#swLaps').innerHTML='';swTick()};

/* ---- Lista de compras ---- */
let shop=asArr('shop',[]);
function renderShop(){$('#shopList').innerHTML=shop.map((s,i)=>`<li><label><input type="checkbox" data-si="${i}" ${s.d?'checked':''}> <span class="${s.d?'done':''}">${esc(s.t)}</span></label><button type="button" data-sx="${i}" aria-label="Apagar">×</button></li>`).join('')||'<li class="note">A lista está vazia.</li>';store.set('shop',JSON.stringify(shop))}
function shopAdd(){const t=$('#shopIn').value.trim();if(!t)return;shop.push({t,d:false});$('#shopIn').value='';renderShop()}
$('#shopAdd').onclick=shopAdd;$('#shopIn').onkeydown=e=>{if(e.key==='Enter')shopAdd()};
$('#shopList').onchange=e=>{const i=e.target.dataset.si;if(i!==undefined){shop[+i].d=e.target.checked;renderShop()}};
$('#shopList').onclick=e=>{const i=e.target.dataset.sx;if(i!==undefined){shop.splice(+i,1);renderShop()}};
$('#shopClear').onclick=()=>{shop=shop.filter(x=>!x.d);renderShop()};
$('#shopCopy').onclick=async()=>{const t=shop.filter(x=>!x.d).map(x=>'- '+x.t).join('\n');try{await navigator.clipboard.writeText(t);toast('Lista copiada.')}catch(e){toast('Não consegui copiar sozinho.')}};
renderShop();

/* ---- Divisor de contas ---- */
function billRun(){const t=parseFloat(($('#billTot').value||'').replace(',','.')),n=Math.max(1,parseInt($('#billN').value)||1),g=parseFloat($('#billTip').value)||0;if(isNaN(t)){$('#billOut').textContent='';return}const tot=t*(1+g/100);$('#billOut').textContent=`Total com gorjeta: ${tot.toFixed(2)} €. Cada pessoa paga ${(tot/n).toFixed(2)} €.`}
['billTot','billN','billTip'].forEach(i=>$('#'+i).oninput=billRun);

/* ---- Decisor ---- */
function rnd(n){const a=new Uint32Array(1),lim=Math.floor(4294967296/n)*n;let x;do{crypto.getRandomValues(a);x=a[0]}while(x>=lim);return x%n}
$('#dcGo').onclick=()=>{const o=$('#dcList').value.split('\n').map(s=>s.trim()).filter(Boolean);$('#dcOut').textContent=o.length>1?'Saiu: '+o[rnd(o.length)]:'Escreve pelo menos duas opções.'};
$('#dcCoin').onclick=()=>{$('#dcOut').textContent='Saiu: '+(rnd(2)?'Cara':'Coroa')};
$('#dcD6').onclick=()=>{$('#dcOut').textContent='Saiu: '+(rnd(6)+1)};
$('#dcD20').onclick=()=>{$('#dcOut').textContent='Saiu: '+(rnd(20)+1)};

/* ---- Palavras-passe ---- */
function pwGen(){const L=+$('#pwLen').value,set='abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'+($('#pwSym').checked?'!@#$%&*?-_+=':'');let s='';for(let i=0;i<L;i++)s+=set[rnd(set.length)];$('#pwOut').value=s;$('#pwLenV').textContent=L}
$('#pwGen').onclick=pwGen;$('#pwLen').oninput=pwGen;
$('#pwCopy').onclick=async()=>{$('#pwOut').select();try{await navigator.clipboard.writeText($('#pwOut').value);toast('Palavra-passe copiada.')}catch(e){try{document.execCommand('copy')}catch(x){}}};
pwGen();

/* ---- Conversor ---- */
const CV={Comprimento:[['km',1000],['m',1],['cm',.01],['mm',.001],['milha',1609.344],['jarda',.9144],['pé',.3048],['polegada',.0254]],Peso:[['kg',1],['g',.001],['libra',.45359237],['onça',.028349523]],Volume:[['litro',1],['mL',.001],['galão (EUA)',3.785411784],['chávena (EUA)',.2365882365]],Velocidade:[['km/h',1/3.6],['m/s',1],['mph',.44704],['nó',.514444]],Temperatura:[['°C'],['°F'],['K']]};
function cvFill(){const o=CV[$('#cvCat').value].map((u,i)=>`<option value="${i}">${u[0]}</option>`).join('');$('#cvFrom').innerHTML=o;$('#cvTo').innerHTML=o;$('#cvTo').value='1';cvRun()}
function cvRun(){
  const c=$('#cvCat').value,v=parseFloat(String($('#cvIn').value).replace(',','.')),a=+$('#cvFrom').value,b=+$('#cvTo').value;
  if(isNaN(v)){$('#cvOut').textContent='';return}
  let r;if(c==='Temperatura'){const k=[x=>x,x=>(x-32)*5/9,x=>x-273.15][a](v);r=[x=>x,x=>x*9/5+32,x=>x+273.15][b](k)}else r=v*CV[c][a][1]/CV[c][b][1];
  $('#cvOut').textContent=`${v.toLocaleString('pt-PT')} ${CV[c][a][0]} = ${(Math.round(r*1e6)/1e6).toLocaleString('pt-PT',{maximumFractionDigits:6})} ${CV[c][b][0]}`;
}
$('#cvCat').onchange=cvFill;$('#cvIn').oninput=cvRun;$('#cvFrom').onchange=cvRun;$('#cvTo').onchange=cvRun;cvFill();

/* ---- Nascer/pôr do sol e fase da lua (cálculo local, sem internet) ---- */
function sunTimes(lat,lon,date){
  const r=Math.PI/180,J=date.getTime()/864e5+2440587.5,n=Math.ceil(J-2451545.0+0.0008),Js=n-lon/360,M=(357.5291+0.98560028*Js)%360;
  const C=1.9148*Math.sin(M*r)+0.02*Math.sin(2*M*r)+0.0003*Math.sin(3*M*r),L=(M+C+180+102.9372)%360;
  const Jt=2451545.0+Js+0.0053*Math.sin(M*r)-0.0069*Math.sin(2*L*r),dec=Math.asin(Math.sin(L*r)*Math.sin(23.44*r));
  const c=(Math.sin(-0.833*r)-Math.sin(lat*r)*Math.sin(dec))/(Math.cos(lat*r)*Math.cos(dec));
  if(c<-1||c>1)return null;const w=Math.acos(c)/(2*Math.PI),td=j=>new Date((j-2440587.5)*864e5);
  return {rise:td(Jt-w),set:td(Jt+w),len:w*2*24*60};
}
function moonInfo(d){
  const syn=29.530588853,age=(((d.getTime()-Date.UTC(2000,0,6,18,14))/864e5)%syn+syn)%syn,ill=Math.round((1-Math.cos(2*Math.PI*age/syn))/2*100);
  const N=['Lua nova','Lua crescente','Quarto crescente','Crescente gibosa','Lua cheia','Minguante gibosa','Quarto minguante','Lua minguante'];
  return {name:N[Math.floor(age/syn*8+0.5)%8],ill};
}
function sunMoon(l){
  const tz=l.tz||'Europe/Lisbon',now=new Date(),s=sunTimes(l.lat,l.lon,now),m=moonInfo(now),f=d=>d.toLocaleTimeString('pt-PT',{timeZone:tz,hour:'2-digit',minute:'2-digit'});
  const dur=s?`${Math.floor(s.len/60)} h ${Math.round(s.len%60)} min`:'—';
  return `<div class="stats" style="margin-top:14px"><div class="sc"><b>${s?f(s.rise):'—'}</b><span>Nascer do sol</span></div><div class="sc"><b>${s?f(s.set):'—'}</b><span>Pôr do sol</span></div><div class="sc"><b>${dur}</b><span>Duração do dia</span></div><div class="sc"><b>${m.ill}%</b><span>${m.name}</span></div></div>`;
}
renderTempo();

/* ---- Código das definições (para partilhar com amigos) ---- */
const CFGK=['theme','pal','lang','fs','ui','uname','hw','gender','robot','anymale','spfav','spl','wloc','wlocs','mzFavs','updf','relf'];
const b64e=s=>btoa(unescape(encodeURIComponent(s))),b64d=s=>decodeURIComponent(escape(atob(s)));
$('#cfgGen').onclick=()=>{const o={};CFGK.forEach(k=>{const v=store.get(k,null);if(v!==null&&v!=='')o[k]=v});$('#cfgTxt').value='HELPER1:'+b64e(JSON.stringify(o));$('#cfgTxt').select();$('#cfgNote').textContent='Código gerado. Copia-o (Ctrl+C) e envia-o a quem quiseres.'};
$('#cfgApply').onclick=()=>{
  try{const t=$('#cfgTxt').value.trim();if(!t.startsWith('HELPER1:'))throw 0;const o=JSON.parse(b64d(t.slice(8)));let n=0;
    CFGK.forEach(k=>{if(k in o&&typeof o[k]==='string'){store.set(k,o[k]);n++}});
    $('#cfgNote').textContent=n+' definições aplicadas. A recarregar...';setTimeout(()=>location.reload(),500)}
  catch(e){$('#cfgNote').textContent='Esse código não é válido.'}
};

/* ---- A tua semana ---- */
function renderWeek(){
  const box=$('#c-week');if(HW.includes('week')){box.innerHTML='';return}
  const t0=new Date();t0.setHours(0,0,0,0);const today=isoOf(t0),d7=[...Array(7)].map((_,i)=>{const d=new Date(t0);d.setDate(d.getDate()-i);return isoOf(d)});
  const hd=habs.reduce((a,h)=>a+d7.filter(d=>h.days.includes(d)).length,0),pct=habs.length?Math.round(hd/(habs.length*7)*100):null;
  const nx=isoOf(new Date(t0.getTime()+7*864e5)),ev=events.filter(e=>e.d>=today&&e.d<=nx).length,pend=tasks.filter(x=>!x.d).length,over=tasks.filter(x=>!x.d&&x.due&&x.due<today).length;
  box.innerHTML=`<section class="card" style="margin-bottom:16px"><div class="ph"><h2>A tua semana</h2><button class="mini" id="wkCopy" type="button">Copiar resumo</button></div><div class="stats"><div class="sc"><b>${pct===null?'—':pct+'%'}</b><span>Hábitos cumpridos (7 dias)</span></div><div class="sc"><b>${pend}</b><span>Tarefas por fazer${over?' · '+over+' vencidas':''}</span></div><div class="sc"><b>${ev}</b><span>Compromissos nos próximos 7 dias</span></div><div class="sc"><b>${saved.length}</b><span>Guardados</span></div></div></section>`;
  const cb=$('#wkCopy');if(cb)cb.onclick=async()=>{
    const t='A minha semana: hábitos cumpridos nos últimos 7 dias: '+(pct===null?'sem dados':pct+'%')+'. Tarefas por fazer: '+pend+(over?' ( '+over+' vencidas)':'')+'. Compromissos nos próximos 7 dias: '+ev+'. Guardados: '+saved.length+'.';
    const ok=typeof copyText==='function'?await copyText(t):false;
    if(typeof toast==='function')toast(ok?'Resumo da semana copiado.':'Não consegui copiar sozinho.');
  };
}
(function(){const a=renderToday;renderToday=function(){a();renderWeek()};const b=renderHabs;renderHabs=function(){b();renderWeek()}})();
renderWeek();

/* ---- Paleta de comandos (Ctrl+K): ações, os teus dados e o site ---- */
const TABN={home:'Início',tempo:'Tempo',mundo:'Horas',noticias:'Notícias',desporto:'Desporto',jogos:'Lançamentos',upd:'Atualizações',gratis:'Jogos grátis',mini:'Arcade',pc:'Dispositivos',ferr:'Ferramentas',nov:'Novidades',fin:'Finanças',ferrj:'Ferramentas jogos'};
function calcExpr(e){
  const x=e.toLowerCase().replace(/,/g,'.').replace(/(\d+(?:\.\d+)?)\s*%\s*de\s*(\d+(?:\.\d+)?)/g,'($1/100*$2)').replace(/(\d+(?:\.\d+)?)\s*%/g,'($1/100)').replace(/\^/g,'**').replace(/[x×]/g,'*').replace(/÷/g,'/');
  if(!/^[0-9+\-*/().\s]+$/.test(x)||!/[0-9]/.test(x)||!/[+\-*/%^x×÷]/.test(e))return null;
  try{const r=Function('"use strict";return ('+x+')')();return typeof r==='number'&&isFinite(r)?(Math.round(r*1e9)/1e9).toLocaleString('pt-PT',{maximumFractionDigits:9}):null}catch(err){return null}
}
function actionsFor(raw){
  const q=gnorm(raw),a=[],mk=(t,s,run)=>a.push({tipo:'Ação',t,s,run});
  Object.entries(TABN).forEach(([k,n])=>{if(gnorm('ir para '+n).includes(q)||gnorm(n)===q)mk('Ir para '+n,'',()=>goTab2(k))});
  [['light','Tema claro'],['dark','Tema escuro'],['auto','Tema automático']].forEach(([m,n])=>{if(gnorm(n).includes(q))mk(n,'Aspeto',()=>setMode(m))});
  [['fx','Estilo futurista'],['classic','Estilo clássico']].forEach(([v,n])=>{if(gnorm(n).includes(q))mk(n,'Aspeto',()=>setUI(v))});
  [['pt','Português'],['en','English'],['es','Español'],['fr','Français']].forEach(([l,n])=>{if(gnorm('idioma '+n).includes(q))mk('Idioma: '+n,'',()=>setLang(l))});
  if(gnorm('ligar voz desligar voz').includes(q))mk(voiceOn?'Desligar a voz':'Ligar a voz','',()=>$('#btnVoice').click());
  if(gnorm('abrir definições').includes(q))mk('Abrir as definições','',()=>dlgOpen('#pop',document.activeElement));
  let m;
  if((m=raw.match(/^(?:timer|temporizador)\s+(\d+)/i)))mk('Iniciar temporizador de '+m[1]+' min','',()=>{goTab2('ferr');$('#tmin').value=m[1];$('#tstart').click()});
  if((m=raw.match(/^(?:t|tarefa)\s+(.+)/i)))mk('Adicionar tarefa: '+m[1],'',()=>{tasks.push({t:m[1],d:false,due:''});renderTasks();toast('Tarefa adicionada.')});
  if((m=raw.match(/^(?:n|nota)\s+(.+)/i)))mk('Guardar nota: '+m[1],'',()=>{$('#notes').value=($('#notes').value?$('#notes').value+'\n':'')+m[1];store.set('notes',$('#notes').value);toast('Nota guardada.')});
  const c=calcExpr(raw);if(c!==null)mk('= '+c,raw,async()=>{try{await navigator.clipboard.writeText(c)}catch(e){}toast('Resultado: '+c)});
  return a;
}
function userData(tk){
  const o=[],add=(tipo,t,s,go)=>{const k=gnorm(t+' '+s);if(tk.every(x=>k.includes(x)))o.push({tipo,t,s,go})};
  tasks.forEach(x=>add('Tarefa',x.t,x.due||'','ferr'));events.forEach(e=>add('Agenda',e.t,e.d+(e.h?' '+e.h:''),'ferr'));
  ($('#notes').value||'').split('\n').filter(Boolean).forEach(l=>add('Nota',l.slice(0,80),'','ferr'));
  saved.forEach(s=>add('Guardado',s.t,s.tipo,s.go));habs.forEach(h=>add('Hábito',h.n,'','ferr'));shop.forEach(s=>add('Compras',s.t,s.d?'comprado':'','ferr'));cds.forEach(c=>add('Contagem',c.n,c.d,'ferr'));
  return o.slice(0,12);
}
function findRender(){
  const raw=$('#gs').value,tk=gnorm(raw).split(' ').filter(Boolean);
  const acts=raw.trim().length>=2?actionsFor(raw.trim()).slice(0,6):[],ud=tk.length?userData(tk):[],site=tk.length?gIdx.filter(x=>tk.every(t=>x.k.includes(t))).slice(0,30):[];
  gRes=[...acts,...ud,...site];
  const sec=(l,list,off)=>list.length?`<div class="tld">${l}</div>`+list.map((x,i)=>`<button type="button" class="gr" data-gs="${off+i}"><span class="tg">${esc(x.tipo)}</span><b>${esc(x.t)}</b><small>${esc((x.s||'').slice(0,110))}</small></button>`).join(''):'';
  $('#gsr').innerHTML=!tk.length?'<p class="note">Escreve para pesquisar nas notícias, nos lançamentos, no desporto, nas atualizações e nos dispositivos.</p>':gRes.length?sec('Ações',acts,0)+sec('Os teus dados',ud,acts.length)+sec('No site',site,acts.length+ud.length):'<p class="note">Sem resultados.</p>';
}
const runFind=x=>{closeFind();if(x.run)x.run();else goTab2(x.go)};
$('#gsr').onclick=e=>{const b=e.target.closest('[data-gs]');if(b)runFind(gRes[+b.dataset.gs])};
$('#gs').onkeydown=e=>{if(e.key==='Enter'&&gRes[0]){e.preventDefault();runFind(gRes[0])}};

/* ---- Traduções ---- */
DYN.push([/^Bom dia, (.+)\.$/,{en:'Good morning, $1.',es:'Buenos días, $1.',fr:'Bonjour, $1.'}],[/^Boa tarde, (.+)\.$/,{en:'Good afternoon, $1.',es:'Buenas tardes, $1.',fr:'Bon après-midi, $1.'}],[/^Boa noite, (.+)\.$/,{en:'Good evening, $1.',es:'Buenas noches, $1.',fr:'Bonsoir, $1.'}]);
[["Mais opções de IA","More AI options","Más opciones de IA","Plus d'options d'IA"],["O teu nome","Your name","Tu nombre","Ton nom"],["Como te chamas?","What's your name?","¿Cómo te llamas?","Comment t'appelles-tu ?"],["Estilo","Style","Estilo","Style"],["Futurista","Futuristic","Futurista","Futuriste"],["Clássico","Classic","Clásico","Classique"],["Lembretes","Reminders","Recordatorios","Rappels"],["Ativar notificações","Enable notifications","Activar notificaciones","Activer les notifications"],["A tua semana","Your week","Tu semana","Ta semaine"],["Hábitos cumpridos (7 dias)","Habits completed (7 days)","Hábitos cumplidos (7 días)","Habitudes tenues (7 jours)"],["Cronómetro","Stopwatch","Cronómetro","Chronomètre"],["Iniciar","Start","Iniciar","Démarrer"],["Volta","Lap","Vuelta","Tour"],["Repor","Reset","Reiniciar","Réinitialiser"],["Continuar","Resume","Continuar","Reprendre"],["Ações","Actions","Acciones","Actions"],["Os teus dados","Your data","Tus datos","Tes données"],["No site","On the site","En el sitio","Sur le site"],["Lista de compras","Shopping list","Lista de la compra","Liste de courses"],["Adicionar item...","Add item...","Añadir elemento...","Ajouter un article..."],["A lista está vazia.","The list is empty.","La lista está vacía.","La liste est vide."],["Copiar lista","Copy list","Copiar lista","Copier la liste"],["Limpar comprados","Clear bought","Borrar comprados","Effacer les achetés"],["Divisor de contas","Bill splitter","Divisor de cuentas","Partage d'addition"],["Decisor","Decider","Decisor","Décideur"],["Sortear","Draw","Sortear","Tirer au sort"],["Moeda","Coin","Moneda","Pièce"],["Dado 6","Die 6","Dado 6","Dé 6"],["Dado 20","Die 20","Dado 20","Dé 20"],["Palavras-passe","Passwords","Contraseñas","Mots de passe"],["Gerar","Generate","Generar","Générer"],["Símbolos","Symbols","Símbolos","Symboles"],["Conversor","Converter","Conversor","Convertisseur"],["Comprimento","Length","Longitud","Longueur"],["Peso","Weight","Peso","Poids"],["Volume","Volume","Volumen","Volume"],["Velocidade","Speed","Velocidad","Vitesse"],["Temperatura","Temperature","Temperatura","Température"],["Nascer do sol","Sunrise","Amanecer","Lever du soleil"],["Pôr do sol","Sunset","Atardecer","Coucher du soleil"],["Duração do dia","Day length","Duración del día","Durée du jour"],["Lua nova","New moon","Luna nueva","Nouvelle lune"],["Lua crescente","Waxing crescent","Luna creciente","Premier croissant"],["Quarto crescente","First quarter","Cuarto creciente","Premier quartier"],["Crescente gibosa","Waxing gibbous","Gibosa creciente","Gibbeuse croissante"],["Lua cheia","Full moon","Luna llena","Pleine lune"],["Minguante gibosa","Waning gibbous","Gibosa menguante","Gibbeuse décroissante"],["Quarto minguante","Last quarter","Cuarto menguante","Dernier quartier"],["Lua minguante","Waning crescent","Luna menguante","Dernier croissant"],["Código das definições","Settings code","Código de ajustes","Code des réglages"],["Gerar código","Generate code","Generar código","Générer le code"],["Aplicar código","Apply code","Aplicar código","Appliquer le code"],["Offline","Offline","Sin conexión","Hors ligne"]].forEach(r=>{DICT.en[r[0]]=r[1];DICT.es[r[0]]=r[2];DICT.fr[r[0]]=r[3]});
trAll();