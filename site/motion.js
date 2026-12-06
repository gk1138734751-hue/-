(() => {
  const canvas = document.getElementById('prism');
  const gl = canvas.getContext('webgl', {alpha:false, antialias:false, powerPreference:'low-power'});
  if (!gl) { canvas.hidden = true; return; }

  const vertex = `
    attribute vec2 aPosition;
    void main() { gl_Position = vec4(aPosition,0.0,1.0); }
  `;
  const fragment = `
    precision highp float;
    uniform vec2 uSize;
    uniform vec2 uTurn;
    uniform float uTime;
    uniform float uScroll;
    vec3 a, b, c, d, e;
    mat2 turn(float x) { float s=sin(x), c=cos(x); return mat2(c,-s,s,c); }
    float merge(float x,float y,float k) {
      float h=clamp(0.5+0.5*(y-x)/k,0.0,1.0);
      return mix(y,x,h)-k*h*(1.0-h);
    }
    float field(vec3 p) {
      p.xz=turn(uTurn.x)*p.xz;
      p.yz=turn(uTurn.y)*p.yz;
      float f=length(p-a)-.72;
      f=merge(f,length(p-b)-.57,.51);
      f=merge(f,length(p-c)-.51,.46);
      f=merge(f,length(p-d)-.43,.38);
      return merge(f,length(p-e)-.39,.31);
    }
    vec3 normalAt(vec3 p) {
      vec2 s=vec2(.002,0);
      return normalize(vec3(field(p+s.xyy)-field(p-s.xyy),field(p+s.yxy)-field(p-s.yxy),field(p+s.yyx)-field(p-s.yyx)));
    }
    vec3 prism(float phase) {
      return .54+.46*cos(phase+vec3(0.0,2.094,4.189));
    }
    void main() {
      vec2 uv=(2.0*gl_FragCoord.xy-uSize)/uSize.y;
      float ratio=uSize.x/uSize.y;
      vec2 p=uv;
      p.x-=ratio>.95?.40:0.0;
      p.y+=ratio>.95?.03:.27;
      float t=uTime*.52;
      a=vec3(.07,.24*sin(t),.26*cos(t));
      b=vec3(.93*cos(t*.83),.63*sin(t*.83),.5*sin(t*.55));
      c=vec3(-.95*cos(t*.69),.54*sin(t*.69+2.6),-.38);
      d=vec3(-.48*sin(t*.78),-.82*cos(t*.63),.38);
      e=vec3(.59*cos(t*.52+1.7),.83*cos(t*.52+1.7),-.43*sin(t));
      vec3 ro=vec3(0.0,0.0,3.62-clamp(uScroll*.00062,-.62,.62));
      vec3 rd=normalize(vec3(p,-2.15));
      float travel=1.15;
      bool hit=false;
      for (int i=0;i<49;i++) {
        float distance=field(ro+rd*travel);
        if(distance<.003){hit=true;break;}
        travel+=max(.002,distance*.85);
        if(travel>6.9)break;
      }
      vec3 outColor=vec3(.005)+vec3(.024)*exp(-1.15*dot(p,p));
      if (hit) {
        vec3 pos=ro+rd*travel;
        vec3 N=normalAt(pos);
        vec3 ripple=sin(pos.yzx*41.0+sin(pos.zxy*27.0)*1.8);
        N=normalize(N+ripple*.032);
        vec3 view=-rd;
        vec3 reflection=reflect(rd,N);
        float edge=pow(1.0-max(0.0,dot(N,view)),2.45);
        float strip=pow(max(0.0,dot(reflection,normalize(vec3(-.7,.8,.62)))),7.0);
        float soft=pow(max(0.0,dot(reflection,normalize(vec3(.9,-.24,.3)))),3.4);
        float pearl=pow(max(0.0,dot(N,normalize(vec3(-.5,.82,.69)))),1.7);
        float facet=pow(max(0.0,sin(dot(pos,vec3(94.,117.,73.))+t*.25)),13.0);
        float glint=pow(max(0.0,dot(reflection,normalize(vec3(.12,.86,.54)))),46.0);
        float gray=.012+.14*pearl+.79*strip+.16*soft+.31*edge+.12*facet*edge;
        vec3 color=vec3(gray);
        color+=prism(9.0*edge+3.0*reflection.x)*(.18*edge*soft+.37*glint+.13*facet*edge);
        outColor=color;
      }
      // Screen-space diffraction rays, anchored to lights on the silver surface.
      vec2 star=p-vec2(.27+.20*sin(t),.38+.14*cos(t*.82));
      vec2 axes=turn(.52)*star;
      float r=length(star);
      float rays=(exp(-abs(axes.x)*145.0)+exp(-abs(axes.y)*147.0))*exp(-r*12.0);
      float flash=.20+.8*pow(.5+.5*sin(t*1.16),6.0);
      outColor+=vec3(.86)*flash*rays*.38;
      outColor+=prism(r*48.0+atan(star.y,star.x))*(rays*.39+exp(-r*7.0)*.032)*flash;
      float vignette=1.0-.28*smoothstep(.45,1.85,length(uv));
      gl_FragColor=vec4(outColor*vignette,1.0);
    }
  `;
  function compile(type,source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  let program;
  try {
    program = gl.createProgram();
    gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));
    gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  } catch (error) {
    console.error(error);
    canvas.hidden = true;
    return;
  }
  gl.useProgram(program);
  const geometry = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,geometry);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const coordinate = gl.getAttribLocation(program,'aPosition');
  gl.enableVertexAttribArray(coordinate);
  gl.vertexAttribPointer(coordinate,2,gl.FLOAT,false,0,0);
  const size = gl.getUniformLocation(program,'uSize');
  const turn = gl.getUniformLocation(program,'uTurn');
  const time = gl.getUniformLocation(program,'uTime');
  const scroll = gl.getUniformLocation(program,'uScroll');
  let desiredX=0, desiredY=0, yaw=0, pitch=0, y=0, zoom=0, raf=0, origin=0;
  let drag;
  function render(now) {
    raf = 0;
    if (!origin) origin = now;
    const still = reducesMotion.matches;
    yaw += (desiredX-yaw)*.075;
    pitch += (desiredY-pitch)*.075;
    y += (zoom-y)*.075;
    gl.uniform2f(turn,still?0:yaw+y*.00038,still?0:pitch);
    gl.uniform1f(time,still?0:(now-origin)/1000);
    gl.uniform1f(scroll,still?0:y);
    gl.drawArrays(gl.TRIANGLES,0,3);
    if (!still && !document.hidden && !document.body.classList.contains('native-scene')) schedule();
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(render); }
  function resize() {
    // One low-resolution shader pass keeps the fixed background inexpensive.
    const scale = Math.min(.78,900/innerWidth,540/innerHeight);
    canvas.width = Math.max(1,Math.round(innerWidth*scale));
    canvas.height = Math.max(1,Math.round(innerHeight*scale));
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform2f(size,canvas.width,canvas.height);
    schedule();
  }
  document.addEventListener('pointerdown',event=>{
    if (reducesMotion.matches || event.button !== 0 || event.target.closest('button,a,video,.viewer')) return;
    drag = {id:event.pointerId,x:event.clientX,y:event.clientY};
  });
  document.addEventListener('pointermove',event=>{
    if (drag?.id !== event.pointerId) return;
    desiredX += (event.clientX-drag.x)*.009;
    desiredY = Math.max(-1.3,Math.min(1.3,desiredY+(event.clientY-drag.y)*.009));
    drag.x=event.clientX;
    drag.y=event.clientY;
  });
  for(const name of ['pointerup','pointercancel']) window.addEventListener(name,event=>{
    if(drag?.id===event.pointerId)drag=undefined;
  });
  window.addEventListener('wheel',event=>{
    if (reducesMotion.matches || event.target.closest('.screen-panel,.orbit-menu')) return;
    zoom = Math.max(-1100,Math.min(1100,zoom + event.deltaY));
  },{passive:true});
  window.addEventListener('blur',()=>{drag=undefined;});
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',schedule);
  reducesMotion.addEventListener('change',schedule);
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    cancelAnimationFrame(raf);
    canvas.hidden=true;
  });
  canvas.dataset.renderer='webgl';
  resize();
})();


(() => {
  if (reducesMotion.matches) return;
  const ambient = document.querySelector('.ambient');
  const frame = document.createElement('iframe');
  frame.className = 'source-scene';
  frame.title = '黑水银流体背景';
  frame.setAttribute('aria-hidden','true');
  frame.tabIndex = -1;
  frame.src = 'vendor/metaballs/offline.html';
  window.addEventListener('message', event => {
    const localOrigin = location.protocol === 'file:' && event.origin === 'null';
    if (event.source !== frame.contentWindow || (!localOrigin && event.origin !== location.origin)) return;
    if (event.data === 'portfolio-metaballs-ready') {
      document.body.classList.add('native-scene');
    } else if (event.data === 'portfolio-metaballs-lost') {
      document.body.classList.remove('native-scene');
      window.dispatchEvent(new Event('resize'));
    }
  });
  ambient.append(frame);
  reducesMotion.addEventListener('change', () => {
    if (reducesMotion.matches) {
      document.body.classList.remove('native-scene');
      frame.remove();
      window.dispatchEvent(new Event('resize'));
    } else {
      ambient.append(frame);
    }
  });
})();


