// Serialized into the main renderer. Coordinates refer to the 1672 × 941 original.
export function animateDragon(root,poses,preview,base){
  const actor=document.createElement('div');
  actor.id='starry-dragon';
  actor.setAttribute('aria-hidden','true');
  actor.innerHTML='<canvas width="1010" height="941"></canvas><canvas width="336" height="203"></canvas><span class="starry-wisp"><i></i><i></i></span><span class="starry-reply">✦</span>';
  root.prepend(actor);
  const [body,eyes]=actor.querySelectorAll('canvas');
  const ink=eyes.getContext('2d'), cel=body.getContext('2d');
  const media=matchMedia('(prefers-reduced-motion:reduce)');
  const controls=new AbortController();
  const listen=(el,event,fn)=>el.addEventListener(event,fn,{signal:controls.signal,passive:true,capture:true});
  let sequence=0,desired=null;
  const swing=document.createElement('canvas');
  swing.width=460;swing.height=410;swing.style.cssText='left:488px;top:437px;width:460px;height:410px';
  swing.hidden=true;
  actor.appendChild(swing);
  const leg=swing.getContext('2d');
  let lastSwing=-1;
  let tint,pose=0,lid=0,lastInput=performance.now(),lastCheck=-Infinity;
  let busy=false,release=0,blinkAt=lastInput+2800,frame=0,timer=0;
  let pending=0,ready=false,mode='';
  const sheets=poses.map(data=>{const img=new Image();img.src=data;return img;});
  Promise.all(sheets.map(i=>i.decode())).then(()=>ready=true).catch(()=>{});
  function balance(c){
    c.save();c.resetTransform();c.globalCompositeOperation='source-atop';
    c.fillStyle=tint;c.fillRect(0,0,c.canvas.width,c.canvas.height);c.restore();
  }
  function clearFoot(){
    // The ankle rotates in illustration coordinates. Clear in canvas pixels.
    leg.resetTransform();
    leg.clearRect(0,0,swing.width,swing.height);
  }
  function drawPose(index){
    if(index===pose)return;
    pose=index;
    cel.clearRect(0,0,1010,941);
    swing.hidden=index!==3;
    clearFoot();
    lastSwing=-1;
    if(!index)return;
    cel.save();
    const src=sheets[index-1];
    cel.drawImage(src,0,0,1672,941);
    if(index===3){
      // The low foot cel supplies the forest above the resting ankle.
      cel.save();
      const sky=document.createElement('canvas');
      sky.width=1010;sky.height=941;
      const g=sky.getContext('2d');
      g.drawImage(sheets[4],0,0,1672,941);
      g.save();
      g.clip(new Path2D('M574 477 L620 516 L721 624 L620 599 L577 567Z'));
      g.drawImage(sheets[4],723,470,145,161,574,470,145,161);
      g.restore();
      g.globalCompositeOperation='destination-in';
      g.filter='blur(5px)';
      g.fill(new Path2D('M565 443 L699 414 L957 478 L948 690 L834 679 L781 635 L680 606 L620 586 L573 553Z'));
      cel.drawImage(sky,0,0);
      cel.restore();
    }
    // Feather just the outer seam so the horizon, moon and cliff stay registered.
    cel.globalCompositeOperation='destination-in';
    const upperOnly=index===1||index===2||index===6||index===7;
    const edge=cel.createLinearGradient(upperOnly?569:951,0,upperOnly?620:1009,0);
    edge.addColorStop(0,'black');edge.addColorStop(1,'transparent');
    cel.fillStyle=edge;cel.fillRect(0,0,1010,941);
    const hem=cel.createLinearGradient(0,upperOnly?654:930,0,upperOnly?716:941);
    hem.addColorStop(0,'black');hem.addColorStop(1,'transparent');
    cel.fillStyle=hem;cel.fillRect(0,0,1010,941);
    cel.restore();balance(cel);
  }
  // Articulated shin and shoe: two rotations with a slight ankle lag.
  const calf=new Path2D('M517 485 Q543 441 581 474 C656 525 743 572 793 582 L808 589 L800 621 C713 593 622 591 576 550 Q550 519 535 520 Z');
  const shoe=new Path2D('M781 581 L809 579 L824 583 L866 581 Q882 577 904 552 Q917 538 913 557 Q905 602 882 618 Q850 623 835 636 L850 657 L845 661 L818 648 L807 651 L794 629 L773 615 Z');
  function swingFoot(dt,finish=0){
    if(dt-lastSwing<16&&lastSwing>=0&&finish!==1)return;
    lastSwing=dt;
    // First kick is long, second is a little smaller. Ease back to the resting knee.
    const phase=Math.max(0,dt-260)*Math.PI*2/1820;
    const amount=(1-finish)*smooth(dt/700)*(.91+.09*Math.cos(phase*.5));
    const folded=1-smooth(dt/540)*(1-finish);
    const bend=1-amount*(1-Math.cos(phase))*.5;
    clearFoot();
    leg.save();
    leg.translate(-488,-437);
    leg.translate(545,496);leg.rotate(.29*bend+.18*folded);leg.translate(-545,-496);
    function piece(path){
      leg.save();leg.clip(path);leg.drawImage(sheets[2],0,0,1672,941);leg.restore();
    }
    piece(calf);
    leg.translate(796,600);leg.rotate(.13+.12*folded-.065*amount*(1-Math.cos(phase-.54)));leg.translate(-796,-600);
    piece(shoe);
    leg.restore();
    balance(leg);
  }
  // Tapered eyelashes trace the two different eye angles. Only the covered
  // portion of each iris is painted as the upper eyelid travels down.
  function blink(t){
    if(t===lid)return;
    lid=t;
    ink.resetTransform();ink.clearRect(0,0,336,203);
    if(t<=0)return;
    ink.globalAlpha=smooth(t/.24);
    ink.setTransform(4,0,0,4,-332*4,-194*4);
    function fill(path,color){ink.fillStyle=color;ink.fill(new Path2D(path));}
    const blend=(a,b)=>a+(b-a)*t;
    const g=ink.createLinearGradient(352,219,358,242);
    g.addColorStop(0,'#ceb0c9');g.addColorStop(0.65,'#e3bace');g.addColorStop(1,'#e1b0c4');
    const h=ink.createLinearGradient(392,208,408,215);
    h.addColorStop(0,'#e3bfd0');h.addColorStop(1,'#eebac8');
    const left='M334.4 238.6 Q340 237 342 232 Q351 219 365 219 L371 221 L372 227 Q';
    const lower=blend(216,246), end=blend(237,239),tip=blend(224,230);
    fill(left+'354 '+(lower+1.5)+' 342 '+(end+1)+' Z',g);
    fill('M337 237.5 Q342 238 345 '+blend(232,238)+' Q354 '+(lower-2)+' 371 '+tip+
      ' Q358 '+(lower+2.4)+' 344 '+(end+.6)+' Q341 239 337 237.5Z','#371d35');
    fill('M344 '+end+' l-3.8 -2.8 l5 1.6 Z','#371d35');
    const bend=blend(202,221.8),rt=blend(203,212);
    fill('M390 215 Q395 197 404 199 L405 195 L407 200 L413 198 L407 203 L407 '+rt+
      ' Q401 '+(bend+2)+' 392 220 Z',h);
    fill('M404 195 L407 200 L413 198 L408 203 L407 211 Q405 202 404 195Z','#957eaa');
    fill('M391.5 216.4 Q398 '+(bend-1)+' 405 '+(rt-1)+' L409 '+(rt-2.5)+
      ' L407 '+(rt-.1)+' L410 '+rt+' Q405 '+(rt+1.4)+' 404 '+(rt+1.3)+' Q398 '+(bend+2.5)+' 391.5 216.4Z','#341b33');
    if(t>.7){
      ink.globalAlpha=(t-.7)/.3;
      fill('M345 230 Q355 219 365 222 Q355 221 345 230Z M393 210 Q397 201 403 202 Q397 202 393 210Z','#b58098');
      ink.globalAlpha=1;
    }
    ink.globalAlpha=1;balance(ink);
  }
  function resize(){
    const w=root.clientWidth,h=root.clientHeight,style=getComputedStyle(root);
    const s=Math.max(w/1672,h/941),x=parseFloat(style.getPropertyValue('--starry-x'))/100;
    actor.style.transform='translate('+((w-1672*s)*x)+'px,'+((h-941*s)/2)+'px) scale('+s+')';
    const next=style.getPropertyValue('--starry-tint').trim();
    if(tint!==next){tint=next;const a=pose,b=lid;pose=-1;lid=-1;drawPose(a);blink(b);}
  }
  const ro=new ResizeObserver(resize);
  ro.observe(root);resize();
  function responding(){
    const main=[...root.querySelectorAll('[data-app-shell-main-surface="default"]')].find(
      el=>el.clientWidth>0 && el.clientHeight>0 && getComputedStyle(el).visibility==='visible'
    )||root;
    const sel='[data-codex-composer-root], [data-composer-body], [data-codex-composer], [data-composer-footer-responsive]';
    const list=main.querySelectorAll(':is('+sel+') :is(button[aria-label],button[data-testid="stop-button"])');
    for(const btn of list){
      if(!btn.getClientRects().length||btn.closest('[hidden],[aria-hidden="true"],[inert],aside,[role="dialog"]'))continue;
      if(btn.dataset.testid==='stop-button'||/^(stop|stop generation|stop generating|停止|停止生成|停止回答|停止响应|停止回應|中断|中斷)(\s*[(（]esc[)）])?$/i.test(btn.getAttribute('aria-label')?.trim()))return true;
    }
    return false;
  }
  const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
  let from=0,to=0,since=0;
  function closeEyes(target,now,ms){
    if(target!==to){from=lid;to=target;since=now;}
    blink(from+(target-from)*smooth((now-since)/ms));
  }
  function setMode(m){
    if(m===mode)return;
    mode=m;actor.dataset.mode=m;
  }
  // The nodes form a tree. When interrupted we finish the current beat,
  // then take the shortest route to the new destination, preserving momentum.
  const parent={1:6,2:7,3:8,4:6,6:0,7:1,8:6};
  const holds={wink:3970,queen:3260,stretch:2700};
  const targets={wink:3,queen:4,stretch:2};
  let target=0,arrived=0,footStart=0,brake=0,transition=null,settled=0;
  let request=null;
  function nextStep(current,destination){
    let n=destination;
    while(n && parent[n]!==current)n=parent[n];
    return n||parent[current];
  }
  // A short shutter overlap, with a delayed hem. The two drawings keep
  // their original geometry; no stretching of hair, limbs or scenery.
  const shutter=document.createElement('canvas');
  shutter.width=1010;shutter.height=941;shutter.hidden=true;
  const old=shutter.getContext('2d');
  actor.insertBefore(shutter,actor.querySelector('.starry-wisp'));
  const veil=document.createElement('canvas');
  // Registration marks: the midpoint between the two eyes on each cel.
  const anchors=[[377,226],[379,217],[364,223],[503,234],[384,204],null,[381,236],[379,217],[416,236]];
  const forward=document.createElement('canvas');
  forward.width=1010;forward.height=941;
  const upcoming=forward.getContext('2d');
  veil.width=640;veil.height=420;veil.hidden=true;
  const focus=veil.getContext('2d');
  actor.insertBefore(veil,shutter.nextSibling);
  for(const layer of [shutter,veil]){
    layer.style.width='1010px';layer.style.height='941px';
    layer.style.pointerEvents='none';
  }
  veil.style.width='640px';veil.style.height='420px';
  veil.style.maskImage='radial-gradient(ellipse 218px 203px at 320px 210px,black 53%,transparent 96%)';
  function snapshot(c){
    c.drawImage(base,0,0,1672,941);
    balance(c);
    c.drawImage(body,0,0);
    if(!eyes.hidden)c.drawImage(eyes,332,194,84,50.75);
    if(pose===3 && !swing.hidden)c.drawImage(swing,488,437);
  }
  function change(next,now){
    const prior=pose;
    const full=prior===3||next===3||prior===4||next===4||prior===8||next===8;
    const lifting=prior===1||next===1;
    const duration=full?395:lifting?295:prior===7||next===7?310:420;
    snapshot(old);
    drawPose(next);
    eyes.hidden=next!==0;
    if(next===3){
      footStart=now+duration*.26;brake=0;
      swingFoot(0);
    }
    snapshot(upcoming);
    transition={start:now,duration,prior,full,returning:next===parent[prior]};
    shutter.hidden=veil.hidden=false;
    shutter.style.opacity='1';veil.style.opacity='0';
    shutter.style.maskImage='none';
    actor.dataset.pose=String(next);
  }
  function expose(now){
    const {start,duration,prior,full,returning}=transition;
    const t=(now-start)/duration;
    if(t>=1){
      shutter.hidden=veil.hidden=true;
      transition=null;
      settled=now;
      return;
    }
    // The head leads on entry; the ankle settles first on the way back.
    const head=full ? .14 : .12,foot=full ? .40 : .32;
    const fade=delay=>1-smooth((t-delay)/.49);
    const upper=fade(returning?foot:head),lower=fade(returning?head:foot);
    shutter.style.maskImage='linear-gradient(to bottom,rgba(0,0,0,'+upper+') 15%,rgba(0,0,0,'+lower+') 82%)';
    // The camera stays locked. Register the two head drawings at the
    // same moving eye line before compositing them, without deforming either.
    const [ax,ay]=anchors[prior],[bx,by]=anchors[pose];
    const x=smooth(t),arc=Math.sin(Math.PI*x);
    const shiftX=(bx-ax)*x,shiftY=(by-ay)*x+arc*(full?3:-2);
    const cx=(ax+shiftX)-320,cy=(ay+shiftY)-210;
    veil.style.transform='translate('+cx+'px,'+cy+'px)';
    veil.style.opacity='1';
    focus.globalAlpha=1;
    focus.drawImage(shutter,shiftX-cx,shiftY-cy);
    focus.globalAlpha=smooth((t-.28)/.44);
    focus.drawImage(forward,shiftX+ax-bx-cx,shiftY+ay-by-cy);
    focus.globalAlpha=1;
  }
  function activity(){
    lastInput=performance.now();desired=null;
    if(request){request=null;arrived=0;blinkAt=lastInput+2550;}
  }
  function update(now){
    if(now-lastCheck>=200){
      lastCheck=now;
      const stop=responding();
      if(stop)release=now+360;
      const working=stop||now<release;
      if(working!==busy){
        busy=working;activity();
        if(!busy){pending=now+2500;blinkAt=now+3200;}
      }
    }
    if(!busy && !request && ready && (desired||now-lastInput>(preview?4200:60000))){
      request=desired||['wink','queen','stretch'][sequence++%3];
      desired=null;arrived=0;
    }
    if(request && arrived && now-arrived>holds[request]){
      request=null;lastInput=now;arrived=0;blinkAt=now+3400;
    }
    target=busy&&ready?6:targets[request]||0;
    // Let the eyelids finish closing before the hand and shoulders move.
    const closing=busy||target!==0||pose!==0||!!transition;
    if(closing)closeEyes(1,now,320);
    else if(now>=blinkAt){
      const dt=now-blinkAt;
      closeEyes(dt<135?1:0,now,dt<135?100:160);
      if(dt>335)blinkAt=now+3600+Math.random()*4300;
    }else closeEyes(0,now,330);
    if(pose===3){
      const dt=Math.max(0,now-footStart);
      if(target!==3 && !brake && !transition)brake=now;
      if(target===3)brake=0;
      swingFoot(dt,brake?smooth((now-brake)/445):0);
    }
    if(transition)expose(now);
    if(!transition && pose!==target && (pose!==0||lid>.995) &&
       (pose!==3||(brake&&now-brake>=445)) && (pose!==1||now-settled>=125)){
      change(nextStep(pose,target),now);
    }
    if(request && !transition && pose===target && !arrived)arrived=now;
    const nextMode=busy?'thinking':request&&arrived?request:
      !pose && !transition && now<pending?'reply':request||pose||transition?'moving':'idle';
    setMode(nextMode);
    return !!transition||pose===3||pose!==target||lid!==to||(!closing&&now>=blinkAt);
  }
  let lastPaint=-Infinity;
  function tick(){
    if(!actor.isConnected){dispose();return;}
    if(document.hidden||media.matches)return;
    const now=performance.now();
    if(now-lastPaint<15){frame=requestAnimationFrame(tick);return;}
    lastPaint=now;
    const fast=update(now);
    if(fast)frame=requestAnimationFrame(tick);
    else timer=setTimeout(tick,105);
  }
  function resume(){
    cancelAnimationFrame(frame);clearTimeout(timer);activity();lastCheck=-Infinity;
    if(!document.hidden&&!media.matches)tick();
  }
  function dispose(){
    cancelAnimationFrame(frame);clearTimeout(timer);ro.disconnect();controls.abort();actor.remove();
  }
  for(const name of ['pointerdown','keydown','wheel','input'])listen(document,name,activity);
  listen(document,'visibilitychange',resume);listen(media,'change',resume);
  actor.addEventListener('starry-cleanup',dispose,{once:true});
  if(preview)listen(document,'starry-pose',e=>{
    if(['wink','queen','stretch'].includes(e.detail)){request=null;arrived=0;desired=e.detail;}
  });
  tick();
}
