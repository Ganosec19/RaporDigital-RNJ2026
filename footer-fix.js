/* Perbaikan footer beranda: susunan rapi, tidak bertumpuk. */
(function(){
  if(window.__footerFix) return; window.__footerFix=1;
  function fix(){
    try{
      if(!document.querySelector('footer.kaki')) return;
      var st=document.createElement('style');
      st.id='footerFixStyle';
      st.textContent='footer.kaki{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;gap:8px;line-height:1.75;padding:26px 0 38px;text-align:center}'
        +'.pembuat{display:flex;align-items:center;gap:14px;margin-top:10px;padding:12px 18px;border:1px solid rgba(159,178,207,.18);border-radius:12px;background:rgba(14,42,86,.45);text-align:left;max-width:520px}'
        +'.pembuat img{width:44px;height:44px;object-fit:contain;flex:0 0 44px}'
        +'.pembuat .ket{font-size:11.5px;line-height:1.55}'
        +'.pembuat .ket b{display:block;font-size:15px;margin-bottom:2px}'
        +'@media (max-width:620px){.pembuat{max-width:100%}}';
      document.head.appendChild(st);
      var f=document.querySelector('footer.kaki');
      f.style.position='relative'; f.style.zIndex='1'; f.style.display='flex'; f.style.flexDirection='column';
      f.style.alignItems='center'; f.style.gap='8px'; f.style.textAlign='center';
      var p=f.querySelector('.pembuat');
      if(p){
        p.style.display='flex'; p.style.alignItems='center'; p.style.gap='14px'; p.style.marginTop='10px';
        p.style.padding='12px 18px'; p.style.textAlign='left'; p.style.maxWidth='520px';
        var img=p.querySelector('img'); if(img){img.style.width='44px';img.style.height='44px';img.style.flex='0 0 44px';img.style.objectFit='contain';}
        var b=p.querySelector('.ket b'); if(b){b.style.display='block';b.style.fontSize='15px';b.style.marginBottom='2px';}
      }
    }catch(e){}
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',function(){fix();setTimeout(fix,600);});
  else {fix(); setTimeout(fix,600);}
})();
