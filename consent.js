// Analytics remains unavailable until operator review, provider configuration,
// updated disclosures and a matching CSP have all been approved.
(() => {
  const config={enabled:false,measurementId:'',origin:'',version:'2'};
  const key='qm_consent', lifetime=180*86400000;
  const available=config.enabled && !!config.measurementId && location.origin===config.origin;
  const container=document.querySelector('#consent-controls');
  let entered=false,loaded=false,timer;
  function record(){
    try{
      const r=JSON.parse(localStorage.getItem(key));
      const age=Date.now()-Date.parse(r?.timestamp);
      if(r?.version===config.version && typeof r.analytics==='boolean' && age>=0 && age<lifetime)return r;
    }catch{}
    return null;
  }
  function clean(){
    for(const item of document.cookie.split(';')){
      const name=item.split('=')[0].trim();
      if(!/^_ga(?:_|$)/.test(name))continue;
      const paths=new Set(['/','/index.html','/privacy.html',location.pathname]);
      const parts=location.hostname.split('.');
      const domains=['',...parts.slice(0,-1).map((_,i)=>'; Domain='+parts.slice(i).join('.'))];
      for(const path of paths)for(const domain of domains)
        document.cookie=name+'=; Max-Age=0; Path='+path+domain;
    }
  }
  function sync(){
    clearTimeout(timer);
    const state=record();
    if(!available||!state?.analytics){
      if(loaded)window['ga-disable-'+config.measurementId]=true;
      clean();
      if(loaded)location.reload();
    }else{
      timer=setTimeout(sync,Math.min(86400000,Math.max(1,Date.parse(state.timestamp)+lifetime-Date.now())));
      if(entered&&!loaded){
        loaded=true;
        window.dataLayer=[];
        function tag(){window.dataLayer.push(arguments)}
        tag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
        tag('js',new Date());
        tag('config',config.measurementId,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:location.origin+'/',page_title:'Home',page_referrer:''});
        tag('event','site_enter',{send_to:config.measurementId});
        const script=document.createElement('script');
        script.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(config.measurementId);
        document.head.append(script);
      }
    }
    if(!available)return;
    const de=document.documentElement.lang==='de';
    let panel=container||document.getElementById('consent-banner');
    if(!panel && entered && !state){
      panel=document.createElement('aside');panel.id='consent-banner';document.body.append(panel);
    }
    if(!panel)return;
    if(!container&&state){panel.remove();return}
    if(container)container.previousElementSibling.hidden=true;
    panel.replaceChildren();
    const text=document.createElement('p');
    text.textContent=de?'Mit deiner Einwilligung zählt Google Analytics Besuche. Du kannst jederzeit widerrufen.':'With your permission Google Analytics counts visits. You can withdraw at any time.';
    panel.append(text);
    for(const allow of [false,true]){
      const button=document.createElement('button');
      button.textContent=allow?(de?'Analyse erlauben':'Accept analytics'):(de?'Optionales ablehnen':'Reject optional');
      button.setAttribute('aria-pressed',String(state?.analytics===allow));
      button.onclick=()=>{
        try{localStorage.setItem(key,JSON.stringify({analytics:allow,version:config.version,timestamp:new Date().toISOString()}))}
        catch{
          if(!allow){window['ga-disable-'+config.measurementId]=true;clean()}
          text.textContent=de?'Speichern fehlgeschlagen.':'Could not save your choice.';
          return;
        }
        sync();
      };
      panel.append(button);
    }
    const info=document.createElement('a');info.href='privacy.html#settings';info.textContent=de?'Datenschutz':'Privacy & cookies';panel.append(info);
  }
  try{localStorage.removeItem('queenmarie-analytics-v1')}catch{}
  window.qmConsent={enter(){entered=true;sync()}};
  window.addEventListener('storage',e=>{if(e.key===key||!e.key)sync()});
  window.addEventListener('pageshow',sync);
  document.addEventListener('languagechange',sync);
  sync();
})();
