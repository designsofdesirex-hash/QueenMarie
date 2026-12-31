// Keep analytics independent of the age gate, site navigation and gallery.
(() => {
  'use strict';
  const tag = 'GTM-NPBPNP6Z';
  const destination = 'G-NJ1CZPFJBE';
  const choiceKey = 'queenmarie-analytics-v1';
  const production = location.origin === 'https://queenmarie.netlify.app';
  const sections = {home:'Home',wishlist:'Spoil Me',socials:'Socials',gallery:'Gallery',booking:'Booking'};
  const platforms = new Map([
    ['www.loyalfans.com','LoyalFans'], ['x.com','X'], ['t.me','Telegram'],
    ['telegram.me','Telegram'], ['www.vinted.de','Vinted'], ['www.amazon.de','Amazon'],
    ['revolut.me','Revolut'], ['www.tipfunder.com','TipFunder']
  ]);
  let enabled = false, initialized = false, currentSection;
  const denied = {ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'};

  function gtag() { window.dataLayer.push(arguments); }
  function event(name, fields = {}) {
    if (!enabled) return;
    try { gtag('event',name,{...fields,send_to:destination}); } catch {}
  }
  function section(id) {
    if (!sections[id] || currentSection === id) return;
    currentSection = id;
    event('section_view',{section_name:sections[id]});
  }
  function enable() {
    if (enabled || !production) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = gtag;
    gtag('consent','default',{...denied,analytics_storage:'granted'});
    gtag('set',{allow_google_signals:false,allow_ad_personalization_signals:false});
    gtag('js',new Date());
    // The supplied container already configures GA4 and the initial page_view.
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtm.js?id='+tag;
    try { document.head.append(script); } catch { return; }
    enabled = true;
    event('site_enter',{site_theme:siteThemes[document.documentElement.dataset.theme]});
    if (currentSection) event('section_view',{section_name:sections[currentSection]});
  }
  function revoke() {
    if (!enabled) return;
    enabled = false;
    window['ga-disable-'+destination] = true;
    try { gtag('consent','update',{...denied,analytics_storage:'denied'}); } catch {}
    clearCookies();
    // Unload automatic measurement listeners installed by the remote tag.
    location.reload();
  }
  function clearCookies() {
    if (!production) return;
    try {
      for (const part of document.cookie.split(';')) {
        const name = part.trim().split('=')[0];
        if (name === '_ga' || name === '_ga_'+destination.slice(2)) {
          const expired = name+'=; Max-Age=0; Path=/; Secure';
          document.cookie = expired;
          document.cookie = expired+'; Domain='+location.hostname;
        }
      }
    } catch {}
  }
  function outbound(e) {
    if (!enabled || (e.type === 'auxclick' && e.button !== 1)) return;
    const link = e.target.closest('a[href^="https:"]');
    if (!link) return;
    const platform = platforms.get(link.hostname);
    const placement = sections[link.closest('section')?.id];
    if (!platform || !placement) return;
    // All labels are editor-provided. Exclude link URLs, item prices and photo captions.
    const id = link.dataset.link;
    const label = {
      x_main:'X Main', x_backup:'X Backup', telegram_group:'Marie’s Slave Prison',
      telegram_dm:'Telegram DM', loyalfans:'LoyalFans', vinted:'Vinted',
      amazon:'Amazon Wishlist', revolut:'Revolut', tipfunder:'TipFunder'
    }[id];
    if (!label) return;
    event('external_link_click',{platform,placement,destination_id:id,link_name:label});
  }
  function allowed() {
    try { return localStorage.getItem(choiceKey) === 'yes'; } catch { return false; }
  }
  function save(allow) {
    try {
      localStorage.setItem(choiceKey,allow ? 'yes' : 'no');
    } catch {
      // If preferences cannot be saved, never start measurement.
      if (!allow) clearCookies();
      return false;
    }
    if (!allow) clearCookies();
    return true;
  }
  function refresh() {
    const consent = allowed();
    const input = document.getElementById('allow-cookies');
    if (input) input.checked = consent;
    if (!initialized) return;
    if (consent) enable();
    else revoke();
  }
  // The privacy page and the entrance only manage preferences. Only the
  // main site calls init(), after the visitor has confirmed their age.
  const checkbox = document.getElementById('allow-cookies');
  if (checkbox) {
    checkbox.checked = allowed();
    checkbox.closest('.cookie-option').hidden = false;
    const status = document.getElementById('cookie-status');
    if (status) {
      checkbox.addEventListener('change', () => {
        if (!save(checkbox.checked)) {
          checkbox.checked = allowed();
          status.textContent = document.documentElement.lang==='de' ? 'Speichern fehlgeschlagen. Prüfe deine Browsereinstellungen.' : 'Could not save your choice. Check your browser’s site data settings.';
          return;
        }
        status.textContent = document.documentElement.lang==='de' ? (checkbox.checked ? 'Gespeichert. Optionale Cookies sind aktiviert.' : 'Gespeichert. Optionale Cookies sind deaktiviert.') : checkbox.checked ? 'Saved. Optional cookies are on.' : 'Saved. Optional cookies are off.';
      });
    }
  }
  window.addEventListener('storage', e => {
    if (e.key === choiceKey || e.key === null) {
      const status = document.getElementById('cookie-status');
      if (status) status.textContent = '';
      refresh();
    }
  });
  window.addEventListener('pageshow', e => {
    if (e.persisted) refresh();
  });
  function init(allow) {
    if (initialized) return;
    initialized = true;
    document.addEventListener('click',outbound,true);
    document.addEventListener('auxclick',outbound,true);
    if (typeof allow === 'boolean' && !save(allow)) return;
    refresh();
  }
  window.queenMarieAnalytics = {init,event,section};
})();
