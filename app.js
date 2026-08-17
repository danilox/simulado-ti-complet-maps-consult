(() => {
  'use strict';

  const Q = Array.isArray(window.QUESTIONS) ? window.QUESTIONS : [];
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const STORE_KEY = 'pcpr-ti-200-v6';
  const storage = JSON.parse(localStorage.getItem(STORE_KEY) || '{"answers":{},"bookmarks":{}}');

  const state = {
    list: [],
    idx: 0,
    start: Date.now(),
    timer: null,
    sourceLabel: 'Treino completo',
    justAnswered: false
  };

  const examPlan = {
    'Segurança da Informação': 7,
    'Crimes Digitais e Evidências': 6,
    'Programação, Web, Bancos de Dados e APIs': 3,
    'Redes, Internet e Tecnologias Digitais': 3,
    'Legislação Digital': 2,
    'Windows e Aplicativos': 2,
    'Hardware e Fundamentos': 2
  };

  const blocks = [...new Map(
    [...Q]
      .sort((a,b) => (a.blockRank || 99) - (b.blockRank || 99))
      .map(q => [q.category, {category:q.category, rank:q.blockRank || 99, label:q.blockLabel || q.category}])
  ).values()];

  function save(){ localStorage.setItem(STORE_KEY, JSON.stringify(storage)); }
  function bankRank(q){ return q.bancaBase === 'FGV' ? 0 : 1; }
  function topicRank(q){
    const same = Q.filter(x => x.category === q.category && x.topic === q.topic);
    return Math.min(...same.map(x => Number(x.map) || 999));
  }
  function prioritySort(a,b){
    return (a.blockRank||99)-(b.blockRank||99)
      || topicRank(a)-topicRank(b)
      || bankRank(a)-bankRank(b)
      || a.id-b.id;
  }
  function shuffle(arr){
    const a=[...arr];
    for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; }
    return a;
  }
  function uniqueTopics(category='all'){
    const pool = category === 'all' ? Q : Q.filter(q=>q.category===category);
    const map = new Map();
    pool.forEach(q=>{
      const key=q.topic || q.mapTitle || q.subtopic;
      if(!map.has(key)) map.set(key, {name:key, rank:topicRank(q), category:q.category});
    });
    const blockRankOf=c=>blocks.find(b=>b.category===c)?.rank || 99;
    return [...map.values()].sort((a,b)=>blockRankOf(a.category)-blockRankOf(b.category) || a.rank-b.rank || a.name.localeCompare(b.name,'pt-BR'));
  }
  function getCurrent(){ return state.list[state.idx] || null; }
  function currentAnswer(){ const q=getCurrent(); return q ? storage.answers[q.id] : null; }
  function isModalOpen(){ return !$('#mapModal').classList.contains('hidden'); }

  function populateFilters(){
    $('#category').innerHTML='<option value="all">Todos os blocos</option>' + blocks.map(b=>`<option value="${escapeAttr(b.category)}">${b.rank}. ${escapeHtml(b.label)}</option>`).join('');
    populateTopics();
    $('#category').addEventListener('change', populateTopics);
  }
  function populateTopics(){
    const cat=$('#category').value || 'all';
    const topics=uniqueTopics(cat);
    $('#topic').innerHTML='<option value="all">Todos os tópicos</option>' + topics.map(t=>`<option value="${escapeAttr(t.name)}">${cat==='all'?escapeHtml(t.category)+' — ':''}${escapeHtml(t.name)}</option>`).join('');
  }

  function buildDashboard(){
    const fgv=Q.filter(q=>q.bancaBase==='FGV').length;
    const ceb=Q.filter(q=>q.bancaBase!=='FGV').length;
    $('#kpiTotal').textContent=Q.length;
    $('#kpiFgv').textContent=fgv;
    $('#kpiCespe').textContent=ceb;

    const counts={}; Q.forEach(q=>counts[q.category]=(counts[q.category]||0)+1);
    $('#dist').innerHTML=blocks.map(b=>`<div class="dist-item"><b>${counts[b.category]||0}</b><span>${escapeHtml(b.label)}</span></div>`).join('');

    $('#blocksGrid').innerHTML=blocks.map(b=>{
      const pool=Q.filter(q=>q.category===b.category);
      const f=pool.filter(q=>q.bancaBase==='FGV').length;
      const c=pool.length-f;
      const topics=uniqueTopics(b.category);
      return `<article class="block-card priority-${b.rank}">
        <div class="block-top">
          <div><span class="rank-badge">BLOCO ${b.rank}</span><h3>${escapeHtml(b.label)}</h3></div>
          <b class="block-count">${pool.length}Q</b>
        </div>
        <div class="bank-split"><span class="fgv-chip">FGV ${f}</span><span class="cespe-chip">CESPE ${c}</span><span>${topics.length} tópicos</span></div>
        <button class="primary block-start" data-category="${escapeAttr(b.category)}">Treinar este bloco</button>
        <details class="topic-details"><summary>Ver tópicos em ordem</summary><div class="topic-list">${topics.map((t,i)=>{
          const tp=pool.filter(q=>q.topic===t.name), tf=tp.filter(q=>q.bancaBase==='FGV').length;
          return `<button class="topic-start" data-category="${escapeAttr(b.category)}" data-topic="${escapeAttr(t.name)}"><span>${i+1}. ${escapeHtml(t.name)}</span><small>${tp.length}Q • ${tf?`FGV ${tf}`:'CESPE reforço'}</small></button>`;
        }).join('')}</div></details>
        ${b.category==='Programação, Web, Bancos de Dados e APIs'?`<div class="research-box">
          <div class="eyebrow">MAPAS PRONTOS ENCONTRADOS NA INTERNET</div>
          <p>Referências externas para revisão visual do item 1.3 do edital. Os mapas locais das questões continuam funcionando mesmo sem internet.</p>
          <a href="https://www.passeidireto.com/arquivo/196150452/mapa-mental-desenvolvimento-web" target="_blank" rel="noopener noreferrer">🧠 Desenvolvimento Web — HTML, CSS, JavaScript e servidores ↗</a>
          <a href="https://www.mindmeister.com/pt/1585575576/algoritmos-e-l-gica-de-programa-o" target="_blank" rel="noopener noreferrer">🧠 Algoritmos e Lógica de Programação ↗</a>
          <a href="https://www.dio.me/articles/mapa-mental-conceitos-basicos-que-voce-precisa-saber-de-javascript" target="_blank" rel="noopener noreferrer">🧠 JavaScript — conceitos básicos ↗</a>
          <small>Escopo PCPR: lógica de programação, aplicações web, HTML, CSS, JavaScript, bancos de dados e APIs.</small>
        </div>`:''}
      </article>`;
    }).join('');

    $$('.block-start').forEach(btn=>btn.addEventListener('click',()=>startScoped(btn.dataset.category,'all')));
    $$('.topic-start').forEach(btn=>btn.addEventListener('click',()=>startScoped(btn.dataset.category,btn.dataset.topic)));
  }

  function startScoped(category, topic){
    $('#mode').value='priority';
    $('#category').value=category;
    populateTopics();
    $('#topic').value=topic || 'all';
    $('#bank').value='all';
    applyFilters();
  }

  function pickExamCategory(category,n){
    const pool=Q.filter(q=>q.category===category);
    const topics=[...new Set(pool.map(q=>q.topic))];
    const preferred=[];
    const fallback=[];
    topics.forEach(topic=>{
      const fgv=shuffle(pool.filter(q=>q.topic===topic && q.bancaBase==='FGV'));
      const ces=shuffle(pool.filter(q=>q.topic===topic && q.bancaBase!=='FGV'));
      if(fgv[0]) preferred.push(fgv[0]); else if(ces[0]) fallback.push(ces[0]);
    });
    const selected=[];
    for(const q of preferred.sort(prioritySort)){ if(selected.length<n) selected.push(q); }
    for(const q of fallback.sort(prioritySort)){ if(selected.length<n && !selected.some(x=>x.id===q.id)) selected.push(q); }
    const rest=shuffle(pool.filter(q=>!selected.some(x=>x.id===q.id))).sort((a,b)=>bankRank(a)-bankRank(b));
    for(const q of rest){ if(selected.length<n) selected.push(q); }
    return selected.slice(0,n).sort(prioritySort);
  }

  function examSet(){
    return Object.entries(examPlan).flatMap(([cat,n])=>pickExamCategory(cat,n)).sort(prioritySort);
  }

  function applyFilters(){
    const mode=$('#mode').value;
    const cat=$('#category').value;
    const topic=$('#topic').value;
    const bank=$('#bank').value;
    let list=mode==='exam'?examSet():[...Q].sort(prioritySort);

    if(mode==='wrong') list=list.filter(q=>storage.answers[q.id] && !storage.answers[q.id].ok);
    if(mode==='bookmarked') list=list.filter(q=>storage.bookmarks[q.id]);
    if(mode!=='exam'){
      if(cat!=='all') list=list.filter(q=>q.category===cat);
      if(topic!=='all') list=list.filter(q=>q.topic===topic);
      if(bank!=='all') list=list.filter(q=>q.bancaBase===bank);
    }

    state.list=list.sort(prioritySort);
    state.idx=0;
    state.start=Date.now();
    state.justAnswered=false;
    state.sourceLabel=mode==='exam'?'Simulado PCPR — 25 questões':cat==='all'?'Treino completo':topic==='all'?cat:topic;
    $('#progressPanel').classList.remove('hidden');
    $('#resultArea').classList.add('hidden');
    startTimer();
    render('top');
  }

  function startTimer(){
    clearInterval(state.timer);
    const tick=()=>{
      const s=Math.max(0,Math.floor((Date.now()-state.start)/1000));
      $('#timer').textContent=`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
    };
    tick(); state.timer=setInterval(tick,1000);
  }

  function listStats(){
    const ids=new Set(state.list.map(q=>q.id));
    const answers=Object.entries(storage.answers).filter(([id])=>ids.has(Number(id))).map(([,a])=>a);
    return {total:answers.length,ok:answers.filter(a=>a.ok).length,err:answers.filter(a=>!a.ok).length};
  }

  function render(scrollMode='none'){
    if(!state.list.length){
      clearInterval(state.timer);
      $('#questionArea').innerHTML='<section class="panel empty-state"><h3>Nenhuma questão encontrada</h3><p>Altere os filtros ou escolha outro bloco.</p></section>';
      $('#counter').textContent='0/0';
      $('#score').textContent='0 certas • 0 erradas';
      return;
    }
    if(state.idx<0) state.idx=0;
    if(state.idx>=state.list.length){ finish(); return; }

    const q=getCurrent();
    const saved=storage.answers[q.id];
    const answered=!!saved;
    const chosen=answered?saved.choice:null;
    const stats=listStats();
    const sourceClass=q.bancaBase==='FGV'?'fgv':'cespe';
    const sourceTitle=q.bancaBase==='FGV'?'Padrão FGV • prioridade 2024–2026':'CEBRASPE/CESPE • adaptada para A–E';

    $('#counter').textContent=`${state.idx+1}/${state.list.length} • ${state.sourceLabel}`;
    $('#score').textContent=`${stats.ok} certas • ${stats.err} erradas • ${stats.total} respondidas`;
    $('#progressBar').style.width=`${((state.idx+1)/state.list.length)*100}%`;

    const optHtml=q.options.map((o,i)=>{
      let cls='option';
      if(answered && i===q.answer) cls+=' correct';
      if(answered && chosen===i && i!==q.answer) cls+=' wrong';
      if(answered && chosen===i) cls+=' selected';
      return `<button class="${cls}" data-i="${i}" ${answered?'disabled':''} aria-label="Alternativa ${'ABCDE'[i]}"><span class="letter">${'ABCDE'[i]}</span><span>${formatText(o)}</span></button>`;
    }).join('');

    const feedback=answered?feedbackHtml(q,saved):'';
    const sourceLink=q.sourceUrl?` <a href="${escapeAttr(q.sourceUrl)}" target="_blank" rel="noopener noreferrer">ver referência-base ↗</a>`:'';
    const sourceNote=`<div class="source-note ${sourceClass}"><b>Questão baseada em:</b> ${escapeHtml(q.referenciaBase || sourceTitle)}.${sourceLink} <span>${escapeHtml(q.originType || 'Questão inédita/adaptada')} — não é transcrição integral da prova-base.</span></div>`;

    $('#questionArea').innerHTML=`<article class="question-card" data-qid="${q.id}">
      <button class="side-nav side-prev" id="sidePrevBtn" title="Questão anterior (←)" aria-label="Questão anterior" ${state.idx===0?'disabled':''}>‹</button>
      <button class="side-nav side-next" id="sideNextBtn" title="Próxima questão (→)" aria-label="Próxima questão">›</button>
      <div class="qhead">
        <div class="qmeta">
          <span class="tag rank">BLOCO ${q.blockRank}</span>
          <span class="tag priority">${escapeHtml(q.blockLabel || q.priority)}</span>
          <span class="tag">EDITAL ${escapeHtml(q.edital)}</span>
          <span class="tag">${escapeHtml(q.topic || q.subtopic)}</span>
          <span class="tag source-tag ${sourceClass}">${sourceTitle}</span>
        </div>
        <button class="bookmark ${storage.bookmarks[q.id]?'on':''}" id="bookmark" title="Marcar questão (M)">★</button>
      </div>
      <div class="qbody">
        ${sourceNote}
        <div class="question"><b>Questão ${q.id}.</b> ${formatText(q.question)}</div>
        <div class="click-hint">Clique em uma alternativa para responder imediatamente. Pelo teclado, use A–E ou 1–5.</div>
        <div class="options">${optHtml}</div>
        ${feedback}
        <div class="qactions nav-actions">
          <button id="prevBtn" class="ghost" ${state.idx===0?'disabled':''}>← Anterior</button>
          <button id="skipBtn" class="ghost">${answered?'Próxima →':'Pular →'}</button>
        </div>
      </div>
    </article>`;

    $$('.option').forEach(b=>b.addEventListener('click',()=>answerQuestion(Number(b.dataset.i))));
    $('#bookmark').addEventListener('click',toggleBookmark);
    $('#prevBtn').addEventListener('click',prevQuestion);
    $('#skipBtn').addEventListener('click',nextQuestion);
    $('#sidePrevBtn')?.addEventListener('click',prevQuestion);
    $('#sideNextBtn')?.addEventListener('click',nextQuestion);
    $$('.openmap, .mapframe img').forEach(el=>el.addEventListener('click',()=>openMap(q.map,q.mapTitle)));
    $$('.toggle-inline-map, .map-chevron').forEach(el=>el.addEventListener('click',toggleInlineMap));

    if(scrollMode==='feedback' && answered){
      requestAnimationFrame(()=>$('#feedbackPanel')?.scrollIntoView({behavior:'smooth',block:'start'}));
    } else if(scrollMode==='top'){
      requestAnimationFrame(()=>window.scrollTo({top:Math.max(0,$('#questionArea').offsetTop-92),behavior:'smooth'}));
    }
  }

  function feedbackHtml(q,saved){
    const ok=saved.ok;
    const letter='ABCDE'[q.answer];
    return `<section class="feedback ${ok?'feedback-ok':'feedback-bad'}" id="feedbackPanel">
      <div class="answer-banner">
        <div><span class="answer-icon">${ok?'✅':'❌'}</span><div><b>${ok?'Você acertou':'Você errou'} • Gabarito ${letter}</b><small>Resposta registrada. O mapa mental da questão foi liberado logo abaixo.</small></div></div>
        <button class="toggle-inline-map map-quick" type="button" aria-expanded="true">🧠 Mapa mental <span class="chev">▲</span></button>
      </div>

      <div class="mapbox expanded" id="inlineMapBox">
        <div class="mapbar">
          <button class="map-chevron" type="button" aria-label="Recolher ou abrir mapa mental" aria-expanded="true" title="Recolher/abrir mapa">▲</button>
          <div class="map-title-wrap"><div class="eyebrow">MAPA MENTAL CORRESPONDENTE À QUESTÃO</div><b>Mapa ${q.map} — ${escapeHtml(q.mapTitle)}</b><br><small>Fica visível somente depois de responder. Use a setinha para recolher/abrir.</small></div>
          <button class="openmap map-expand" data-map="${q.map}" type="button">⛶ Ampliar</button>
        </div>
        <div class="map-content">
          <div class="mapframe"><img loading="eager" src="assets/maps/mapa_${String(q.map).padStart(2,'0')}.webp" alt="Mapa ${q.map}: ${escapeAttr(q.mapTitle)}" title="Clique no mapa para ampliar"></div>
          <div class="map-help">🔎 Clique na imagem ou em <b>Ampliar</b> para abrir em tela cheia. No modo ampliado: +/− zoom, 0/Ajustar e arraste.</div>
        </div>
      </div>

      <div class="teacher-card"><h4>👨‍🏫 Comentário do professor</h4><div class="professor">${formatText(q.professor)}</div></div>
      <div class="trap">⚠️ <b>Pegadinha da banca:</b> ${formatText(q.trap)}</div>
      ${q.legalUpdate?`<div class="legal">⚖️ <b>Atualização legal importante:</b> ${formatText(q.legalUpdate)}</div>`:''}
      <div class="analysis-card"><h4>🔎 Análise das alternativas</h4><div class="analysis-list">${q.analysis.map(x=>`<div class="analysis-row">${formatText(x)}</div>`).join('')}</div></div>
    </section>`;
  }

  function toggleInlineMap(){
    const box=$('#inlineMapBox');
    if(!box) return;
    const willOpen=!box.classList.contains('expanded');
    box.classList.toggle('expanded',willOpen);
    $$('.toggle-inline-map, .map-chevron').forEach(btn=>{
      btn.setAttribute('aria-expanded',String(willOpen));
      if(btn.classList.contains('map-chevron')) btn.textContent=willOpen?'▲':'▼';
      const chev=$('.chev',btn); if(chev) chev.textContent=willOpen?'▲':'▼';
    });
  }

  function answerQuestion(choice){
    const q=getCurrent();
    if(!q || storage.answers[q.id]) return;
    if(choice<0 || choice>4) return;
    storage.answers[q.id]={choice,ok:choice===q.answer,ts:Date.now()};
    save();
    render('feedback');
    showToast(choice===q.answer?'✅ Resposta correta. Comentário e mapa liberados.':'❌ Resposta registrada. Veja o comentário e o mapa abaixo.');
  }

  function nextQuestion(){
    if(state.idx < state.list.length-1){ state.idx++; render('top'); }
    else finish();
  }
  function prevQuestion(){ if(state.idx>0){ state.idx--; render('top'); } }
  function toggleBookmark(){
    const q=getCurrent(); if(!q) return;
    storage.bookmarks[q.id]=!storage.bookmarks[q.id]; save(); render('none');
    showToast(storage.bookmarks[q.id]?'★ Questão marcada.':'☆ Marcação removida.');
  }

  function finish(){
    clearInterval(state.timer);
    $('#questionArea').innerHTML='';
    $('#progressBar').style.width='100%';
    const ids=new Set(state.list.map(q=>q.id));
    const answered=Object.entries(storage.answers).filter(([id])=>ids.has(Number(id)));
    const ok=answered.filter(([,a])=>a.ok).length;
    const total=answered.length;
    const acc=total?Math.round(ok/total*100):0;
    const byBlock={};
    state.list.forEach(q=>{
      byBlock[q.category] ||= {n:0,ans:0,ok:0,rank:q.blockRank};
      byBlock[q.category].n++;
      const a=storage.answers[q.id]; if(a){byBlock[q.category].ans++;if(a.ok)byBlock[q.category].ok++;}
    });
    $('#resultArea').classList.remove('hidden');
    $('#resultArea').innerHTML=`<h2>Resultado — ${escapeHtml(state.sourceLabel)}</h2>
      <div class="result-grid"><div class="result-box"><b>${ok}/${total}</b><span>acertos respondidos</span></div><div class="result-box"><b>${acc}%</b><span>precisão</span></div><div class="result-box"><b>${state.list.length-total}</b><span>não respondidas</span></div></div>
      <h3>Desempenho por bloco</h3>
      ${Object.entries(byBlock).sort((a,b)=>a[1].rank-b[1].rank).map(([c,v])=>`<div class="analysis-row result-row"><b>${escapeHtml(c)}</b><span>${v.ok}/${v.ans} acertos respondidos • ${v.n-v.ans} pendentes</span></div>`).join('')}
      <div class="qactions"><button id="redoBtn" class="primary">Refazer este modo</button><button id="wrongBtn">Treinar erradas</button><button id="homeBtn" class="ghost">Voltar aos blocos</button></div>`;
    $('#redoBtn').onclick=applyFilters;
    $('#wrongBtn').onclick=()=>{$('#mode').value='wrong';applyFilters();};
    $('#homeBtn').onclick=()=>$('#dashboard').scrollIntoView({behavior:'smooth'});
    $('#resultArea').scrollIntoView({behavior:'smooth',block:'start'});
  }

  let zoom=1, panX=0, panY=0, dragging=false, dragStart={x:0,y:0};
  function setTransform(){ $('#modalImg').style.transform=`translate(${panX}px,${panY}px) scale(${zoom})`; }
  function openMap(n,title){
    zoom=1;panX=0;panY=0;
    $('#modalTitle').textContent=`Mapa ${n} — ${title}`;
    $('#modalImg').src=`assets/maps/mapa_${String(n).padStart(2,'0')}.webp`;
    $('#mapModal').classList.remove('hidden');
    $('#modalStage').scrollTop=0;$('#modalStage').scrollLeft=0;
    setTransform();
  }
  function closeMap(){ $('#mapModal').classList.add('hidden'); dragging=false; }
  function zoomBy(delta){ zoom=Math.max(.5,Math.min(4,zoom+delta)); setTransform(); }
  function fitMap(){ zoom=1;panX=0;panY=0;setTransform(); }
  $('#closeModal').onclick=closeMap;
  $('#zoomIn').onclick=()=>zoomBy(.2);
  $('#zoomOut').onclick=()=>zoomBy(-.2);
  $('#fit').onclick=fitMap;
  $('#zoom100').onclick=fitMap;
  $('#modalStage').addEventListener('wheel',e=>{e.preventDefault();zoomBy(e.deltaY<0?.15:-.15);},{passive:false});
  $('#modalImg').addEventListener('pointerdown',e=>{dragging=true;dragStart={x:e.clientX-panX,y:e.clientY-panY};$('#modalImg').setPointerCapture?.(e.pointerId);});
  $('#modalImg').addEventListener('pointermove',e=>{if(!dragging)return;panX=e.clientX-dragStart.x;panY=e.clientY-dragStart.y;setTransform();});
  $('#modalImg').addEventListener('pointerup',()=>dragging=false);
  $('#modalImg').addEventListener('pointercancel',()=>dragging=false);

  let toastTimer=null;
  function showToast(msg){
    clearTimeout(toastTimer); const t=$('#toast'); t.textContent=msg;t.classList.remove('hidden');
    toastTimer=setTimeout(()=>t.classList.add('hidden'),2200);
  }

  function formatText(value){
    return escapeHtml(String(value ?? '')).replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>');
  }
  function escapeHtml(v){ return String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
  function escapeAttr(v){ return escapeHtml(v); }

  document.addEventListener('keydown',e=>{
    if(['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)) return;
    if(isModalOpen()){
      if(e.key==='Escape'){e.preventDefault();closeMap();return;}
      if(e.key==='+' || e.key==='='){e.preventDefault();zoomBy(.2);return;}
      if(e.key==='-'){e.preventDefault();zoomBy(-.2);return;}
      if(e.key==='0'){e.preventDefault();fitMap();return;}
      return;
    }
    const key=e.key.toUpperCase();
    if('ABCDE'.includes(key) || '12345'.includes(key)){
      const idx='ABCDE'.includes(key)?'ABCDE'.indexOf(key):Number(key)-1;
      if(!currentAnswer()){ e.preventDefault(); answerQuestion(idx); }
      return;
    }
    if(e.key==='ArrowRight'){ e.preventDefault(); nextQuestion(); return; }
    if(e.key==='ArrowLeft'){ e.preventDefault(); prevQuestion(); return; }
    if(key==='M'){ e.preventDefault(); toggleBookmark(); return; }
  });

  $('#startBtn').onclick=applyFilters;
  $('#startAllBtn').onclick=()=>{ $('#mode').value='priority';$('#category').value='all';populateTopics();$('#topic').value='all';$('#bank').value='all';applyFilters(); };
  $('#resetBtn').onclick=()=>{ if(confirm('Apagar respostas e marcações salvas neste navegador?')){localStorage.removeItem(STORE_KEY);location.reload();} };
  $('#themeBtn').onclick=()=>{document.body.classList.toggle('light');localStorage.setItem('pcpr-ti-theme',document.body.classList.contains('light')?'light':'dark');};
  if(localStorage.getItem('pcpr-ti-theme')==='light') document.body.classList.add('light');

  populateFilters();
  buildDashboard();
  applyFilters();
})();
