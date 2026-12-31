const link=document.getElementById('language');
const premium=!!document.querySelector('script[src*="consent.js"]');
let german=new URLSearchParams(location.search).get('lang')==='de';
if(premium&&!location.search)try{german=localStorage.getItem('queenmarie-language')==='de'}catch{}
function renderLegal(){
 document.documentElement.lang=german?'de':'en-GB';
 link.textContent=german?'EN':'DE';
 link.lang=german?'en':'de';
 link.href=german?'?lang=en':'?lang=de';
 document.querySelectorAll('.privacy a:not(#language)').forEach(a=>{
   if(a.origin===location.origin&&/privacy|impressum/.test(a.pathname))a.search='?lang='+(german?'de':'en');
 });
 document.dispatchEvent(new Event('languagechange'));
}
link.onclick=e=>{
 e.preventDefault();german=!german;
 if(premium)try{localStorage.setItem('queenmarie-language',german?'de':'en')}catch{}
 history.replaceState(null,'',link.getAttribute('href')+location.hash);
 renderLegal();
};
renderLegal();
