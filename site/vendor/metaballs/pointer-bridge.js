(() => {
  if (window.parent === window) return;
  let queued;
  let frame=0;
  function send(event,wheel,click=false) {
    queued={type:'portfolio-pointer',x:event.clientX,y:event.clientY,wheel,click};
    if(frame)return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      parent.postMessage(queued,location.protocol==='file:'?'*':location.origin);
    });
  }
  window.addEventListener('pointermove',event=>{if(event.pointerType==='mouse')send(event,false);},{passive:true});
  window.addEventListener('pointerdown',event=>{
    if(event.pointerType==='mouse'&&event.button===0) {
      parent.postMessage({type:'portfolio-pointer',x:event.clientX,y:event.clientY,click:true},
        location.protocol==='file:'?'*':location.origin);
    }
  },{passive:true});
  window.addEventListener('wheel',event=>send(event,true),{passive:true});
})();

