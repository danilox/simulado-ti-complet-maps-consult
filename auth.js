(() => {
  'use strict';
  const SESSION_KEY = 'pcpr-ti-auth-v1';
  const EXPECTED_SHA256 = '90cb3c5597854c1fc51c5af6e65689cf9228c0cac6c5b26d4e2680c5c33f2c86';
  const FALLBACK_CODES = [67,97,114,108,111,115,52,51,116,103];
  const $ = s => document.querySelector(s);

  function unlock(){
    sessionStorage.setItem(SESSION_KEY,'ok');
    document.body.classList.remove('locked');
    $('#authGate')?.classList.add('hidden');
    window.scrollTo({top:0,left:0,behavior:'auto'});
    setTimeout(()=>$('#startBtn')?.focus(),60);
  }
  function lock(){
    sessionStorage.removeItem(SESSION_KEY);
    document.body.classList.add('locked');
    $('#authGate')?.classList.remove('hidden');
    const input=$('#passwordInput'); if(input){ input.value=''; input.focus(); }
    $('#authError')?.classList.add('hidden');
  }
  async function sha256(text){
    if(!globalThis.crypto?.subtle) return null;
    const data=new TextEncoder().encode(text);
    const digest=await crypto.subtle.digest('SHA-256',data);
    return [...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('');
  }
  function fallbackMatch(text){
    return text.length===FALLBACK_CODES.length && [...text].every((ch,i)=>ch.charCodeAt(0)===FALLBACK_CODES[i]);
  }
  async function verify(text){
    try { const h=await sha256(text); if(h) return h===EXPECTED_SHA256; } catch(e) {}
    return fallbackMatch(text);
  }

  document.addEventListener('DOMContentLoaded',()=>{
    if(sessionStorage.getItem(SESSION_KEY)==='ok') unlock(); else lock();
    $('#authForm')?.addEventListener('submit',async e=>{
      e.preventDefault();
      const input=$('#passwordInput');
      const btn=$('.auth-submit');
      if(btn){btn.disabled=true;btn.textContent='Verificando…';}
      const ok=await verify(input?.value||'');
      if(btn){btn.disabled=false;btn.textContent='Entrar no simulado';}
      if(ok) unlock(); else {
        $('#authError')?.classList.remove('hidden');
        if(input){input.select();input.focus();}
      }
    });
    $('#togglePassword')?.addEventListener('click',()=>{
      const input=$('#passwordInput'); if(!input) return;
      input.type=input.type==='password'?'text':'password';
    });
    $('#lockBtn')?.addEventListener('click',lock);
  });
})();
