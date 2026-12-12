(function(){
  const cfg=window.CLASSIC_KEYS;
  if(!cfg)return;
  const modeKey='pf-classic-ctrl';
  let mode=localStorage.getItem(modeKey)||'auto';
  let pointer=null;
  const style=document.createElement('style');
  style.textContent=`
    .classic-controls{position:fixed;left:0;right:0;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:20;display:none;justify-content:space-between;align-items:flex-end;padding:0 18px;pointer-events:none}
    .classic-controls.on{display:flex}
    .cstick{position:relative;width:150px;height:150px;border-radius:50%;background:radial-gradient(circle at 40% 30%,#ffffff30,#00000088);border:3px solid #ffffff99;box-shadow:inset 0 0 22px #0008;pointer-events:auto;touch-action:none}
    .cknob{position:absolute;left:50%;top:50%;width:68px;height:68px;border-radius:50%;background:linear-gradient(180deg,#ffd23f,#f2a900);border:3px solid #c47b00;transform:translate(-50%,-50%);box-shadow:0 5px 0 #8a5a00;pointer-events:none}
    .cacts{display:flex;gap:12px;align-items:flex-end;pointer-events:auto}
    .cacts button{width:80px;height:80px;border-radius:50%;background:#eaf2ffdd;color:#123f7a;border:3px solid #7fa9dd;font:bold 16px "Microsoft YaHei",sans-serif;box-shadow:0 5px 0 #4d7cb5;touch-action:none;padding:0}
    .cacts button:active{background:#ffd23f;color:#5b3a00;transform:translateY(3px);box-shadow:0 2px 0 #c47b00}
    .cacts .primary{width:96px;height:96px;background:linear-gradient(180deg,#ffd23f,#f2a900);border-color:#c47b00;color:#5b3a00;font-size:22px}
    #ctrlToggle{position:fixed;right:12px;top:12px;z-index:40;background:#0009;color:#fff;border:2px solid #ffd23f;border-radius:8px;padding:7px 12px;font:bold 12px "Microsoft YaHei",sans-serif}
    #classicRotate{position:fixed;inset:0;z-index:80;background:#071022;color:#fff;display:none;align-items:center;justify-content:center;flex-direction:column;gap:12px;text-align:center;font:16px "Microsoft YaHei",sans-serif}
    #classicRotate.on{display:flex}
    #classicRotate .ph{width:64px;height:112px;border:4px solid #ffd23f;border-radius:14px;animation:crot 1.8s ease-in-out infinite}
    #classicRotate button{background:linear-gradient(180deg,#ffd23f,#f2a900);color:#5b3a00;border:2px solid #c47b00;border-radius:8px;padding:10px 18px;font:bold 15px "Microsoft YaHei",sans-serif}
    @keyframes crot{50%{transform:rotate(90deg)}}
    @media (orientation:portrait) and (pointer:coarse){body.classic-mobile:not(.rotate-dismissed) #classicRotate{display:flex!important}}
    body.classic-mobile.rotate-dismissed #classicRotate{display:none!important}
  `;
  document.head.appendChild(style);
  const wrap=document.createElement('div');
  wrap.className='classic-controls';
  wrap.innerHTML='<div class="cstick"><div class="cknob"></div></div><div class="cacts"></div>';
  document.body.appendChild(wrap);
  const acts=wrap.querySelector('.cacts');
  function addBtn(label,code,cls){if(!code)return;const b=document.createElement('button');b.textContent=label;if(cls)b.className=cls;b.dataset.code=code;acts.appendChild(b);}
  addBtn(cfg.shieldLabel||'盾',cfg.shield);
  addBtn(cfg.altLabel||'B',cfg.alt);
  addBtn(cfg.actionLabel||'A',cfg.action,'primary');
  const toggle=document.createElement('button');
  toggle.id='ctrlToggle';document.body.appendChild(toggle);
  const rotate=document.createElement('div');rotate.id='classicRotate';
  rotate.innerHTML='<div class="ph"></div><div>请把手机横过来</div><div style="font-size:12px;color:#9fb0d8">横屏后使用左下摇杆</div><button>一键横屏 / 全屏</button>';
  document.body.appendChild(rotate);
  let rotateDismissed=false;
  async function lockScreen(auto){
    if(!auto){rotateDismissed=true;rotate.classList.remove('on');document.body.classList.add('rotate-dismissed')}
    try{
      if(!document.fullscreenElement){
        const req=document.documentElement.requestFullscreen;
        if(!req)throw new Error('fullscreen unsupported');
        await req.call(document.documentElement);
      }
      if(!window.screen.orientation?.lock)throw new Error('orientation lock unsupported');
      await window.screen.orientation.lock('landscape');
      await new Promise(r=>setTimeout(r,350));
      if(matchMedia('(orientation:portrait)').matches)throw new Error('still portrait');
      rotate.classList.remove('on');return true;
    }catch(e){
      if(auto&&!rotateDismissed&&isMobile()&&matchMedia('(orientation:portrait)').matches)rotate.classList.add('on');
      return false;
    }
  }
  rotate.querySelector('button').onclick=()=>lockScreen(false);
  rotate.addEventListener('pointerdown',()=>lockScreen(false));
  document.addEventListener('pointerdown',()=>{if(isMobile())lockScreen(false)},{once:true});
  function isMobile(){return mode==='mobile'||(mode==='auto'&&matchMedia('(pointer:coarse)').matches)}
  function apply(){
    const on=isMobile();wrap.classList.toggle('on',on);toggle.textContent=on?'手机模式':'电脑模式';
    document.body.classList.toggle('classic-mobile',on);
    if(on){
      lockScreen(true);
      setTimeout(()=>{if(!rotateDismissed&&!document.fullscreenElement&&matchMedia('(orientation:portrait)').matches)rotate.classList.add('on')},900);
    }
    else{rotate.classList.remove('on');try{window.screen.orientation?.unlock?.()}catch(e){}}
  }
  window.addEventListener('orientationchange',()=>{const show=isMobile()&&!rotateDismissed&&matchMedia('(orientation:portrait)').matches;rotate.classList.toggle('on',show)});
  function send(code,down){const e=new KeyboardEvent(down?'keydown':'keyup',{code,key:code,bubbles:true,cancelable:true});window.dispatchEvent(e);document.dispatchEvent(e)}
  const held=new Set();
  function set(code,down){if(down){if(!held.has(code)){held.add(code);send(code,true)}}else if(held.has(code)){held.delete(code);send(code,false)}}
  function releaseAll(){Array.from(held).forEach(c=>set(c,false));const k=wrap.querySelector('.cknob');if(k)k.style.transform='translate(-50%,-50%)'}
  function move(e){
    const st=wrap.querySelector('.cstick'),k=wrap.querySelector('.cknob'),r=st.getBoundingClientRect();
    let dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);const max=r.width*.32,d=Math.hypot(dx,dy);
    if(d>max){dx=dx/d*max;dy=dy/d*max}
    k.style.transform=`translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    const want=new Set();
    if(dx<-16)want.add(cfg.left);if(dx>16)want.add(cfg.right);if(dy<-16)want.add(cfg.up);if(dy>16)want.add(cfg.down);
    [cfg.left,cfg.right,cfg.up,cfg.down].forEach(c=>{if(c)set(c,want.has(c))});
  }
  const st=wrap.querySelector('.cstick');
  st.addEventListener('pointerdown',e=>{e.preventDefault();pointer=e.pointerId;try{st.setPointerCapture(e.pointerId)}catch(err){}move(e)});
  st.addEventListener('pointermove',e=>{if(pointer===e.pointerId)move(e)});
  ['pointerup','pointercancel','pointerleave'].forEach(ev=>st.addEventListener(ev,e=>{if(pointer===e.pointerId){pointer=null;releaseAll()}}));
  acts.querySelectorAll('button').forEach(b=>{
    const code=b.dataset.code;b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(err){}send(code,true)});
    ['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,e=>{e.preventDefault();send(code,false)}));
  });
  toggle.addEventListener('click',()=>{mode=isMobile()?'pc':'mobile';localStorage.setItem(modeKey,mode);apply()});
  apply();
})();
