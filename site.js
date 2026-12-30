(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const books = window.BOOKS;
  const byId = id => books.find(book => book.id === Number(id));
  const ordinal = 'Zero One Two Three'.split(' ');
  const bookNumber = book => 'Book ' + (book.numberName || ordinal[book.id] || book.id);
  const status = book => ({available:'Available now', preorder:'Available for preorder', forthcoming:'Coming soon'})[book.status];
  const shopURL = book => book.amazon || 'https://www.amazon.com/s?k=' + encodeURIComponent(book.title + ' D.S. Miller-Woods');
  const storeText = book => !book.amazon ? 'Find on Amazon' : book.status === 'preorder' ? 'Preorder on Amazon' : 'Buy on Amazon';
  const escape = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const icon = name => '<svg aria-hidden="true"><use href="#' + name + '-icon"/></svg>';
  const external = ' target="_blank" rel="noopener noreferrer"';
  const jacket = book => '<div class="jacket"><img width="640" height="1024" src="' + escape(book.cover) + '" alt="" loading="lazy"></div>';
  const purchase = book => book.status === 'forthcoming' ? '' :
    '<a class="button primary" href="' + escape(shopURL(book)) + '"' + external + '>' + icon('shop') + storeText(book) + '</a>';
  const paragraphs = lines => lines.map(line => line === '* * *' ? '<div class="pause" aria-label="Scene break">✦</div>' : '<p>' + escape(line).replace(/\*([^*]+)\*/g,'<em>$1</em>') + '</p>').join('');
  $('#year').textContent = Math.max(2026, new Date().getFullYear());

  // Header and mobile navigation.
  const nav = $('#navigation');
  const toggle = $('.toggle');
  function menu(open) {
    toggle.setAttribute('aria-expanded', open);
    nav.classList.toggle('open', open);
  }
  toggle.addEventListener('click', () => {
    const next = !nav.classList.contains('open');
    menu(next);
    if (next) nav.querySelector('a').focus({preventScroll:true});
  });
  document.addEventListener('click', event => {
    if (!toggle.contains(event.target)) menu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      menu(false);
      toggle.focus();
    }
  });
  document.addEventListener('focusin', event => {
    if (!event.target.closest('.header-inner')) menu(false);
  });

  // Only fetch a new panorama when it is requested.
  const hero=$('.hero'), picker=$('.picker');
  let position=0;
  const direct=books.length<=5;
  const art=new Map([[books[0].id, $('.scenery img')]]);
  picker.classList.toggle('multi', !direct);
  if(direct) {
    picker.innerHTML=books.map(b=>'<button aria-label="'+escape(b.title)+'"></button>').join('');
    $$('.picker button').forEach((el,i)=>{
      el.onclick=()=>showBook(i);
      el.onkeydown=e=>{
        if(e.key!=='ArrowLeft' && e.key!=='ArrowRight')return;
        e.preventDefault();
        showBook(i+(e.key==='ArrowLeft'?-1:1));
        picker.children[position].focus({preventScroll:true});
      };
    });
  } else {
    picker.innerHTML='<button aria-label="Previous book">‹</button><select aria-label="Select a featured book">'+
      books.map(b=>'<option value="'+b.id+'">Book '+b.id+' · '+escape(b.title)+'</option>').join('')+
      '</select><button aria-label="Next book">›</button>';
    picker.children[0].onclick=()=>showBook(position-1);
    picker.children[1].onchange=e=>showBook(e.target.selectedIndex);
    picker.children[2].onclick=()=>showBook(position+1);
  }
  function showBook(i) {
    position=(i+books.length)%books.length;
    const book=books[position];
    const [first,accent,last]=book.heading.map(escape);
    hero.dataset.book=book.id;
    hero.classList.toggle('long-link',accent.length>=6);
    hero.classList.toggle('wide',book.id>3 && Math.max(first.length,(accent+' '+last).length)>13);
    hero.classList.toggle('longest',book.id>3 && (accent+' '+last).length>17);
    $('#hero-title').innerHTML=first+' <span>'+(accent?'<em>'+accent+'</em> ':'')+last+'</span>';
    $('#ordinal').textContent=bookNumber(book);
    $('#intro').textContent=book.intro;
    $('#hero-read').href='#sample-'+book.id;
    $('#hero-store').style.display=book.status==='forthcoming'?'none':'';
    $('#hero-store').href=shopURL(book);
    $('#hero-store span').textContent=storeText(book);
    if(direct) $$('.picker button').forEach((el,index)=>el.setAttribute('aria-pressed',index===position));
    else picker.children[1].selectedIndex=position;
    if(!art.has(book.id)){
      const img=new Image();
      img.alt='';
      img.src=book.art;
      art.set(book.id,img);
      $('.motes').before(img);
    }
    const reveal=()=>{
      if (books[position]!==book) return;
      art.forEach((img,id)=>img.classList.toggle('current',id===book.id));
    };
    const picture=art.get(book.id);
    if(picture.complete)reveal();
    else picture.onload=reveal;
  }
  showBook(0);
  let press;
  hero.addEventListener('touchstart', e => { press = e.touches.length === 1 ? e.touches[0] : null; }, {passive:true});
  hero.addEventListener('touchend', e => {
    if (!press || e.touches.length) return;
    const dx = e.changedTouches[0].clientX - press.clientX;
    const dy = e.changedTouches[0].clientY - press.clientY;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 2) showBook(position + (dx > 0 ? -1 : 1));
    press = null;
  }, {passive:true});
  for (let n = 0; n < 22; n++) {
    const dot = document.createElement('i');
    dot.style.cssText = 'left:' + (n*31%99) + '%;bottom:' + n%8*3 + '%;animation-delay:-' + n*2.4 + 's;animation-duration:' + (n%6+6) + 's';
    $('.motes').append(dot);
  }

  $('#shelf').classList.toggle('many',books.length>3);
  $('#shelf').innerHTML = books.map(book =>
    '<li><a class="book" href="#book-' + book.id + '">' + jacket(book) +
    '<span class="eyebrow">' + bookNumber(book) + '</span><h3>' + escape(book.title) +
    '</h3><span class="status">' + status(book) + '</span></a></li>'
  ).join('');

  // Store reading preferences on this device if storage is available.
  const modal = $('#book-window');
  const panel = $('#window-body');
  let night = false;
  let typeSize = 19;
  try {
    night = localStorage.getItem('mw-night') === 'true';
    typeSize = Math.min(27, Math.max(16, Number(localStorage.getItem('mw-size')) || typeSize));
  } catch {}
  function styleReader() {
    modal.classList.toggle('night',night);
    $('#appearance').setAttribute('aria-pressed',night);
    panel.style.setProperty('--reading-size',typeSize + 'px');
    $('#smaller').disabled = typeSize <= 16;
    $('#larger').disabled = typeSize >= 27;
    try {
      localStorage.setItem('mw-night',String(night));
      localStorage.setItem('mw-size',String(typeSize));
    } catch {}
    progress();
  }
  function progress() {
    const distance = panel.scrollHeight - panel.clientHeight;
    $('#reading-progress').style.transform = 'scaleX(' + (distance ? Math.min(1,Math.max(0,panel.scrollTop/distance)) : 0) + ')';
  }
  $('#smaller').onclick = () => { typeSize--; styleReader(); };
  $('#larger').onclick = () => { typeSize++; styleReader(); };
  $('#appearance').onclick = () => { night = !night; styleReader(); };
  panel.addEventListener('scroll',progress,{passive:true});
  window.addEventListener('resize',progress);
  function details(book) {
    return '<div class="synopsis"><aside>' + jacket(book) + '</aside><article>' +
      '<p class="eyebrow">' + bookNumber(book) + ' · ' + status(book) + '</p>' +
      '<h2 id="window-title">' + escape(book.title) + '</h2>' + paragraphs(book.description) +
      '<div class="actions">' + purchase(book) +
      (book.sample ? '<a class="button secondary" href="#sample-' + book.id + '">' + icon('read') + 'Read a sample</a>' : '') +
      (book.print ? '<a href="' + escape(book.print) + '" class="inline-link"' + external + '>View print edition</a>' : '') +
      '</div><a class="inline-link show-scene" href="#scene-'+book.id+'">See panorama</a></article></div>';
  }
  function sample(book) {
    return '<article class="excerpt"><div class="eyebrow flourish">Chapter One</div>' +
      '<h2 id="window-title">' + escape(book.sample.chapter) + '</h2>' + paragraphs(book.sample.text) +
      '<div class="sample-end"><div class="eyebrow flourish">End of sample</div><h3>' + escape(book.title) + '</h3>' +
      purchase(book) + '<a class="inline-link" href="#book-' + book.id + '">Book details</a>' +
      '<small>© ' + (book.id === 1 ? '2026' : '2027') + ' D.S. Miller-Woods</small></div></article>';
  }
  // Hash links work on a project subpath, including links shared directly with readers.
  const bookRoute = /^#(sample|book)-(\d+)$/;
  function route() {
    const scene=location.hash.match(/^#scene-(\d+)$/);
    if (scene && byId(scene[1])) {
      showBook(Number(scene[1])-1);
      if(modal.open)modal.close();
      window.scrollTo({top:0,behavior:'instant'});
    }
    const found = location.hash.match(bookRoute);
    const book = found && byId(found[2]);
    if (!book) {
      if (modal.open) modal.close();
      document.title = 'D.S. Miller-Woods | The Sundrowned Lands';
      return;
    }
    const reading = found[1] === 'sample' && Boolean(book.sample);
    modal.classList.toggle('reader',reading);
    $('#window-label').textContent = reading ? book.title : 'The Sundrowned Lands';
    document.title = book.title + ' | D.S. Miller-Woods';
    panel.innerHTML = reading ? sample(book) : details(book);
    if (!modal.open) modal.showModal();
    $('#close').focus({preventScroll:true});
    panel.scrollTop = 0;
    if (reading) styleReader();
  }
  function changeHash(hash,replace) {
    try {
      history[replace ? 'replaceState' : 'pushState']({fromSite:!replace || Boolean(history.state?.fromSite)},'',hash);
      route();
    } catch { location.hash = hash; }
  }
  document.addEventListener('click',e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || !/^#(sample|book|scene)-\d+$/.test(a.hash) || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    changeHash(a.hash,modal.open);
  });
  function closePanel() {
    if (history.state?.fromSite) history.back();
    else {
      changeHash('#books',true);
      $('#books').scrollIntoView({behavior:'instant'});
    }
  }
  $('#close').onclick = closePanel;
  modal.addEventListener('cancel',e => {e.preventDefault();closePanel();});
  modal.addEventListener('click',e => {
    const r = modal.getBoundingClientRect();
    if (e.target === modal && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) closePanel();
  });
  window.addEventListener('hashchange',route);
  route();

  const schema=$('script[type="application/ld+json"]');
  if(schema) {
    const series=JSON.parse(schema.textContent);
    series.hasPart=books.map(b=>({'@type':'Book',name:b.title,position:b.id}));
    schema.textContent=JSON.stringify(series);
  }

  // Gentle surf, made from two filtered layers of noise. Silent until requested.
  const ocean = $('#ambience');
  let context, master, timer;
  function createSurf() {
    const AudioEngine = window.AudioContext || window.webkitAudioContext;
    context = new AudioEngine();
    master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
    const loop = context.createBuffer(1,context.sampleRate*13,context.sampleRate);
    const data = loop.getChannelData(0);
    for(let i=0;i<data.length;i++) data[i] = Math.random()*2-1;
    function swell(rate,cutoff,peak,offset) {
      const noise = context.createBufferSource();
      noise.buffer = loop;
      noise.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      filter.Q.value = -.3;
      const gain = context.createGain();
      gain.gain.value = peak*.62;
      const lfo = context.createOscillator();
      lfo.frequency.value = rate;
      const range = context.createGain();
      range.gain.value = peak*.35;
      lfo.connect(range).connect(gain.gain);
      noise.connect(filter).connect(gain).connect(master);
      noise.start(0,offset);
      lfo.start();
    }
    swell(.092,480,.49,0);
    swell(.139,1760,.13,4.5);
  }
  async function playSurf(on) {
    clearTimeout(timer);
    try {
      if (!context) createSurf();
      if (on) await context.resume();
      master.gain.setTargetAtTime(on ? .68 : 0,context.currentTime,on ? .45 : .085);
      if (!on) timer = setTimeout(() => context.suspend(),530);
      ocean.setAttribute('aria-pressed',on);
      ocean.title = on ? 'Mute waves' : 'Play gentle waves';
      $('#sound-state').textContent = on ? 'Sound on' : 'Sound off';
    } catch { ocean.hidden = true; ocean.style.display = 'none'; }
  }
  if (!window.AudioContext && !window.webkitAudioContext) ocean.style.display = 'none';
  ocean.onclick = () => playSurf(ocean.getAttribute('aria-pressed') !== 'true');
  document.addEventListener('visibilitychange',() => {
    if (document.hidden && ocean.getAttribute('aria-pressed') === 'true') playSurf(false);
  });
})();
