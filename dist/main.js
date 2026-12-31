const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const root = document.documentElement;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const icon = id => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
const pad = n => String(n).padStart(2,'0');

// Navigation and palette
const themeButton = $('#themes'), menuButton = $('#hamburger'), menu = $('#nav');
function panels(which) {
  menu.classList.toggle('open',which === 'menu');
  menuButton.setAttribute('aria-expanded',which === 'menu');
}
const themeKeys = Object.keys(siteThemes);
function syncTheme(){
  const key = root.dataset.theme;
  const next = themeKeys[(themeKeys.indexOf(key)+1)%themeKeys.length];
  themeButton.title = root.lang==='de' ? 'Farbschema ändern' : 'Current theme: '+siteThemes[key]+'. Switch to '+siteThemes[next];
  themeButton.setAttribute('aria-label',themeButton.title);
  $('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--bg').trim();
  themeButton.onclick = () => {
    root.dataset.theme = next;
    try { localStorage.setItem('queenmarie-theme',next); } catch {}
    syncTheme();
    panels();
  };
}
syncTheme();
document.addEventListener('languagechange',syncTheme);
menuButton.onclick = () => panels(menu.classList.contains('open') ? '' : 'menu');
document.addEventListener('click', e => {if(!e.target.closest('.settings')) panels()});
document.addEventListener('keydown', e => {
  if(e.key === 'Escape' && menu.classList.contains('open')){
    menuButton.focus();
    panels();
  }
});

// Keep all site media in an inert template until the visitor confirms.
const entrance = $('#entrance'), enter = $('#enter');
const sessionKey = 'queenmarie-adult-confirmed';
let confirmed = false;
try { confirmed = sessionStorage.getItem(sessionKey) === 'yes' } catch {}
if (confirmed) {
  openSite(false);
} else {
  enter.hidden = false;
  $('.leave').onclick = event => {
    event.preventDefault();
    location.replace('about:blank');
  };
  enter.addEventListener('click', async () => {
    entrance.inert = true;
    try { sessionStorage.setItem(sessionKey,'yes') } catch {}
    if (!motion.matches && entrance.animate) {
      await entrance.animate([{opacity:1},{opacity:0}],{duration:340,fill:'forwards'}).finished.catch(()=>{});
    }
    openSite(true);
  }, {once:true});
}

function openSite(fromGate) {
  const content = $('#site-content');
  entrance.nextElementSibling.remove();
  entrance.remove();
  content.replaceWith(content.content);
  $('header .brand').href = '#home';
  menu.hidden = menuButton.hidden = false;
  $$('a[href^="https:"]').forEach(a => {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  });
  $$('.giftlist a,.networks a').forEach(a => a.insertAdjacentHTML('beforeend',icon('out')));
  if (fromGate) $('main').focus({preventScroll:true});
  experience.enter();
  window.qmConsent?.enter();
  startSite(fromGate);
}

function startSite(fromGate) {
  // Full photos, previews and hero images share one library.
  const photosById = new Map(photoLibrary.map(entry => [entry.id,entry]));
  const photo = id => photosById.get(id).src;
  const description = id => experience.alt(photosById.get(id));
  const library = photoLibrary.map(entry => entry.id);
  const favourites = photoLibrary.filter(entry => entry.favourite).map(entry => entry.id);
  const remaining = photoLibrary.filter(entry => !entry.favourite).map(entry => entry.id);
  function shuffledPhotos(avoidFirst, pool=library){
    const order = [...pool];
    for(let i = order.length-1; i>0; i--){
      const j = Math.floor(Math.random()*(i+1));
      [order[i],order[j]] = [order[j],order[i]];
    }
    if(order.length>1 && order[0]===avoidFirst){
      const j = 1+Math.floor(Math.random()*(order.length-1));
      [order[0],order[j]] = [order[j],order[0]];
    }
    return order;
  }

  // Every round starts with all favourites, shuffled separately from the rest.
  function coverRound(avoidFirst){
    return [...shuffledPhotos(avoidFirst,favourites), ...shuffledPhotos(avoidFirst,remaining)];
  }
  const covers = coverRound(null);
  const opening = covers[0];
  // Spoil Me alternates between the white top selfie and the sofa portrait.
  const wishPhotos = shuffledPhotos(null,[30,31]);
  const pickWish = cover => wishPhotos.find(id => id!==cover);
  let wish = pickWish(opening);
  const batchSize = 10;
  const features = covers.slice(0,Math.min(batchSize,Math.max(3,favourites.length))).reverse();
  function pickGalleryLead(cover,avoid){
    const choices = features.filter(id => id!==cover && id!==wish);
    return choices.find(id => id!==avoid && id!==opening) ?? choices[0] ?? cover;
  }
  let galleryLead = pickGalleryLead(opening);
  const smallScreen = matchMedia('(max-width: 700px)');
  const frames = $('.frames');
  const fill = $('.counter i span');
  const timing = {duration:6000, easing:'linear', fill:'forwards'};
  let coverIndex = 0, switchId = 0, inView = false;
  let progress, zoom, nextImage;

  function cardPhoto(id, priority){
    const entry = photosById.get(id);
    const img = new Image();
    img.alt = description(id);
    img.dataset.photo = id;
    if(entry.position) img.style.objectPosition = entry.position;
    if(priority!=='wishlist' && entry.position){
      img.style.setProperty('--subject-x',entry.position.split(' ')[0]);
    }
    if(entry.landscape) img.classList.add('landscape');
    img.decoding = 'async';
    if(priority==='first'){
      img.classList.add('cover');
      img.fetchPriority = 'high';
    } else if(priority==='wishlist'){
      img.loading = 'lazy';
    }
    img.src = smallScreen.matches && entry.mobile ? entry.mobile : entry.display;
    return img;
  }
  function showWish(){
    $('#wishlist .still').replaceChildren(cardPhoto(wish,'wishlist'));
  }
  frames.append(cardPhoto(opening,'first'));
  showWish();

  // Keep at most two rounds so reversing a swipe also works across a shuffle.
  function nextIndex(step){
    if(step===1 && coverIndex===covers.length-1){
      if(covers.length>library.length){
        covers.splice(0,library.length);
        coverIndex -= library.length;
      }
      covers.push(...coverRound(covers[coverIndex]));
    } else if(step===-1 && coverIndex===0){
      covers.length = library.length;
      covers.unshift(...coverRound());
      coverIndex += library.length;
    }
    return coverIndex + step;
  }

  function syncMotion(){
    const running = inView && !document.hidden && !motion.matches;
    if(running && !progress) startCycle();
    for(const animation of [progress,zoom]){
      if(!animation || animation.playState==='finished') continue;
      if(running) animation.play();
      else animation.pause();
    }
  }

  function startCycle(){
    progress?.cancel();
    zoom?.cancel();
    progress = zoom = nextImage = null;
    if(!inView || document.hidden || motion.matches) return;
    nextImage = cardPhoto(covers[nextIndex(1)]);
    zoom = frames.lastElementChild.animate({transform:['scale(1)','scale(1.045)']},timing);
    progress = fill.animate({transform:['scaleX(0)','scaleX(1)']},timing);
    progress.onfinish = event => {
      if(event.target === progress) slide(1);
    };
  }

  document.addEventListener('visibilitychange',syncMotion);
  motion.addEventListener('change',syncMotion);
  new IntersectionObserver(([entry])=>{
    inView = entry.isIntersecting;
    syncMotion();
  }).observe($('#home'));

  async function slide(step){
    const id = ++switchId;
    const target = nextIndex(step);
    const img = step===1 && nextImage ? nextImage : cardPhoto(covers[target]);
    try {await img.decode()} catch {
      if(id===switchId) startCycle();
      return;
    }
    if(id !== switchId) return;
    syncFeatures(covers[target],covers[coverIndex]);
    coverIndex = target;
    const previous = [...frames.children];
    frames.append(img);
    startCycle();
    // Release the outgoing photo when this theme's fade ends, independently of zoom.
    const fade = img.getAnimations().find(animation => animation.animationName === 'fade');
    if(fade) await fade.finished.catch(() => {});
    previous.forEach(el => el.remove());
  }
  function swipe(el,callback){
    let start;
    el.addEventListener('touchstart',e => {start = e.touches.length===1 ? e.touches[0] : null},{passive:true});
    el.addEventListener('touchend',e => {
      if(!start) return;
      const dx = start.clientX - e.changedTouches[0].clientX, dy = start.clientY - e.changedTouches[0].clientY;
      if(Math.abs(dx)>50 && Math.abs(dx)>2*Math.abs(dy)) callback(Math.sign(dx));
      start = null;
    },{passive:true});
  }
  swipe($('.photograph'),slide);

  // Wait for the lettering itself, even when its section is taller than the viewport.
  const titleObserver = new IntersectionObserver(entries => {
    for(const {target,intersectionRatio,isIntersecting} of entries){
      if(isIntersecting && intersectionRatio < .22) continue;
      target.classList.toggle('waiting',!isIntersecting);
      target.classList.toggle('in-view',isIntersecting);
    }
  },{threshold:[0,.22]});
  $$('main h2').forEach(title => {
    title.classList.add('waiting');
    titleObserver.observe(title);
  });

  const previewObserver = new IntersectionObserver(entries => {
    entries.forEach(({target,isIntersecting}) => {
      if(!isIntersecting) return;
      target.src = target.dataset.src;
      target.removeAttribute('data-src');
      previewObserver.unobserve(target);
    });
  },{rootMargin:'320px 0px'});
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if(entry.isIntersecting){
        entry.target.classList.remove('pending');
        revealObserver.unobserve(entry.target);
      }
    });
  },{rootMargin:'0px 0px -3%'});
  function prepareReveal(el){
    if(!motion.matches) el.classList.add('pending');
    revealObserver.observe(el);
  }
  $$('.reveal').forEach(prepareReveal);
  const grid = $('#grid'), more = $('#more'), viewer = $('dialog'), media = $('.media');
  // Keep the other featured photos behind the unused favourites in the gallery.
  const galleryPool = shuffledPhotos(null,features);
  const galleryRest = library.filter(id => !galleryPool.includes(id));
  function galleryOrder(cover){
    const others = galleryPool.filter(id => id!==galleryLead);
    const used = new Set([opening,cover,wish]);
    return [galleryLead,...others.filter(id => !used.has(id)),...others.filter(id => used.has(id)),...galleryRest];
  }
  let results = galleryOrder(opening);
  const tiles = new Map();
  function syncFeatures(cover,previous){
    if(cover!==wish && cover!==galleryLead) return;
    if(cover===wish){
      wish = pickWish(cover);
      showWish();
    }
    if(cover===galleryLead || wish===galleryLead){
      galleryLead = pickGalleryLead(cover,previous);
    }
    results = galleryOrder(cover);
    // Reuse loaded thumbnails and keep the viewer in the same order as the grid.
    results.slice(0,galleryPool.length).forEach((id,index)=>{
      const tile = tiles.get(id);
      tile.classList.toggle('featured',id===galleryLead);
      if(tile!==grid.children[index]) grid.insertBefore(tile,grid.children[index]);
    });
  }
  let active = 0;
  function addBatch(focus=false){
    const start = grid.children.length;
    const batch = results.slice(start,start+batchSize);
    batch.forEach((item,index)=>{
      const tile = document.createElement('button');
      tile.className = 'tile reveal';
      tile.style.setProperty('--stagger',(index%3)*55+'ms');
      const entry = photosById.get(item);
      if(entry.landscape) tile.classList.add('landscape');
      else if(index===0) tile.classList.add('featured');
      tile.dataset.photo = item;
      tile.setAttribute('aria-label',experience.photoLabel(description(item)));
      const thumb = new Image();
      thumb.alt = '';
      thumb.loading = 'lazy';
      thumb.decoding = 'async';
      thumb.dataset.src = entry.preview;
      if(entry.position) thumb.style.objectPosition = entry.position;
      const crop = document.createElement('span');
      crop.className = 'crop';
      crop.append(thumb);
      tile.append(crop);
      tile.insertAdjacentHTML('beforeend','<span class="zoom">'+icon('out')+'</span>');
      tile.onclick = () => {viewer.showModal(); display(results.indexOf(item))};
      tiles.set(item,tile);
      grid.append(tile);
      previewObserver.observe(thumb);
      prepareReveal(tile);
    });
    more.hidden = grid.children.length >= results.length;
    if(focus) grid.children[start]?.focus({preventScroll:true});
  }
  more.onclick = () => {
    addBatch(true);
  };
  addBatch();
  // The gallery sets the position of the booking section below it.
  const target = document.getElementById(location.hash.slice(1));
  if (target?.matches('main section')) target.scrollIntoView({behavior:'instant'});
  else if (fromGate) window.scrollTo({top:0,behavior:'instant'});
  function clearMedia(){
    media.replaceChildren();
  }
  function display(index){
    clearMedia();
    active = (index+results.length)%results.length;
    const item = results[active];
    const image = new Image();
    image.alt = description(item);
    image.dataset.photo = item;
    image.decoding = 'async';
    image.src = photo(item);
    media.append(image);
    $('.viewerNav span').textContent = pad(active+1)+' / '+pad(results.length);
  }
  $('.close').onclick = () => viewer.close();
  viewer.addEventListener('close',clearMedia);
  viewer.onclick = e => { if(e.target===viewer) viewer.close() };
  $('.viewerNav .prev').onclick = () => display(active-1);
  $('.viewerNav .next').onclick = () => display(active+1);
  viewer.onkeydown = e => {
    if(e.key==='ArrowRight') display(active+1);
    if(e.key==='ArrowLeft') display(active-1);
  };
  swipe(media,step => display(active+step));

  const sections = $$('main section'), anchors = $$('nav a'), header = $('header');
  const layers=[['.silk',24],['.ribbon',10],['.still',13],['.booking-halo',48]]
    .map(([selector,speed])=>[$(selector),speed]);
  let scheduled = false, current;
  function update(){
    scheduled = false;
    const top = window.scrollY, height = innerHeight;
    for(const [layer,speed] of layers){
      const box=layer.closest('section').getBoundingClientRect();
      if(box.bottom<0 || box.top>height)continue;
      const progress=(height-box.top)/(height+box.height)-.5;
      layer.style.setProperty('--drift',motion.matches?'0px':(progress*speed*2).toFixed(1)+'px');
    }
    const last = top+height>=root.scrollHeight-3;
    const section = last ? sections.at(-1) : sections.filter(el => el.getBoundingClientRect().top < height*.4).at(-1);
    header.classList.toggle('compact',top>35);
    if(section && current!==section){
      current=section;
      anchors.forEach(a => {
        if(a.hash==='#'+section.id) a.setAttribute('aria-current','location');
        else a.removeAttribute('aria-current');
      });
    }
    if(!motion.matches && top<height*1.25) frames.style.transform='translate3d(0,'+Math.max(0,top*.18)+'px,0)';
    else frames.style.transform='';
  }
  function queueUpdate(){if(!scheduled){scheduled=true;requestAnimationFrame(update)}}
  window.addEventListener('scroll',queueUpdate,{passive:true});
  window.addEventListener('resize',queueUpdate);
  motion.addEventListener('change',update);
  update();
}
