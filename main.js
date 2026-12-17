const $=s=>document.querySelector(s),all=s=>document.querySelectorAll(s);
function calc(){const r=$('[name=pid]:checked');$('#total').textContent=r?'· '+r.dataset.name+' · ₹'+(r.dataset.price*$('#qty').value).toLocaleString('en-IN'):''}
document.addEventListener('input',calc);calc();
all('[data-d]').forEach(b=>b.onclick=()=>{const q=$('#qty');q.value=Math.min(10,Math.max(1,+q.value+ +b.dataset.d));calc()});
all('[name=pid]').forEach(r=>r.onchange=()=>{calc();$('#form').scrollIntoView({behavior:'smooth',block:'center'})});
const tick=()=>{let s=Math.max(0,(new Date('2026-12-20T19:00:00+05:30')-Date.now())/1e3|0);$('#cd').innerHTML=[[86400,'Days'],[3600,'Hours'],[60,'Mins'],[1,'Secs']].map(([n,l])=>{const v=s/n|0;s%=n;return`<b>${v}<small>${l}</small></b>`}).join('')};tick();setInterval(tick,1000);
const io=new IntersectionObserver(a=>a.forEach(x=>{if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}}),{threshold:.1});all('.rv').forEach(x=>{x.classList.add('wait');io.observe(x)});
all('.duo img').forEach(i=>i.onclick=()=>{const d=document.createElement('div');d.className='zoom';d.innerHTML=`<img src="${i.src}" alt="">`;d.onclick=()=>d.remove();document.body.append(d)});
