/* Motion */
(() => {
 const ld=$('.ld');
 if(ld&&root.classList.contains('first')){
  const skip=()=>{ld.classList.add('skip');setTimeout(end,140)},end=()=>{root.classList.remove('first');off.forEach(t=>removeEventListener(t,skip))},off=['wheel','touchstart','pointerdown','keydown'];
  off.forEach(t=>addEventListener(t,skip,{passive:true,once:true}));
  setTimeout(end,1300);
 }
 if(!matchMedia('(prefers-reduced-motion:no-preference)').matches||!window.IntersectionObserver)return;
 $$('.row .bars').forEach(b=>$$('i',b).forEach((i,n)=>i.style.setProperty('--n',n)));
 $$('.pc .view').forEach(v=>{const e=EX[v.dataset.ex],r=document.createElement('i');r.className='rv';r.style.width=`calc(${(+v.dataset.lead+e.ed-1)/(24+ +v.dataset.lead)*100}% + 2px)`;$('.tks',v).after(r)});
 /* Only what is still below the screen waits. Anything already visible stays finished. */
 const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.35});
 $$('.row,.win,.paths').forEach(n=>{if(n.getBoundingClientRect().top<innerHeight)n.classList.add('in');else io.observe(n)});
 root.classList.add('mo');
})();
