(() => {
  const canvas = document.getElementById('atmosphere');
  const context = canvas.getContext('2d');
  if (!context) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let points = [];
  let raf = 0;
  let ratio = 1;

  function resize() {
    ratio = Math.min(.85,1100/innerWidth);
    canvas.width = Math.max(1,Math.round(innerWidth*ratio));
    canvas.height = Math.max(1,Math.round(innerHeight*ratio));
    draw(performance.now());
  }

  function draw(now) {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    context.setTransform(1,0,0,1,0,0);
    context.clearRect(0,0,canvas.width,canvas.height);
    context.globalCompositeOperation = 'source-over';
    if(reduced.matches){points=[];return;}
    points=points.filter(point=>now-point.time<(point.click?760:655));
    if(!points.length)return;
    context.setTransform(ratio,0,0,ratio,0,0);
    context.globalCompositeOperation='lighter';
    context.lineCap='round';

    for(let i=0;i<points.length;i++){
      const point=points[i];
      const age=(now-point.time)/(point.click?760:655);
      const alpha=(1-age)**2;
      const x=point.x+Math.sin(point.time*.018)*age*18;
      const y=point.y-age*(11+point.speed*.32);
      const radius=(point.click?21:8)+age*(point.click?20:22)+point.speed*.22;
      const fog=context.createRadialGradient(x,y,0,x,y,radius);
      fog.addColorStop(0,'rgba(225,232,244,'+alpha*(point.click?.48:.23)+')');
      fog.addColorStop(.38,'rgba(190,201,220,'+alpha*(point.click?.24:.12)+')');
      fog.addColorStop(1,'rgba(190,201,220,0)');
      context.fillStyle=fog;
      context.fillRect(x-radius,y-radius,radius*2,radius*2);

      if(point.click){
        context.beginPath();
        context.arc(x,y,2.8+age*radius*.64,0,Math.PI*2);
        context.lineWidth=2+1.5*alpha;
        context.strokeStyle='rgba(235,242,255,'+alpha*.58+')';
        context.stroke();
      }
      const prev=points[i-1];
      if(!prev||point.time-prev.time>85||Math.hypot(point.x-prev.x,point.y-prev.y)>115)continue;
      context.beginPath();
      context.moveTo(prev.x+Math.sin(prev.time*.018)*age*18,prev.y-age*(11+prev.speed*.32));
      context.quadraticCurveTo((prev.x+x)/2,(prev.y+y)/2-3*age,x,y);
      context.lineWidth=1.15+3.8*alpha+point.speed*.044;
      context.strokeStyle='rgba(240,244,250,'+alpha*.29+')';
      context.shadowColor='rgba(228,236,251,.78)';
      context.shadowBlur=8+age*7;
      context.stroke();
      context.shadowBlur=0;
    }
    raf=requestAnimationFrame(draw);
  }

  function track(x,y,impulse=false,click=false) {
    if(reduced.matches||!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>innerWidth||y<0||y>innerHeight)return;
    const now=performance.now();
    const previous=points.at(-1);
    const distance=previous?Math.hypot(x-previous.x,y-previous.y):0;
    if(!impulse&&!click&&previous&&distance<2&&now-previous.time<20)return;
    points.push({x,y,time:now,speed:impulse?24:Math.min(distance,35),click});
    if(points.length>65)points.shift();
    if(!raf)raf=requestAnimationFrame(draw);
  }
  document.addEventListener('pointermove',event=>{
    if(event.pointerType==='mouse')track(event.clientX,event.clientY);
  },{passive:true});
  document.addEventListener('pointerdown',event=>{
    if(event.pointerType==='mouse'&&event.button===0)track(event.clientX,event.clientY,false,true);
  },{passive:true});
  document.addEventListener('wheel',event=>track(event.clientX,event.clientY,true),{passive:true});
  window.addEventListener('message',event=>{
    const frame=document.querySelector('.source-scene');
    if(event.source!==frame?.contentWindow||!event.data||event.data.type!=='portfolio-pointer')return;
    const trusted=event.origin===location.origin||(location.protocol==='file:'&&event.origin==='null');
    if(trusted)track(event.data.x,event.data.y,event.data.wheel,event.data.click);
  });
  window.addEventListener('resize',resize);
  reduced.addEventListener('change',()=>draw(performance.now()));
  resize();
})();

