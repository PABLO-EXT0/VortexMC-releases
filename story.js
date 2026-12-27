import {wireDownloads} from '/swarm/js/downloads.js';
wireDownloads(document.querySelector('article'));
document.querySelectorAll('.cmd button').forEach(button=>button.onclick=async()=>{
 const code=button.parentElement.querySelector('code');
 try{await navigator.clipboard.writeText(code.textContent);button.textContent='Copied'}
 catch{getSelection().selectAllChildren(code);button.textContent='Selected'}
 setTimeout(()=>button.textContent='Copy',2000)
});
const steps=[...document.querySelectorAll('[data-step="picture"]')];
const stage=steps[0].querySelector('.frame'), zoom=document.querySelector('#zoom');
const pictures=steps.map(s=>s.querySelector('.frame img'));
if(pictures.every(Boolean)){
 const slides=pictures.map((img,i)=>({src:img.src,alt:img.alt,title:steps[i].querySelector('h2')?.textContent||''}));
 const extra=[...document.querySelectorAll('.frame source')].map(s=>s.srcset);
 for(const src of extra)if(src&&!slides.some(p=>p.src===new URL(src,location.href).href))slides.push({src,alt:'App screenshot',title:''});
 const big=document.createElement('button'),photo=new Image(),tabs=document.createElement('div'),caption=document.createElement('p');
 big.setAttribute('aria-label','View full screenshot');big.append(photo);tabs.className='shots';caption.className='caption';caption.setAttribute('aria-live','polite');
 let active=0,from;
 function select(i){
  active=(i+slides.length)%slides.length;
  const item=slides[active];photo.src=item.src;photo.alt=item.alt;caption.textContent=item.title;
  [...tabs.children].forEach((b,j)=>b.setAttribute('aria-pressed',j===active));
  if(zoom.open)zoom.querySelector('img').src=item.src;
 }
 slides.forEach((s,i)=>{const b=document.createElement('button');b.textContent=String(i+1).padStart(2,'0');b.onclick=()=>select(i);b.title=s.alt;tabs.append(b)});
 big.onclick=()=>{zoom.querySelector('img').src=photo.src;zoom.querySelector('img').alt=photo.alt;zoom.showModal()};
 zoom.onclick=()=>zoom.close();
 document.addEventListener('keydown',e=>{if(e.key==='ArrowRight')select(active+1);if(e.key==='ArrowLeft')select(active-1)});
 big.ontouchstart=e=>from=e.touches[0].clientX;
 big.ontouchend=e=>{let dx=from-e.changedTouches[0].clientX;if(Math.abs(dx)>45){if(e.cancelable)e.preventDefault();select(active+Math.sign(dx))}};
 select(Math.max(0,slides.findIndex(s=>s.src===pictures[0].currentSrc)));
 stage.replaceChildren(big,tabs,caption);steps.slice(1).forEach(s=>s.hidden=true);
}
