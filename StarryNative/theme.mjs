import {animateDragon} from './dragon.mjs';
import {readFileSync} from 'node:fs';
import {setTimeout as pause} from 'node:timers/promises';

// Only style the local main app document. No messaging service or UI controller.
const mainURL='app://-/index.html';
const read=name=>readFileSync(new URL(name,import.meta.url));
const picture=name=>'data:image/png;base64,'+read(name).toString('base64');
const png=picture('../Codex-Starry.png');
const css=read('starry.css').toString();
const level=Math.max(8,Math.min(32,Number(process.argv[3])||22));
const motion=process.argv[4]!=='off';
const poses=motion?['rise.png','stretch.png','wink.png','queen.png','down.png','nod.png','lift.png','turn.png'].map(picture):[];
async function mount(art,css,level,motion,animate,poses,preview=false) {
  const root=document.getElementById('root');
  if(!root || !document.head || !document.body)return 'wait';
  const sheet=document.createElement('style');
  sheet.id='starry-style';
  const img=new Image();
  img.src=art;
  try{await img.decode();}catch{return 'decode failed';}
  const shade=String(1-level/100);
  const imgCSS='url("'+img.src+'")';
  sheet.textContent=css;
  root.style.setProperty('--starry-shade',shade);
  document.getElementById(sheet.id)?.remove();
  document.head.appendChild(sheet);
  const tint=getComputedStyle(root).getPropertyValue('--starry-tint').trim();
  root.style.setProperty('background-image','linear-gradient('+tint+','+tint+'),'+imgCSS,'important');

  document.getElementById('starry-lights')?.remove();
  if(!getComputedStyle(root).backgroundImage.includes('data:image/png'))return 'blocked';
  root.querySelector('#starry-dragon')?.dispatchEvent(new Event('starry-cleanup'));
  if(motion){
    animate(root,poses,preview,img);
    const layer=document.createElement('div');
    layer.id='starry-lights';
    layer.setAttribute('aria-hidden','true');
    for(let i=0;i<24;i++){
      const dot=document.createElement('i'), fly=i>=15;
      if(fly)dot.className='fly';
      const x=fly?(i%2?2:84)+(i*7%14):(i*37%96)+2;
      const y=fly?53+i*17%42:3+i*7%22;
      dot.style.cssText='left:'+x+'%;top:'+y+'%;animation-duration:'+(3+i%6)+'s;animation-delay:-'+i*0.72+'s';
      layer.appendChild(dot);
    }
    document.body.appendChild(layer);
  }
  // A valid image on #root can still be hidden by a separate surface.
  const painted=el=>{
    const rect=el.getBoundingClientRect();
    return rect.width>0 && rect.height>0 && getComputedStyle(el).visibility==='visible';
  };
  const verify=()=>{
    const backings=[...root.querySelectorAll('[data-app-shell-surface-backing]')].filter(painted);
    for(const el of backings){
      const s=getComputedStyle(el);
      if(s.backgroundImage!=='none'||!['transparent','rgba(0, 0, 0, 0)'].includes(s.backgroundColor))return 'opaque backing';
    }
    if(!sheet.isConnected || !root.isConnected || !root.style.backgroundImage.includes('data:image/png'))return 'lost style';
    if(motion && !root.querySelector('#starry-dragon'))return 'missing animation';
    return 'ready';
  };
  if(!preview){
    // During cold start, wait for the visible app shell instead of a hidden preloaded tab.
    for(let i=0;i<32&&!root.querySelector('[data-app-shell-surface-backing]')&&
        ![...root.querySelectorAll('[data-app-shell-main-surface],main')].some(painted);i++)
      await new Promise(r=>setTimeout(r,200));
    await new Promise(r=>setTimeout(r,300));
  }
  return verify();
}
if(process.argv[2]==='preview'){
  const {writeFileSync}=await import('node:fs');
  const page=read('preview.html.in').toString().replace('/*SCENE*/',()=>(
    '('+mount.toString()+')('+[png,css,86,true].map(x=>JSON.stringify(x)).join(',')+','+animateDragon.toString()+','+JSON.stringify(poses)+',true)'
  ));
  writeFileSync(new URL('./preview.html',import.meta.url),page);
  console.log('StarryNative/preview.html');
}else{
  const port=Number(process.argv[2]);
  if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid port');
  const expression='location.href==='+JSON.stringify(mainURL)+'?('+mount.toString()+')('+[png,css,level,motion].map(x=>JSON.stringify(x)).join(',')+','+animateDragon.toString()+','+JSON.stringify(poses)+'): "skip"';
  const host='127.0.0.1:'+port;
  const deadline=Date.now()+45000;
  let outcome='No main renderer';
  while(Date.now()<deadline){
    const response=await fetch('http://'+host+'/json/list',{redirect:'error',signal:AbortSignal.timeout(3000)});
    const targets=(await response.json()).filter(t=>t.type==='page'&&t.url===mainURL);
    if(!targets.length){await pause(500);continue;}
    const t=targets[0];
    if(!/^[a-z0-9-]+$/i.test(t.id))throw Error('Invalid target');
    const ws=new WebSocket('ws://'+host+'/devtools/page/'+t.id);
    try{
      outcome=await new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Error('Theme timeout')),30000);
        timer.unref();
        ws.onopen=()=>ws.send(JSON.stringify({id:1,method:'Runtime.evaluate',params:{expression,returnByValue:true,awaitPromise:true}}));
        ws.onmessage=e=>{
          const msg=JSON.parse(e.data);
          if(msg.id===1){clearTimeout(timer);resolve(msg.result?.result?.value??'Style error');}
        };
        ws.onerror=()=>reject(Error('Connection failed'));
        ws.onclose=()=>reject(Error('Window closed'));
      });
    }finally{ws.close();}
    if(outcome!=='wait')break;
    await pause(650);
  }
  if(outcome!=='ready')throw Error(outcome);
  console.log('ready');
}
