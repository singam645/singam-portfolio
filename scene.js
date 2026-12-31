/* Portrait -> particles scene (raw WebGL, no dependencies).
   One persistent particle system. Scroll position is the single source of truth:
   scrollY -> uProg -> every particle's position. Same scroll = same frame, forwards or backwards. */
(function () {
  'use strict';
  var canvas = document.getElementById('scene');
  if (!canvas) return;
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var gl = null, raf = 0, running = false, ready = false, lost = false;
  var prog = {}, buf = {}, tex = null, N = 0, idx = null, idxCount = 0;
  var IMG_RATIO = 900 / 720, FACE = [0.485, 0.37];
  var FRAMES = 67, FPS = 12, FRAME_DIR = 'assets/hero/f';
  var flyS = 0, lastNow = 0, lastNow0 = 0;
  var frames = [], tex2 = null, curA = -1, curB = -1, introDone = false, idleT0 = 0;
  var IDLE_A = 44, IDLE_B = 66, IDLE_SPEED = 0.55;
  var W = 0, H = 0, PR = 1, Q = {};
  var ptr = { x: 0, y: 0, tx: 0, ty: 0, on: false };
  var t0 = performance.now(), introStart = 0;

  /* ---------- shaders ---------- */
  var COMMON = [
    'precision highp float;',
    'uniform vec2 uRes; uniform float uF; uniform float uYaw; uniform float uDepth;',
    'uniform vec2 uQS; uniform vec2 uPivot; uniform float uProg;',
    'float hash21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }',
    'float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);',
    '  return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x), mix(hash21(i+vec2(0.,1.)),hash21(i+vec2(1.,1.)),f.x), f.y); }',
    'float headMask(vec2 uv){ vec2 q=(uv-vec2(0.72,0.47))/vec2(0.24,0.42); return pow(max(1.0-dot(q,q),0.0),0.7); }',
    'float bodyMask(vec2 uv){ vec2 s=(uv-vec2(0.74,1.02))/vec2(0.46,0.34); return pow(max(1.0-dot(s,s),0.0),0.7)*0.6; }',
    'float depthAt(vec2 uv){ return (max(headMask(uv),bodyMask(uv))-0.18)*uDepth; }',
    'vec3 homePos(vec2 uv){',
    '  float m=smoothstep(0.0,0.55,max(headMask(uv),bodyMask(uv)));',
    '  vec3 lp=vec3((uv-vec2(0.485,0.37))*uQS*vec2(1.,-1.), depthAt(uv));',
    '  float a=uYaw*m; float c=cos(a), s=sin(a);',
    '  vec3 r=vec3(c*lp.x+s*lp.z, lp.y, -s*lp.x+c*lp.z);',
    '  return vec3(uPivot+r.xy, r.z);',
    '}',
    'float delayAt(vec2 uv){',
    '  float d=length((uv-vec2(1.02,0.34))*uQS)/(uQS.x*1.0);',
    '  float n=vnoise(uv*vec2(22.,15.))*0.7+vnoise(uv*vec2(60.,40.))*0.3;',
    '  float n2=vnoise(uv*vec2(110.,75.));',
    '  return clamp(d,0.0,1.0)*0.58+(n-0.5)*0.14+(n2-0.5)*0.07+0.07;',
    '}',
    'float subj(vec2 uv){',
    '  vec2 a=(uv-vec2(0.49,0.30))/vec2(0.20,0.30); vec2 b=(uv-vec2(0.50,0.92))/vec2(0.36,0.42);',
    '  return max(smoothstep(1.0,0.55,dot(a,a)),smoothstep(1.0,0.55,dot(b,b)));',
    '}',
    'float feather(vec2 uv){',
    '  return smoothstep(0.0,0.17,uv.x)*smoothstep(0.0,0.17,1.0-uv.x)*smoothstep(0.0,0.03,uv.y)*smoothstep(0.0,0.20,1.0-uv.y);',
    '}',
    'vec2 project(vec3 p){ return p.xy*(uF/(uF-p.z)); }'
  ].join('\n');

  var FOG_VS = 'attribute vec2 aP; varying vec2 vS; void main(){ vS=aP*0.5+0.5; gl_Position=vec4(aP,0.0,1.0); }';
  var FOG_FS = [
    'precision mediump float; varying vec2 vS;',
    'uniform vec2 uRes; uniform float uTime; uniform float uScroll; uniform float uFog; uniform float uSeed;',
    'uniform vec2 uOrigin; uniform float uFront; uniform float uPlume;',
    'float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }',
    'float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);',
    '  return mix(mix(h(i),h(i+vec2(1.,0.)),f.x), mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x), f.y); }',
    'float fbm(vec2 p){ float v=0.0,a=0.5; for(int i=0;i<5;i++){ v+=a*vn(p); p=p*2.03+vec2(17.1,9.2); a*=0.5; } return v; }',
    'void main(){',
    '  vec2 s=vS*uRes; float W=uRes.x, H=uRes.y;',
    '  vec2 q=s/(0.42*H); float t=uTime;',
    '  float n=fbm(q+vec2(t*0.060,-t*0.032)+uSeed);',
    '  float m=fbm(q*1.7+vec2(-t*0.050,t*0.026)+n*1.2+7.3);',
    '  float cloud=smoothstep(0.30,0.80,n*0.62+m*0.5);',
    '  vec2 c1=vec2(0.69*W,0.50*H+uScroll*0.55); vec2 c2=vec2(0.31*W,0.46*H+uScroll*0.55);',
    '  float b1=exp(-pow(length((s-c1)/vec2(0.30*W,0.46*H)),2.0)*1.5);',
    '  float b2=exp(-pow(length((s-c2)/vec2(0.20*W,0.40*H)),2.0)*1.7)*0.45;',
    '  float broad=smoothstep(0.38,0.82,n*0.55+m*0.55)*0.34;',
    '  float d=(cloud*(b1+b2)+broad)*uFog;',
    '  vec3 col=mix(vec3(0.55,0.02,0.05),vec3(1.0,0.16,0.20),smoothstep(0.2,0.9,m));',
    '  float a=clamp(d*0.78,0.0,0.9);',
    '  /* smoke plume curling up off the burning edge */',
    '  vec2 nq=s/H; vec2 no=uOrigin/H; float R=max(uFront/H,0.02);',
    '  vec2 pq=nq*2.2+vec2(0.0,-t*0.16);',
    '  float w1=fbm(pq+vec2(t*0.03,0.0)+uSeed);',
    '  float w2=fbm(pq*1.7+w1*2.4-vec2(t*0.07,t*0.02));',
    '  float wisp=smoothstep(0.36,0.76,w2*0.78+w1*0.4);',
    '  float dd=length(nq-no);',
    '  float ring=exp(-pow((dd-R*0.9)/(0.30*R+0.12),2.0));',
    '  float up=smoothstep(-0.30,0.35,nq.y-no.y+0.12);',
    '  float pa=clamp(wisp*ring*up*uPlume*1.25,0.0,0.9);',
    '  vec3 smk=mix(vec3(0.34,0.05,0.07),vec3(1.0,0.52,0.50),smoothstep(0.3,0.9,w1));',
    '  gl_FragColor=vec4(col*a+smk*pa*0.8,clamp(a+pa*0.7,0.0,1.0));',
    '}'
  ].join('\n');

  var QUAD_VS = COMMON + [
    'attribute vec2 aUv; varying vec2 vUv;',
    'void main(){ vUv=aUv; vec3 p=homePos(aUv); vec2 s=project(p);',
    '  gl_Position=vec4(s/(uRes*0.5),0.0,1.0); }'
  ].join('\n');

  var QUAD_FS = COMMON + [
    'uniform sampler2D uTex; uniform sampler2D uTex2; uniform float uMix; uniform float uFade; varying vec2 vUv;',
    'void main(){',
    '  float dl=delayAt(vUv);',
    '  float a=(1.0-smoothstep(dl-0.02,dl+0.05,uProg))*feather(vUv)*uFade;',
    '  vec3 c=pow(mix(texture2D(uTex,vUv).rgb,texture2D(uTex2,vUv).rgb,uMix),vec3(0.9))*1.08;',
    '  float fr=smoothstep(dl-0.035,dl-0.004,uProg)*(1.0-smoothstep(dl-0.004,dl+0.025,uProg))*smoothstep(0.003,0.02,uProg)*subj(vUv);',
    '  vec3 hot=mix(vec3(0.95,0.08,0.04),vec3(1.0,0.45,0.22),fr*fr*fr);',
    '  gl_FragColor=vec4(c*a+hot*fr*1.05*feather(vUv)*uFade,a);',
    '}'
  ].join('\n');

  var PART_VS = COMMON + [
    'attribute vec2 aUv; attribute vec4 aSeed; attribute vec4 aCol;',
    'uniform float uScroll; uniform float uTime; uniform vec2 uPtr; uniform float uPR; uniform float uMotion; uniform float uVis; uniform float uVh; uniform float uFade; uniform float uFly; uniform vec2 uPN; uniform float uPass;',
    'varying vec3 vCol; varying float vA; varying float vSoft; varying float vShape; varying float vAng;',
    'void main(){',
    '  float jit=(aSeed.x-0.5)*0.05;',
    '  float dl=delayAt(aUv)+jit+0.02;',
    '  float t=clamp((uProg-dl)/0.55,0.0,1.0);',
    '  float h2=fract(aSeed.x*17.31+aSeed.z*5.17);',
    '  float h3=fract(aSeed.y*13.7+aSeed.w*9.3);',
    '  float persist=step(h2,uVis);',
    '  if(t<=0.0 || (t>0.995 && persist<0.5)){ gl_Position=vec4(2.0,2.0,2.0,1.0); gl_PointSize=0.0; vA=0.0; vCol=vec3(0.); vSoft=0.; vShape=0.; vAng=0.; return; }',
    '  float hc=fract(aSeed.z*23.7+aSeed.x*11.3+aSeed.y*3.1);',
    '  float ember=max(step(0.74,hc),persist);',
    '  if((uPass<0.5 && ember>0.5) || (uPass>0.5 && ember<0.5)){ gl_Position=vec4(2.0,2.0,2.0,1.0); gl_PointSize=0.0; vA=0.0; vCol=vec3(0.); vSoft=0.; vShape=0.; vAng=0.; return; }',
    '  float e=t*t*(3.0-2.0*t);',
    '  vec3 hp=homePos(aUv);',
    '  /* persistent field = real depth field: own depth, own parallax, flies toward the camera while scrolling */',
    '  float half_=max(uRes.x,uRes.y)*0.5; float zr=1.5, zmin=0.4;',
    '  float spd=0.55+1.1*fract(aSeed.x*7.7+aSeed.w);',
    '  float par=0.5+1.2*fract(aSeed.x*5.3+aSeed.y);',
    '  float z0=zmin+fract(aSeed.w*3.1+aSeed.z)*zr;',
    '  float zf=zmin+mod(z0-zmin-0.0032*spd*uFly,zr);',
    '  float sc=1.0/zf;',
    '  float xw=(aSeed.z-0.5)*3.4; float yw=(fract(aSeed.y*7.13+aSeed.x*3.7)-0.5)*3.4;',
    '  vec3 fp=vec3(xw*half_*sc-uPN.x*95.0*par*sc, -yw*half_*sc+uPN.y*62.0*par*sc, 0.0);',
    '  float depthFade=smoothstep(0.0,0.28,zf-zmin)*smoothstep(0.0,0.45,zmin+zr-zf);',
    '  vec3 p=mix(hp,fp,e);',
    '  vec3 dir=normalize(vec3(aSeed.x-0.5,aSeed.y-0.5,aSeed.z-0.5)+0.001);',
    '  p+=dir*sin(3.14159*e)*(130.0+300.0*aSeed.w);',
    '  p.y+=ember*sin(3.14159*e)*(90.0+260.0*aSeed.w);',   /* embers rise */
    '  p.xy+=vec2(sin(uTime*0.35+aSeed.x*40.0),cos(uTime*0.30+aSeed.y*40.0))*(5.0+12.0*aSeed.w)*e*uMotion;',
    '  vec2 dd=p.xy-uPtr; float dist=length(dd);',
    '  p.xy+=dd/(dist+1.0)*exp(-dist*dist/(2.0*190.0*190.0))*85.0*e*uMotion;',
    '  float orb=step(0.90,h3); float mid=step(0.72,h3)*(1.0-orb);',
    '  float rr=1.5+pow(fract(h3*31.7+aSeed.x),3.0)*15.0;',
    '  float szF=mix(mix(3.4+3.6*aSeed.w,8.0+7.0*aSeed.w,mid),rr*8.2,orb)*pow(sc,0.85);',
    '  float sz=mix(2.6,szF,e)*(1.0+0.3*sin(3.14159*e));',
    '  float persA=mix(1.0,persist,smoothstep(0.55,1.0,e));',
    '  vec3 glow=vec3(1.0,0.10,0.16)*(0.55+0.9*aSeed.w);',
    '  vec3 emb=vec3(1.0,0.30,0.10)*(0.85+0.9*aSeed.w);',
    '  vec3 hotc=mix(aCol.rgb*1.25,mix(emb,glow,smoothstep(0.55,1.0,e)),smoothstep(0.02,0.30,e));',
    '  vec3 ashc=mix(aCol.rgb*0.85,vec3(0.10,0.035,0.04),smoothstep(0.05,0.7,e));',
    '  float fa=mix(0.85,mix(0.6,0.5,orb),max(orb,mid));',
    '  float flick=0.7+0.3*sin(uTime*(7.0+9.0*aSeed.y)+aSeed.x*60.0);',
    '  float base=smoothstep(0.0,0.05,t)*uFade;',
    '  float vAe=base*persA*mix(feather(aUv),depthFade,e)*mix(1.0,fa,e)*(1.0-0.65*sin(3.14159*e))*mix(1.0,flick,sin(3.14159*e)*0.9);',
    '  float vAa=base*(1.0-smoothstep(0.50,0.98,e))*feather(aUv);',
    '  vCol=mix(ashc,hotc,ember);',
    '  vA=mix(vAa,vAe,ember);',
    '  vSoft=mix(0.0,mix(0.35,mix(0.65,1.0,max(orb,mid)),e),ember);',
    '  vShape=1.0-ember;',
    '  vAng=aSeed.x*6.2832+e*(3.0+7.0*aSeed.y)*(aSeed.z-0.5)*2.0+uTime*0.6*(aSeed.w-0.5);',
    '  float szA=mix(2.6,3.5+7.5*aSeed.w*aSeed.w,smoothstep(0.0,0.35,e));',
    '  sz=mix(sz,szA*(1.0+0.25*sin(3.14159*e)),1.0-ember);',
    '  gl_Position=vec4(project(p)/(uRes*0.5),0.0,1.0);',
    '  gl_PointSize=sz*uPR*(uF/(uF-p.z));',
    '}'
  ].join('\n');

  var PART_FS = [
    'precision mediump float; varying vec3 vCol; varying float vA; varying float vSoft; varying float vShape; varying float vAng;',
    'void main(){ vec2 c=gl_PointCoord-0.5;',
    '  if(vShape>0.5){',
    '    float cs=cos(vAng), sn=sin(vAng); vec2 q=vec2(cs*c.x+sn*c.y, -sn*c.x+cs*c.y)*2.0;',
    '    float d=max(abs(q.x),abs(q.y)*1.9); if(d>1.0) discard;',
    '    float a=1.0-smoothstep(0.78,1.0,d); gl_FragColor=vec4(vCol*a*vA,a*vA); return; }',
    '  float d=length(c)*2.0; if(d>1.0) discard;',
    '  float a=mix(1.0-smoothstep(0.7,1.0,d), (1.0-d)*(1.0-d), vSoft);',
    '  gl_FragColor=vec4(vCol*a*vA,a*vA); }'
  ].join('\n');

  function compile(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { var m = gl.getShaderInfoLog(s); gl.deleteShader(s); throw new Error(m); }
    return s;
  }
  function program(vs, fs) {
    var v = compile(gl.VERTEX_SHADER, vs), f = compile(gl.FRAGMENT_SHADER, fs);
    var p = gl.createProgram();
    gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
    gl.deleteShader(v); gl.deleteShader(f);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) { var info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
    return { p: p, u: u };
  }

  /* ---------- layout: mirrors the CSS fallback image ---------- */
  function layout() {
    var vw = canvas.clientWidth, vh = canvas.clientHeight;
    var mobile = vw <= 760;
    var u = Math.min(vw / 16, vh / 9);
    var qw = mobile ? vw * 2.1 : 12.6 * u;
    var qh = qw / IMG_RATIO;
    var faceX = mobile ? vw * 0.5 : vw * 0.5 + 2.7 * u, faceY = mobile ? vh * 0.30 : 3.48 * u;
    Q = { vw: vw, vh: vh, qw: qw, qh: qh, faceX: faceX, faceY: faceY, mobile: mobile };
  }

  function resize() {
    if (!gl) return;
    var dpr = window.devicePixelRatio || 1;
    PR = Math.min(dpr, Q.mobile ? 1.5 : 1.75);
    layout();
    canvas.width = Math.round(Q.vw * PR); canvas.height = Math.round(Q.vh * PR);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  /* ---------- data ---------- */
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function buildParticles(img) {
    var mobile = window.innerWidth <= 760;
    N = mobile ? 24000 : 70000;
    var c = document.createElement('canvas'); c.width = 768; c.height = 614;
    var x = c.getContext('2d'); x.drawImage(img, 0, 0, 768, 614);
    var d = x.getImageData(0, 0, 768, 614).data;
    var rand = rng(20261230);
    var uv = new Float32Array(N * 2), seed = new Float32Array(N * 4), col = new Uint8Array(N * 4);
    for (var i = 0; i < N; i++) {
      var u, v, p, tries = 0, ix, o, lum;
      do {
        u = rand(); v = rand(); ix = ((v * 613) | 0) * 768 + ((u * 767) | 0); o = ix * 4;
        lum = (0.2126 * d[o] + 0.7152 * d[o + 1] + 0.0722 * d[o + 2]) / 255;
        p = 0.08 + Math.pow(lum, 0.85) * 2.0;
        tries++;
      } while (rand() > p && tries < 24);
      uv[i * 2] = u; uv[i * 2 + 1] = v;
      seed[i * 4] = rand(); seed[i * 4 + 1] = rand(); seed[i * 4 + 2] = rand(); seed[i * 4 + 3] = rand();
      col[i * 4] = d[o]; col[i * 4 + 1] = d[o + 1]; col[i * 4 + 2] = d[o + 2]; col[i * 4 + 3] = 255;
    }
    function mk(data) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; }
    buf.pUv = mk(uv); buf.pSeed = mk(seed); buf.pCol = mk(col);
  }

  function buildFog() {
    buf.fog = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf.fog);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  }
  function buildQuad() {
    var cols = 72, rows = 48, vtx = new Float32Array((cols + 1) * (rows + 1) * 2), k = 0;
    for (var j = 0; j <= rows; j++) for (var i = 0; i <= cols; i++) { vtx[k++] = i / cols; vtx[k++] = j / rows; }
    var ind = new Uint16Array(cols * rows * 6); k = 0;
    for (j = 0; j < rows; j++) for (i = 0; i < cols; i++) {
      var a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1;
      ind[k++] = a; ind[k++] = b; ind[k++] = c; ind[k++] = b; ind[k++] = d; ind[k++] = c;
    }
    buf.qUv = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf.qUv); gl.bufferData(gl.ARRAY_BUFFER, vtx, gl.STATIC_DRAW);
    buf.qIdx = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf.qIdx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ind, gl.STATIC_DRAW);
    idxCount = ind.length;
  }

  function attr(p, name, b, size, type, norm) {
    var loc = gl.getAttribLocation(p.p, name);
    if (loc < 0) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, type, !!norm, 0, 0);
  }

  /* ---------- frame ---------- */
  function ease(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return 1 - Math.pow(1 - t, 3); }

  function upload(t, i) {
    var im = frames[Math.min(i, frames.length - 1)];
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
  }
  /* two textures hold the current and next clip frame; only one upload happens per clip step */
  function setFrames(a, b) {
    if (a === curA && b === curB) return;
    if (a === curB && curA !== -1) { var t = tex; tex = tex2; tex2 = t; var oa = curA; curA = a; curB = oa; }
    if (a !== curA) { upload(tex, a); curA = a; }
    if (b !== curB) { upload(tex2, b); curB = b; }
  }

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    var sy = window.pageYOffset || 0;
    var dtS = lastNow ? Math.min((now - lastNow) / 1000, 0.1) : 0.016; lastNow = now;
    if (!lastNow0) { flyS = sy; lastNow0 = 1; }
    flyS += (sy - flyS) * (1 - Math.exp(-dtS * 7));      /* eased scroll: particles fly toward you while scrolling, ease to rest when you stop */
    if (Math.abs(sy - flyS) < 0.05) flyS = sy;
    var progScroll = Math.min(Math.max(sy / (Q.vh * 1.0), 0), 1) * 1.3;
    var el = (now - introStart) / 1000;
    var fade = ease(el / 0.9);
    var yaw = 0;
    ptr.x += (ptr.tx - ptr.x) * 0.08; ptr.y += (ptr.ty - ptr.y) * 0.08;
    var motion = reduce ? 0 : 1;

    /* intro: play the head-turn clip once, then rest on the last frame. Scrolling skips straight to the rest pose. */
    var mixv = 0, fa, fb, fpos;
    if (!introDone && !reduce && sy <= 12) {
      var ft = Math.max(0, (now - introStart) / 1000 - 0.35) * FPS;
      if (ft >= FRAMES - 1) { introDone = true; idleT0 = now; } else fpos = ft;
    } else if (!introDone) { introDone = true; idleT0 = now; }
    if (introDone) {
      /* resting pose keeps living: a slow eased loop over the straight-on part of the clip (includes the blink) */
      var L = IDLE_B - IDLE_A, ph = ((now - idleT0) / 1000) * FPS * IDLE_SPEED + L;
      var x = ph % (2 * L), sIdle = 0.5 - 0.5 * Math.cos(Math.PI * x / L);
      var idle = reduce ? FRAMES - 1 : IDLE_A + L * sIdle;
      var hold = Math.min(progScroll / 0.12, 1); hold = hold * hold * (3 - 2 * hold);   /* settle on the last frame as the dissolve starts */
      fpos = idle + (FRAMES - 1 - idle) * hold;
    }
    fa = Math.floor(fpos); fb = Math.min(fa + 1, FRAMES - 1); mixv = fpos - fa; mixv = mixv * mixv * (3 - 2 * mixv);
    if (fa >= FRAMES - 1) { fa = fb = FRAMES - 1; mixv = 0; }
    setFrames(fa, fb);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    var calm = reduce ? 0 : (1 - Math.min(progScroll / 0.25, 1)) * ease((el - 1.0) / 2.0);
    var tt = (now - t0) / 1000;
    var swayX = (Math.sin(tt * 0.55) * 5 + ptr.x * 0.016) * calm, swayY = (Math.cos(tt * 0.43) * 4 + ptr.y * 0.010) * calm;
    var pivotX = Q.faceX - Q.vw / 2 + swayX, pivotY = Q.vh / 2 - (Q.faceY - sy) + swayY;
    var depth = 0;

    function common(p) {
      var u = p.u;
      gl.uniform2f(u.uRes, Q.vw, Q.vh); gl.uniform1f(u.uF, 1400);
      gl.uniform1f(u.uYaw, yaw); gl.uniform1f(u.uDepth, depth);
      gl.uniform2f(u.uQS, Q.qw, Q.qh); gl.uniform2f(u.uPivot, pivotX, pivotY);
      gl.uniform1f(u.uProg, progScroll);
    }

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(prog.f.p);
    gl.uniform2f(prog.f.u.uRes, Q.vw, Q.vh);
    gl.uniform1f(prog.f.u.uTime, reduce ? 0 : (now - t0) / 1000);
    gl.uniform1f(prog.f.u.uScroll, sy);
    gl.uniform1f(prog.f.u.uSeed, 3.7);
    var plume = Math.max(0, Math.min((progScroll - 0.03) / 0.10, 1)) * (1 - Math.max(0, Math.min((progScroll - 0.95) / 0.35, 1)));
    var ox = Q.faceX + (1.02 - FACE[0]) * Q.qw, oyDown = Q.faceY - sy + (0.34 - FACE[1]) * Q.qh;
    gl.uniform2f(prog.f.u.uOrigin, ox, Q.vh - oyDown);
    gl.uniform1f(prog.f.u.uFront, Math.max(0, (progScroll - 0.07) / 0.58) * Q.qw);
    gl.uniform1f(prog.f.u.uPlume, reduce ? 0 : plume);
    gl.uniform1f(prog.f.u.uFog, fade * (1 - 0.55 * Math.min(progScroll, 1)));
    attr(prog.f, 'aP', buf.fog, 2, gl.FLOAT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (progScroll < 0.8) {
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(prog.q.p); common(prog.q);
      gl.uniform1f(prog.q.u.uFade, fade);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(prog.q.u.uTex, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex2); gl.uniform1i(prog.q.u.uTex2, 1);
      gl.uniform1f(prog.q.u.uMix, mixv); gl.activeTexture(gl.TEXTURE0);
      attr(prog.q, 'aUv', buf.qUv, 2, gl.FLOAT);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf.qIdx);
      gl.drawElements(gl.TRIANGLES, idxCount, gl.UNSIGNED_SHORT, 0);
    }
    if (progScroll > 0.001) {
      gl.useProgram(prog.p.p); common(prog.p);
      var u = prog.p.u;
      gl.uniform1f(u.uScroll, sy); gl.uniform1f(u.uTime, (now - t0) / 1000);
      gl.uniform2f(u.uPtr, ptr.x, ptr.y); gl.uniform1f(u.uPR, PR);
      gl.uniform1f(u.uMotion, motion); gl.uniform1f(u.uVis, Q.mobile ? 0.15 : 0.14);
      gl.uniform1f(u.uVh, Q.vh); gl.uniform1f(u.uFade, fade);
      gl.uniform1f(u.uFly, flyS); gl.uniform2f(u.uPN, ptr.x / (Q.vw * 0.5), -ptr.y / (Q.vh * 0.5));
      attr(prog.p, 'aUv', buf.pUv, 2, gl.FLOAT);
      attr(prog.p, 'aSeed', buf.pSeed, 4, gl.FLOAT);
      attr(prog.p, 'aCol', buf.pCol, 4, gl.UNSIGNED_BYTE, true);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);   /* ash flakes: solid */
      gl.uniform1f(u.uPass, 0); gl.drawArrays(gl.POINTS, 0, N);
      gl.blendFunc(gl.ONE, gl.ONE);                    /* embers + the glowing field: additive */
      gl.uniform1f(u.uPass, 1); gl.drawArrays(gl.POINTS, 0, N);
    }
    if (!ready) { ready = true; root.classList.add('gl-ready'); }
  }

  function start() { if (running || !ready && !tex) return; running = true; if (!introStart) introStart = performance.now(); raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  /* ---------- init ---------- */
  function fail() { stop(); window.__glOK = false; root.classList.remove('gl'); root.classList.add('gl-fail'); }

  function init() {
    try {
      gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' }) ||
           canvas.getContext('experimental-webgl');
      if (!gl) return false;
      prog.q = program(QUAD_VS, QUAD_FS);
      prog.p = program(PART_VS, PART_FS);
      prog.f = program(FOG_VS, FOG_FS);
    } catch (err) { console.warn('[scene] WebGL unavailable:', err && err.message); gl = null; return false; }
    window.__glOK = true; root.classList.add('gl');
    buildQuad(); buildFog(); resize();
    var got = 0, started = false;
    function go() {
      if (started || !gl) return; started = true;
      for (var k = FRAMES - 1; k >= 0; k--) if (!frames[k]) frames[k] = frames[k + 1];
      if (!frames[FRAMES - 1]) { fail(); return; }
      try {
        function mkTex() {
          var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          return t;
        }
        tex = mkTex(); tex2 = mkTex(); curA = curB = -1;
        buildParticles(frames[FRAMES - 1]);
      } catch (e) { console.warn('[scene] texture failed', e); fail(); return; }
      introStart = performance.now(); start();
    }
    for (var n = 0; n < FRAMES; n++) (function (n) {
      var im = new Image();
      im.onload = function () { frames[n] = im; if (++got === FRAMES) go(); };
      im.onerror = function () { if (++got === FRAMES) go(); };
      im.src = FRAME_DIR + (n < 10 ? '0' : '') + n + '.webp';
    })(n);
    setTimeout(go, 9000);
    return true;
  }

  function dispose() {
    stop();
    if (!gl) return;
    try {
      Object.keys(buf).forEach(function (k) { gl.deleteBuffer(buf[k]); });
      if (tex) gl.deleteTexture(tex); if (tex2) gl.deleteTexture(tex2);
      if (prog.q) gl.deleteProgram(prog.q.p);
      if (prog.p) gl.deleteProgram(prog.p.p);
      if (prog.f) gl.deleteProgram(prog.f.p);
    } catch (e) {}
    buf = {}; tex = null; tex2 = null; frames = []; curA = curB = -1; introDone = false; prog = {}; gl = null;
  }

  /* ---------- events ---------- */
  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(resize, 120); });
  window.addEventListener('mousemove', function (e) {
    ptr.tx = e.clientX - Q.vw / 2; ptr.ty = Q.vh / 2 - e.clientY;
  }, { passive: true });
  window.addEventListener('touchmove', function (e) {
    var t = e.touches[0]; if (!t) return; ptr.tx = t.clientX - Q.vw / 2; ptr.ty = Q.vh / 2 - t.clientY;
  }, { passive: true });
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else if (tex) start(); });
  window.addEventListener('pagehide', dispose);
  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; stop(); root.classList.add('gl-fail'); }, false);
  canvas.addEventListener('webglcontextrestored', function () { lost = false; ready = false; dispose(); root.classList.remove('gl-fail'); if (!init()) fail(); }, false);

  if (!init()) { window.__glOK = false; root.classList.add('gl-fail'); }
})();
