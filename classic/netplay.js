(function(){
  const cfg=window.CLASSIC_NET||{};
  const style=document.createElement('style');
  style.textContent=`
    #netToggle{position:fixed;left:12px;top:12px;z-index:60;background:#0b56b8;color:#fff;border:2px solid #ffd23f;border-radius:8px;padding:7px 14px;font:bold 13px "Microsoft YaHei",sans-serif;box-shadow:0 3px 0 #063a7a}
    #netBox{position:fixed;left:12px;top:52px;z-index:60;width:270px;background:#101b3ceb;border:2px solid #ffd23f;border-radius:10px;padding:12px;color:#fff;font:13px "Microsoft YaHei",sans-serif;display:none}
    #netBox.on{display:block}
    #netBox h4{margin:0 0 8px;color:#ffd23f;font-size:14px}
    #netBox p{margin:5px 0;color:#b9c8ea;font-size:11px;line-height:1.5}
    #netBox input{width:100%;box-sizing:border-box;margin:6px 0;padding:8px;border-radius:6px;border:2px solid #5b7ec2;background:#0a1228;color:#fff;font:bold 14px monospace;text-transform:uppercase}
    #netBox button{background:linear-gradient(180deg,#ffd23f,#f2a900);color:#5b3a00;border:2px solid #c47b00;border-radius:7px;padding:8px 10px;font:bold 12px "Microsoft YaHei",sans-serif;margin:4px 4px 0 0;box-shadow:0 3px 0 #8a5a00}
    #netBox .ghost{background:#1c2c55;color:#dce8ff;border-color:#5b7ec2;box-shadow:0 3px 0 #0a1228}
    #netStatus{color:#8ff0bd!important;word-break:break-all}
    #guestView{position:fixed;inset:0;z-index:70;background:#000;display:none;align-items:center;justify-content:center;flex-direction:column}
    #guestView.on{display:flex}
    #guestVideo{width:100vw;height:100dvh;object-fit:contain;background:#000}
    #guestClose{position:fixed;right:12px;top:12px;z-index:72;background:#000a;color:#fff;border:2px solid #ffd23f;border-radius:8px;padding:7px 12px;font:bold 12px "Microsoft YaHei",sans-serif}
    #netControls{position:fixed;left:0;right:0;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:72;display:none;justify-content:space-between;align-items:flex-end;padding:0 18px;pointer-events:none}
    #netControls.on{display:flex}
    #netStick{position:relative;width:150px;height:150px;border-radius:50%;background:radial-gradient(circle at 40% 30%,#ffffff30,#00000099);border:3px solid #ffffff99;box-shadow:inset 0 0 22px #0008;pointer-events:auto;touch-action:none}
    #netKnob{position:absolute;left:50%;top:50%;width:68px;height:68px;border-radius:50%;background:linear-gradient(180deg,#ffd23f,#f2a900);border:3px solid #c47b00;transform:translate(-50%,-50%);box-shadow:0 5px 0 #8a5a00;pointer-events:none}
    #netActs{display:flex;gap:12px;align-items:flex-end;pointer-events:auto}
    #netActs button{width:80px;height:80px;border-radius:50%;background:#eaf2ffdd;color:#123f7a;border:3px solid #7fa9dd;font:bold 16px "Microsoft YaHei",sans-serif;box-shadow:0 5px 0 #4d7cb5;touch-action:none;padding:0}
    #netActs .primary{width:96px;height:96px;background:linear-gradient(180deg,#ffd23f,#f2a900);border-color:#c47b00;color:#5b3a00;font-size:22px}
  `;
  document.head.appendChild(style);
  const toggle=document.createElement('button');toggle.id='netToggle';toggle.textContent='联机';document.body.appendChild(toggle);
  const box=document.createElement('div');box.id='netBox';
  box.innerHTML=`<h4>经典馆联机</h4><p>主机运行原版并共享本标签页画面；客机看直播，控制 P2。</p><input id="netCode" maxlength="6" placeholder="房间号"><button id="netHost">创建房间</button><button id="netJoin" class="ghost">加入房间</button><p id="netStatus">未连接</p>`;
  document.body.appendChild(box);
  const status=box.querySelector('#netStatus');const codeInput=box.querySelector('#netCode');
  codeInput.value=(Math.random().toString(36).slice(2,6)||'NET1').toUpperCase();
  let peer=null,conn=null,stream=null,isHost=false;

  function setStatus(s){status.textContent=s}
  function dispatchKey(code,down){if(!code)return;const e=new KeyboardEvent(down?'keydown':'keyup',{code,key:code,bubbles:true,cancelable:true});window.dispatchEvent(e);document.dispatchEvent(e)}
  function makePeer(id){return new Promise((resolve,reject)=>{
    const p=new Peer(id,{debug:1});p.on('open',()=>resolve(p));p.on('error',err=>{if(err.type==='unavailable-id')reject(new Error('房间号被占用'));else reject(err)});
  })}
  async function host(){
    const code=(codeInput.value||'').trim().toUpperCase()||'NET1';
    try{
      setStatus('请选择“共享当前标签页”…');
      stream=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:60},audio:true});
      peer=await makePeer('pf-classic-'+code);isHost=true;
      setStatus('房间 '+code+' 已创建，等待客机…');
      peer.on('connection',c=>{
        conn=c;c.on('data',m=>{if(m&&m.type==='key')dispatchKey(m.code,m.down)});
        c.on('open',()=>{setStatus('客机已连接，正在共享画面');try{peer.call(c.peer,stream)}catch(e){}});
        c.on('close',()=>setStatus('客机已断开'));
      });
    }catch(e){setStatus('创建失败：'+(e.message||e.name||'未知错误'))}
  }
  async function join(){
    const code=(codeInput.value||'').trim().toUpperCase()||'NET1';
    try{
      peer=await makePeer();isHost=false;
      setStatus('正在连接 '+code+'…');
      conn=peer.connect('pf-classic-'+code,{reliable:true});
      conn.on('open',()=>setStatus('已连接，等待主机画面…'));
      conn.on('error',()=>setStatus('连接失败'));
      peer.on('call',call=>{
        call.answer();
        call.on('stream',s=>{const v=document.getElementById('guestVideo');if(v){v.srcObject=s;v.play().catch(()=>{});document.getElementById('guestView').classList.add('on');document.getElementById('netControls').classList.add('on')}setStatus('已进入远程同屏')});
      });
      peer.on('error',err=>setStatus('联机错误：'+(err.type==='peer-unavailable'?'房间不存在':err.type)));
    }catch(e){setStatus('加入失败：'+(e.message||e.name||'未知错误'))}
  }
  toggle.onclick=()=>box.classList.toggle('on');
  box.querySelector('#netHost').onclick=host;
  box.querySelector('#netJoin').onclick=join;

  const gv=document.createElement('div');gv.id='guestView';
  gv.innerHTML='<video id="guestVideo" autoplay playsinline muted controls></video><button id="guestClose">退出联机</button>';
  document.body.appendChild(gv);
  const nc=document.createElement('div');nc.id='netControls';
  nc.innerHTML='<div id="netStick"><div id="netKnob"></div></div><div id="netActs"></div>';
  document.body.appendChild(nc);
  const acts=nc.querySelector('#netActs');
  function addBtn(label,code,primary){if(!code)return;const b=document.createElement('button');b.textContent=label;if(primary)b.className='primary';b.dataset.code=code;acts.appendChild(b)}
  addBtn(cfg.shieldLabel||'盾',cfg.shield);addBtn(cfg.altLabel||'B',cfg.alt);addBtn(cfg.actionLabel||'A',cfg.action,'primary');
  const held=new Set();
  function sendKey(code,down){if(!code)return;if(down){if(held.has(code))return;held.add(code)}else{if(!held.has(code))return;held.delete(code)}if(conn&&conn.open)conn.send({type:'key',code,down})}
  function releaseAll(){Array.from(held).forEach(c=>sendKey(c,false));const k=nc.querySelector('#netKnob');if(k)k.style.transform='translate(-50%,-50%)'}
  let ptr=null;
  function move(e){
    const st=nc.querySelector('#netStick'),k=nc.querySelector('#netKnob'),r=st.getBoundingClientRect();
    let dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);const max=r.width*.32,d=Math.hypot(dx,dy);
    if(d>max){dx=dx/d*max;dy=dy/d*max}
    k.style.transform=`translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    const want=new Set();
    if(dx<-16)want.add(cfg.left);if(dx>16)want.add(cfg.right);if(dy<-16)want.add(cfg.up);if(dy>16)want.add(cfg.down);
    [cfg.left,cfg.right,cfg.up,cfg.down].forEach(c=>{if(c)sendKey(c,want.has(c))});
  }
  const st=nc.querySelector('#netStick');
  st.addEventListener('pointerdown',e=>{e.preventDefault();ptr=e.pointerId;try{st.setPointerCapture(e.pointerId)}catch(err){}move(e)});
  st.addEventListener('pointermove',e=>{if(ptr===e.pointerId)move(e)});
  ['pointerup','pointercancel','pointerleave'].forEach(ev=>st.addEventListener(ev,e=>{if(ptr===e.pointerId){ptr=null;releaseAll()}}));
  acts.querySelectorAll('button').forEach(b=>{const code=b.dataset.code;b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(err){}sendKey(code,true)});['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,e=>{e.preventDefault();sendKey(code,false)}))});
  document.getElementById('guestClose').onclick=()=>{releaseAll();gv.classList.remove('on');nc.classList.remove('on');try{conn&&conn.close()}catch(e){}try{peer&&peer.destroy()}catch(e){}setStatus('已退出联机')};
})();
