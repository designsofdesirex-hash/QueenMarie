const experience = (() => {
  const root=document.documentElement;
  const one=s=>document.querySelector(s);
  const all=s=>Array.from(document.querySelectorAll(s));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const toggle=one('#language');
  let de=false;
  try { de=localStorage.getItem('queenmarie-language')==='de'; } catch {}
  const words={
    'Queen Marie home':'Queen Marie – Startseite','Main navigation':'Hauptnavigation','Menu':'Menü',
    'Home':'Start','Spoil Me':'Verwöhn mich','Socials':'Netzwerke','Gallery':'Galerie','Booking':'Buchung',
    'Theme':'Farben','A little':'Etwas','discretion':'Diskretion',
    'You must be 18 or older to enter this site.':'Du musst mindestens 18 Jahre alt sein, um diese Seite zu besuchen.',
    'Allow optional cookies':'Optionale Cookies erlauben','Cookie details & providers':'Cookie-Details und Anbieter',
    'I’m 18 or older':'Ich bin mindestens 18','Leave site':'Seite verlassen',
    'Featured photography':'Ausgewählte Fotos','carousel':'Karussell',
    'Welcome to my':'Willkommen in meinem','kingdom':'Königreich','Join my LoyalFans':'Zu LoyalFans',
    'Telegram DM':'Telegram-Nachricht','X · Main':'X · Hauptkonto','X · Backup':'X · Zweitkonto',
    'Go to Spoil Me':'Zur Wunschliste','My wishlist':'Meine Wunschliste','Support Queen Marie':'Queen Marie unterstützen',
    'Support me':'Unterstütze mich','Send a tip':'Trinkgeld geben','My Amazon Wishlist':'Meine Amazon-Wunschliste',
    'From my camera roll':'Aus meinem Fotoalbum','Show more':'Mehr anzeigen',
    'Make your':'Triff deine','choice.':'Wahl.',
    'Tell me exactly what you want. I decide which requests I accept.':'Sag mir genau, was du willst. Ich entscheide, welche Anfragen ich annehme.',
    'Choose one service':'Wähle ein Angebot','Premade content packs':'Fertige Content-Pakete',
    'Custom photos & videos':'Fotos & Videos nach Wunsch','Online session':'Online-Session','In-person session':'Persönliche Session',
    'Your request':'Deine Anfrage','Telegram preview':'Telegram-Vorschau',
    'Copy your request, then paste and send it on Telegram. Wait for my confirmation.':'Kopiere deine Anfrage, füge sie in Telegram ein und sende sie ab. Warte auf meine Bestätigung.',
    'Copy request':'Anfrage kopieren','Open Telegram':'Telegram öffnen',
    '18+ only':'Nur ab 18','Privacy & Cookies':'Datenschutz & Cookies','Back to top':'Nach oben',
    'Gallery viewer':'Fotoansicht','Close gallery':'Galerie schließen','Previous item':'Vorheriges Bild','Next item':'Nächstes Bild',
    'Back to site':'Zurück','Privacy':'Datenschutz','Updated 22 December 2026':'Aktualisiert am 22. Dezember 2026',
    'Cookie settings':'Cookie-Einstellungen','Clear request':'Anfrage löschen'
  };
  const photos=[
    'mit schwarzer Brille und Pelzkragen','im Leopardenmuster an einer Holztreppe','hebt ihre Brille an',
    'im schwarzen Crop-Top auf dem Sofa','im grauen Oberteil an einer Glastür','beim Spiegelselfie in schwarzen High Heels',
    'hält einen schwarzen Absatzschuh in die Kamera','in einem blau beleuchteten Raum','in blauem Rock und weißem Oberteil',
    'neben einem Weihnachtsbaum','mit einer Leine auf einer Landstraße','in Netzstrumpfhose auf dem Sofa',
    'mit Brille und glänzenden schwarzen Stiefeln','in grauer Freizeitkleidung vor einem Ganzkörperspiegel',
    'im schwarzen Kleid mit Stiefeln vor dem Flurspiegel','blickt in schwarzer Lederjacke über die Schulter',
    'in geschnürten High Heels mit Leopardenmuster','vor hohen Loftfenstern','im glänzenden schwarzen Oberteil vor einem beleuchteten Spiegel',
    'hält draußen einen Stiefel über einen maskierten Mann','beim Spiegelselfie in einem rosa Zimmer','hebt in einem dunklen Raum die Hand',
    'mit roten Strümpfen und festlichem Oberteil','im roten Sweatshirt mit hohen schwarzen Stiefeln','im roten Sweatshirt und Netzstrümpfen',
    'mit Brille und rotem Oberteil mit Reißverschluss','in rotem Samt mit weißem Besatz','im Wintermantel neben einem Auto auf einer Landstraße',
    'beim Spiegelselfie mit schwarzen Handschuhen','beim Spiegelselfie im weißen Oberteil','in Schwarz auf einem cremefarbenen Sofa',
    'im weißen Tanktop','am Fenster mit Blick auf die Hügel'
  ];
  const alt=entry=>de?'Queen Marie '+photos[entry.id-1]:entry.alt;
  const photoLabel=text=>(de?'Foto ansehen: ':'View photo: ')+text;
  const originals=new WeakMap();
  const headings={'#wishlist':['Verwöhn','mich'],'#socials':['Bleib','nah'],'#gallery':['Meine','Galerie']};
  let refreshRequest;
  function localize(){
    root.lang=de?'de':'en-GB';
    toggle.textContent=de?'EN':'DE';
    toggle.lang=de?'en':'de';
    toggle.setAttribute('aria-label',de?'Switch to English':'Auf Deutsch wechseln');
    const privacy=document.body.classList.contains('privacy');
    document.title=privacy?(de?'Datenschutz & Cookies':'Privacy & Cookies')+' · Queen Marie':
      'Queen Marie — '+(de?'Offizielle Website':'The Official Site');
    if(privacy){
      one('#cookie-status').textContent='';
      all('[data-de]').forEach(el=>{
        if(!originals.has(el)) originals.set(el,el.innerHTML);
        el.innerHTML=de?el.dataset.de:originals.get(el);
      });
    }
    const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){
      const node=walker.currentNode;
      if(node.parentElement.closest('svg,script,[data-de],#request,#details,.copy-status')) continue;
      const source=originals.get(node)??node.data;
      const key=source.trim();
      if(!Object.hasOwn(words,key)) continue;
      originals.set(node,source);
      node.data=de?source.replace(key,words[key]):source;
    }
    for(const attr of ['aria-label','aria-roledescription','title']){
      all('['+attr+']').forEach(el=>{
        const key=el.getAttribute(attr);
        const english=de?key:Object.keys(words).find(k=>words[k]===key);
        if(english && Object.hasOwn(words,english)) el.setAttribute(attr,de?words[english]:english);
      });
    }
    for(const [selector,pair] of Object.entries(headings)){
      const h=one(selector+' h2');
      if(!h) continue;
      if(!originals.has(h)) originals.set(h,[h.innerHTML,h.getAttribute('aria-label')]);
      const [markup,label]=originals.get(h);
      h.innerHTML=de?pair[0]+' <em>'+pair[1]+'</em>':markup;
      h.setAttribute('aria-label',de?pair.join(' '):label);
    }
    all('[data-photo]').forEach(el=>{
      const description=alt(photoLibrary.find(entry=>entry.id===Number(el.dataset.photo)));
      if(el.tagName==='IMG') el.alt=description;
      else el.setAttribute('aria-label',photoLabel(description));
    });
    refreshRequest?.();
    document.dispatchEvent(new Event('languagechange'));
  }
  toggle.onclick=()=>{
    de=!de;
    try{localStorage.setItem('queenmarie-language',de?'de':'en')}catch{}
    if(!reduced.matches && document.startViewTransition) document.startViewTransition(localize);
    else localize();
  };
  localize();

  function initRequest(){
    const details=one('#details'), message=one('#request'), status=one('.copy-status');
    const copy=one('#copy-request');
    const services={
      packs:['Which pack or theme interests you?', 'Welches Paket oder Thema interessiert dich?',
        'I’m interested in your premade content packs. Which ones are available?', 'ich interessiere mich für deine fertigen Content-Pakete. Welche sind verfügbar?'],
      custom:['Photo or video? Describe the style, quantity or length.', 'Foto oder Video? Beschreibe Stil, Anzahl oder Länge.',
        'I’d like to request custom photos or videos.', 'ich möchte Fotos oder Videos nach Wunsch anfragen.'],
      online:['Suggest a date, time, time zone and duration.', 'Nenne Datum, Uhrzeit, Zeitzone und gewünschte Dauer.',
        'I’d like to request an online session.', 'ich möchte eine Online-Session anfragen.'],
      person:['Include your city, preferred date and duration.', 'Nenne deine Stadt, deinen Wunschtermin und die Dauer.',
        'I’d like to request an in-person session.', 'ich möchte eine persönliche Session anfragen.']
    };
    const drafts=new Map();
    let selected=one('.services :checked')?.value;
    refreshRequest=()=>{
      const service=services[selected];
      status.textContent='';
      copy.disabled=!service;
      details.placeholder=service?service[Number(de)]:(de?'Füge hier weitere Wünsche hinzu.':'Add any details you want me to know.');
      message.textContent=service?
        (de?'Hallo Queen Marie, ':'Hello Queen Marie, ')+service[2+Number(de)]+
        (details.value.trim()?'\n\n'+details.value.trim():''):
        (de?'Wähle zuerst ein Angebot.':'Select a service to start your request.');
    };
    let previewMotion;
    one('.services').addEventListener('change',event=>{
      if(selected) drafts.set(selected,details.value);
      selected=event.target.value;
      if(drafts.size) details.value=drafts.get(selected)||'';
      refreshRequest();
      previewMotion?.cancel();
      if(!reduced.matches) previewMotion=message.animate([
        {opacity:.65,transform:'translateY(2px)'},
        {opacity:1,transform:'translateY(0)'}
      ],{duration:210,easing:'ease-out'});
    });
    details.addEventListener('input',refreshRequest);
    one('#reset-request').onclick=()=>{
      drafts.clear();
      selected=null;
      details.value='';
      all('.services input').forEach(input=>input.checked=false);
      refreshRequest();
      one('.services input').focus();
    };
    one('#copy-request').onclick=async()=>{
      try{
        await navigator.clipboard.writeText(message.textContent);
        status.textContent=de?'Kopiert. Füge die Anfrage in Telegram ein.':'Copied. Paste your request into Telegram.';
      }catch{
        const range=document.createRange();range.selectNodeContents(message);
        const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
        status.textContent=de?'Kopiere den markierten Text.':'Copy the highlighted text.';
      }
    };
  }
  function enter(){
    initRequest();
    localize();
  }
  return {enter,alt,photoLabel};
})();

// Keep the native pointer and keyboard focus. Only fine pointers get tracking.
(() => {
  const allowed=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  const glow=document.createElement('div');
  glow.className='cursor-light';
  glow.setAttribute('aria-hidden','true');
  document.body.append(glow);
  let previous, frame, sample;
  function clear(){
    if(previous){
      previous.style.removeProperty('translate');
      previous.style.removeProperty('--px');
      previous.style.removeProperty('--py');
      previous=null;
    }
  }
  function stop(){
    clear();
    glow.classList.remove('active');
    cancelAnimationFrame(frame);
    frame=0;
  }
  function paint(){
    frame=0;
    const {clientX:x,clientY:y,target}=sample;
    glow.style.transform='translate3d('+(x-155)+'px,'+(y-155)+'px,0)';
    glow.classList.add('active');
    const el=target.closest('.tile,.links a,#enter,.booking-actions a,.booking-actions button:enabled,#language,.couture');
    if(previous!==el)clear();
    if(!el)return;
    previous=el;
    const rect=el.getBoundingClientRect();
    const dx=(x-rect.left)/rect.width-.5,dy=(y-rect.top)/rect.height-.5;
    if(el.matches('.tile')){
      el.style.setProperty('--px',-dx*8+'px');
      el.style.setProperty('--py',-dy*8+'px');
    }else el.style.translate=dx*3+'px '+dy*2+'px';
  }
  document.addEventListener('pointermove',e=>{
    if(!allowed.matches||e.pointerType!=='mouse')return;
    sample=e;
    if(!frame)frame=requestAnimationFrame(paint);
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',stop);
  window.addEventListener('blur',stop);
  window.addEventListener('scroll',clear,{passive:true});
  allowed.addEventListener('change',stop);
})();
