import{d as Ue,o as Ge,x as qe,w as Te,b as Xe,c as He,f as je,n as We,e as $e,r as Ke}from"./index-BmahwoSX.js";const Je=`#version 300 es
precision highp float;

layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aMotion;
layout(location = 2) in vec2 aState;

uniform vec2 uResolution;
uniform float uSize;
uniform float uSwell;
uniform float uStretch;
uniform float uGlow;

out vec2 vLocal;
out vec2 vPoint;
out float vLength;
out float vRadius;
out float vEnergy;

void main() {
  float energy = aState.x;
  float radius = 0.5 * uSize * aState.y * (1.0 + uSwell * energy);
  float speed = length(aMotion.zw);
  float angle = speed > 0.001 ? atan(aMotion.w, aMotion.z) : 0.0;
  float axis = floor(angle / 1.5707963 + 0.5) * 1.5707963;
  angle = axis + (angle - axis) * smoothstep(8.0, 70.0, speed);
  vec2 dir = vec2(cos(angle), sin(angle));
  float halfLength = min(uSize * 2.0, speed * uStretch * 0.02);
  float pad = radius * (1.0 + uGlow * energy * 2.5) + 2.0;
  vec2 local = aCorner * vec2(halfLength + pad, pad);
  vec2 point = aMotion.xy + dir * local.x + vec2(-dir.y, dir.x) * local.y;
  vLocal = local;
  vPoint = point;
  vLength = halfLength;
  vRadius = radius;
  vEnergy = energy;
  vec2 clip = point / uResolution * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}
`,Qe=`#version 300 es
precision highp float;

in vec2 vLocal;
in vec2 vPoint;
in float vLength;
in float vRadius;
in float vEnergy;

uniform vec2 uResolution;
uniform vec3 uBase;
uniform vec3 uActive;
uniform float uGlow;
uniform float uOpacity;
uniform float uFade;
uniform int uShape;

out vec4 outColor;

float smootherstep01(float t) {
  t = clamp(t, 0.0, 1.0);
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

void main() {
  float d;
  if (uShape == 1) {
    float corner = vRadius * 0.3;
    vec2 q = abs(vLocal) - vec2(vLength + vRadius, vRadius) + corner;
    d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - corner;
  } else {
    d = length(vec2(max(abs(vLocal.x) - vLength, 0.0), vLocal.y)) - vRadius;
  }
  float aa = max(fwidth(d), 0.0001);
  float body = clamp(0.5 - d / aa, 0.0, 1.0);
  float halo = uGlow * vEnergy * 0.5 * exp(-max(d, 0.0) / max(vRadius * 1.3, 0.6));
  float alpha = body + (1.0 - body) * halo;
  vec3 color = mix(uBase, uActive, clamp(vEnergy * 1.2, 0.0, 1.0));
  float fade = 1.0;
  if (uFade > 0.0) {
    vec2 edge = min(vPoint, uResolution - vPoint) / (uFade * 0.4 * min(uResolution.x, uResolution.y));
    fade = smootherstep01(edge.x) * smootherstep01(edge.y);
  }
  alpha *= uOpacity * fade;
  outColor = vec4(color * alpha, alpha);
}
`,tt=Ue({__name:"DotGrid",props:{dotSize:{default:5},gap:{default:18},baseColor:{default:"#343b36"},activeColor:{default:"#ffffff"},proximity:{default:140},strength:{default:1},bounce:{default:.6},tension:{default:.4},returnDuration:{default:.8},shockRadius:{default:320},shockStrength:{default:5},swell:{default:.8},stretch:{default:.5},glow:{default:.5},shape:{default:"circle"},fade:{default:0},opacity:{default:1},intro:{type:Boolean,default:!0},mouseInteraction:{type:Boolean,default:!0},clickShock:{type:Boolean,default:!0},paused:{type:Boolean,default:!1},dpr:{default:void 0},className:{default:""},style:{default:void 0}},setup(le){const ye=u=>{const e=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(u).trim());if(!e)return[1,1,1];const y=e[1].length===3?e[1].replace(/./g,f=>f+f):e[1];return[0,2,4].map(f=>parseInt(y.slice(f,f+2),16)/255)},ue=u=>{const e=Math.min(1,Math.max(0,u));return e*e*e*(e*(e*6-15)+10)},ke=u=>{const y=u-1;return 1+y*y*(2.9*y+1.9)},xe=(u,e,y)=>{const f=u.createShader(e);return u.shaderSource(f,y),u.compileShader(f),f},s=le,ge=Ke(null);let z=null,W=null;return Ge(()=>{const u=ge.value;if(!u)return;const e=u.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1});if(!e)return;const y=e.createProgram();if(e.attachShader(y,xe(e,e.VERTEX_SHADER,Je)),e.attachShader(y,xe(e,e.FRAGMENT_SHADER,Qe)),e.linkProgram(y),!e.getProgramParameter(y,e.LINK_STATUS))return;const f={};for(const n of["uResolution","uSize","uSwell","uStretch","uGlow","uBase","uActive","uOpacity","uFade","uShape"])f[n]=e.getUniformLocation(y,n);const fe=e.createVertexArray();e.bindVertexArray(fe);const we=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,we),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);const ee=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,ee),e.enableVertexAttribArray(1),e.vertexAttribPointer(1,4,e.FLOAT,!1,24,0),e.vertexAttribDivisor(1,1),e.enableVertexAttribArray(2),e.vertexAttribPointer(2,2,e.FLOAT,!1,24,16),e.vertexAttribDivisor(2,1),e.bindVertexArray(null);const $=window.matchMedia("(prefers-reduced-motion: reduce)").matches,v={width:0,height:0,left:0,top:0,ratio:1},x={count:0,cols:1,rows:1,cell:1,centerX:0,centerY:0,reach:1};let B=new Float32Array(0),c=new Float32Array(0),l=new Float32Array(0),K=new Float32Array(0),te=new Float32Array(0),A=new Float32Array(0),de=new Float32Array(0),L=new Float32Array(0);const t={x:0,y:0,vx:0,vy:0,time:0,inside:!1,presence:0},N=[];let R=s.intro&&!$?-1:null,oe=!0,U=0,he=0;const Ae=()=>{const{dotSize:n,gap:o}=s,a=Math.max(2,n+o),p=Math.max(1,Math.floor((v.width+o)/a)),b=Math.max(1,Math.floor((v.height+o)/a)),F=(v.width-(p*a-o))/2+n/2,M=(v.height-(b*a-o))/2+n/2,h=p*b;B=new Float32Array(h*2),c=new Float32Array(h*2),l=new Float32Array(h*2),K=new Float32Array(h*2),te=new Float32Array(h*2),A=new Float32Array(h*4),de=new Float32Array(h),L=new Float32Array(h*6);for(let w=0;w<b;w++)for(let m=0;m<p;m++){const S=(w*p+m)*2;B[S]=F+m*a,B[S+1]=M+w*a}Object.assign(x,{count:h,cols:p,rows:b,cell:a,centerX:v.width/2,centerY:v.height/2,reach:Math.hypot(v.width,v.height)/2}),e.bindBuffer(e.ARRAY_BUFFER,ee),e.bufferData(e.ARRAY_BUFFER,L.byteLength,e.DYNAMIC_DRAW)},Me=()=>{const n=u.getBoundingClientRect(),o=Math.min(s.dpr??window.devicePixelRatio??1,2),a=Math.max(1,Math.round(n.width)),p=Math.max(1,Math.round(n.height));Object.assign(v,{width:a,height:p,left:n.left,top:n.top,ratio:o}),u.width=Math.round(a*o),u.height=Math.round(p*o),Ae(),ne(performance.now())},De=(n,o)=>{const a=s,p=$?0:1,b=1-.85*Math.min(1,Math.max(0,a.bounce)),F=4/(b*Math.max(.2,a.returnDuration)),M=F*F,h=2*b*F,w=Math.max(1,a.proximity),m=Math.hypot(t.vx,t.vy),S=a.mouseInteraction&&t.inside?6500*Math.tanh(m/900)*a.strength*p:0,ae=m>.001?t.vx/m:0,re=m>.001?t.vy/m:0,C=x.cell*1.4,J=650,I=N.map(d=>{const i=(o-d.start)/1e3*J,g=ue(1-i/Math.max(1,a.shockRadius));return{...d,front:i,amplitude:g*a.shockStrength*x.cell*.24*p}}),E=(Math.max(0,a.tension)*900)**2/(x.cell*x.cell),G=Math.sqrt(E)*.06,Ve=Math.sqrt(M+8*E)+h+8*G,Ce=Math.min(24,Math.max(1,Math.ceil(n/Math.min(1/120,1.2/Ve)))),ve=n/Ce;for(let d=0;d<x.count;d++){const i=d*2,g=B[i],r=B[i+1];let X=0,H=0;if(S>0){const O=g+c[i]-t.x,Q=r+c[i+1]-t.y,P=Math.hypot(O,Q);if(P<w){const q=ue(1-P/w)*S,j=P>.001?O/P:0,Z=P>.001?Q/P:0;X+=q*(ae+j*.6),H+=q*(re+Z*.6)}}let k=0,D=0,Y=0,V=0;for(const O of I){if(O.amplitude<=0)continue;const Q=g-O.x,P=r-O.y,q=Math.hypot(Q,P),j=(q-O.front)/C;if(Math.abs(j)<3&&q>.001){const Z=Q/q,pe=P/q,Pe=Math.exp(-j*j),ce=O.amplitude*Pe,ze=O.amplitude*2*j*Pe/C*J;k+=Z*ce,D+=pe*ce,Y+=Z*ze,V+=pe*ze,X+=Z*ce*M*.35,H+=pe*ce*M*.35}}K[i]=X,K[i+1]=H;const se=d*4;A[se]=k,A[se+1]=D,A[se+2]=Y,A[se+3]=V}const{cols:ie,rows:Ie}=x,T=ie*2;for(let d=0;d<Ce;d++){for(let i=0;i<Ie;i++)for(let g=0;g<ie;g++){const r=(i*ie+g)*2;let X=K[r]-M*c[r]-h*l[r],H=K[r+1]-M*c[r+1]-h*l[r+1];if(E>0){let k=-4*c[r],D=-4*c[r+1],Y=-4*l[r],V=-4*l[r+1];g>0&&(k+=c[r-2],D+=c[r-1],Y+=l[r-2],V+=l[r-1]),g<ie-1&&(k+=c[r+2],D+=c[r+3],Y+=l[r+2],V+=l[r+3]),i>0&&(k+=c[r-T],D+=c[r-T+1],Y+=l[r-T],V+=l[r-T+1]),i<Ie-1&&(k+=c[r+T],D+=c[r+T+1],Y+=l[r+T],V+=l[r+T+1]),X+=E*k+G*Y,H+=E*D+G*V}te[r]=l[r]+X*ve,te[r+1]=l[r+1]+H*ve}for(let i=0;i<c.length;i++)l[i]=te[i],c[i]+=l[i]*ve}for(let d=0;d<x.count;d++){const i=d*2,g=d*4;de[d]=Math.min(1,Math.hypot(l[i]+A[g+2],l[i+1]+A[g+3])/380*.85+Math.hypot(c[i]+A[g],c[i+1]+A[g+1])/(x.cell*2.2)*.35)}for(let d=N.length-1;d>=0;d--)I[d].front>a.shockRadius+C*3&&N.splice(d,1);const Oe=1-Math.exp(-n/.08);t.vx-=t.vx*Oe,t.vy-=t.vy*Oe;const Ne=a.mouseInteraction&&t.inside?1:0;t.presence+=(Ne-t.presence)*(1-Math.exp(-n/.2))},ne=n=>{const o=s,a=Math.max(1,o.proximity),b=(R===null?1/0:R<0?0:(n-R)/1e3)*x.reach*1.25,F=x.cell*4;for(let w=0;w<x.count;w++){const m=w*2,S=w*4,ae=B[m]+c[m]+A[S],re=B[m+1]+c[m+1]+A[S+1];let C=de[w];if(t.presence>.001){const E=Math.hypot(ae-t.x,re-t.y);E<a&&(C=Math.max(C,ue(1-E/a)*.4*t.presence))}let J=1;if(R!==null){const E=Math.hypot(B[m]-x.centerX,B[m+1]-x.centerY),G=Math.min(1,Math.max(0,(b-E)/F));J=G>=1?1:Math.max(0,ke(G)),C=Math.max(C,Math.sin(G*Math.PI)*.6)}const I=w*6;L[I]=ae,L[I+1]=re,L[I+2]=l[m]+A[S+2],L[I+3]=l[m+1]+A[S+3],L[I+4]=C,L[I+5]=J}const M=ye(o.baseColor),h=ye(o.activeColor);e.viewport(0,0,u.width,u.height),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.useProgram(y),e.uniform2f(f.uResolution,v.width,v.height),e.uniform1f(f.uSize,Math.max(.5,o.dotSize)),e.uniform1f(f.uSwell,$?0:Math.max(0,o.swell)),e.uniform1f(f.uStretch,$?0:Math.max(0,o.stretch)),e.uniform1f(f.uGlow,Math.max(0,o.glow)),e.uniform3f(f.uBase,M[0],M[1],M[2]),e.uniform3f(f.uActive,h[0],h[1],h[2]),e.uniform1f(f.uOpacity,Math.min(1,Math.max(0,o.opacity))),e.uniform1f(f.uFade,Math.min(1,Math.max(0,o.fade))),e.uniform1i(f.uShape,o.shape==="square"?1:0),e.bindVertexArray(fe),e.bindBuffer(e.ARRAY_BUFFER,ee),e.bufferSubData(e.ARRAY_BUFFER,0,L),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,x.count),e.bindVertexArray(null)},Ye=n=>{if(N.length)return!1;if(R!==null){if(R<0||(n-R)/1e3<1.6)return!1;R=null}if(Math.abs(t.vx)+Math.abs(t.vy)>1)return!1;const o=s.mouseInteraction&&t.inside?1:0;if(Math.abs(o-t.presence)>.002)return!1;for(let a=0;a<c.length;a++)if(Math.abs(c[a])>.02||Math.abs(l[a])>.5)return!1;return!0},be=n=>{if(U=0,s.paused||!oe)return;R!==null&&R<0&&(R=n);const o=Math.min(.05,(n-he)/1e3||0);he=n,De(o,n),ne(n),Ye(n)||(U=requestAnimationFrame(be))},_=()=>{U||s.paused||!oe||(he=performance.now(),U=requestAnimationFrame(be))},Re=n=>{const o=u.getBoundingClientRect();return v.left=o.left,v.top=o.top,[n.clientX-o.left,n.clientY-o.top]},Fe=n=>{if(!s.mouseInteraction)return;const[o,a]=Re(n),p=o>=0&&a>=0&&o<=v.width&&a<=v.height,b=n.timeStamp||performance.now();if(p&&t.inside&&t.time){const F=Math.max(4,b-t.time)/1e3,M=(o-t.x)/F,h=(a-t.y)/F;t.vx+=(M-t.vx)*.6,t.vy+=(h-t.vy)*.6}else t.vx=0,t.vy=0;t.x=o,t.y=a,t.time=b,(p!==t.inside||p)&&(t.inside=p,_())},me=()=>{t.inside=!1,t.time=0,_()},Se=n=>{n.relatedTarget||me()},Ee=n=>{if(!s.clickShock||$)return;const[o,a]=Re(n);o<0||a<0||o>v.width||a>v.height||(N.push({x:o,y:a,start:performance.now()}),N.length>6&&N.shift(),_())};window.addEventListener("pointermove",Fe,{passive:!0}),window.addEventListener("pointerdown",Ee,{passive:!0}),window.addEventListener("pointerout",Se),window.addEventListener("blur",me);const Be=new ResizeObserver(()=>{Me(),_()});Be.observe(u);const Le=new IntersectionObserver(([n])=>{oe=n.isIntersecting,oe&&_()});Le.observe(u);const _e=()=>{document.hidden?(cancelAnimationFrame(U),U=0):_()};document.addEventListener("visibilitychange",_e),Me(),_(),z={rebuild:()=>{Ae(),ne(performance.now()),_()},refresh:()=>{ne(performance.now()),_()}},W=()=>{cancelAnimationFrame(U),Be.disconnect(),Le.disconnect(),window.removeEventListener("pointermove",Fe),window.removeEventListener("pointerdown",Ee),window.removeEventListener("pointerout",Se),window.removeEventListener("blur",me),document.removeEventListener("visibilitychange",_e),e.deleteBuffer(we),e.deleteBuffer(ee),e.deleteVertexArray(fe),e.deleteProgram(y),z=null}}),qe(()=>{W==null||W(),W=null}),Te(()=>[s.dotSize,s.gap],()=>z==null?void 0:z.rebuild()),Te(()=>[s.baseColor,s.activeColor,s.swell,s.stretch,s.glow,s.shape,s.fade,s.opacity,s.paused,s.proximity,s.mouseInteraction],()=>z==null?void 0:z.refresh()),(u,e)=>(Xe(),He("div",{class:$e(`dot-grid ${le.className}`.trim()),style:We(le.style)},[je("canvas",{ref_key:"canvasRef",ref:ge,class:"dot-grid__canvas"},null,512)],6))}});export{tt as _};
