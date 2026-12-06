(() => {
  const mosaic=document.getElementById('mosaic');
  const paint=mosaic.getContext('2d');
  if (!paint) return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let pixels=[];
  let raf=0;
  let last=0;
  function resize() {
    const scale=Math.min(.86,1200/innerWidth);
    mosaic.width=Math.max(1,Math.round(innerWidth*scale));
    mosaic.height=Math.max(1,Math.round(innerHeight*scale));
    const count=Math.round(mosaic.width*mosaic.height/1000);
    pixels=Array.from({length:count},()=>({
      x:Math.random()*mosaic.width,y:Math.random()*mosaic.height,
      side:1.65+Math.random()*3.2,
      speed:9+Math.random()*26,
      phase:Math.random()*Math.PI*2,
      rate:.32+Math.random()*1.1,
      drift:(Math.random()-.5)*2.4,
      opacity:.14+Math.random()*.26,
    }));
    schedule();
  }
  function draw(now) {
    raf=0;
    const still=reduced.matches;
    if(still||now-last>=40){
      last=now;
      const t=still?0:now/1000;
      paint.clearRect(0,0,mosaic.width,mosaic.height);
      for(const block of pixels){
        const phase=t*block.rate+block.phase;
        const pulse=.5+.5*Math.sin(phase);
        const size=Math.max(1,Math.round(block.side*(.77+pulse*.29)));
        const x=Math.round(block.x+Math.sin(phase*.73)*block.drift*4);
        const span=mosaic.height+16;
        const y=Math.round((block.y+t*block.speed)%span-8);
        paint.fillStyle='#cdd1d8';
        paint.globalAlpha=block.opacity*(.29+.71*pulse);
        paint.fillRect(x,y,size,size);
      }
    }
    if(!still&&!document.hidden)schedule();
  }
  function schedule(){if(!raf)raf=requestAnimationFrame(draw);}
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',schedule);
  reduced.addEventListener('change',schedule);
  resize();
})();
