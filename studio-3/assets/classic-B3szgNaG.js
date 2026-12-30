import{c as ht,g as wa,s as ba,d as Za,a as se,r as m,j as e,G as $n,b as Kn,u as nt,E as mt,e as Yn,M as Ue,A as Qa,L as $t,S as Zn,f as Ja,H as Ia,h as ha,C as Nt,P as yt,i as en,k as tn,l as ta,X as ya,m as Ae,T as Qn,R as an,D as nn,n as sn,o as Kt,p as Yt,q as Zt,t as on,v as St,w as rn,x as Jn,y as ut,V as es,z as ts,B as as,F as ln,I as ma,J as ns,K as ss,N as is,O as os,Q as rs,U as ls,W as cs,Y as ds,Z as Ua,_ as us,$ as hs,a0 as ms,a1 as fs,a2 as ps,a3 as fa,a4 as gs,a5 as xs}from"./font-D5k4d33K.js";import{e as Q,s as cn,p as vs}from"./index-DR4Lj546.js";import"./preload-helper-PPVm8Dsz.js";const dn={name:"arrow-left-right",size:24,node:[["path",{d:"M8 3 4 7l4 4",key:"9rb6wj"}],["path",{d:"M4 7h16",key:"6tx8e3"}],["path",{d:"m16 21 4-4-4-4",key:"siv7j2"}],["path",{d:"M20 17H4",key:"h6l3hr"}]]};dn.node;const bs=ht(dn),un={name:"feather",size:24,node:[["path",{d:"M14.086 18.412A2 2 0 0 1 12.67 19H5v-7.672a2 2 0 0 1 .586-1.414L11.75 3.75a6 6 0 1 1 8.49 8.49z",key:"15s9da"}],["path",{d:"M16 8 2 22",key:"vp34q"}],["path",{d:"M17.488 15H9",key:"16yirz"}]]};un.node;const ws=ht(un),hn={name:"folder-plus",size:24,node:[["path",{d:"M12 10v6",key:"1bos4e"}],["path",{d:"M9 13h6",key:"1uhe8q"}],["path",{d:"M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z",key:"1kt360"}]]};hn.node;const ys=ht(hn),mn={name:"keyboard",size:24,node:[["path",{d:"M10 8h.01",key:"1r9ogq"}],["path",{d:"M12 12h.01",key:"1mp3jc"}],["path",{d:"M14 8h.01",key:"1primd"}],["path",{d:"M16 12h.01",key:"1l6xoz"}],["path",{d:"M18 8h.01",key:"emo2bl"}],["path",{d:"M6 8h.01",key:"x9i8wu"}],["path",{d:"M7 16h10",key:"wp8him"}],["path",{d:"M8 12h.01",key:"czm47f"}],["rect",{width:"20",height:"16",x:"2",y:"4",rx:"2",key:"18n3k1"}]]};mn.node;const Ss=ht(mn),fn={name:"minus",size:24,node:[["path",{d:"M5 12h14",key:"1ays0h"}]]};fn.node;const Rs=ht(fn),pn={name:"wand-sparkles",size:24,node:[["path",{d:"m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72",key:"ul74o6"}],["path",{d:"m14 7 3 3",key:"1r5n42"}],["path",{d:"M5 6v4",key:"ilb8ba"}],["path",{d:"M19 14v4",key:"blhpug"}],["path",{d:"M10 2v2",key:"7u0qdc"}],["path",{d:"M7 8H3",key:"zfb6yr"}],["path",{d:"M21 16h-4",key:"1cnmox"}],["path",{d:"M11 3H9",key:"1obp7u"}]],aliases:["wand-2"]};pn.node;const js=ht(pn),gn={name:"wind",size:24,node:[["path",{d:"M12.8 19.6A2 2 0 1 0 14 16H2",key:"148xed"}],["path",{d:"M17.5 8a2.5 2.5 0 1 1 2 4H2",key:"1u4tom"}],["path",{d:"M9.8 4.4A2 2 0 1 1 11 8H2",key:"75valh"}]]};gn.node;const ks=ht(gn),je={span:420,reach:1.15,peek:.08,tight:28,pull:.16,falloff:.45,haze:16,crest:22,trough:8,wake:14,split:2},Cs=120,Es=`#version 300 es
in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  vUV.y = 1.0 - vUV.y;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,Ms=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uPage;
uniform vec2  uRes;     // the field, CSS px
uniform float uDpr;
uniform vec2  uO;       // the point, CSS px from the field's top left
uniform float uSpan;    // the length the lean is measured by, CSS px
uniform float uReach;   // where the field ends, CSS px from the point
uniform float uScale;   // 0..1, how hard the page moves, by the span
uniform float uGather;  // 0..1, pull towards the point (a lean its caller drives: up to 2)
uniform float uHaze;    // 0..1, how much the gather softens
uniform float uFront;   // the crest, CSS px from the point
uniform float uWidth;   // crest half-width, CSS px
uniform float uRing;    // 0..1, ripple strength (fades as it travels)
uniform vec2  uLean;    // the pull at the point, and the share of the span it fades over
uniform vec4  uWave;    // the haze, the crest, the trough and the wake, CSS px
uniform float uSplit;   // how far apart the colours are read at the crest, CSS px
uniform vec4  uKeep;    // what is left as it is: its centre and its half size, CSS px (no size: nothing is)
uniform float uKeepR;   // its corner radius, CSS px
uniform float uKeepSoft; // how far in from its edge the picture fades out, CSS px (0: at the edge)

vec4 page(vec2 p, float lod) {
  return textureLod(uPage, clamp(p / uRes, vec2(0.0), vec2(1.0)), lod);
}

vec4 soft(vec2 p, float r) {
  if (r < 0.4) return page(p, 0.0);
  float lod = max(0.0, log2(r * uDpr / 5.0));
  vec4 acc = page(p, lod);
  for (int i = 1; i < 16; i++) {
    float fi = float(i);
    float a = fi * 2.39996;
    acc += page(p + vec2(cos(a), sin(a)) * sqrt(fi / 16.0) * r, lod);
  }
  return acc / 16.0;
}

void main() {
  vec2 px = vUV * uRes;
  vec2 d = px - uO;
  float dist = length(d);
  vec2 dir = dist > 0.001 ? d / dist : vec2(0.0);
  // The field ends where nothing is moved any more: past it the page itself shows.
  float within = 1.0 - smoothstep(0.6 * uReach, uReach, dist);

  // Gather: read further out near the point, so the page there is drawn in towards it. The
  // softening rings it: the point is where something is about to stand, and the blur comes in around it.
  float near = exp(-dist / (uLean.y * uSpan));
  vec2 move = d * uGather * uLean.x * near;
  float blur = uHaze * uWave.x * uScale * near * near * smoothstep(48.0, 48.0 + 0.22 * uSpan, dist);

  // The crest pushes the page on as it passes and a weaker trough behind it pulls back, so the
  // surface ripples and springs flat. It runs out of the point, every way alike.
  float u = (dist - uFront) / uWidth;
  float crest = exp(-u * u);
  float trough = exp(-pow(abs((u + 2.6) / 1.4), 2.0));
  move -= dir * (crest * uWave.y - trough * uWave.z) * uRing * uScale;
  // Heaviest just behind the crest, easing out ahead of it and over a longer run behind.
  blur += uWave.w * uScale * uRing * exp(-pow(abs((u * 0.5 + 0.2) / 0.9), 2.0));

  move *= within;
  blur *= within;

  // The picture shows only where it differs from the page under it.
  float shown = smoothstep(0.2, 1.2, length(move) + blur);
  // What was pressed is left as it is, live: the page leans in around it.
  if (uKeep.z > 0.0) {
    vec2 q = abs(px - uKeep.xy) - uKeep.zw + uKeepR;
    // (A box of room around what was pressed lets the picture go softly, over its room: light
    // that reaches past the glass, a lit thumb's halo, fades there and is not cut off on a line.)
    shown *= smoothstep(-0.5 - uKeepSoft, 0.5, length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uKeepR);
  }
  // Where it does not show, the picture is not read at all. (Only this: the lines above stay as
  // they are written. Keeping the ripple's own lines for when a ripple runs would spare three
  // exponentials a pixel, and the compiler then rounds one value in two million another way.)
  if (shown <= 0.0) {
    outColor = vec4(0.0);
    return;
  }

  vec2 sp = px + move;
  vec4 col = soft(sp, blur);

  // A hairline of colour either side of the crest, as soft as the page around it.
  float split = crest * uRing * uSplit * uScale * within;
  if (split > 0.3) {
    float lod = max(0.0, log2(blur * uDpr / 5.0));
    col.r = page(sp + dir * split, lod).r;
    col.b = page(sp - dir * split, lod).b;
  }

  outColor = vec4(col.rgb * shown, shown);
}`,Wt=.19;function As(n,t,a,l){const s=i=>i*n*Math.exp(-i/a)+t*Math.exp(-2*i/a);if(n*a/Math.E+t*Math.exp(-96/a)<Wt)return 0;if(s(l)>=Wt)return l;let r=Math.min(a,l);if(s(r)<Wt)return r;let c=l;for(let i=0;i<24;i++){const o=(r+c)/2;s(o)>=Wt?r=o:c=o}return c}let xt;function xn(){if(xt!==void 0)return xt;xt=null;const n=document.createElement("canvas"),t=n.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1}),a=document.createElement("canvas"),l=a.getContext("2d");if(!t||!l)return null;const s=(h,p)=>{const k=t.createShader(h);return k?(t.shaderSource(k,p),t.compileShader(k),k):null},r=s(t.VERTEX_SHADER,Es),c=s(t.FRAGMENT_SHADER,Ms),i=t.createProgram();if(!r||!c||!i)return null;if(t.attachShader(i,r),t.attachShader(i,c),t.linkProgram(i),!t.getProgramParameter(i,t.LINK_STATUS)){for(const h of[r,c])t.getShaderParameter(h,t.COMPILE_STATUS)||console.warn("[liquid-glass] gather shader failed to compile",t.getShaderInfoLog(h));return null}t.useProgram(i),t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),t.STATIC_DRAW);const o=t.getAttribLocation(i,"aPos");t.enableVertexAttribArray(o),t.vertexAttribPointer(o,2,t.FLOAT,!1,0,0),t.uniform1i(t.getUniformLocation(i,"uPage"),0);const d={};for(const h of["uRes","uDpr","uO","uSpan","uReach","uScale","uGather","uHaze","uFront","uWidth","uRing","uLean","uWave","uSplit","uKeep","uKeepR","uKeepSoft"])d[h]=t.getUniformLocation(i,h);return n.setAttribute("aria-hidden","true"),n.setAttribute("data-glass-skip",""),n.setAttribute("data-glass-gather",""),n.style.cssText="position:fixed;z-index:2147482999;pointer-events:none;margin:0",n.addEventListener("webglcontextlost",()=>{wt?.end(),xt=null}),xt={canvas:n,gl:t,at:d,tex:null,tw:0,th:0,picture:a,ctx:l},xt}let wt=null;function Ts(n,t,a,l){if(!Ps())return null;const s=wa(),r=xn();if(!s||!r)return null;const{canvas:c,gl:i,at:o,picture:d,ctx:h}=r,p=Math.max(120,t.span??je.span),k=p*je.reach,R=Math.max(0,Math.floor(n.x-k)),E=Math.max(0,Math.ceil(t.above??0),Math.floor(n.y-k)),b=Math.min(innerWidth,Math.ceil(n.x+k)),A=Math.min(innerHeight,Math.ceil(n.y+k)),y=b-R,f=A-E;if(y<8||f<8)return null;const g=Math.min(2,devicePixelRatio||1),v=wt?.gather??0;wt?.end();const S=C=>C.hasAttribute("data-glass-skip")||!!t.skip?.(C);let T=!1;const N=()=>{T=!1,h.setTransform(g,0,0,g,0,0),h.fillStyle=ba(document.body),h.fillRect(0,0,y,f),Za(h,document.body,{origin:{left:R,top:E},region:{left:R,top:E,right:b,bottom:A},skip:S,onStale:()=>{T=!0}}),i.texSubImage2D(i.TEXTURE_2D,0,0,0,i.RGBA,i.UNSIGNED_BYTE,d),i.generateMipmap(i.TEXTURE_2D)},B=()=>document.getAnimations().some(C=>{if(C.playState!=="running")return!1;const G=C.effect?.target;if(!G)return!1;for(let ye=G;ye;ye=ye.parentElement)if(S(ye))return!1;const D=G.getBoundingClientRect();return D.width>0&&D.height>0&&D.right>R&&D.left<b&&D.bottom>E&&D.top<A});d.width=Math.round(y*g),d.height=Math.round(f*g),c.width=d.width,c.height=d.height,c.style.left=`${R}px`,c.style.top=`${E}px`,c.style.width=`${y}px`,c.style.height=`${f}px`,i.viewport(0,0,c.width,c.height),i.activeTexture(i.TEXTURE0),!r.tex||r.tw!==d.width||r.th!==d.height?(r.tex&&i.deleteTexture(r.tex),r.tex=i.createTexture(),i.bindTexture(i.TEXTURE_2D,r.tex),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR_MIPMAP_LINEAR),i.texStorage2D(i.TEXTURE_2D,Math.floor(Math.log2(Math.max(d.width,d.height)))+1,i.RGBA8,d.width,d.height),r.tw=d.width,r.th=d.height):i.bindTexture(i.TEXTURE_2D,r.tex),N();let P=performance.now();const x=se(p/600,.25,1),j=.5*k/Math.sqrt(je.tight);i.uniform2f(o.uRes,y,f),i.uniform1f(o.uDpr,g),i.uniform2f(o.uO,n.x-R,n.y-E),i.uniform1f(o.uSpan,p),i.uniform1f(o.uReach,k),i.uniform1f(o.uScale,x),i.uniform1f(o.uWidth,j);const O=je.pull,I=je.falloff*p,ue=(t.haze??je.haze)*x;i.uniform2f(o.uLean,O,je.falloff),i.uniform4f(o.uWave,t.haze??je.haze,je.crest,je.trough,je.wake),i.uniform1f(o.uSplit,je.split);const J=t.keep&&parseFloat(getComputedStyle(t.keep).borderTopLeftRadius)||0,te=Math.max(0,t.soft??0);let L="";const ce=()=>{const C=t.keep?.getBoundingClientRect(),G=C?`${C.left},${C.top},${C.width},${C.height}`:"";if(!C||G===L)return;L=G,i.uniform4f(o.uKeep,C.left+C.width/2-R,C.top+C.height/2-E,C.width/2,C.height/2),i.uniform1f(o.uKeepR,Math.min(C.width/2,C.height/2,J));const D=t.keep instanceof HTMLElement&&t.keep.offsetWidth?C.width/t.keep.offsetWidth:1;i.uniform1f(o.uKeepSoft,te*D)};i.uniform4f(o.uKeep,0,0,0,0),i.uniform1f(o.uKeepR,0),i.uniform1f(o.uKeepSoft,0),ce();const $=performance.now();let ie=!1,he=()=>{};const K=()=>{ie||(ie=!0,he(),removeEventListener("scroll",M,{capture:!0}),removeEventListener("resize",K),c.remove(),wt===le&&(wt=null))},M=()=>{l?.()||K()},le={end:K,gather:v};wt=le;let ae=!0;const me=()=>{if(ie)return!1;const C=performance.now();l?.()||(T?N():C-P>=Cs&&(P=C,B()&&N())),t.keep?.isConnected&&!l?.()&&ce();const G=a(C-$,v,k);if(!G)return K(),!1;le.gather=G.gather;const D=G.ring>0?k:As(Math.abs(G.gather)*O,Math.abs(G.haze)*ue,I,k);if(D<=0)return ae||(ae=!0,i.clearColor(0,0,0,0),i.clear(i.COLOR_BUFFER_BIT)),!0;ae=!1,i.uniform1f(o.uGather,G.gather),i.uniform1f(o.uHaze,G.haze),i.uniform1f(o.uFront,G.front),i.uniform1f(o.uRing,G.ring),i.clearColor(0,0,0,0),i.clear(i.COLOR_BUFFER_BIT);const ye=Math.max(0,Math.floor((n.x-R-D-1)*g)),ee=Math.min(c.width,Math.ceil((n.x-R+D+1)*g)),fe=Math.max(0,Math.floor((n.y-E-D-1)*g)),xe=Math.min(c.height,Math.ceil((n.y-E+D+1)*g)),Se=ee-ye<c.width||xe-fe<c.height;return Se&&(i.enable(i.SCISSOR_TEST),i.scissor(ye,c.height-xe,Math.max(0,ee-ye),Math.max(0,xe-fe))),i.drawArrays(i.TRIANGLES,0,3),Se&&i.disable(i.SCISSOR_TEST),!0};return addEventListener("scroll",M,{capture:!0,passive:!0}),addEventListener("resize",K),i.clearColor(0,0,0,0),i.clear(i.COLOR_BUFFER_BIT),document.body.appendChild(c),he=s.drive(me),{end:K,canvas:c}}function Ps(){return typeof window>"u"||document.hidden||matchMedia("(prefers-reduced-motion: reduce)").matches?!1:!!wa()&&!!xn()}const Ba=2;function Fs(n,t={}){let a=0,l=0,s=0,r=0,c=!1;const i=Ts(n,t,(o,d,h)=>({gather:a,haze:l,front:s*h,ring:r}),()=>c);return i&&{lean:(o,d=o)=>{a=se(o,0,Ba),l=se(d)},ripple:(o,d)=>{s=se(o),r=se(d,0,Ba)},still:()=>{c=!0},end:i.end,canvas:i.canvas}}const Dt={colorful:{colors:[[255,201,21],[126,196,255],[180,40,230],[235,100,160],[255,176,122],[154,160,255],[127,217,238]],ahead:[255,122,182],behind:[90,190,255]},green:{colors:[[53,186,0],[140,235,90],[0,196,110],[190,250,130],[40,160,60],[110,225,160],[90,210,40]],ahead:[196,255,120],behind:[0,150,70]},ocean:{colors:[[40,120,255],[90,200,255],[20,80,200],[120,230,240],[60,150,255],[150,180,255],[0,180,220]],ahead:[150,230,255],behind:[30,70,220]},sunset:{colors:[[255,140,60],[255,90,120],[255,200,80],[240,70,90],[255,170,120],[220,90,200],[255,120,80]],ahead:[255,220,120],behind:[200,60,160]},mono:{colors:[[240,240,245],[200,205,215],[255,255,255],[170,175,190],[225,228,235],[190,195,205],[245,245,250]],ahead:[255,255,255],behind:[160,165,180]}},vn={colorful:{colors:[[255,186,0],[70,160,255],[180,40,230],[235,90,150],[255,140,80],[120,110,255],[40,190,220]],ahead:[235,90,150],behind:[70,160,255]},green:{colors:[[53,186,0],[40,160,60],[0,196,110],[90,210,40],[0,150,70],[60,200,120],[70,180,20]],ahead:[53,186,0],behind:[0,150,70]},ocean:{colors:[[40,120,255],[20,80,200],[60,150,255],[0,140,220],[30,70,220],[90,130,255],[0,160,230]],ahead:[60,150,255],behind:[30,70,220]},sunset:{colors:[[255,140,60],[255,90,120],[240,150,40],[240,70,90],[255,120,80],[220,90,200],[235,100,60]],ahead:[255,140,60],behind:[200,60,160]},mono:{colors:[[150,154,162],[120,124,134],[175,178,186],[105,109,118],[140,144,152],[165,168,176],[128,132,140]],ahead:[175,178,186],behind:[100,104,112]}};function Ls(n){for(const t in Dt)if(Dt[t]===n)return vn[t];return n}const vt={colour:.6,blur:.35,trail:.5};function Ns(n){const t={...n};return t.strength*=vt.colour,t.rimStrength*=vt.colour,t.hairlineOpacity*=vt.colour,t.gatherGlow*=vt.colour,t.blur*=vt.blur,t.blurBehind*=vt.trail,(n.palette===Dt.mono||n.palette===vn.mono)&&(t.hairlineOpacity=0),t.palette=Ls(n.palette),t}function Ds(n){const t={type:n,anticipation:.5,travel:2.28,launchGap:0,linger:-.35,rimFade:3.03,returnSpeed:1.45,pull:24,inhale:56,gatherGlow:.33,gatherDots:1,amplitude:34,lensWidth:150,aberration:.78,swell:22,blur:18,blurAhead:90,blurBehind:240,lead:130,tail:300,strength:.92,rimWidth:14,rimUnevenness:1,rimStrength:.82,rimSoftness:343,cornerRadius:62,rimPulse:.6,hairlineWidth:1.5,hairlineOpacity:.9,hairlineWhite:.95,hairlineLinger:.47,hairlineFade:3,orientation:.5,particleCount:64,particleSize:1.8,particleReach:150,particleFlight:30,particleGap:24,particleLife:2.19,particleSpread:1,palette:Dt.colorful};return n!=="center"?t:{...t,anticipation:.25,travel:3.43,rimFade:2.51,hairlineLinger:.96,strength:.6,rimStrength:.6,aberration:0,gatherGlow:0,gatherDots:0,particleCount:89,particleLife:3.93,particleSpread:.64,palette:Dt.green,cornerRadius:48,pull:14.4,inhale:33.6,amplitude:20.4,lensWidth:90,swell:13.2,blur:10.8,blurAhead:54,blurBehind:144,lead:78,tail:180,rimSoftness:205.8,particleReach:90,particleFlight:18,particleGap:11}}function bn(n){return n.anticipation+Math.max(n.travel*.6,n.linger+n.rimFade,n.linger+n.hairlineLinger+n.hairlineFade,n.particleLife)}function Sa(n,t,a,l){const s=(r,c,i)=>{const o=1-r;return 3*o*o*r*c+3*o*r*r*i+r*r*r};return r=>{if(r<=0)return 0;if(r>=1)return 1;let c=0,i=1;for(let o=0;o<24;o++){const d=(c+i)/2;s(d,n,a)<r?c=d:i=d}return s((c+i)/2,t,l)}}const wn=Sa(.22,1,.36,1);let Pt=[.22,1,.36,1],Oa=wn;function _s(n){const t=n.easeX1??.22,a=n.easeY1??1,l=n.easeX2??.36,s=n.easeY2??1;return t===.22&&a===1&&l===.36&&s===1?wn:((t!==Pt[0]||a!==Pt[1]||l!==Pt[2]||s!==Pt[3])&&(Pt=[t,a,l,s],Oa=Sa(Math.min(Math.max(t,0),1),a,Math.min(Math.max(l,0),1),s)),Oa)}const Ha=Sa(.42,0,.58,1),ke=(n,t,a)=>{const l=Math.min(Math.max((a-n)/(t-n),0),1);return l*l*(3-2*l)};function yn(){return{ox:0,oy:0,tilt:0,spine:0,radius:0,moved:0,squash:1,time:0,energy:0,swell:0,width:0,height:0,gravity:0,glow:0,clearRadius:0,hairClearRadius:0,rim:0,sparkle:0,flying:0,launched:!1,hasCleared:!1,ring:!1,sideways:!1,hold:0}}const Qt=60,zs=1.4,Is=.22,Us=.5,Bs=100,Os=.45,Hs=.2,Ws=.55;function qs(n,t,a,l,s,r,c){const i=bn(s),o=Math.min(Math.max(n,0),1)*i,d=o-s.anticipation,h=ke(0,Math.max(s.anticipation,.001),o),p=Math.min(Math.max(d/s.travel,0),1),k=_s(s)(p),R=s.type==="center",E=s.type==="horizontal",b=R?1:zs,A=t.x+t.w/2,y=t.y+t.h/2,f=Math.min(t.w,t.h)/2,g=E?t.h:t.w,v=R?0:Math.max(0,g/2-f),S=E?Math.PI/2:0,T=Math.cos(S),N=Math.sin(S);let B=0;const P=B*g/2*s.orientation,x=B*s.orientation*Os,j=S+x,O=ke(0,.45,k),I=Math.cos(j),ue=Math.sin(j);let J=0;for(let ae=0;ae<4;ae++){const me=(ae&1?a:0)-A-P*T,C=(ae&2?l:0)-y-P*N;J=Math.max(J,Math.hypot((I*me+ue*C)*b,-ue*me+I*C))}const te=J+(s.swell+Qt)*b,L=1-ke(Hs,Ws,p),ce=f+Math.max(s.launchGap,0),$=d<0?ce+s.inhale*(1-h):ce+(te+Bs-ce)*k,ie=Math.min(Us*Math.max(s.gatherGlow,0),1),he=f-s.rimSoftness,K=J+(s.rimSoftness+s.swell)*b,M=c??yn(),le=ke(0,.1,k);return M.ox=A+P*le*T,M.oy=y+P*le*N,M.tilt=S+x*le,M.spine=v*(1-O),M.radius=$,M.moved=k,M.squash=1+(b-1)*ke(0,.5,k),M.time=o,M.energy=ke(0,.05,p)*L,M.swell=s.swell*ke(0,.3,k),M.width=a,M.height=l,M.gravity=s.pull*h*(1-ke(0,Is,d)),M.glow=d<0?ie*h:(ie+(1-ie)*ke(0,.07,p))*L,M.clearRadius=he+(K-he)*Ha((d-s.linger)/Math.max(s.rimFade,.01)),M.hairClearRadius=he+(K-he)*Ha((d-s.linger-s.hairlineLinger)/Math.max(s.hairlineFade,.01)),M.rim=s.rimStrength*ke(0,.1,p)*(1-ke(.9,1,o/i)),M.sparkle=ke(0,Math.max(s.anticipation,.001)*.35,o),M.flying=Math.max(d,0),M.launched=d>0,M.hasCleared=$>te,M.ring=R,M.sideways=E,M.hold=R?f:0,M}const Rt=7,Vs=new Float32Array(Rt*3),pa=(n,t,a)=>{const l=Math.sin(n*t+a)*43758.5453;return l-Math.floor(l)};function Gs(n,t,a,l,s){const r=Math.max(t/2-l,0),c=Math.max(a/2-l,0),i=4*(r+c+.5*Math.PI*l),o=Vs;for(let d=0;d<Rt;d++){const h=pa(d,12.9898,1.3),p=pa(d,78.233,4.1),k=pa(d,39.425,2.7),R=i*(d+.35*h)/Rt+n*(-22+44*p)*(1+2*s),E=i/Rt*(.2+.25*k),b=(.25+.3*s)*Math.sin(n*(1.1+1.2*h)*(1+s)+d*2.4);o[d*3]=R,o[d*3+1]=E,o[d*3+2]=(.2+2.6*p)*(1+b)}return o}const Xs=.22,$s=.3,qt=(n,t,a)=>{const l=Math.sin(n*12.9898+t*78.233+a*37.719)*43758.5453;return l-Math.floor(l)};function Ks(n){const t=[];for(let a=0;a<Math.round(n.particleCount);a++){const l=a+1,s=c=>l*c%1,r=s(.5497004779);t.push({index:l,column:(s(.7548776662)*2-1)*.92,heading:s(.7548776662)*2*Math.PI,pace:.35+.72*Math.sqrt(s(.8191725134)),drift:15+50*s(.6710436067),sway:3+11*s(.4142135624),swayRate:2.5+3.5*s(.7320508076),twinkleRate:8+12*s(.2360679775),phase:s(.6180339887)*2*Math.PI,life:n.particleLife*(.4+.6*s(.6457513111)),size:n.particleSize*(.55+.45*r*r),brightness:.3+.7*s(.6055512755),hop:.16+.14*s(.1231056256),hopOffset:s(.472135955)})}return t}function Ys(n,t,a,l,s={x:0,y:0,a:0}){const r=.5+.5*Math.sin(t.time*n.twinkleRate+n.phase),c=n.brightness*(.7+.3*r),i=Math.min(Math.max(l.particleSpread,0),1),o=a.x+a.w/2,d=a.y+a.h/2;if(!t.launched){const g=t.time/n.hop+n.hopOffset,v=Math.floor(g),S=g-v,T=ke(0,.25,S)*(1-ke(.55,1,S)),N=1-ke(l.anticipation*.75,l.anticipation,t.time),B=t.sparkle*T*N*c*l.gatherDots;if(t.ring){const M=qt(n.index,v,1)*2*Math.PI,le=Math.min(a.w,a.h)/2+l.particleGap+l.particleFlight,me=le+Math.max(l.particleReach-le,0)*qt(n.index,v,2)-l.particleFlight*S*S;return s.x=o+Math.cos(M)*me,s.y=d+Math.sin(M)*me,s.a=B,s}const P=(t.sideways?a.h:a.w)/2,x=(t.sideways?a.w:a.h)/2,j=(qt(n.index,v,1)*2-1)*(P+24),O=l.particleGap+l.particleFlight,I=O+Math.max(l.particleReach-O,0)*qt(n.index,v,2),ue=Math.min(a.w,a.h)/2,J=x+I,te=Math.min(Math.max(j,-P+ue),P-ue),L=t.sideways?o+J:o+j,ce=t.sideways?d+j:d-J,$=(t.sideways?o+x:o+te)-L,ie=(t.sideways?d+te:d-x)-ce,he=Math.max(Math.hypot($,ie),1),K=l.particleFlight*S*S;return s.x=L+$/he*K,s.y=ce+ie/he*K,s.a=B,s}const p=(1-ke(n.life*.55,n.life,t.flying))*c,k=n.sway*Math.sin(n.swayRate*t.flying+n.phase)*Math.min(t.flying/.25,1);if(t.ring){const g=Math.min(a.w,a.h)/2,v=g+((t.radius-g)*n.pace+n.drift*t.flying)*i,S=Math.cos(n.heading),T=Math.sin(n.heading);return s.x=t.ox+S*v-T*k,s.y=t.oy+T*v+S*k,s.a=p,s}const R=Math.min(a.w,a.h)/2,E=1+Xs*t.moved*n.pace*i,b=n.column*(t.sideways?a.h:a.w)/2*E+k,A=(R+(t.radius-R)*n.pace*i)*(1-$s*n.column*n.column)+n.drift*t.flying*i,y=Math.cos(t.tilt),f=Math.sin(t.tilt);return s.x=t.ox+y*b+f*A,s.y=t.oy+f*b-y*A,s.a=p,s}function ga(n){const t=o=>{const d=o/255;return d<=.04045?d/12.92:Math.pow((d+.055)/1.055,2.4)},[a,l,s]=[t(n[0]),t(n[1]),t(n[2])],r=Math.cbrt(.4122214708*a+.5363325363*l+.0514459929*s),c=Math.cbrt(.2119034982*a+.6806995451*l+.1073969566*s),i=Math.cbrt(.0883024619*a+.2817188376*l+.6299787005*s);return[.2104542553*r+.793617785*c-.0040720468*i,1.9779984951*r-2.428592205*c+.4505937099*i,.0259040371*r+.7827717662*c-.808675766*i]}const xa=`#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,Zs=`#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uStep;
uniform float uSigma;
out vec4 outColor;
void main() {
  float r = ceil(uSigma * 3.0);
  vec4 acc = vec4(0.0);
  float wsum = 0.0;
  for (float i = -48.0; i <= 48.0; i += 1.0) {
    if (abs(i) > r) continue;
    float w = exp(-0.5 * i * i / (uSigma * uSigma));
    acc += texture(uTex, vUv + uStep * i) * w;
    wsum += w;
  }
  outColor = acc / wsum;
}`,Qs=`#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform float uLod;
out vec4 outColor;
void main() { outColor = textureLod(uTex, vUv, uLod); }`,Js=`#version 300 es
precision highp float;
uniform vec2 uSize;
uniform vec2 uPx;
uniform float uF[19];
uniform sampler2D uC0;
uniform sampler2D uC1;
uniform sampler2D uC2;
uniform sampler2D uR0;
uniform sampler2D uR1;
uniform sampler2D uR2;
uniform int uContent;
uniform int uRevealed;
uniform int uLens;
uniform int uLive;
uniform int uSame;
uniform int uRound;
uniform float uFloor;
uniform float uRelease;
uniform float uAmplitude;
uniform float uLensWidth;
uniform float uAberration;
uniform float uBlur;
uniform float uBlurAhead;
uniform float uBlurBehind;
uniform float uNear;
uniform vec3 uPal[9];
uniform int uPalCount;
uniform vec3 uAhead;
uniform vec3 uBehind;
uniform float uLead;
uniform float uTail;
uniform float uStrength;
uniform float uRimWidth;
uniform float uRimSoftness;
uniform float uCorner;
uniform float uUneven;
uniform float uPulse;
uniform float uHairW;
uniform float uHairO;
uniform float uHairWhite;
uniform float uLight;
uniform vec3 uLumps[${Rt}];
out vec4 outColor;

const float coverZone = ${Qt.toFixed(1)};
const float PI = 3.14159265;

struct Field { float d; vec2 n; vec2 q; vec2 raw; float g; };

float heldAt(vec2 p) {
  if (uF[16] <= 0.0) return 1.0;
  return smoothstep(uF[16] * 0.9, uF[16] * 1.8, length(p - vec2(uF[0], uF[1])));
}

Field fieldAt(vec2 p) {
  vec2 raw = p - vec2(uF[0], uF[1]);
  float cs = cos(uF[14]), sn = sin(uF[14]);
  vec2 q = vec2(cs * raw.x + sn * raw.y, -sn * raw.x + cs * raw.y);
  float spine = uF[2], radius = uF[3], squash = uF[4], time = uF[5], swell = uF[7];
  float mx = q.x * squash;
  vec2 v = vec2(max(abs(mx) - spine, 0.0), q.y);
  float l = max(length(v), 1e-3);
  vec2 grad = vec2(v.x * sign(q.x) * squash, v.y) / l;
  float g = max(length(grad), 1e-3);
  float bend;
  if (uF[15] > 0.5) {
    float a = atan(q.y, q.x);
    bend = 0.62 * sin(2.0 * a + time * 1.1) + 0.38 * sin(3.0 * a - time * 1.5 + 1.7);
  } else {
    float s = mx * 0.0058;
    bend = 0.62 * sin(s + time * 1.1) + 0.38 * sin(s * 2.1 - time * 1.5 + 1.7);
  }
  vec2 n = grad / g;
  Field o;
  o.d = (l - radius) / g + swell * bend;
  o.n = vec2(cs * n.x - sn * n.y, sn * n.x + cs * n.y);
  o.q = q;
  o.raw = raw;
  o.g = g;
  return o;
}

/* The progressive blur, as the stacked blurred copies: near over sharp, far
   over that, each taking over where the last ends.

   Every read names its level. These calls sit inside branches that differ
   from one pixel to the next, where the derivatives a plain texture() picks
   its mip level from are undefined: along each branch's boundary it would
   read a far smaller level, and draw the boundary as a thin dotted line. */
vec3 side(sampler2D a, sampler2D b, sampler2D c, vec2 s, float tn, float tf) {
  vec2 uv = clamp(s, vec2(0.5), uSize - 0.5) / uSize;
  vec3 col = textureLod(a, uv, 0.0).rgb;
  if (tn > 0.0) col = mix(col, textureLod(b, uv, 0.0).rgb, tn);
  if (tf > 0.0) col = mix(col, textureLod(c, uv, 0.0).rgb, tf);
  return col;
}

const vec3 spectrum[5] = vec3[5](
  vec3(0.571, 0.0, 0.0), vec3(0.343, 0.206, 0.0), vec3(0.086, 0.588, 0.086), vec3(0.0, 0.206, 0.343), vec3(0.0, 0.0, 0.571)
);

vec3 lensed(int which, vec2 s, vec2 split, float tn, float tf) {
  if (dot(split, split) < 0.0625) {
    return which == 0 ? side(uC0, uC1, uC2, s, tn, tf) : side(uR0, uR1, uR2, s, tn, tf);
  }
  vec3 o = vec3(0.0);
  for (int i = 0; i < 5; i++) {
    float along = float(i) / 4.0 * 2.0 - 1.0;
    vec3 c = which == 0 ? side(uC0, uC1, uC2, s + split * along, tn, tf) : side(uR0, uR1, uR2, s + split * along, tn, tf);
    o += c * spectrum[i];
  }
  return o;
}

float continuousRectSDF(vec2 p, vec2 halfSize, float radius) {
  float a = min(radius * 1.528665, min(halfSize.x, halfSize.y));
  vec2 q = abs(p) - (halfSize - a);
  if (q.x <= 0.0 || q.y <= 0.0) return max(abs(p.x) - halfSize.x, abs(p.y) - halfSize.y);
  const float n = 3.26;
  vec2 u = q / a;
  float norm = pow(pow(u.x, n) + pow(u.y, n), 1.0 / n);
  vec2 gg = pow(u / max(norm, 1e-4), vec2(n - 1.0));
  return (norm - 1.0) * a / max(length(gg), 1e-3);
}

/* The area's edge: the continuous corners of an iOS screen, or the circular
   ones CSS draws. */
float edgeSDF(vec2 p, vec2 halfSize, float radius) {
  if (uRound == 0) return continuousRectSDF(p, halfSize, radius);
  float r = min(radius, min(halfSize.x, halfSize.y));
  vec2 q = abs(p) - (halfSize - r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec2 perimeterAt(vec2 p, vec2 halfSize, float r) {
  float ex = max(halfSize.x - r, 0.0);
  float ey = max(halfSize.y - r, 0.0);
  float arc = 0.5 * PI * r;
  float P = 4.0 * (ex + ey + arc);
  float ax = abs(p.x), ay = abs(p.y);
  if (ax > ex && ay > ey) {
    vec2 v = p - vec2(sign(p.x) * ex, sign(p.y) * ey);
    float a, base;
    if (p.x >= 0.0 && p.y < 0.0) { a = atan(v.x, -v.y); base = ex; }
    else if (p.x >= 0.0) { a = atan(v.y, v.x); base = ex + arc + 2.0 * ey; }
    else if (p.y >= 0.0) { a = atan(-v.x, v.y); base = 3.0 * ex + 2.0 * arc + 2.0 * ey; }
    else { a = atan(-v.y, -v.x); base = 3.0 * ex + 3.0 * arc + 4.0 * ey; }
    return vec2(base + r * clamp(a, 0.0, 0.5 * PI), P);
  }
  bool sideHit = ax > ex ? true : (ay > ey ? false : (halfSize.x - ax) < (halfSize.y - ay));
  if (sideHit) return vec2(p.x >= 0.0 ? ex + arc + (p.y + ey) : 3.0 * ex + 3.0 * arc + 2.0 * ey + (ey - p.y), P);
  return vec2(p.y < 0.0 ? (p.x >= 0.0 ? p.x : P + p.x) : ex + 2.0 * arc + 2.0 * ey + (ex - p.x), P);
}

float rimThickness(float s, float P) {
  float t = 0.08;
  for (int i = 0; i < ${Rt}; i++) {
    float ds = s - uLumps[i].x;
    ds -= P * floor(ds / P + 0.5);
    float k = ds / uLumps[i].y;
    t += uLumps[i].z * exp(-k * k);
  }
  return t / 1.0498;
}

float dither(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))) - 0.5; }

vec3 paletteAt(float u) {
  float x = fract(u) * float(uPalCount);
  int i = min(int(x), uPalCount - 1);
  int j = i + 1 == uPalCount ? 0 : i + 1;
  float m = fract(x);
  m = m * m * (3.0 - 2.0 * m);
  return mix(uPal[i], uPal[j], m);
}

vec3 oklabToSRGB(vec3 c) {
  float l = c.x + 0.3963377774 * c.y + 0.2158037573 * c.z;
  float m = c.x - 0.1055613458 * c.y - 0.0638541728 * c.z;
  float s = c.x - 0.0894841775 * c.y - 1.2914855480 * c.z;
  l = l * l * l; m = m * m * m; s = s * s * s;
  vec3 lin = clamp(vec3(
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
  ), 0.0, 1.0);
  return mix(12.92 * lin, 1.055 * pow(lin, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), lin));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uPx.y - gl_FragCoord.y) * (uSize.x / uPx.x);

  if (uLive == 0) {
    outColor = vec4(uRevealed == 1 ? textureLod(uR0, p / uSize, 0.0).rgb : textureLod(uC0, p / uSize, 0.0).rgb, 1.0);
    return;
  }

  Field w = fieldAt(p);
  float energy = uF[6], gravity = uF[10];
  float held = heldAt(p);

  // ─── The two screens, through the swell (waveLens) ───
  vec2 s = p;
  vec2 split = vec2(0.0);
  if (uLens == 1) {
    float u = w.d / (uLensWidth * (w.d > 0.0 ? 0.85 : 1.5));
    float lift = exp(-u * u);
    float r = max(length(w.raw), 1.0);
    vec2 swollen = w.n * energy * uAmplitude * lift * held;
    vec2 inward = w.raw / r;
    s = p - swollen + inward * gravity * exp(-r / 900.0) * held;
    split = (swollen - inward * gravity * exp(-r / 240.0) * held) * uAberration;
  }
  // The progressive blur, read where the pixel is (waveBlurMask).
  float bu = w.d / (w.d > 0.0 ? uBlurAhead : uBlurBehind);
  float radius = energy * uBlur * exp(-bu * bu) * held;
  float tn = clamp(radius / max(uNear, 1e-3), 0.0, 1.0);
  tn = tn * tn * (3.0 - 2.0 * tn);
  float tf = clamp((radius - uNear) / max(uBlur - uNear, 1e-3), 0.0, 1.0);
  tf = tf * tf * (3.0 - 2.0 * tf);

  float cover = 1.0;
  if (uContent == 1 && uF[17] > 0.5) cover = smoothstep(-coverZone, coverZone, w.d);
  if (uContent == 0) cover = 0.0;

  // How much of this pixel the canvas owns. All of it when opaque; over a
  // page, only what the wave changes: where the lens moves, splits or blurs
  // the screen, and where the revealed screen has taken over from the
  // content the page is still showing. Each reaches 1 well before its
  // effect can be seen, so the hand-over to the page has no seam.
  float own = uFloor;
  if (own < 1.0) {
    float moved = max(smoothstep(0.03, 0.4, length(s - p)), smoothstep(0.03, 0.4, length(split)));
    own = max(own, max(moved, smoothstep(0.0, 0.6, radius)));
    // (Ours, for a whole page: behind the front the page itself is the revealed screen already, so
    // the canvas lets go of it uRelease points behind the front. 0: it keeps all of it, as the package does.)
    float kept = uRelease > 0.0 ? smoothstep(-uRelease - 40.0, -uRelease, w.d) : 1.0;
    if (uSame == 0 && uContent == 1) own = max(own, (1.0 - smoothstep(0.9, 1.0, cover)) * kept);
  }

  vec3 col = vec3(0.0);
  if (own > 0.0) {
    if (uSame == 1) {
      col = lensed(0, s, split, tn, tf);
    } else {
      bool showRevealed = uRevealed == 1 && w.d <= coverZone + 6.0 && cover < 1.0;
      if (showRevealed) col = lensed(1, s, split, tn, tf);
      if (cover > 0.0) col = mix(col, lensed(0, s, split, tn, tf), cover);
    }
  }

  // ─── The colour (waveBand) ───
  float d = w.d, time = uF[5], glow = uF[11], rim = uF[13];
  vec2 c = p - uSize * 0.5;
  float inset = max(-edgeSDF(c, uSize * 0.5, uCorner), 0.0);
  bool nearEdge = rim > 0.0 && inset < max(uRimWidth * 2.2 * (1.0 + 1.9 * uUneven), uHairW * 0.5 + 0.75);
  if (glow <= 0.0 && !nearEdge) {
    outColor = vec4((col + dither(gl_FragCoord.xy) / 255.0) * own, own);
    return;
  }
  bool ring = uF[15] > 0.5;
  float turn = atan(w.q.y, w.q.x);
  float along = w.q.x * 0.0068;
  float lobes = ring
    ? 0.5 + 0.5 * sin(2.0 * turn + time * 1.4) * cos(turn - time * 0.7 + 1.2)
    : 0.5 + 0.5 * sin(along * 1.3 + time * 1.4) * cos(along * 0.6 - time * 0.7 + 1.2);
  float bandA = 0.0;
  if (glow > 0.0 && d < uLead) {
    if (d >= 0.0) {
      float k = 1.0 - d / uLead;
      bandA = k * k * k * (k * (k * 6.0 - 15.0) + 10.0);
    } else {
      bandA = pow(1.0 - clamp(-d / (uTail * mix(0.6, 1.3, lobes)), 0.0, 1.0), 2.3);
    }
    bandA *= glow * uStrength * mix(0.6, 1.0, exp(-inset / 140.0)) * held;
  }
  float aroundA = atan(c.y / uSize.y, c.x / uSize.x);
  float rimA = 0.0;
  float hairA = 0.0;
  float shimmer = 0.5;
  if (nearEdge) {
    vec2 edge = perimeterAt(c, uSize * 0.5, uCorner);
    float thickness = 1.0;
    if (uUneven > 0.0) thickness = max(1.0 + (rimThickness(edge.x, edge.y) - 1.0) * uUneven, 0.04);
    float hk = inset / (uRimWidth * thickness);
    float hug = exp(-hk * hk);
    float reached = 1.0 - smoothstep(-uLead * 0.7, uLead * 0.5, d);
    float kept = smoothstep(-uRimSoftness, uRimSoftness, d + (uF[3] - uF[12]) / w.g);
    shimmer = 0.5 + 0.5 * sin(time * 3.4 - edge.x / edge.y * 4.0 * PI);
    rimA = hug * reached * kept * rim * mix(1.0, 0.7 + 0.3 * shimmer, uPulse);
    if (uHairW > 0.0) {
      float line = 1.0 - smoothstep(uHairW * 0.5, uHairW * 0.5 + 0.75, inset);
      float hairKept = smoothstep(-uRimSoftness, uRimSoftness, d + (uF[3] - uF[18]) / w.g);
      hairA = line * reached * hairKept * rim * uHairO
        * mix(0.5, 1.0, smoothstep(0.1, 1.5, thickness))
        * mix(1.0, 0.55 + 0.45 * shimmer, uPulse);
    }
  }
  float a = 1.0 - (1.0 - bandA) * (1.0 - rimA);
  float total = 1.0 - (1.0 - a) * (1.0 - hairA);
  if (total <= 0.0005) {
    outColor = vec4((col + dither(gl_FragCoord.xy) / 255.0) * own, own);
    return;
  }
  float flow = 0.62 + (ring ? turn / (2.0 * PI) : along * 0.2) + time * 0.13 + d * 0.0015 + (ring ? 0.0 : 0.05 * sin(w.q.y * 0.009 + time));
  vec3 lab = paletteAt(flow);
  lab = mix(lab, uAhead, 0.5 * exp(-pow(abs((d - 30.0) / 50.0), 2.0)));
  lab = mix(lab, uBehind, 0.5 * exp(-pow(abs((d + 84.0) / 72.0), 2.0)));
  lab.yz *= 1.22;
  // the near-white core just behind the front: a glow on a dark screen, a milky ring on a light one
  lab = mix(lab, vec3(0.99, 0.0, 0.0), 0.7 * (1.0 - uLight) * exp(-pow(abs((d + 8.0) / 26.0), 2.0)));
  vec3 rimLab = paletteAt(aroundA / (2.0 * PI) + time * (0.12 + 0.25 * uPulse) + inset * 0.0012);
  rimLab.yz *= 1.1;
  lab = mix(lab, rimLab, rimA / (rimA + bandA + 1e-4));
  vec3 rgb = oklabToSRGB(lab);
  if (hairA > 0.0) {
    // the edge line leans to white on a dark surface, to near-black on a light one
    vec3 hair = mix(oklabToSRGB(rimLab), mix(vec3(1.0), vec3(0.05), uLight), uHairWhite * (0.5 + 0.5 * shimmer));
    rgb = (rgb * a * (1.0 - hairA) + hair * hairA) / total;
  }
  float noise = dither(gl_FragCoord.xy) * 2.0 / 255.0;
  // The colour over the screens, as the band view over the transition —
  // premultiplied, so it lies as well over the page where the canvas is clear.
  float over = clamp(total + noise, 0.0, 1.0);
  outColor = vec4(col * own * (1.0 - over) + clamp(rgb + noise, 0.0, 1.0) * over, 1.0 - (1.0 - own) * (1.0 - over));
}`,ei=`#version 300 es
in vec3 aDot;
uniform vec2 uSize;
uniform float uPoint;
out float vA;
void main() {
  vec2 clip = vec2(aDot.x / uSize.x * 2.0 - 1.0, 1.0 - aDot.y / uSize.y * 2.0);
  gl_Position = vec4(clip, 0.0, 1.0);
  gl_PointSize = uPoint;
  vA = aDot.z;
}`,ti=`#version 300 es
precision highp float;
in float vA;
uniform float uScale;
uniform float uPoint;
uniform float uLight;
out vec4 outColor;
void main() {
  float a = fract(vA);
  float size = floor(vA) / 10.0;
  float r = length(gl_PointCoord - 0.5) * uPoint;
  float edge = size * uScale * 0.5;
  float cov = clamp(edge - r + 0.5, 0.0, 1.0);
  // white particles on a dark surface, near-black on a light one
  outColor = vec4(mix(vec3(1.0), vec3(0.05), uLight) * a * cov, a * cov);
}`;function Wa(n,t,a){const l=n.createShader(t);if(n.shaderSource(l,a),n.compileShader(l),!n.getShaderParameter(l,n.COMPILE_STATUS))throw new Error(`${t===n.VERTEX_SHADER?"vertex":"fragment"} shader: ${n.isContextLost()?"context lost":n.getShaderInfoLog(l)}`);return l}function Vt(n,t,a){const l=n.createProgram();if(n.attachShader(l,Wa(n,n.VERTEX_SHADER,t)),n.attachShader(l,Wa(n,n.FRAGMENT_SHADER,a)),n.bindAttribLocation(l,0,"aPos"),n.bindAttribLocation(l,0,"aDot"),n.linkProgram(l),!n.getProgramParameter(l,n.LINK_STATUS))throw new Error(n.getProgramInfoLog(l)||"link");const s=new Map;return{p:l,loc:c=>(s.has(c)||s.set(c,n.getUniformLocation(l,c)),s.get(c))}}const ai=["uC0","uC1","uC2","uR0","uR1","uR2"],lt=7;function qa(n){const t=n;return{w:t.naturalWidth||t.videoWidth||t.displayWidth||t.width||1,h:t.naturalHeight||t.videoHeight||t.displayHeight||t.height||1}}class ni{constructor(t,a={}){this.canvas=t,this.alpha=!!a.alpha;const l=t.getContext("webgl2",{antialias:!1,premultipliedAlpha:!0,alpha:this.alpha,depth:!1,stencil:!1,preserveDrawingBuffer:!1});if(this.ok=!!l,this.gl=l,!l){this.quad=this.dots=null,this.main=this.blur=this.copy=this.dot=null;return}this.main=Vt(l,xa,Js),this.blur=Vt(l,xa,Zs),this.copy=Vt(l,xa,Qs),this.dot=Vt(l,ei,ti),this.quad=l.createBuffer(),l.bindBuffer(l.ARRAY_BUFFER,this.quad),l.bufferData(l.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),l.STATIC_DRAW),this.dots=l.createBuffer()}canvas;gl;quad;dots;main;blur;copy;dot;screens={content:null,revealed:null};blank=null;sizePt={w:1,h:1};farBlur=-1;field=new Float32Array(19);dotsSize=0;pal=new Float32Array(27);palKey=null;ahead=new Float32Array(3);behind=new Float32Array(3);alpha;ok;get lost(){return!this.ok||this.gl.isContextLost()}get maxTextureSize(){return this.ok?this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE):0}has(t){return!!this.screens[t]}texture(t,a,l,s=!1){const r=this.gl,c=r.createTexture();return r.bindTexture(r.TEXTURE_2D,c),r.pixelStorei(r.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),l?r.texImage2D(r.TEXTURE_2D,0,r.RGBA,r.RGBA,r.UNSIGNED_BYTE,l):r.texImage2D(r.TEXTURE_2D,0,r.RGBA,t,a,0,r.RGBA,r.UNSIGNED_BYTE,null),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,s?r.LINEAR_MIPMAP_LINEAR:r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE),s&&r.generateMipmap(r.TEXTURE_2D),c}target(t,a){const l=this.gl,s=this.texture(t,a),r=l.createFramebuffer();return l.bindFramebuffer(l.FRAMEBUFFER,r),l.framebufferTexture2D(l.FRAMEBUFFER,l.COLOR_ATTACHMENT0,l.TEXTURE_2D,s,0),{tex:s,fb:r,w:t,h:a}}drop(t){t&&(this.gl.deleteTexture(t.tex),this.gl.deleteFramebuffer(t.fb))}quadDraw(t){const a=this.gl;a.useProgram(t.p),a.bindBuffer(a.ARRAY_BUFFER,this.quad),a.enableVertexAttribArray(0),a.vertexAttribPointer(0,2,a.FLOAT,!1,0,0),a.drawArrays(a.TRIANGLE_STRIP,0,4)}blurred(t,a,l,s,r){const c=this.gl,i=a/this.sizePt.w,o=s*i,d=Math.max(1,Math.round(o/5)),h=Math.max(1,Math.round(a/d)),p=Math.max(1,Math.round(l/d));let k=r;(!k||k.w!==h||k.h!==p)&&(this.drop(k),k=this.target(h,p));const R=this.scratch(h,p);c.viewport(0,0,h,p),c.bindFramebuffer(c.FRAMEBUFFER,k.fb),c.activeTexture(c.TEXTURE0),c.bindTexture(c.TEXTURE_2D,t),c.useProgram(this.copy.p),c.uniform1i(this.copy.loc("uTex"),0),c.uniform1f(this.copy.loc("uLod"),Math.log2(d)),this.quadDraw(this.copy);const E=o/d;return c.useProgram(this.blur.p),c.uniform1i(this.blur.loc("uTex"),0),c.uniform1f(this.blur.loc("uSigma"),Math.max(E,.01)),c.bindFramebuffer(c.FRAMEBUFFER,R.fb),c.bindTexture(c.TEXTURE_2D,k.tex),c.uniform2f(this.blur.loc("uStep"),1/h,0),this.quadDraw(this.blur),c.bindFramebuffer(c.FRAMEBUFFER,k.fb),c.bindTexture(c.TEXTURE_2D,R.tex),c.uniform2f(this.blur.loc("uStep"),0,1/p),this.quadDraw(this.blur),c.bindFramebuffer(c.FRAMEBUFFER,null),k}scratches=new Map;scratch(t,a){const l=`${t}x${a}`;let s=this.scratches.get(l);return s||(s=this.target(t,a),this.scratches.set(l,s)),s}setScreen(t,a,l,s,r="content"){if(!this.ok)return;const c=this.gl,{w:i,h:o}=qa(t);this.sizePt.w=a,this.sizePt.h=l;let d=this.screens[r];d&&(d.w!==i||d.h!==o)&&(this.dropScreen(d),d=null),d?(c.bindTexture(c.TEXTURE_2D,d.sharp),c.pixelStorei(c.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),c.texImage2D(c.TEXTURE_2D,0,c.RGBA,c.RGBA,c.UNSIGNED_BYTE,t),c.generateMipmap(c.TEXTURE_2D)):d={sharp:this.texture(i,o,t,!0),near:null,far:null,w:i,h:o},d.near=this.blurred(d.sharp,d.w,d.h,lt,d.near),d.far=this.blurred(d.sharp,d.w,d.h,Math.max(s,lt),d.far),this.screens[r]=d,this.farBlur=s}setSize(t,a){this.sizePt.w=Math.max(t,1),this.sizePt.h=Math.max(a,1)}clearScreen(t){this.ok&&(this.dropScreen(this.screens[t]),this.screens[t]=null)}dropScreen(t){t&&(this.gl.deleteTexture(t.sharp),this.drop(t.near),this.drop(t.far))}patchScreen(t,a,l,s){if(!this.ok)return;const r=this.screens[t];if(!r)return;const{w:c,h:i}=qa(a);if(l<0||s<0||l+c>r.w||s+i>r.h)return;const o=this.gl;o.bindTexture(o.TEXTURE_2D,r.sharp),o.pixelStorei(o.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),o.texSubImage2D(o.TEXTURE_2D,0,l,s,o.RGBA,o.UNSIGNED_BYTE,a),o.generateMipmap(o.TEXTURE_2D)}reblur(t){if(!this.ok)return;const a=this.screens[t];a&&(a.near=this.blurred(a.sharp,a.w,a.h,lt,a.near),a.far=this.blurred(a.sharp,a.w,a.h,Math.max(this.farBlur,lt),a.far))}setBlur(t){if(!(!this.ok||t===this.farBlur)){this.farBlur=t;for(const a of[this.screens.content,this.screens.revealed])a&&(a.far=this.blurred(a.sharp,a.w,a.h,Math.max(t,lt),a.far))}}clear(){if(!this.ok)return;const t=this.gl;t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,this.canvas.width,this.canvas.height),t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT)}blankTexture(){if(!this.blank){const t=this.gl;this.blank=t.createTexture(),t.bindTexture(t.TEXTURE_2D,this.blank),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,1,1,0,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array(4)),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.NEAREST)}return this.blank}render(t,a,l,s,r={}){if(!this.ok)return;const c=this.screens.content;if(!c&&!this.alpha)return;if(!t&&this.alpha){this.clear();return}const i=r.same?c:this.screens.revealed??c,o=this.gl,d=this.canvas.width,h=this.canvas.height;o.bindFramebuffer(o.FRAMEBUFFER,null),o.viewport(0,0,d,h),o.disable(o.BLEND);const p=this.main;o.useProgram(p.p);const k=c?null:this.blankTexture();for(let v=0;v<6;v++){const S=v<3?c:i,T=S?v%3===0?S.sharp:v%3===1?S.near.tex:S.far.tex:k;o.activeTexture(o.TEXTURE0+v),o.bindTexture(o.TEXTURE_2D,T),o.uniform1i(p.loc(ai[v]),v)}o.uniform2f(p.loc("uSize"),this.sizePt.w,this.sizePt.h),o.uniform2f(p.loc("uPx"),d,h);const R=!!t;if(o.uniform1i(p.loc("uLive"),R?1:0),!t){o.uniform1i(p.loc("uRevealed"),0),this.quadDraw(p);return}const E=c?Math.min(Math.max(r.gain??1,0),1):0,b=t.energy*E,A=t.gravity*E,y=this.field;y[0]=t.ox,y[1]=t.oy,y[2]=t.spine,y[3]=t.radius,y[4]=t.squash,y[5]=t.time,y[6]=b,y[7]=t.swell,y[8]=t.width,y[9]=t.height,y[10]=A,y[11]=t.glow,y[12]=t.clearRadius,y[13]=t.rim,y[14]=t.tilt,y[15]=t.ring?1:0,y[16]=t.hold,y[17]=t.launched?1:0,y[18]=t.hairClearRadius,o.uniform1fv(p.loc("uF"),y);const f=b>0;o.uniform1i(p.loc("uContent"),t.hasCleared?0:1),o.uniform1i(p.loc("uRevealed"),t.launched?1:0),o.uniform1i(p.loc("uLens"),f||A>0?1:0),o.uniform1i(p.loc("uSame"),r.same||i===c?1:0),o.uniform1i(p.loc("uRound"),r.round?1:0),o.uniform1f(p.loc("uFloor"),Math.min(Math.max(r.floor??(this.alpha?0:1),0),1)),o.uniform1f(p.loc("uRelease"),Math.max(r.release??0,0)),o.uniform1f(p.loc("uAmplitude"),a.amplitude),o.uniform1f(p.loc("uLensWidth"),a.lensWidth),o.uniform1f(p.loc("uAberration"),a.aberration),o.uniform1f(p.loc("uBlur"),f?Math.max(a.blur,lt):0),o.uniform1f(p.loc("uBlurAhead"),a.blurAhead),o.uniform1f(p.loc("uBlurBehind"),a.blurBehind),o.uniform1f(p.loc("uNear"),lt);const g=Math.min(a.palette.colors.length,9);if(this.palKey!==a.palette){this.palKey=a.palette;for(let v=0;v<g;v++)this.pal.set(ga(a.palette.colors[v]),v*3);this.ahead.set(ga(a.palette.ahead)),this.behind.set(ga(a.palette.behind))}if(o.uniform3fv(p.loc("uPal"),this.pal),o.uniform1i(p.loc("uPalCount"),Math.max(g,1)),o.uniform3fv(p.loc("uAhead"),this.ahead),o.uniform3fv(p.loc("uBehind"),this.behind),o.uniform1f(p.loc("uLead"),a.lead),o.uniform1f(p.loc("uTail"),a.tail),o.uniform1f(p.loc("uStrength"),a.strength),o.uniform1f(p.loc("uRimWidth"),a.rimWidth),o.uniform1f(p.loc("uRimSoftness"),a.rimSoftness),o.uniform1f(p.loc("uCorner"),a.cornerRadius),o.uniform1f(p.loc("uUneven"),a.rimUnevenness),o.uniform1f(p.loc("uPulse"),a.rimPulse),o.uniform1f(p.loc("uHairW"),a.hairlineWidth),o.uniform1f(p.loc("uHairO"),a.hairlineOpacity),o.uniform1f(p.loc("uHairWhite"),a.hairlineWhite),o.uniform1f(p.loc("uLight"),r.light?1:0),o.uniform3fv(p.loc("uLumps"),l),this.quadDraw(p),s&&s.count>0){const v=this.dot;o.enable(o.BLEND),o.blendFunc(o.ONE,o.ONE_MINUS_SRC_ALPHA),o.useProgram(v.p),o.uniform2f(v.loc("uSize"),this.sizePt.w,this.sizePt.h);const S=d/this.sizePt.w;o.uniform1f(v.loc("uScale"),S),o.uniform1f(v.loc("uLight"),r.light?1:0),o.uniform1f(v.loc("uPoint"),Math.ceil((a.particleSize+1)*S)+2),o.bindBuffer(o.ARRAY_BUFFER,this.dots),this.dotsSize<s.data.length&&(o.bufferData(o.ARRAY_BUFFER,s.data.byteLength,o.DYNAMIC_DRAW),this.dotsSize=s.data.length),o.bufferSubData(o.ARRAY_BUFFER,0,s.data,0,s.count*3),o.enableVertexAttribArray(0),o.vertexAttribPointer(0,3,o.FLOAT,!1,0,0),o.drawArrays(o.POINTS,0,s.count),o.disable(o.BLEND)}}prime(t,a,l,s,r={}){if(!this.ok)return;const c=this.gl;c.enable(c.SCISSOR_TEST),c.scissor(0,0,1,1),this.render(t,a,l,s,r),c.disable(c.SCISSOR_TEST),this.clear()}dispose(){if(!this.ok)return;const t=this.gl;this.dropScreen(this.screens.content),this.dropScreen(this.screens.revealed),this.screens={content:null,revealed:null},this.blank&&t.deleteTexture(this.blank),this.blank=null;for(const a of this.scratches.values())this.drop(a);this.scratches.clear();for(const a of[this.main,this.blur,this.copy,this.dot])t.deleteProgram(a.p);t.deleteBuffer(this.quad),t.deleteBuffer(this.dots)}}const si=["top","bottom","left","right","center"],Sn={look:"wave",wave:{},letGo:240,from:"top",colors:null,edge:0,tones:1,soft:0,dusk:0,wake:600,line:30,dots:.5,linger:.5,drag:.2,dragCurve:3,dragHaze:1,warm:3e3,gather:1500,hold:1.35,strike:1.8,sink:0,beat:0,snap:700,ripple:1,rippleRun:900,release:1200,run:1700,ramp:140,peek:.08,tight:15,curve:.4,alpha:1.1,brightness:1.8,dim:1.8,swell:.3,palette:{a:[.3868,.4775,.9051],b:[.3987,.2431,.0931],c:[.5,.5,.5],d:[.4333,.0268,.7671]}},ii=`
html[data-sweep] { view-transition-name: root !important; }
html[data-sweep] [data-sweep-unnamed] { view-transition-name: none !important; }
html[data-sweep] [data-glass-gather] { view-transition-name: sweep-lean !important; }
html[data-sweep] [data-sweep-band] { view-transition-name: sweep-band !important; }
html[data-sweep] [data-sweep-kept] { view-transition-name: sweep-keep !important; }
@keyframes sweep-hold { from { opacity: 1; } to { opacity: 1; } }
html[data-sweep]::view-transition { pointer-events: none; }
html[data-sweep]::view-transition-group(*) { animation: sweep-hold 86400s linear both; }
html[data-sweep]::view-transition-image-pair(*) { isolation: auto; }
html[data-sweep]::view-transition-old(*),
html[data-sweep]::view-transition-new(*) { animation: none; mix-blend-mode: normal; opacity: 1; }
html[data-sweep]::view-transition-old(root) { z-index: 2; }
html[data-sweep]::view-transition-new(root) { z-index: 1; }
html[data-sweep]::view-transition-group(sweep-lean) { z-index: 2147483645; }
html[data-sweep]::view-transition-group(sweep-band) { z-index: 2147483646; }
html[data-sweep]::view-transition-group(sweep-keep) { z-index: 2147483647; }
html[data-sweep]::view-transition-old(sweep-lean),
html[data-sweep]::view-transition-old(sweep-band),
html[data-sweep]::view-transition-old(sweep-keep) { display: none; }
html[data-sweep]::view-transition-old(sweep-keep):only-child { display: block; }
`,Rn=200,Jt=["pointerdown","wheel","keydown"],oi=`
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }`,ri=`
precision mediump float;
uniform vec2  uRes;
uniform float uTime;
uniform float uProgress;    // 0..1 along the travel
uniform float uAlpha;
uniform float uTight;
uniform vec2  uTravel;      // where the crest starts and ends, in screens from the side it leaves
uniform float uFrom;        // 0 top, 1 bottom, 2 left, 3 right, 4 a ring from uOrigin
uniform vec2  uOrigin;      // where the ring opens, in pixels from the top left corner
uniform float uEdge;        // how far in from the edges its colour is left, in pixels (0: none)
uniform float uWake;        // how long the wake behind the front is, in pixels (0: a crest)
uniform float uLine;        // how thick the pale line at the front is, in pixels
uniform float uDots;        // how many specks of light the wake carries, 0..1
uniform float uDpr;
uniform float uLinger;      // how far past an edge the front is when its colour has gone, in screens
uniform vec4  uUnder;       // what a ring comes out from under: its centre and half size, in pixels (no size: nothing)
uniform float uUnderR;      // its corner radius, in pixels
uniform float uUnderA;      // 0..1, how much of it is still kept clear of the band
uniform float uDusk;        // 0..1, how much the page away from uOrigin darkens (while it leans in)
uniform float uTones;       // how far the colours run across the band and along it
uniform float uStops;       // 1: four colours of its own, 0: the palette
uniform vec3  uC0;
uniform vec3  uC1;
uniform vec3  uC2;
uniform vec3  uC3;
uniform float uHue;
uniform float uBrightness;
uniform float uSwell;
uniform float uCurve;       // how far the ends trail the middle, in screen heights
uniform float uCenter;      // where the curve centres, 0..1 across
uniform vec3  uPalA;
uniform vec3  uPalB;
uniform vec3  uPalC;
uniform vec3  uPalD;

#define PI 3.14159265359

vec3 pal(float t) {
  if (uStops < 0.5) return uPalA + uPalB * cos(2.0 * PI * (uPalC * t + uPalD));
  // Four colours in a ring, each run into the next.
  float f = fract(t) * 4.0;
  float k = smoothstep(0.0, 1.0, fract(f));
  if (f < 1.0) return mix(uC0, uC1, k);
  if (f < 2.0) return mix(uC1, uC2, k);
  if (f < 3.0) return mix(uC2, uC3, k);
  return mix(uC3, uC0, k);
}

// The page under the band darkens a little while it leans in, least at the point it leans towards.
vec4 dusked(vec4 c) {
  if (uDusk <= 0.0) return c;
  vec2 at = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float near = exp(-distance(at, uOrigin) / (0.45 * min(uRes.x, uRes.y)));
  return vec4(c.rgb, c.a + (1.0 - c.a) * uDusk * (1.0 - near));
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 s = vec2(uv.x, 1.0 - uv.y);   // from the top left corner
  // What a ring comes out from under is left clear: the band is drawn around it, not over it.
  float clear = 1.0;
  if (uUnder.z > 0.0) {
    vec2 q = abs(s * uRes - uUnder.xy) - uUnder.zw + uUnderR;
    float edge = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uUnderR;
    clear = mix(1.0, smoothstep(-0.5 * uDpr, 0.5 * uDpr, edge), uUnderA);
  }
  float pos = uTravel.x + uProgress * (uTravel.y - uTravel.x);
  float cross = s.x;
  float unit = uRes.y;   // what d is measured in, in pixels
  float d;
  if (uFrom > 3.5) {
    // A ring: how far out from where it opened, in screen heights.
    d = distance(s * uRes, uOrigin) / uRes.y - pos;
  } else {
    // A band: away from the side it leaves, down the screen from the top.
    bool sideways = uFrom > 1.5;
    float axis = sideways ? s.x : s.y;
    if (sideways) cross = s.y;
    if (mod(uFrom, 2.0) > 0.5) axis = 1.0 - axis;
    float shape = sideways ? uRes.x / uRes.y : uRes.y / uRes.x;
    if (sideways) unit = uRes.x;

    // The ends trail the middle on a parabola.
    float c = (cross - uCenter) / 0.5;
    float cc = clamp(c, -1.0, 1.0);
    d = axis - pos + uCurve * cc * cc;
    // Measured square to the band, not along its travel: its slanted ends would come out thinner.
    // Past the end of the curve (a band centred on something near a side of the screen runs
    // straight from there on) the measure is let go over a quarter of the screen, not at once:
    // the band would change its width along a line.
    float bend = 2.0 * uCurve * cc / 0.5 * (1.0 - smoothstep(1.0, 1.5, abs(c))) * shape;
    d /= sqrt(1.0 + bend * bend);
  }
  if (uWake > 0.5 && uStops > 0.5) {
    // A front with a wake. From the front back: a pale line, the light colour, the vivid one,
    // then the deep one thinning out; ahead of it, a faint dark haze.
    float far = d * unit;
    vec2 at = s * uRes;
    float turn = uFrom > 3.5 ? atan(at.y - uOrigin.y, at.x - uOrigin.x) / (2.0 * PI) : cross;
    float uneven = 1.0 + uTones * (sin(turn * 2.0 * PI * 3.0 + uTime * 0.6) * 0.18 + sin(turn * 2.0 * PI * 7.0 - uTime * 0.4) * 0.08);
    float b = max(-far, 0.0) / (uWake * uneven);
    float a = max(far, 0.0) / (uWake * 0.3);
    vec3 wakeCol = b < 0.07 ? mix(uC3, uC2, b / 0.07) : b < 0.22 ? mix(uC2, uC1, (b - 0.07) / 0.15) : mix(uC1, uC0, clamp((b - 0.22) / 0.4, 0.0, 1.0));
    float wakeA = step(far, 0.0) * min(0.9 * exp(-b * 4.5) + 0.35 * (1.0 - smoothstep(0.35, 1.0, b)), 1.0);
    float hazeA = step(0.0, far) * 0.45 * exp(-a * a * 1.6);
    vec3 rgb = uC0 * 0.45 * hazeA + wakeCol * wakeA;
    float alpha = hazeA + wakeA;

    // Specks of light in the wake, each in a cell of its own, coming and going.
    vec2 cell = floor(at / (16.0 * uDpr));
    float h = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
    vec2 spot = (cell + 0.2 + 0.6 * vec2(fract(h * 17.0), fract(h * 71.0))) * 16.0 * uDpr;
    float speck = step(1.0 - uDots * 0.35, h) * (1.0 - smoothstep(0.5 * uDpr, 1.5 * uDpr, distance(at, spot)));
    speck *= (0.5 + 0.5 * sin(uTime * 3.0 + h * 40.0)) * step(far, 0.0) * (1.0 - smoothstep(0.1, 1.0, b));
    rgb = rgb * (1.0 - speck) + vec3(speck);
    alpha = alpha * (1.0 - speck) + speck;

    // The colour it leaves on the edges of the screen: pale as it arrives, then vivid, then deep, then gone.
    float behindIt = max(-d, 0.0);
    float inset = min(min(at.x, uRes.x - at.x), min(at.y, uRes.y - at.y)) / max(uEdge, 1.0);
    float age = clamp(behindIt / uLinger, 0.0, 1.0);
    vec3 rimCol = age < 0.12 ? mix(uC3, uC2, age / 0.12) : age < 0.4 ? mix(uC2, uC1, (age - 0.12) / 0.28) : mix(uC1, uC0, (age - 0.4) / 0.6);
    rimCol = mix(rimCol, uC0, clamp(inset * 0.6, 0.0, 1.0));
    float rimA = exp(-inset * inset) * smoothstep(0.0, 0.04, behindIt) * (1.0 - smoothstep(0.55, 1.0, age)) * step(0.5, uEdge);
    rgb = rgb * (1.0 - rimA) + rimCol * rimA;
    alpha = alpha * (1.0 - rimA) + rimA;

    // The line at the front, over all of it.
    float line = 0.85 * exp(-far * far / (uLine * uLine));
    rgb = rgb * (1.0 - line) + mix(uC3, vec3(1.0), 0.6) * line;
    alpha = alpha * (1.0 - line) + line;

    float k = min(uAlpha, 1.0);
    gl_FragColor = dusked(vec4(rgb * uBrightness * k, alpha * k) * clear);
    return;
  }

  float band = exp(-d * d * uTight);

  // The slope of the crest, as if it stood up from the page: the colours turn with it.
  float slope = -2.0 * d * uTight * band;
  vec3 N = normalize(vec3(0.0, -slope * 0.18, 1.0));

  // A short, faint wake behind the crest, and a halo while it is mid-screen.
  float behind = max(-d, 0.0);
  float trail = smoothstep(0.0, 0.08, behind) * (1.0 - smoothstep(0.12, 0.65, behind)) * 0.10;
  float halo = exp(-d * d * 2.5) * 0.05 * 4.0 * uProgress * (1.0 - uProgress);
  // The colour it leaves on the edges of the screen, where it has passed.
  vec2 px = s * uRes;
  float inset = min(min(px.x, uRes.x - px.x), min(px.y, uRes.y - px.y)) / max(uEdge, 1.0);
  float rim = exp(-inset * inset) * smoothstep(0.0, 0.12, behind) * step(0.5, uEdge);
  float intensity = clamp(max(band, trail) + halo * (1.0 - band) + rim, 0.0, 1.0);

  float ripple = sin(cross * 12.0 + uv.y * 3.0 + uTime * 0.40) * 0.015;
  float t = N.y * 0.08 + uv.y * 0.90 + cross * 0.16 + ripple + uHue + uTime * 0.04;
  // Several tones at once: the colours run across the band, front to back, and drift along it.
  float along = uFrom > 3.5 ? atan(s.y * uRes.y - uOrigin.y, s.x * uRes.x - uOrigin.x) / (2.0 * PI) : cross;
  t += uTones * (d * 2.4 + sin(along * 2.0 * PI * 2.0 + uTime * 0.30) * 0.14 + sin(along * 2.0 * PI * 5.0 - uTime * 0.22) * 0.06);
  // Neighbouring hues run into one another instead of standing in lanes (less so with tones on: they would run into one).
  float near = mix(0.18, 0.05, clamp(uTones, 0.0, 1.0));
  vec3 col = (pal(t) * 0.50 + pal(t - near) * 0.25 + pal(t + near) * 0.25) * uBrightness;

  vec3 H = normalize(normalize(vec3(0.35, 0.55, 0.9)) + vec3(0.0, 0.0, 1.0));
  float fresnel = pow(1.0 - clamp(N.z, 0.0, 1.0), 3.0);
  float spec = pow(clamp(dot(N, H), 0.0, 1.0), 80.0);

  // Weaker as it comes on and as it leaves the screen.
  float entry = mix(0.2, 1.0, 4.0 * uProgress * (1.0 - uProgress));
  float bodyA = intensity * uAlpha * entry;
  float high = band * uAlpha * entry * uSwell;
  vec3 emit = (col * fresnel * 0.55 + vec3(spec) * 1.1) * high;
  gl_FragColor = dusked(vec4(col * bodyA + emit, min(bodyA + (fresnel * 0.4 + spec * 0.9) * high, 1.0)) * clear);
}`;let bt;function li(){if(bt!==void 0)return bt;bt=null;const n=document.createElement("canvas"),t=n.getContext("webgl",{alpha:!0,antialias:!1,premultipliedAlpha:!0,depth:!1,stencil:!1});if(!t)return null;const a=(o,d)=>{const h=t.createShader(o);return h?(t.shaderSource(h,d),t.compileShader(h),h):null},l=a(t.VERTEX_SHADER,oi),s=a(t.FRAGMENT_SHADER,ri),r=t.createProgram();if(!l||!s||!r)return null;if(t.attachShader(r,l),t.attachShader(r,s),t.linkProgram(r),!t.getProgramParameter(r,t.LINK_STATUS))return console.warn("[sweep] the band shader failed to compile",t.getShaderInfoLog(s)),null;t.useProgram(r),t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),t.STATIC_DRAW);const c=t.getAttribLocation(r,"a");t.enableVertexAttribArray(c),t.vertexAttribPointer(c,2,t.FLOAT,!1,0,0);const i={};for(const o of["uRes","uTime","uProgress","uAlpha","uTight","uTravel","uHue","uBrightness","uSwell","uCurve","uCenter","uFrom","uOrigin","uEdge","uWake","uLine","uDots","uDpr","uLinger","uUnder","uUnderR","uUnderA","uDusk","uTones","uStops","uC0","uC1","uC2","uC3","uPalA","uPalB","uPalC","uPalD"])i[o]=t.getUniformLocation(r,o);return n.setAttribute("aria-hidden","true"),n.setAttribute("data-glass-skip",""),n.setAttribute("data-sweep-band",""),n.style.cssText="position:fixed;left:0;top:0;z-index:2147483000;pointer-events:none;margin:0",n.addEventListener("webglcontextlost",()=>{n.remove(),bt=void 0}),jn(),bt={canvas:n,gl:t,at:i,hue:Math.random()*.4,born:performance.now()},bt}function jn(){if(document.querySelector("style[data-sweep-css]"))return;const n=document.createElement("style");n.setAttribute("data-sweep-css",""),n.textContent=ii,document.head.appendChild(n)}function ea(n){const t=document.createTreeWalker(document.documentElement,NodeFilter.SHOW_ELEMENT);let a=t.nextNode();for(;a;){let l=!0;if(!n.has(a)&&!a.hasAttribute("data-glass-gather")&&!a.hasAttribute("data-sweep-band")){const s=getComputedStyle(a),r=s.getPropertyValue("view-transition-name");r&&r!=="none"&&(a.setAttribute("data-sweep-unnamed",""),n.add(a)),l=s.display!=="none"}a=l?t.nextNode():ci(t)}}function ci(n){do if(n.nextSibling())return n.currentNode;while(n.parentNode());return null}function kn(n){for(const t of n)t.removeAttribute("data-sweep-unnamed");n.clear()}let Ft;const di=393*852,ui=9e6,hi={anticipation:0,pull:0,inhale:0,gatherGlow:0,gatherDots:0};function mi(){if(Ft!==void 0)return Ft;Ft=null;const n=document.createElement("canvas"),t=new ni(n,{alpha:!0});if(!t.ok)return null;n.setAttribute("aria-hidden","true"),n.setAttribute("data-glass-skip",""),n.setAttribute("data-sweep-band",""),n.style.cssText="position:fixed;left:0;top:0;z-index:2147483000;pointer-events:none;margin:0";const a=()=>{const s=document.createElement("canvas");return s.setAttribute("aria-hidden","true"),s.setAttribute("data-glass-skip",""),s.style.cssText="position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none",s},l={canvas:n,renderer:t,pictures:[a(),a()],cut:null};n.addEventListener("webglcontextlost",()=>{n.remove();for(const s of l.pictures)s.remove();Ft=void 0}),jn();try{const s=document.createElement("style");s.setAttribute("data-sweep-cut",""),document.head.appendChild(s);const r=s.sheet;r&&(r.insertRule("html[data-sweep]::view-transition-old(root) {}",0),r.insertRule("html[data-sweep]::view-transition-new(sweep-lean) {}",1),l.cut=[r.cssRules[0],r.cssRules[1]])}catch{}return Ft=l,l}const fi=n=>{const[t,a,l]=En(n);return[t*255,a*255,l*255]},Gt=(n,t,a)=>[n[0]+(t[0]-n[0])*a,n[1]+(t[1]-n[1])*a,n[2]+(t[2]-n[2])*a];function pi(n,t){if(n){const[l,s,r,c]=[0,1,2,3].map(i=>fi(n[i%n.length]));return{colors:[s,r,l,c,s,Gt(r,c,.5),Gt(s,l,.5)],ahead:c,behind:l}}const a=l=>[0,1,2].map(s=>se(t.a[s]+t.b[s]*Math.cos(2*Math.PI*(t.c[s]*l+t.d[s])))*255);return{colors:[0,1,2,3,4,5,6].map(l=>a(l/7)),ahead:Gt(a(.2),[255,255,255],.45),behind:Gt(a(.7),[0,0,0],.3)}}let ct=null;function gi(n){if(!ct){const r=document.createElement("canvas");r.width=r.height=1,ct=r.getContext("2d",{willReadFrequently:!0})}if(!ct)return!1;ct.clearRect(0,0,1,1),ct.fillStyle=n,ct.fillRect(0,0,1,1);const[t,a,l]=ct.getImageData(0,0,1,1).data,s=r=>(r/=255)<=.04045?r/12.92:Math.pow((r+.055)/1.055,2.4);return .2126*s(t)+.7152*s(a)+.0722*s(l)>.3}function xi({point:n,keep:t,under:a,span:l,above:s,work:r,change:c,S:i,from:o,colors:d,taken:h,engine:p,w:k}){dt=!0;const R=t instanceof HTMLElement?t:null,E=R?.contains(document.activeElement)?document.activeElement:null;R&&(R.inert=!0);const b=()=>{!R||!R.inert||(R.inert=!1,E?.isConnected&&document.activeElement===document.body&&E.focus({preventScroll:!0}))},{canvas:A,renderer:y,pictures:f}=k,g=document.documentElement,v=innerWidth,S=innerHeight,T=h?.lean.canvas.isConnected?h:null,N=!T;let B=T?T.lean:N?null:An(n,l,t,s);const P=T?.gather??0,x=T?.haze??0,j=Tn(t,n,i.sink,P),O=()=>i.beat>0?jt(i.beat):void 0,I=o==="center",ue=I?"center":o==="left"||o==="right"?"horizontal":"vertical",J=o==="right",te=o==="top",L=se(Math.sqrt(v*S/di),.6,2.2),ce=v/L,$=S/L,ie=Ds(ue),he=ie;for(const[F,X]of Object.entries({...I&&!N?hi:null,...i.wave}))typeof X=="number"&&Number.isFinite(X)&&(he[F]=X);ie.palette=pi(d,i.palette),ie.cornerRadius=0,ie.hairlineWidth/=Math.sqrt(L),ie.particleSize/=Math.sqrt(L);const K=gi(ba(document.body)),M=K?Ns(ie):ie,le=bn(M),ae=Ks(M),me={data:new Float32Array(ae.length*3),count:0},C=yn(),G={x:0,y:0,a:0},D=I&&a?.isConnected?a.getBoundingClientRect():null,ye=J?v-n.x:n.x,ee=te?S-n.y:n.y;let fe;if(I)fe=D&&D.width>0?{x:D.left,y:D.top,w:D.width,h:D.height}:{x:ye-29*L,y:ee-29*L,w:58*L,h:58*L};else if(ue==="horizontal"){const F=S-48*L;fe={x:-20*L,y:(S-F)/2,w:40*L,h:F}}else{const F=v-48*L;fe={x:(v-F)/2,y:S-20*L,w:F,h:40*L}}const xe={x:fe.x/L,y:fe.y/L,w:fe.w/L,h:fe.h/L},Se=Math.min(2,devicePixelRatio||1,Math.sqrt(ui/(v*S))),Xe=Math.max(1,Math.round(v*Se)),Ce=Math.max(1,Math.round(S*Se)),ne=F=>F.hasAttribute("data-glass-skip")||F===t,We=(F,X)=>{const W=f[F];W.isConnected||document.body.appendChild(W),(W.width!==Xe||W.height!==Ce)&&(W.width=Xe,W.height=Ce);const H=W.getContext("2d");return H?(H.setTransform(J?-Se:Se,0,0,te?-Se:Se,J?Xe:0,te?Ce:0),H.globalAlpha=1,H.fillStyle=ba(document.body),H.fillRect(0,0,v,S),Za(H,document.body,{origin:{left:0,top:0},region:{left:0,top:0,right:v,bottom:S},skip:ne}),y.setScreen(W,ce,$,M.blur,X),!0):!1};A.width=Xe,A.height=Ce,A.style.width=`${v}px`,A.style.height=`${S}px`,A.style.transform=J||te?`scale(${J?-1:1}, ${te?-1:1})`:"",y.clear();const Qe=(F=0,X=0)=>{const W=C.radius-Qt;if(W<=0)return"none";const H=[],U=(de,Fe)=>H.push(`${(de-F).toFixed(1)}px ${(Fe-X).toFixed(1)}px`);for(const[de,Fe]of[[-.02,-.02],[1.02,-.02],[1.02,1.02],[-.02,1.02],[-.02,-.02]])U(de*v,Fe*S);const Y=Math.cos(C.tilt),Z=Math.sin(C.tilt);for(let de=0;de<=56;de++){const Fe=de/56*Math.PI*2,it=((Math.cos(Fe)>=0?C.spine:-C.spine)+W*Math.cos(Fe))/C.squash,we=W*Math.sin(Fe),ot=(C.ox+Y*it-Z*we)*L,Ge=(C.oy+Z*it+Y*we)*L;U(J?v-ot:ot,te?S-Ge:Ge)}return`polygon(evenodd, ${H.join(", ")})`},ft=Qt+M.swell+12;let oe="waiting";const st=performance.now();let Be=0,Ee=0,Oe=0,He=1,Ne={gather:P,haze:x},Me=!1,ge=null,be=null;const qe=new Set,Pe=()=>{for(const F of k.cut??[])F.style.clipPath=""},De=()=>{const F=!!ge&&!C.hasCleared;ge?.skipTransition(),B?.end(),B=null,b(),F&&Me&&(Me=!1,We(1,"content"))},$e=F=>{De(),F instanceof PointerEvent&&F.isPrimary&&F.button===0&&Mn(F)},Ve=()=>{ge=null,be?.cancel(),be=null,Pe();for(const F of Jt)removeEventListener(F,$e,!0);g.removeAttribute("data-sweep"),kn(qe),t?.removeAttribute("data-sweep-kept"),oe==="run"&&De()},Ke=()=>{Oe=performance.now(),He=Ne.gather,oe="run"},Je=F=>F.catch(()=>{}).then(()=>{De(),Me=!1,We(0,"content"),requestAnimationFrame(Ke)}),_=()=>{oe="turn",B?.still(),We(0,"content"),document.body.appendChild(A),ea(qe),g.setAttribute("data-sweep",""),D&&t?.setAttribute("data-sweep-kept","");let F=Promise.resolve(),X=!1;const W=document.startViewTransition(async()=>{F=Promise.resolve().then(c),X=!await Promise.race([F.then(()=>!0,()=>!0),jt(Rn).then(()=>!1)]),X||(Me=We(1,"revealed"),ea(qe))});ge=W,W.finished.catch(()=>{}).then(Ve),W.ready.then(()=>{if(X){W.skipTransition(),Je(F);return}if(D)try{be=g.animate({opacity:[1,0]},{duration:1e3,fill:"both",easing:"linear",pseudoElement:"::view-transition-old(sweep-keep)"}),be.pause()}catch{}for(const H of Jt)addEventListener(H,$e,{capture:!0,passive:!0});Ke()},()=>{Je(F)})},re=()=>{B?.end(),B=null,j.end(),ge?.skipTransition(),Pe(),y.lost||y.clear(),A.remove(),dt=!1,b()};Promise.all([r,jt(N?0:i.gather)]).then(O).then(()=>{Be=performance.now(),Ee=Ne.gather,oe="snap"},re);const ve=D?Math.max(...[D.left,D.right].flatMap(F=>[D.top,D.bottom].map(X=>Math.hypot(F-(D.left+D.width/2),X-(D.top+D.height/2))))):0;return p.drive(()=>{if(!dt)return!1;const F=performance.now();let{gather:X,haze:W}=Ne;if(N&&oe==="snap")return _(),!0;if(N&&oe==="waiting")return!0;if(oe==="waiting"||oe==="snap"){const H=se((F-st)/(i.gather+i.beat));if(X=P+Math.max(0,i.hold-P)*Ie(H)*H,W=x,oe==="snap"){const U=Math.max(i.strike,Ee),Y=U>0?i.snap*(1-Ee/U):0,Z=Y>0?se((F-Be)/Y):1;if(X=Ee+(U-Ee)*Cn(Z),W=x+(1-x)*Ie(Z),Z>=1)return Ne={gather:X,haze:W},B?.lean(X,W),j.to(X),_(),!0}}else if(oe==="run"){if(y.lost)return re(),!1;const H=F-Oe,U=se(H/(le*1e3)),Y=Math.max(0,1-Math.max(0,H-M.anticipation*1e3)/Math.max(1,i.letGo))**2;if(X=He*Y,W=Math.min(1,He)*Y,U>=1)return re(),!1;if(qs(U,xe,ce,$,M,null,C),ge){if(C.hasCleared)De();else if(k.cut){k.cut[0].style.clipPath=Qe();const de=B?.canvas.getBoundingClientRect();k.cut[1].style.clipPath=de?Qe(de.left,de.top):""}be&&(be.currentTime=Ie(se((C.radius*L-ve-24)/(.3*S)))*1e3)}let Z=0;for(const de of ae)Ys(de,C,xe,M,G),!(G.a<=.002)&&(me.data[Z*3]=G.x,me.data[Z*3+1]=G.y,me.data[Z*3+2]=Math.floor(de.size*10)+Math.min(G.a,.999),Z++);me.count=Z,y.setSize(ce,$),y.setBlur(M.blur),y.render(C,M,Gs(U*le,ce,$,0,M.rimPulse),me,{floor:0,gain:1,round:!0,same:!Me,light:K,release:Me?ft:0})}return Ne={gather:X,haze:W},B?.lean(X,W),j.to(X),!0}),!0}const Ie=n=>n*n*(3-2*n),Cn=n=>1-(1-n)**3,En=n=>{const t=n.replace("#",""),a=parseInt(t.length===3?t.replace(/./g,"$&$&"):t,16)||0;return[(a>>16)/255,(a>>8&255)/255,(a&255)/255]},jt=n=>new Promise(t=>setTimeout(t,n));function Mn(n){const t=s=>{if(l(),s.target!==document.documentElement)return;const r=document.elementFromPoint(n.clientX,n.clientY);!(r instanceof HTMLElement)||r===document.documentElement||(s.stopImmediatePropagation(),r.closest("a[href], button, input, select, textarea, summary, [tabindex]")?.focus({preventScroll:!0}),r.click())},a=setTimeout(()=>l(),1500),l=()=>{clearTimeout(a),removeEventListener("click",t,!0)};addEventListener("click",t,!0)}function vi({zone:n,along:t,lag:a,center:l,sideways:s,far:r}){const o=a+n,d=Math.ceil((o+n+1.5*t)/4),h=d*4,p=document.createElement("canvas");p.width=s?d:96,p.height=s?96:d;const k=p.getContext("2d");if(!k)return null;const R=k.createImageData(p.width,p.height);for(let A=0;A<96;A++){const y=se(((A+.5)/96-l)/.5,-1,1),f=o-a*y*y;for(let g=0;g<d;g++){const v=se(((g+.5)*4-f+n)/(2*n)),S=r?d-1-g:g;R.data[(s?A*p.width+S:S*p.width+A)*4+3]=Math.round(255*v*v*(3-2*v))}}k.putImageData(R,0,0);const E=p.toDataURL("image/png"),b=new Image;return b.src=E,b.decode?.().catch(()=>{}),{url:E,length:h,crest:o,read:b}}let dt=!1;const bi=()=>typeof document<"u"&&!document.hidden&&typeof document.startViewTransition=="function"&&!matchMedia("(prefers-reduced-motion: reduce)").matches,An=(n,t,a,l)=>Fs(n,{span:t??Math.min(innerWidth,innerHeight),keep:a,soft:wi(a),above:l,skip:a&&(s=>s===a)}),wi=n=>{if(!n?.hasAttribute("data-sweep-keep"))return 0;const t=getComputedStyle(n);return Math.max(0,Math.min(parseFloat(t.paddingTop),parseFloat(t.paddingRight),parseFloat(t.paddingBottom),parseFloat(t.paddingLeft))||0)};function Tn(n,t,a,l){const s=a>0&&n instanceof HTMLElement?n:null;if(!s)return{to:i=>{},end:()=>{}};const r=s.getBoundingClientRect(),c={origin:s.style.transformOrigin,transform:s.style.transform};return s.style.transformOrigin=`${t.x-r.left}px ${t.y-r.top}px`,{to:i=>{s.style.transform=`scale(${(1/(1+a*je.pull*Math.max(0,i-l))).toFixed(4)})`},end:()=>{s.style.transformOrigin=c.origin,s.style.transform=c.transform}}}let Va=null;function yi({at:n,keep:t,under:a=t,span:l,above:s,tune:r,work:c,change:i,...o}){const d={...Sn,...r},h=o.from??d.from,p=o.colors!==void 0?o.colors:d.colors,k=Va;Va=null;const R=bi()&&!dt?wa():null,E=R&&d.look==="wave"?mi():null;if(R&&E)return xi({point:n,keep:t,under:a,span:l,above:s,work:c,change:i,S:d,from:h,colors:p?.length?p:null,taken:k,engine:R,w:E});const b=R&&li();if(!R||!b)return k?.lean.end(),!1;dt=!0;const A=t instanceof HTMLElement?t:null,y=A?.contains(document.activeElement)?document.activeElement:null;A&&(A.inert=!0);const{canvas:f,gl:g,at:v}=b,S=document.documentElement,T=innerWidth,N=innerHeight,B=Math.min(2,devicePixelRatio||1),P=k?.lean.canvas.isConnected?k:null;let x=P?P.lean:An(n,l,t,s);const j=P?.gather??0,O=P?.haze??0,I=Tn(t,n,d.sink,j),ue=()=>d.beat>0?jt(d.beat):void 0,J=p?.length?p:null,te=h==="center",L=h==="left"||h==="right",ce=h==="bottom"||h==="right",$=d.wake>0&&!!J,ie=Math.max(.2,d.linger),he=$?ie:Math.max(.2,Math.sqrt(4.6/d.tight)),K=Math.hypot(Math.max(n.x,T-n.x),Math.max(n.y,N-n.y))/N,M=te?{start:0,end:K+he}:{start:-.2,end:1+he+d.curve},le=se(L?n.y/N:n.x/T),ae=(_,re)=>{const ve=ce?1-re:re;return L?[ve*T,_*N]:[_*T,ve*N]},me=(_,re=0,ve=0)=>{const F=M.start+(M.end-M.start)*_,X=[],W=(H,U)=>X.push(`${(H-re).toFixed(1)}px ${(U-ve).toFixed(1)}px`);if(te){const H=[[-.02,-.02],[1.02,-.02],[1.02,1.02],[-.02,1.02],[-.02,-.02]];for(const[U,Y]of H)W(U*T,Y*N);for(let U=0;U<=48;U++){const Y=U/48*Math.PI*2;W(n.x+Math.cos(Y)*F*N,n.y+Math.sin(Y)*F*N)}return`polygon(evenodd, ${X.join(", ")})`}for(let H=0;H<=32;H++){const U=-.02+1.04*H/32,Y=se((U-le)/.5,-1,1);W(...ae(U,F-d.curve*Y*Y))}return W(...ae(1.02,F+3)),W(...ae(-.02,F+3)),`polygon(${X.join(", ")})`},C=L?T:N,G=te?0:Math.max(0,d.soft)*.5*C/Math.sqrt(d.tight),D=G>0?vi({zone:G,along:C,lag:d.curve*C,center:le,sideways:L,far:ce}):null,ye=((te?K:1+d.curve+G/C)-M.start)/(M.end-M.start);f.width=Math.round(T*B),f.height=Math.round(N*B),f.style.width=`${T}px`,f.style.height=`${N}px`,g.viewport(0,0,f.width,f.height),g.uniform2f(v.uRes,f.width,f.height),g.uniform1f(v.uTight,d.tight),g.uniform2f(v.uTravel,M.start,M.end),g.uniform1f(v.uHue,b.hue),g.uniform1f(v.uBrightness,S.getAttribute("data-theme")==="dark"?d.dim:d.brightness),g.uniform1f(v.uSwell,d.swell),g.uniform1f(v.uCurve,d.curve),g.uniform1f(v.uCenter,le),g.uniform1f(v.uFrom,si.indexOf(h)),g.uniform2f(v.uOrigin,n.x*B,n.y*B),g.uniform1f(v.uEdge,d.edge*B),g.uniform1f(v.uTones,d.tones),g.uniform1f(v.uWake,d.wake*B),g.uniform1f(v.uLine,Math.max(.5,d.line)*B),g.uniform1f(v.uDots,d.dots),g.uniform1f(v.uDpr,B),g.uniform1f(v.uLinger,ie);const ee=te&&a?a.getBoundingClientRect():null,fe=()=>{const _=a?.isConnected?a.getBoundingClientRect():null;if(!a||!_||_.width<=0)return;const re=Math.min(_.width/2,_.height/2,parseFloat(getComputedStyle(a).borderTopLeftRadius)||0);g.uniform4f(v.uUnder,(_.left+_.width/2)*B,(_.top+_.height/2)*B,_.width/2*B,_.height/2*B),g.uniform1f(v.uUnderR,re*B)};g.uniform4f(v.uUnder,0,0,0,0),ee&&fe();const xe=ee?Math.max(Math.hypot(ee.left-n.x,ee.top-n.y),Math.hypot(ee.right-n.x,ee.top-n.y),Math.hypot(ee.left-n.x,ee.bottom-n.y),Math.hypot(ee.right-n.x,ee.bottom-n.y)):0,Se=[(xe+24)/(M.end*N),(xe+24)/(M.end*N)+.3/M.end].map(_=>se(_,0,.98)),Xe=_=>1-Ie(se((_-Se[0])/Math.max(.001,Se[1]-Se[0])));if(g.uniform1f(v.uStops,J?1:0),J)for(let _=0;_<4;_++)g.uniform3f(v[`uC${_}`],...En(J[_%J.length]));const{a:Ce,b:ne,c:We,d:Qe}=d.palette;g.uniform3f(v.uPalA,Ce[0],Ce[1],Ce[2]),g.uniform3f(v.uPalB,ne[0],ne[1],ne[2]),g.uniform3f(v.uPalC,We[0],We[1],We[2]),g.uniform3f(v.uPalD,Qe[0],Qe[1],Qe[2]),g.clearColor(0,0,0,0),g.clear(g.COLOR_BUFFER_BIT),document.body.appendChild(f);const ft=d.hold>=d.strike;let oe="waiting";const st=performance.now();let Be=0,Ee=0,Oe=0,He=1,Ne=1,Me={gather:j,haze:O,progress:0,strength:0},ge=null,be=[];const qe=new Set,Pe=()=>{ge?.skipTransition(),x?.end(),x=null},De=_=>{Pe(),_ instanceof PointerEvent&&_.isPrimary&&_.button===0&&Mn(_)},$e=()=>{ge=null;for(const _ of be)_.cancel();be=[];for(const _ of Jt)removeEventListener(_,De,!0);S.removeAttribute("data-sweep"),kn(qe),t?.removeAttribute("data-sweep-kept"),oe==="run"&&Pe()},Ve=()=>{Oe=performance.now(),He=Me.strength,Ne=Me.gather,oe="run"},Ke=()=>{oe="turn",x?.still(),ea(qe),S.setAttribute("data-sweep",""),ee&&t?.setAttribute("data-sweep-kept","");let _=Promise.resolve(),re=!1;const ve=document.startViewTransition(async()=>{_=Promise.resolve().then(i),re=!await Promise.race([_.then(()=>!0,()=>!0),jt(Rn).then(()=>!1)]),re||ea(qe)});ge=ve,ve.finished.catch(()=>{}).then($e),ve.ready.then(()=>{if(re){ve.skipTransition(),_.catch(()=>{}).then(()=>{Pe(),requestAnimationFrame(Ve)});return}const F=(U,Y=0,Z=0)=>{try{const de=S.animate({clipPath:[me(0,Y,Z),me(1,Y,Z)]},{duration:1e3,fill:"both",easing:"linear",pseudoElement:U});de.pause(),be.push(de)}catch{}},X=(U,Y=0,Z=0)=>{if(!D)return!1;try{const de=ot=>{const Ge=(M.start+(M.end-M.start)*ot)*C-D.crest,Ct=ce?C-Ge-D.length:Ge;return L?`${(Ct-Y).toFixed(1)}px ${-Z}px`:`${-Y}px ${(Ct-Z).toFixed(1)}px`},Fe=L?`${D.length}px ${N}px`:`${T}px ${D.length}px`,it=`url("${D.url}")`,we=S.animate({maskImage:[it,it],maskSize:[Fe,Fe],maskRepeat:["no-repeat","no-repeat"],maskPosition:[de(0),de(1)]},{duration:1e3,fill:"both",easing:"linear",pseudoElement:U});return we.pause(),be.push(we),!0}catch{return!1}},W=(U,Y=0,Z=0)=>{X(U,Y,Z)||F(U,Y,Z)};W("::view-transition-old(root)");const H=x?.canvas.getBoundingClientRect();if(H&&W("::view-transition-new(sweep-lean)",H.left,H.top),ee)try{const U=S.animate({opacity:[1,1,0,0],offset:[0,Se[0],Se[1],1]},{duration:1e3,fill:"both",easing:"linear",pseudoElement:"::view-transition-old(sweep-keep)"});U.pause(),be.push(U)}catch{}for(const U of Jt)addEventListener(U,De,{capture:!0,passive:!0});Ve()},()=>_.catch(()=>{}).then(()=>{Pe(),Ve()}))},Je=()=>{x?.end(),x=null,I.end(),ge?.skipTransition(),f.remove(),dt=!1,A&&(A.inert=!1,y?.isConnected&&document.activeElement===document.body&&y.focus({preventScroll:!0}))};return Promise.all([c,jt(d.gather)]).then(ue).then(()=>{Be=performance.now(),Ee=Me.gather,oe="snap"},Je),R.drive(()=>{if(!dt)return!1;const _=performance.now();let{gather:re,haze:ve,progress:F,strength:X}=Me,W={along:0,ring:0};if(oe==="waiting"||oe==="snap"){const H=se((_-st)/(d.gather+d.beat));if(re=j+Math.max(0,d.hold-j)*Ie(H)*H,ve=ft?Math.max(O,Math.min(1,re)):O,X=(ft?1:.55)*Ie(H),F=d.peek*Ie(H),oe==="snap"){const U=Math.max(d.strike,Ee),Y=U>0?d.snap*(1-Ee/U):0,Z=Y>0?se((_-Be)/Y):1;re=Ee+(U-Ee)*Cn(Z),ve=O+(1-O)*Ie(Z),X=Math.max(X,Ie(Z)),Z>=1&&Ke()}}else if(oe==="run"){const H=_-Oe,U=se(H/d.run),Y=Math.max(0,1-H/d.release)**2;re=Ne*Y,ve=Math.min(1,Ne)*Y;const Z=d.rippleRun>0?se(H/d.rippleRun):1;W={along:je.peek+(1-je.peek)*(1-(1-Z)**2.4),ring:d.ripple*(1-Z)**1.2*Ie(se(H/d.ramp))},F=d.peek+(1-d.peek)*(1-(1-U)**2.4),X=($?1-Ie(se((U-.7)/.3)):(1-U)**1.2)*(He+(1-He)*Ie(se(H/d.ramp)));for(const de of be)de.currentTime=se(F)*1e3;if(ge&&F>=ye&&Pe(),U>=1)return Je(),!1}return Me={gather:re,haze:ve,progress:F,strength:X},x?.lean(re,ve),I.to(re),x?.ripple(W.along,W.ring),g.uniform1f(v.uTime,(_-b.born)/1e3),g.uniform1f(v.uProgress,F),g.uniform1f(v.uAlpha,se(X*d.alpha,0,1.5)),g.uniform1f(v.uUnderA,oe==="run"?Xe(F):1),g.uniform1f(v.uDusk,se(d.dusk)*se(re)),ee&&fe(),g.clear(g.COLOR_BUFFER_BIT),g.drawArrays(g.TRIANGLE_STRIP,0,4),!0}),!0}function Si(n,t=Sn.from){const a=n.getBoundingClientRect(),l=t==="center"&&n.matches('[role="slider"]'),s={x:l?a.right-a.height/2:a.left+a.width/2,y:a.top+a.height/2};let r=0;for(const h of document.querySelectorAll("[data-sweep-above]"))r=Math.max(r,h.getBoundingClientRect().bottom);const c=r<s.y?r:0,i=t==="top"?{x:s.x,y:c}:t==="bottom"?{x:s.x,y:innerHeight}:t==="left"?{x:0,y:s.y}:t==="right"?{x:innerWidth,y:s.y}:s,o=t==="center"&&r<s.y?(s.y-r)/je.reach:1/0,d=l&&n.querySelector('[data-glass-slide="disc"]')||n;return{at:i,keep:n.closest("[data-sweep-keep]")??n,under:d,span:Math.min(innerWidth,innerHeight,o),above:c,from:t}}const Ri={sm:{host:"h-8 pl-4 text-[13px]",drop:"size-8 [&_svg]:size-3.5",apart:52,merged:30,cap:32},md:{host:"h-10 pl-5 text-sm",drop:"size-10 [&_svg]:size-4",apart:65,merged:36,cap:40},lg:{host:"h-12 pl-6 text-[15px]",drop:"size-12 [&_svg]:size-[18px]",apart:78,merged:42,cap:48}},ji={clear:"border border-black/10 bg-white/60 text-neutral-900 shadow-sm backdrop-blur-md dark:border-white/15 dark:bg-white/10 dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900",tinted:""},Ga={duration:.25,gap:.01},ki=.25,Ci=.54,Ei=.6,Mi=`
@keyframes glass-letter{from{opacity:0;filter:blur(10px) brightness(0)}}
[data-glass-letter]{animation:glass-letter var(--glass-letter-time,.4s) var(--glass-letter-ease,ease-out) both;animation-delay:calc(var(--glass-c,0) * .01s)}
@keyframes glass-fade{from{opacity:0}}
@media (prefers-reduced-motion:reduce){[data-glass-letter]{animation:glass-fade .15s ease-out both}}
`,Xt=n=>`linear-gradient(${n},transparent,#000 8px,#000 calc(100% - 8px),transparent)`,Ai={maskImage:`${Xt("to right")},${Xt("to bottom")}`,maskComposite:"intersect",WebkitMaskImage:`${Xt("to right")},${Xt("to bottom")}`,WebkitMaskComposite:"source-in"},Xa={scale:"var(--glass-bend, 1)"},va="duration-300 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none",Ra={viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":!0},Ti=()=>e.jsxs("svg",{...Ra,strokeWidth:"2",children:[e.jsx("path",{d:"M4 12h14"}),e.jsx("path",{d:"m11 5 7 7-7 7"})]}),Pi=()=>e.jsx("svg",{...Ra,strokeWidth:"2.5","data-glass-spin":"",children:e.jsx("path",{d:"M21 12a9 9 0 1 1-6.22-8.56"})}),Fi=()=>e.jsx("svg",{...Ra,strokeWidth:"2.5",children:e.jsx("path",{"data-glass-draw":"",d:"M4.5 12.75l6 6 9-13.5"})});function Li({children:n,onAction:t,onActionError:a,pendingLabel:l,successLabel:s,errorLabel:r,resetAfter:c=0,resetKey:i,icon:o,sweep:d=!1,material:h="clear",size:p="md",tint:k,disabled:R=!1,className:E="",type:b="button",...A}){const y=Ri[p],[f,g]=m.useState("idle"),[v,S]=m.useState(!1),[T,N]=m.useState(!1),[B,P]=m.useState(),[x,j]=m.useState(0),O=m.useRef(null),I=m.useRef(!0),ue=f==="pending"?l??n:f==="success"?s??n:v?r??n:n;m.useEffect(()=>{const K=O.current;if(!K)return;const M=new ResizeObserver(()=>P(K.offsetWidth));return M.observe(K),()=>M.disconnect()},[]),m.useEffect(()=>(I.current=!0,()=>{I.current=!1}),[]),m.useEffect(()=>{if(f!=="success"||!c)return;const K=setTimeout(()=>g("idle"),c);return()=>clearTimeout(K)},[f,c]);const J=m.useRef(0),te=m.useRef(i);m.useEffect(()=>{Object.is(te.current,i)||(te.current=i,J.current++,g("idle"),S(!1))},[i]);const L=K=>{if(f!=="idle"||R)return;const M=++J.current,le=()=>I.current&&M===J.current;N(!0),S(!1),g("pending");const ae=new Promise(ee=>ee(t())),me=()=>{le()&&(g("success"),j(ee=>ee+1))},C=ee=>{le()&&(g("idle"),S(!0)),a?.(ee)},G=d===!0?{}:d||null;if(!G)return void ae.then(me,C);const D=()=>{if(!le())return;let ee;return Kn.flushSync(()=>{me(),ee=G.change?.()}),ee},ye=Si(K,G.from);h==="clear"&&(ye.under=null),yi({...ye,colors:G.colors,tune:G.tune,work:ae,change:D})?ae.catch(C):ae.then(D,C)},ce=T?{"data-glass-in":""}:{},$=typeof ue=="string",ie=T?$?Ga.duration+Ga.gap*Math.max(0,Array.from(ue).length-1):ki:0,he=Math.max(ie,T?Ci:0)+Ei;return e.jsxs("button",{type:b,"data-glass-host":"","data-glass-tempo":"quick","data-state":f,"aria-busy":f==="pending","aria-disabled":f!=="idle"||void 0,disabled:R,onClick:K=>L(K.currentTarget),style:{paddingRight:y.merged},className:`inline-flex shrink-0 cursor-pointer items-center rounded-full font-semibold whitespace-nowrap outline-none select-none focus-visible:ring-2 focus-visible:ring-[#3291FF] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:cursor-default ${y.host} ${ji[h]} ${E}`,...A,children:[e.jsx($n,{material:h,tint:k,droplet:f==="idle"?"apart":"merged",pulse:x,pulseHold:he}),e.jsx("style",{href:"liquid-glass-letters",precedence:"default",children:Mi}),e.jsxs("span",{"aria-hidden":!0,className:`relative -m-4 box-content inline-flex overflow-hidden p-4 transition-[width] ${va}`,style:{width:B,...Ai,...Xa},children:[e.jsx("span",{ref:O,className:"invisible absolute",children:ue}),$?e.jsx("span",{children:Array.from(ue,(K,M)=>e.jsx("span",{...T?{"data-glass-letter":""}:{},style:{"--glass-c":M},children:K},M))},f):e.jsx("span",{...ce,children:ue},f)]}),e.jsx("span",{"aria-hidden":!0,className:`shrink-0 transition-[width] ${va}`,style:{width:f==="idle"?y.apart-y.merged:0}}),f==="idle"&&e.jsx("span",{"aria-hidden":!0,"data-glass-fallback":"",className:"pointer-events-none absolute inset-y-2 w-px bg-current opacity-20",style:{right:y.cap}}),e.jsx("span",{"aria-hidden":!0,"data-glass-drop":"",className:`pointer-events-none absolute top-0 right-0 flex items-center justify-center transition-[translate] [&_svg]:shrink-0 ${va} ${y.drop}`,style:{...Xa,translate:f==="idle"?void 0:"-3px"},children:e.jsx("span",{className:"flex",...ce,children:f==="pending"?e.jsx(Pi,{}):f==="success"?e.jsx(Fi,{}):o??e.jsx(Ti,{})},f)}),e.jsx("span",{className:"sr-only",children:n}),e.jsx("span",{role:"status",className:"sr-only",children:f==="pending"?l??"":f==="success"?s??"":v?r??"":""})]})}function Pn({voice:n}){const t=Array.from(n.id).reduce((l,s)=>l+s.charCodeAt(0),0),a=[217,156,23,334,190,356,244,44,175][t%9];return e.jsx("span",{"aria-hidden":!0,className:"timbre",style:{color:"hsl("+a+" 72% 51%)"},children:Array.from({length:11},(l,s)=>e.jsx("i",{style:{height:Math.round(4+22*Math.abs(Math.sin(s*t*.01+.3))*Math.sin(Math.PI*(s+1)/12))+"px"}},s))})}function Ni({voices:n,id:t,choose:a,preview:l,sounding:s,fav:r,favorite:c,compare:i,compared:o,comparison:d,collections:h,manage:p,locked:k}){const[R,E]=m.useState(""),[b,A]=m.useState(""),[y,f]=m.useState(""),[g,v]=m.useState(!1),S=nt(),T=m.useContext(mt),N=n.filter(x=>(!R||[x.id,x.zh,x.en,x.group].join(" ").toLowerCase().includes(R.trim().toLowerCase()))&&(!b||x.group===b)&&(!y||h.find(j=>j.name===y)?.ids.includes(x.id))),B=m.useRef(null);Yn(B,JSON.stringify([g,b,y,N.map(x=>x.id)]));const P=x=>T?x.en:x.zh;return e.jsxs("aside",{className:"library "+(g?"expanded":""),"aria-label":S("声线库","Voice library"),children:[e.jsxs("div",{className:"libHead",children:[e.jsxs("h2",{children:[S("声线库","Voices")," ",e.jsx("small",{children:e.jsx(Ue,{value:N.length,children:N.length})})]}),e.jsxs("button",{"data-command":"dc6b60766e10",className:"link",disabled:k,"aria-pressed":i,onClick:d,children:[e.jsx(Qa,{}),e.jsx(Ue,{value:i,children:i?S("退出对比","End comparison"):S("对比试听","Compare")})]})]}),e.jsxs("div",{className:"find",children:[e.jsxs("label",{"data-glass-host":"",className:"search",children:[e.jsx($t,{clear:!0,still:!0}),e.jsx(Zn,{}),e.jsx("input",{"data-command":"214ab8bfd0c9",type:"search",placeholder:S("搜索角色或声线","Search voices"),value:R,onFocus:()=>v(!0),onChange:x=>E(x.target.value)})]}),e.jsxs("button",{"data-command":"fc3f3bbc5d94","data-glass-host":"","aria-label":S("管理合集","Collections"),className:"filter",onClick:p,children:[e.jsx($t,{clear:!0}),e.jsx(Ja,{})]})]}),e.jsxs("div",{className:"filters",children:[e.jsx("button",{"data-command":"d0ba3d6faa6a","aria-pressed":!y&&!b,onClick:()=>{A(""),f("")},children:S("全部","All")}),e.jsxs("button",{"data-command":"7d8329550e36","aria-pressed":y==="♥",onClick:()=>{f(y==="♥"?"":"♥"),A("")},children:[e.jsx(Ia,{size:14}),S("收藏","Saved")]}),e.jsxs("label",{className:"pick","data-active":!!b,children:[e.jsx(Ue,{value:b,children:b?T?ha[b]??b:b:S("学园","School")}),e.jsx(Nt,{}),e.jsxs("select",{"data-command":"1e3451e3f9ef","aria-label":S("学园","School"),value:b,onChange:x=>{A(x.target.value),f("")},children:[e.jsx("option",{value:"",children:S("所有学园","All schools")}),[...new Set(n.map(x=>x.group))].map(x=>e.jsx("option",{value:x,children:T?ha[x]??x:x},x))]})]}),e.jsxs("label",{className:"pick","data-active":!!y&&y!=="♥",children:[e.jsx(Ue,{value:y,children:y&&y!=="♥"?y:S("合集","Lists")}),e.jsx(Nt,{}),e.jsxs("select",{"data-command":"0b5561e7b96d","aria-label":S("合集筛选","Filter lists"),value:y==="♥"?"":y,onChange:x=>{f(x.target.value),A(""),x.target.value==="@"&&(f(""),p())},children:[e.jsx("option",{value:"",children:S("所有合集","All lists")}),h.filter(x=>x.name!=="♥").map(x=>e.jsx("option",{children:x.name},x.name)),e.jsx("option",{value:"@",children:S("管理合集…","Edit lists…")})]})]})]}),e.jsx(yt,{on:i,children:i&&e.jsxs("p",{className:"compareNote motion-enter",children:[S("选 2–3 个声线，用同一段声音对比","Choose 2–3 voices for the same clip")," ","· ",o.length,"/3"]})}),e.jsxs("div",{className:"voiceGrid",ref:B,style:{"--motion-voice-count":Math.max(1,N.length)},children:[N.map(x=>{const j=i?o.includes(x.id):t===x.id;return e.jsxs("article",{"data-motion-voice":x.id,"data-selected":j,className:"voice",children:[e.jsxs("button",{"data-command":"cfb7f9bac9ce",className:"portrait","aria-label":P(x),"aria-pressed":j,disabled:k,onClick:()=>a(x),children:[e.jsx(Pn,{voice:x}),e.jsxs("span",{className:"caption",children:[e.jsxs("strong",{children:[P(x),x.cached&&e.jsx("i",{className:"dot"})]}),e.jsxs("small",{children:[T?ha[x.group]??x.group:x.group," ",x.center?" · "+x.center+" Hz":""]})]}),e.jsx("i",{className:"chosen","aria-hidden":"true",children:i&&j?"ABC"[o.indexOf(x.id)]:e.jsx(en,{})})]}),e.jsx("button",{"data-command":"b61dbc514455",className:"hear",disabled:k,title:S("试听 3 秒","Play 3 seconds")+" · "+P(x),onClick:()=>l(x),children:e.jsx(Ue,{value:s===x.id,className:"motionIcon",decorative:!0,children:s===x.id?e.jsx(tn,{fill:"currentColor"}):e.jsx(ta,{fill:"currentColor"})})}),e.jsx("button",{"data-command":"0ddb62bba045",className:"heart","aria-pressed":r.includes(x.id),"aria-label":S("收藏 ","Save ")+P(x),onClick:()=>c(x),children:e.jsx(Ia,{fill:r.includes(x.id)?"currentColor":"none"})})]},x.id)}),!N.length&&e.jsxs("button",{"data-command":"f7bfb331b12c",className:"empty motion-enter",onClick:()=>{E(""),A(""),f("")},children:[S("没有匹配项，清除筛选","No matches. Clear filters")," ",e.jsx(ya,{})]})]}),e.jsxs("button",{"data-command":"424146ceaa38",className:"expand","aria-expanded":g,onClick:()=>v(!g),children:[g?S("收起声线库","Collapse"):S("展开全部声线","Browse all voices"),e.jsx(Nt,{})]})]})}function ja(n,t){const a=URL.createObjectURL(n),l=document.createElement("a");l.href=a,l.download=t,l.hidden=!0,document.body.append(l),l.click(),l.remove(),setTimeout(()=>URL.revokeObjectURL(a),3e4)}const Fn="Float32 · RMVPE · OCTAVE_FIX · HARSH · BS.1770 · −1 dBTP";function Di({all:n,voice:t,run:a,refresh:l,select:s,mirror:r,configure:c,demo:i,switchDemo:o,preload:d}){const h=nt(),p=m.useContext(mt),[k,R]=m.useState(r==="local"?"":r),[E,b]=m.useState(4e4),[A,y]=m.useState("hubert.onnx"),[f,g]=m.useState(!1),[v,S]=m.useState(""),[T,N]=m.useState([]),B=Q(),P=async()=>{N((await Q().getCacheStatus()).items)};m.useEffect(()=>{P()},[n]);const x=B.getCapabilities();return e.jsxs(e.Fragment,{children:[e.jsx("h3",{children:h("处理方式","Processing")}),e.jsx(Kt,{"data-command":"7199aa3685ec",items:[["rvc",h("本地 RVC","Local RVC")],["demo",h("演示模式","Demo")]],value:i?"demo":"rvc",onChange:j=>{j==="demo"!==i&&o()},label:h("引擎","Engine")}),e.jsx("p",{children:i?h("演示用合成提示音和本地移调，不代表角色音色。","Demo uses chimes and pitch effects, not a trained voice."):h("只使用获授权的模型和录音。只有明确获权的资源可在确认后下载，可能超过 1 GB。音频留在本机。","Use authorized voices and recordings. First use may download over 1 GB. Audio stays on this device.")}),e.jsxs("div",{className:"readout",children:[x.backend," · ",x.webgl?"WebGL2":h("基础显示","Basic display"),e.jsx("br",{}),Fn]}),e.jsx("h3",{children:h("静态模型来源","Static model source")}),e.jsxs("div",{className:"line",children:[e.jsx("input",{"data-command":"e3f3c10baad4","aria-label":h("模型镜像","Mirror"),value:k,placeholder:h("留空用默认配置，或填 HTTPS 地址","Default settings or HTTPS URL"),onChange:j=>R(j.target.value)}),e.jsx(Ae,{"data-command":"e7bca884043a",onClick:()=>c(k.trim()),children:h("应用","Apply")})]}),e.jsx(Yt,{"data-command":"12cd9cd4e6f2",label:h("仅用本地文件","Local files only"),on:r==="local",change:()=>{c(r==="local"?"":"local"),R("")}}),e.jsx("p",{children:h("镜像可见资源路径。设置镜像不会授予下载许可。历史声线请导入已获授权的文件。","Mirrors see file paths. A mirror does not grant permission. Import licensed files for legacy voices.")}),e.jsx("h3",{children:h("导入声线与样片","Models and clips")}),e.jsxs("label",{children:[h("导入目标","Import target"),e.jsxs("select",{"data-command":"2ce42793953c",value:v,onChange:j=>S(j.target.value),children:[e.jsx("option",{value:"",children:h("新建声线或导入基础文件","New voice or base files")}),n.map(j=>e.jsx("option",{value:j.id,children:p?j.en:j.zh},j.id))]})]}),!v&&e.jsxs("div",{className:"line motion-enter",children:[e.jsx("select",{"data-command":"9f5508fa7e08","aria-label":h("采样率","Sample rate"),value:E,onChange:j=>b(+j.target.value),children:[4e4,48e3,32e3].map(j=>e.jsxs("option",{value:j,children:[j/1e3," kHz"]},j))}),e.jsx("select",{"data-command":"4ca59f81cab4","aria-label":h("编码器","Encoder"),value:A,onChange:j=>y(j.target.value),children:["hubert.onnx","hubert-base-japanese.onnx","hubert-v1.onnx"].map(j=>e.jsx("option",{children:j},j))})]}),e.jsx("p",{children:h("基础文件可直接多选。自定义声线需同时选择 ONNX 和 retrieval.bin，或使用 Vela ZIP。","Choose base files, a Vela ZIP, or both voice ONNX and retrieval.bin.")}),e.jsxs("label",{children:[e.jsx("input",{"data-command":"e728ce702c69",type:"checkbox",checked:f,onChange:j=>g(j.target.checked)}),h("我有权使用所选模型、训练来源和声音。仅在本机使用。","I have permission to use these files and voices locally.")]}),e.jsxs("label",{className:"file",children:[h("导入本地模型","Import local models"),e.jsx("input",{"data-command":"8d526aaa2cfb",type:"file",multiple:!0,disabled:!f,accept:".zip,.onnx,.bin",onChange:j=>{const O=Array.from(j.target.files??[]);j.target.value="",O.length&&a(async()=>{const I=await B.importLocalModel(O,{rate:E,encoder:A,modelId:v||void 0,rightsConfirmed:f});await l(),I&&s(I.id)})}})]}),e.jsxs("h4",{children:[h("当前声线","Current voice")," · ",p?t.en:t.zh]}),e.jsxs("div",{className:"line",children:[e.jsx(Ae,{"data-command":"375493f40980",disabled:!t.cached,onClick:()=>a(async()=>ja(await Q().exportModelPackage(t.id),t.id+".zip")),children:h("导出模型包","Export pack")}),e.jsxs("label",{className:"file",children:[h("设置 3 秒样片","Set 3s clip"),e.jsx("input",{"data-command":"579ba2a22da5",type:"file",accept:"audio/*",onChange:j=>{const O=j.target.files?.[0];O&&a(async I=>Q().setPreviewAudio(t.id,await Q().decodeAudio(O,I.signal),I)),j.target.value=""}})]})]}),e.jsxs("h3",{children:[h("模型缓存","Model cache")," ·"," ",Zt(T.reduce((j,O)=>j+O.size,0))]}),e.jsx(Ae,{"data-command":"0d7587a7beb9",disabled:r==="local"||!B.inspectBaseAssets,onClick:d,children:h("下载基础模型","Download base models")}),e.jsx("small",{children:r==="local"?h("仅用本地文件已开启。也可直接导入基础模型。","Local only is on. You can import base files directly."):h("预检全部 5 项基础组件。缺少授权时请从 3.0 模型库导入来源清单，或选择自己的文件。","Checks all five base components. Supply an authorized manifest in Aurora Models or import your own files.")}),T.map(j=>e.jsxs("div",{className:"pair",children:[e.jsx("span",{children:j.key}),e.jsx("small",{children:Zt(j.size)})]},j.key)),T.length>0&&e.jsxs(e.Fragment,{children:[e.jsx("p",{children:h("清理会移除本地模型、样片和自定义声线，保留历史成品。","This removes models, clips and custom voices. History is kept.")}),e.jsx(sn,{"data-command":"36121bdeb6bb",hint:!1,onConfirm:async()=>{await Q().clearCache(),s("arona"),await l()},pendingLabel:h("清理中","Clearing"),successLabel:h("已清理","Removed"),errorLabel:h("请重试","Retry"),children:h("滑动清空缓存","Slide to clear")})]})]})}function _i({all:n,refresh:t,run:a,lists:l}){const[s,r]=m.useState(""),[c,i]=m.useState(""),[o,d]=m.useState([]),h=nt(),p=m.useContext(mt),k=m.useRef(null),R=m.useRef(null),E=()=>{i(""),k.current?.focus({preventScroll:!0})};return e.jsxs(e.Fragment,{children:[e.jsx("div",{className:"wrap",children:l.filter(b=>b.name!=="♥").map(b=>e.jsx("button",{"data-command":"db7652d4df1f",className:"chip","aria-pressed":s===b.name,onClick:()=>{r(b.name),d(b.ids)},children:b.name},b.name))}),e.jsx("input",{"data-command":"9d5e4136fe7f",ref:R,placeholder:h("输入合集名称","Collection name"),value:s,maxLength:80,onChange:b=>r(b.target.value)}),e.jsxs("div",{className:"line",children:[e.jsxs(Ae,{"data-command":"6239368f585e",disabled:!s.trim()||["@","♥"].includes(s.trim()),onClick:()=>a(async()=>{await Q().setCollection(s,o),await t()}),children:[e.jsx(ys,{}),h("保存合集","Save list")," · ",o.length]}),e.jsxs("button",{"data-command":"45111db79029",ref:k,"aria-expanded":!!c,disabled:!l.some(b=>b.name===s)||s==="♥",onClick:()=>i(s),children:[e.jsx(Qn,{}),h("删除","Delete")]})]}),e.jsx(yt,{on:!!c,children:c&&e.jsxs("section",{"data-command":"5691970fcda2",className:"confirmBox motion-enter","aria-label":h("确认删除合集","Confirm list deletion"),onKeyDown:b=>{b.key==="Escape"&&(b.preventDefault(),b.stopPropagation(),E())},children:[e.jsxs("strong",{children:[h("删除这个合集？","Delete this list?")," · ",c]}),e.jsxs("div",{className:"line",children:[e.jsx("button",{"data-command":"33224e533722",type:"button",autoFocus:!0,onClick:E,children:h("取消","Cancel")}),e.jsx(Ae,{"data-command":"c58fc42df3e7",onClick:()=>{const b=c;i(""),R.current?.focus({preventScroll:!0}),a(async()=>{await Q().setCollection(b,null),r(""),d([]),await t()})},children:h("确认删除","Delete list")})]})]})}),e.jsx("div",{className:"checks",children:n.map(b=>e.jsxs("label",{children:[e.jsx("input",{"data-command":"f55808cb7cb4",type:"checkbox",checked:o.includes(b.id),onChange:()=>d(o.includes(b.id)?o.filter(A=>A!==b.id):[...o,b.id])}),p?b.en:b.zh]},b.id))})]})}function zi({run:n,restore:t,play:a,voices:l}){const[s,r]=m.useState([]),c=nt(),i=m.useContext(mt);return m.useEffect(()=>{Q().getHistory().then(r)},[]),e.jsxs(e.Fragment,{children:[e.jsx("p",{children:c("最近 10 次完整成品保存在此浏览器。原始录音不会随成品保存。","The last 10 full renders stay in this browser. Original takes are not saved.")}),s.length===0?e.jsx("p",{children:c("还没有成品。生成完整版后再来看看。","Generate a full track to see it here.")}):s.map(o=>{const d=l.find(h=>h.id===o.modelIds[0]);return e.jsxs("div",{className:"historyRow motion-enter",children:[e.jsxs("div",{children:[e.jsxs("strong",{children:[d?i?d.en:d.zh:o.modelIds[0]," ",o.mode.startsWith("demo")&&c("· 演示","· Demo")]}),e.jsx("small",{children:new Date(o.created).toLocaleString(i?"en-US":"zh-CN")})]}),e.jsx("button",{"data-command":"c1d4aa89c11c",title:c("回放","Play"),onClick:()=>n(async()=>a(await Q().decodeAudio(o.audio))),children:e.jsx(ta,{})}),e.jsx("button",{"data-command":"04ff945f32c3",title:c("恢复设置","Restore settings"),disabled:!d,onClick:()=>t(o),children:e.jsx(an,{})}),e.jsx("button",{"data-command":"14f0ac560fbf",title:c("下载","Download"),onClick:()=>ja(o.audio,"Vela-"+o.created+".wav"),children:e.jsx(nn,{})})]},o.id)}),!!s.length&&e.jsx(sn,{"data-command":"418533eee6a9",hint:!1,pendingLabel:c("清理中","Clearing"),successLabel:c("已清理","Cleared"),onConfirm:async()=>{await Q().clearHistory(),r([])},children:c("滑动清除历史","Slide to clear history")})]})}function Ii({all:n,voice:t,mode:a,setMode:l,settings:s,adjust:r,reset:c,duration:i,cues:o,setCues:d,fade:h,setFade:p,output:k,mix:R,remix:E,apply:b,dirty:A}){const y=m.useContext(mt),f=nt(),g=m.useRef(null),v=m.useRef(null),[S,T]=m.useState(!1);function N(){g.current?.stop(),g.current=null,v.current?.close(),v.current=null,T(!1)}m.useEffect(()=>()=>{g.current?.stop(),v.current?.close()},[]),m.useEffect(()=>{g.current?.update(R)},[R]);function B(){if(!k)return;const P=v.current=new AudioContext;g.current=Q().createMonitor(P,k.stems),g.current.update(R),g.current.start(),T(!0)}return e.jsxs(e.Fragment,{children:[e.jsx(Kt,{"data-command":"c3a7fee75d8a",label:f("模式","Mode"),value:a,onChange:l,items:[["voice",f("语音","Voice")],["song",f("翻唱","Song")],["chorus",f("合唱","Chorus")]]}),a==="chorus"&&e.jsxs(e.Fragment,{children:[e.jsx("h3",{className:"motion-enter",children:f("合唱时间轴","Chorus timeline")}),i?e.jsxs(e.Fragment,{children:[e.jsx("div",{className:"timeline motion-enter",children:o.map((P,x)=>e.jsx("span",{style:{width:((o[x+1]?.start??i)-P.start)/i*100+"%"},children:x+1},x))}),o.map((P,x)=>e.jsxs("div",{className:"line motion-enter",children:[e.jsx("input",{"data-command":"cceffaaa6efb","aria-label":f("开始时间（秒）","Start (seconds)"),type:"number",step:".1",disabled:!x,min:x?o[x-1].start+.01:0,max:(o[x+1]?.start??i)-.01,value:P.start,onChange:j=>{const O=+j.target.value;x&&O>o[x-1].start&&O<(o[x+1]?.start??i)&&d(o.map((I,ue)=>x===ue?{...I,start:O}:I))}}),e.jsx("small",{children:"s"}),e.jsx("select",{"data-command":"fcc854a41484","aria-label":f("分段声线","Segment voice"),value:P.id,onChange:j=>d(o.map((O,I)=>x===I?{...O,id:j.target.value}:O)),children:n.map(j=>e.jsx("option",{value:j.id,children:y?j.en:j.zh},j.id))}),e.jsx("button",{"data-command":"d31c5617b007","aria-label":f("删除分段","Remove segment"),disabled:!x,onClick:()=>d(o.filter((j,O)=>x!==O)),children:e.jsx(ya,{})})]},x)),e.jsxs(Ae,{"data-command":"0c6f30431097",disabled:i-o.at(-1).start<.2,onClick:()=>d([...o,{id:t.id,start:+((i+o.at(-1).start)/2).toFixed(2)}]),children:[e.jsx(on,{}),f("拆分末段","Split last")]}),e.jsx(St,{"data-command":"dde21245f8ca",name:f("交叉淡化","Crossfade"),min:5,max:500,step:5,v:h,unit:" ms",set:p})]}):e.jsx("p",{children:f("先添加声音，再安排分段。","Add a source to arrange segments.")})]}),e.jsxs("div",{className:"pair",children:[e.jsx("h3",{children:f("声学参数","Acoustic settings")}),e.jsxs("button",{"data-command":"94bdfcf8247f",onClick:c,children:[e.jsx(an,{}),f("恢复预设","Reset preset")]})]}),[["indexRate",f("特征检索率","Retrieval"),1,.01],["protect",f("辅音与呼吸保护","Consonants"),.5,.01],["rmsMixRate",f("响度包络融合","Envelope mix"),1,.01],["filterRadius",f("中值滤波半径","Median radius"),7,1],["registerAdaptation",f("音域适配","Register adaptation"),1,.01],["registerPitch",f("音域补偿","Register offset"),1,.01]].map(([P,x,j,O])=>e.jsx(St,{"data-command":"3799a9628169",name:x,v:s[P],max:j,step:O,set:I=>r({[P]:I})},P)),e.jsxs("div",{className:"pair",children:[e.jsx("span",{children:f("基频算法","Pitch estimator")}),e.jsxs("strong",{children:["RMVPE · ",f("锁定","Locked")]})]}),k&&e.jsxs(e.Fragment,{children:[e.jsx("h3",{className:"motion-enter",children:f("混音台","Mixer")}),e.jsx(St,{"data-command":"df43259142af",name:f("人声","Vocal"),min:-36,max:12,step:1,v:R.vocalDb??0,set:P=>E({...R,vocalDb:P}),unit:" dB"}),e.jsx(Yt,{"data-command":"fd0b05e2d980",label:f("人声静音","Mute vocal"),on:!!R.muteVocal,change:()=>E({...R,muteVocal:!R.muteVocal})}),!!k.stems.back.length&&e.jsxs(e.Fragment,{children:[e.jsx(St,{"data-command":"188d646423fa",name:f("伴奏","Backing"),min:-36,max:12,step:1,v:R.backingDb??0,set:P=>E({...R,backingDb:P}),unit:" dB"}),e.jsx(Yt,{"data-command":"8630ce0aeaca",label:f("伴奏静音","Mute backing"),on:!!R.muteBacking,change:()=>E({...R,muteBacking:!R.muteBacking})})]}),e.jsxs("div",{className:"line",children:[e.jsx(Ae,{"data-command":"cd5b926adbb3",onClick:S?N:B,children:e.jsx(Ue,{value:S,children:S?f("停止","Stop"):f("监听混音","Monitor")})}),e.jsx("button",{"data-command":"e6107799c8de",onClick:()=>E({}),children:f("重置","Reset")}),e.jsx(Ae,{"data-command":"a106b8a78893",disabled:!A,onClick:()=>{N(),b()},children:f("应用并限幅","Apply mix")})]})]}),e.jsx("h3",{children:f("真实引擎处理链","RVC signal chain")}),e.jsxs("div",{className:"readout",children:[Fn," · ",t.rate/1e3," kHz"]}),e.jsx("p",{children:f("演示模式只模拟移调，不运行神经网络。","Demo applies pitch effects without neural inference.")})]})}function Ui({pitch:n,set:t}){const a=nt(),l=m.useRef({x:0,v:0}),s=c=>t(Math.min(24,Math.max(-24,Math.round(c)))),r=(c,i=!1)=>{const o=c.currentTarget.getBoundingClientRect(),d=((c.clientX-o.left)/o.width-.5)*48,h=Math.round(d/12)*12;s(i&&Math.abs(h)<=12&&Math.abs(h-d)<1.3?h:d)};return e.jsxs("div",{className:"tune",children:[e.jsx("button",{"data-command":"77aca1e32e7d",onClick:()=>s(n-1),"aria-label":a("降低半音","Down one semitone"),children:e.jsx(Rs,{})}),e.jsxs("div",{"data-command":"2d4bdc043b62",className:"dial",tabIndex:0,role:"slider","aria-label":a("变调","Pitch"),"aria-valuemin":-24,"aria-valuemax":24,"aria-valuenow":n,onPointerDown:c=>{c.currentTarget.setPointerCapture(c.pointerId),l.current={x:c.clientX,v:n},r(c)},onPointerMove:c=>{c.currentTarget.hasPointerCapture(c.pointerId)&&r(c)},onPointerUp:c=>r(c,!0),onKeyDown:c=>{["ArrowLeft","ArrowDown","ArrowRight","ArrowUp","Home","End"].includes(c.key)&&(c.preventDefault(),s(c.key==="End"?24:c.key==="Home"?-24:n+(["ArrowLeft","ArrowDown"].includes(c.key)?-1:1)))},children:[Array.from({length:49},(c,i)=>e.jsx("i",{className:(i%6===0?"long ":"")+(i===n+24?"hot":""),style:{left:i/48*100+"%"},children:i%12===0&&e.jsxs("small",{children:[i>24?"+":"",i-24]})},i)),e.jsx("b",{"data-glass-host":"",style:{left:(n+24)/48*100+"%"},children:e.jsx($t,{still:!0})})]}),e.jsx("button",{"data-command":"3e00e1e51c19",onClick:()=>s(n+1),"aria-label":a("升高半音","Up one semitone"),children:e.jsx(on,{})})]})}function $a(){const n=m.useRef(null),t=m.useRef(null),a=m.useRef(0),l=m.useRef(0),s=m.useRef(0),r=m.useRef(null),c=m.useRef(null),[i,o]=m.useState(.85),[d,h]=m.useState(!1),[p,k]=m.useState(0);function R(b=0){cancelAnimationFrame(s.current),t.current&&(t.current.onended=null,t.current.stop(),t.current.disconnect(),t.current=null),h(!1),l.current=b,k(b)}function E(b,A=l.current){R();const y=n.current??=new AudioContext;y.resume(),r.current||(r.current=y.createGain(),c.current=y.createAnalyser(),c.current.fftSize=128,r.current.connect(c.current).connect(y.destination)),r.current.gain.value=i;const f=y.createBufferSource();f.buffer=b,f.connect(r.current),f.onended=()=>R(),t.current=f;const g=A>=b.duration?0:A;a.current=y.currentTime-g,f.start(0,g),h(!0);const v=()=>{l.current=Math.max(0,y.currentTime-a.current),k(Math.floor(l.current*25)/25),s.current=requestAnimationFrame(v)};v()}return m.useEffect(()=>()=>{cancelAnimationFrame(s.current),n.current?.close()},[]),{volume:i,setVolume:b=>{o(b),r.current&&(r.current.gain.value=b)},analyser:c,play:E,playing:d,time:p,stop:R,seek:(b,A)=>d?E(b,A):R(A)}}function Bi(n,t,a){const l=Math.round((a-t)*n.sampleRate),s=new AudioBuffer({numberOfChannels:n.numberOfChannels,sampleRate:n.sampleRate,length:l});for(let r=0;r<n.numberOfChannels;r++){const c=Math.round(t*n.sampleRate);s.getChannelData(r).set(n.getChannelData(r).subarray(c,c+l))}return s}function Ln(n,t){const a=n?.getChannelData(0);return a?Float32Array.from({length:t},(l,s)=>{const r=Math.floor(s*a.length/t),c=Math.floor((s+1)*a.length/t);let i=0;for(let o=r;o<c;o+=Math.max(1,Math.floor((c-r)/500)))i=Math.max(i,Math.abs(a[o]));return Math.min(1,Math.sqrt(i)*1.6)}):new Float32Array(t)}function Oi({audio:n,p:t,range:a,setRange:l,busy:s}){const r=m.useRef(null),c=nt(),i=n?.duration??0,o=m.useMemo(()=>Ln(n,300),[n]);return m.useEffect(()=>{const d=r.current,h=d.getContext("2d");function p(){const R=d.clientWidth*2,E=d.clientHeight*2;if(!R||!E)return;d.width=R,d.height=E;const b=Math.floor(R/8),A=new Uint8Array(64);t.playing&&!s&&t.analyser.current?.getByteFrequencyData(A);const y=getComputedStyle(d);for(let f=0;f<b;f++){const g=f/b,v=g*i,S=o[Math.floor(g*300)],T=Math.max(4,S*E*.8);h.fillStyle=y.getPropertyValue(v<t.time?"--a":"--wave"),h.fillRect(f*8,(E-T)/2,4,T),A[f%64]&&(h.fillStyle=y.getPropertyValue("--a"),h.fillRect(f*8,E-2-A[f%64]*.055,4,2))}a!==void 0&&i>10&&(h.fillStyle="#5bb8fc32",h.fillRect(a/i*R,0,10/i*R,E),h.strokeStyle="#70bfff",h.lineWidth=3,h.strokeRect(a/i*R,1,10/i*R,E-2))}p();const k=new ResizeObserver(p);return k.observe(d),()=>k.disconnect()},[t.time,o,s,a,i,t.playing]),e.jsxs("div",{className:"transport",children:[e.jsx(Ae,{"data-command":"a7a79037cf1c",className:"listen",disabled:!n,onClick:()=>n&&(t.playing?t.stop(t.time):t.play(n)),"aria-label":t.playing?c("暂停","Pause"):c("播放","Play"),children:e.jsx(Ue,{value:t.playing,className:"motionIcon",decorative:!0,children:t.playing?e.jsx(rn,{fill:"currentColor"}):e.jsx(ta,{fill:"currentColor"})})}),e.jsx("button",{"data-command":"5ac6988d32c9",className:"restart",disabled:!n,"aria-label":c("回到开头","Restart"),onClick:()=>n&&t.seek(n,0),children:e.jsx(Jn,{})}),e.jsxs("div",{className:"scope",children:[e.jsx("canvas",{ref:r}),e.jsx("input",{"data-command":"9392827adfa3","aria-label":a===void 0?c("播放位置","Position"):c("试听起点","Preview start"),type:"range",min:0,step:.01,max:a===void 0?i:Math.max(0,i-10),value:a??Math.min(i,t.time),disabled:!n,onChange:d=>a!==void 0?l(+d.target.value):n&&t.seek(n,+d.target.value)})]}),e.jsxs("small",{children:[ut(a??t.time)," / ",ut(i)]}),e.jsx("button",{"data-command":"cac7a44bfa04",title:c("静音","Mute"),onClick:()=>t.setVolume(t.volume?0:.85),children:e.jsx(Ue,{value:!!t.volume,className:"motionIcon",decorative:!0,children:t.volume?e.jsx(es,{}):e.jsx(ts,{})})})]})}function Hi(n,t){const a=document.createElement("canvas");a.width=1280,a.height=720;const l=a.getContext("2d"),s=Ln(n,120);function r(c){l.fillStyle="#0f1b33",l.fillRect(0,0,1280,720),l.fillStyle="#08183188",l.fillRect(0,0,1280,720),l.fillStyle="white",l.font="bold 36px system-ui",l.fillText("Vela",88,100),l.font="bold 64px system-ui",l.fillText(t,88,278,1090);for(let i=0;i<s.length;i++){const o=6+s[i]*155*(1+.15*Math.sin(i*.2+c*5));l.fillStyle=i/120<c/n.duration?"#91d4ff":"#ffffffaa",l.fillRect(90+i*9,452-o/2,5,o)}l.fillStyle="white",l.font="32px monospace",l.fillText(ut(c)+" / "+ut(n.duration),88,620)}return r(0),{canvas:a,draw:r}}function Wi({analyser:n,playing:t,still:a}){const l=m.useRef(null);return m.useEffect(()=>{const s=l.current,r=s.getContext("2d");let c=0,i=0;const o=new Uint8Array(64);function d(p){if(!a&&t&&(c=requestAnimationFrame(d)),p&&p-i<32)return;i=p;const k=s.getBoundingClientRect(),R=Math.min(2,devicePixelRatio),E=k.width,b=k.height;if(!E||!b)return;s.width=E*R,s.height=b*R,r.scale(R,R),t&&n.current?.getByteFrequencyData(o);const A=t?o.reduce((y,f)=>y+f,0)/16320:0;for(let y=0;y<2;y++){r.save(),y&&(r.translate(E,0),r.scale(-1,1));const f=r.createLinearGradient(0,0,E*.46,0);f.addColorStop(0,"rgba(29,100,255,.48)"),f.addColorStop(.36,"rgba(21,132,255,.43)"),f.addColorStop(.66,"rgba(0,174,231,.18)"),f.addColorStop(1,"rgba(50,173,242,0)"),r.lineWidth=.95,r.strokeStyle=f;for(let g=0;g<34;g++){const v=g/33;r.beginPath();for(let S=0;S<=155;S++){const T=S/155,N=b*(.53+(1+A)*(.32-.22*T)*Math.sin(T*8+y*2.75+v*2.3+p*.0014)*Math.cos(2.2*T+v*1.2)+.07*Math.sin(T*14+y*1.5-v*3+p*.001));r.lineTo(T*E*.46,N)}r.stroke()}r.restore()}}d(0);const h=new ResizeObserver(()=>{cancelAnimationFrame(c),d(0)});return h.observe(s),()=>{h.disconnect(),cancelAnimationFrame(c)}},[t,a,n]),e.jsx("canvas",{className:"swell","aria-hidden":!0,ref:l})}const kt=(n,t)=>{try{return localStorage.getItem("vela.v2."+n)??t}catch{return t}};function Lt(n,t){try{localStorage.setItem("vela.v2."+n,t)}catch{}}const Ka={arona:"bf9a5293f3178734e40c5f9a5d9c1933434f7f9aff353c63bb277288fdc56e0e",hoshino:"c72753b89ad18035827f8fc236c82722d6a4578bb8ec80ac353dfaa941c8635c",mika:"ed88a9717474c866b5f30edae491f33a913ad3443640d079cf55ceb8b41063e4",ako:"a0fc370bb8b8dff4a719109d533c3175dcac5b421067c7b5bb527f449a180295"},qi=n=>!!n&&Object.hasOwn(Ka,n.id)&&Ka[n.id]===n.hash,Ya=new URLSearchParams(location.search),Nn=Ya.has("demo")||!Ya.has("rvc")&&kt("mode","rvc")==="demo",Vi=n=>n<1e3?n+" B":n<1e6?(n/1e3).toFixed(1)+" KB":n<1e9?(n/1e6).toFixed(n<1e8?1:0)+" MB":(n/1e9).toFixed(2)+" GB",Gi=n=>n==="local"?[]:n?[n]:void 0;cn(Nn,kt("offline","true")==="true"?[]:void 0);function Xi(){const[n,t]=m.useState(kt("language","zh")==="en");return m.useLayoutEffect(()=>{document.documentElement.lang=n?"en":"zh-CN",document.title=n?"Vela · Voice studio":"Vela · 变声工作台",Lt("language",n?"en":"zh")},[n]),e.jsx(mt.Provider,{value:n,children:e.jsx($i,{toggle:()=>ln(()=>t(a=>!a))})})}function $i({toggle:n}){const t=m.useContext(mt),a=nt(),l=$a(),s=$a(),[r,c]=m.useState(kt("theme","light")==="dark"),[i,o]=m.useState(Nn),[d,h]=m.useState(kt("offline","true")==="true"?"local":""),[p,k]=m.useState(null),[R,E]=m.useState(""),[b,A]=m.useState(),[y,f]=m.useState(!1),[g,v]=m.useState([]),[S,T]=m.useState(kt("voice","arona")),[N,B]=m.useState([]),[P,x]=m.useState(),[j,O]=m.useState(!1),[I,ue]=m.useState([]),[J,te]=m.useState(""),[L,ce]=m.useState(!1),[$,ie]=m.useState(),[he,K]=m.useState(""),[M,le]=m.useState(!1),[ae,me]=m.useState("file"),[C,G]=m.useState("voice"),[D,ye]=m.useState("natural"),[ee,fe]=m.useState({}),[xe,Se]=m.useState(),[Xe,Ce]=m.useState(0),[ne,We]=m.useState(),[Qe,ft]=m.useState(""),[oe,st]=m.useState([]),[Be,Ee]=m.useState(0),[Oe,He]=m.useState("source"),[Ne,Me]=m.useState(0),[ge,be]=m.useState(!1),[qe,Pe]=m.useState({}),[De,$e]=m.useState(!1),[Ve,Ke]=m.useState([]),[Je,_]=m.useState(60),[re,ve]=m.useState(-1),[F,X]=m.useState(""),[W,H]=m.useState("cmn"),[U,Y]=m.useState("f3"),[Z,de]=m.useState(160),[Fe,it]=m.useState(50),[we,ot]=m.useState(),[Ge,Ct]=m.useState(!1),[ka,Ca]=m.useState([0,0]),aa=m.useRef(null),pt=m.useRef(null),na=m.useRef(void 0),sa=m.useRef(0),Ea=m.useRef(!1),Et=m.useRef(null),[Dn,_n]=m.useState(()=>matchMedia("(prefers-reduced-motion:reduce)").matches);m.useEffect(()=>{const u=matchMedia("(prefers-reduced-motion:reduce)"),w=()=>_n(u.matches);return u.addEventListener("change",w),()=>u.removeEventListener("change",w)},[]);const[Ma,zn]=m.useState([]);m.useEffect(()=>{let u=!0;return Q().inspectEncoders?.().then(w=>{u&&zn(["webm","mp4"].filter(z=>w[z]))}).catch(()=>{}),()=>{u=!1}},[]);const Te=g.find(u=>u.id===S)??g[0],q=oe[Be],In=Q().getCapabilities(),_t=N.find(u=>u.name==="♥")?.ids??[],Mt={...vs[D],pitch:0,registerPitch:0,...ee},Aa=u=>t?u.en:u.zh,et=ne?.duration??0,Re=L||!!we,ia=m.useMemo(()=>q?.previewRangeSec&&ne?Bi(ne,...q.previewRangeSec):ne,[q,ne]),zt=m.useMemo(()=>{if(!q?.stems.back.length)return;const u=q.stems.back,w=new AudioBuffer({numberOfChannels:u.length,sampleRate:q.stems.rate,length:u[0].length});return u.forEach((z,V)=>w.getChannelData(V).set(z)),w},[q]),Un=Oe==="source"?ia:Oe==="back"?zt:q?.audio,gt=async()=>{const u=await Q().listModels();v(u),B(await Q().getCollections()),T(w=>u.some(z=>z.id===w)?w:u[0].id)};function _e(u){clearTimeout(sa.current),K(u),sa.current=window.setTimeout(()=>K(""),6500)}m.useEffect(()=>(gt().catch(u=>_e(ma(u,a))),()=>{na.current?.cancel(),pt.current?.abort(),clearTimeout(sa.current)}),[]),m.useLayoutEffect(()=>{Lt("theme",r?"dark":"light"),document.documentElement.classList.toggle("dark",r)},[r]),m.useEffect(()=>{Lt("voice",S)},[S]),m.useEffect(()=>{s.playing||te("")},[s.playing]);const tt=()=>{l.stop(),s.stop(),te("")},Ye=()=>{tt(),Ee(0),st([]),He("source"),Pe({}),$e(!1)},It=async(u,w)=>{if(pt.current)return;const z=new AbortController;pt.current=z,ce(!0),K(""),A(void 0),ie(void 0);try{await u({signal:z.signal,onProgress:V=>{z.signal.aborted||ie(V)}}),z.signal.throwIfAborted()}catch(V){const pe=String(V);if(z.signal.aborted||/AbortError/.test(pe))throw V;const Le=/MODEL SOURCE |SOURCE (METADATA )?UNAVAILABLE|MODEL FETCH FAILED|HTTP \d{3}|(?:TIMEOUT|FETCH|INCOMPLETE) · /.test(pe),at=/LOCAL MODELS MISSING|MODEL DOWNLOAD NOT APPROVED|LICENSE PENDING|UNAPPROVED SOURCE|RIGHTS REQUIRED/.test(pe);if(w&&(Le||at)||/MODEL SOURCE |LOCAL MODELS MISSING|SOURCE (METADATA )?UNAVAILABLE|MODEL DOWNLOAD NOT APPROVED|MODEL FETCH FAILED/.test(pe)){const rt=pe.match(/(?:models\/)?[a-z\d_./-]+\.(?:onnx|bin|json)\b/i)?.[0]?.slice(-110),ua=pe.match(/HTTP \d{3}|TIMEOUT|INCOMPLETE|FETCH/)?.[0],Tt=ma(V,a);E([Tt,ua,rt&&!Tt.includes(rt)?rt:""].filter(Boolean).join(" · ")),Le&&A(w)}else _e(ma(V,a));throw V}finally{pt.current=null,ce(!1),ie(void 0)}},oa=async(u,w)=>{f(!0);let z;try{z=await u}finally{f(!1)}return w.signal?.throwIfAborted(),z?(await new Promise((V,pe)=>{const Le=()=>at(!1),at=rt=>{w.signal?.removeEventListener("abort",Le),Et.current=null,k(null),x(void 0),rt&&!w.signal?.aborted?V():pe(w.signal?.reason||new DOMException("Cancelled","AbortError"))};Et.current=at,w.signal?.addEventListener("abort",Le,{once:!0}),k(z),x("model-download")}),z.keys):[]},ze=u=>It(u).catch(()=>{}),Ta=()=>{pt.current||(x(void 0),E(""),It(async u=>{const w=Q();if(!w.inspectBaseAssets)throw Error("SOURCE UNAVAILABLE");const z=await oa(w.inspectBaseAssets(u),u);u.signal?.throwIfAborted(),await w.preloadBaseModels({...u,allowedModelDownloads:z}),u.signal?.throwIfAborted(),await gt(),x("models"),_e(a("基础组件已保存在本机","Base components are on this device"))},"base").catch(()=>{}))},Bn=u=>{if(E(""),j){if(!I.includes(u.id)&&I.length===3)return _e(a("最多对比三个声线","Choose up to three voices"));ue(I.includes(u.id)?I.filter(w=>w!==u.id):[...I,u.id]),Ye();return}Ye(),T(u.id),fe({}),Ce(0),C!=="chorus"&&Ke([{id:u.id,start:0}])},On=u=>{if(J===u.id){s.stop(),te("");return}tt(),ze(async w=>{const z=await Q().getPreviewAudio(u.id,w),V=await Q().decodeAudio(z,w.signal);te(u.id),s.play(V),i&&_e(a("演示提示音，不代表真实声线","Demo chime, not the actual voice"))})},Ut=(u,w=d)=>{tt(),Ye(),cn(u,Gi(w)),E(""),h(w),Lt("offline",String(w==="local")),o(u),Lt("mode",u?"demo":"rvc"),fe({}),Ce(0)},Bt=async(u,w,z,V=-1)=>{const pe=await Q().inspectInput(u,z);z.signal?.throwIfAborted(),Ye(),We(u),E(""),ft(w),ve(V),Se(pe),G(pe.isSong?"song":"voice"),Ke([{id:Te.id,start:0}]),fe({}),Ce(0),Me(pe.bestStartSec),be(!1)},Pa=u=>ze(async w=>{tt(),me("file"),await Bt(await Q().decodeAudio(u,w.signal),u.name,w)});m.useEffect(()=>{const u=V=>{V.preventDefault(),!Re&&!P&&le(!0)},w=V=>{V.relatedTarget||le(!1)},z=V=>{V.preventDefault(),le(!1);const pe=V.dataTransfer?.files[0];!Re&&!P&&pe&&Pa(pe)};return window.addEventListener("dragover",u),window.addEventListener("dragleave",w),window.addEventListener("drop",z),()=>{window.removeEventListener("dragover",u),window.removeEventListener("dragleave",w),window.removeEventListener("drop",z)}});async function Hn(){if(we){ot(void 0),na.current=void 0,await ze(async u=>Bt(await we.stop(),a("麦克风录音","Mic take"),u));return}tt(),Ct(!1),Ca([0,0]),await ze(async u=>{const w=await Q().recordMicrophone({...u,onLevel:(z,V)=>Ca([z,V])});na.current=w,ot(w)})}const ra=u=>{fe(w=>({...w,...u})),u.pitch!==void 0&&Ce(0)},Fa=()=>ne&&It(async u=>{const w=Q();E("");const z=i?void 0:await oa(w.inspectAnalysisAssets(C,u),u),V=await w.computeAutoParameters(ne,Te.id,{...u,scene:D,mode:C,allowedModelDownloads:z});fe(V.controls),Ce(V.source),_e(V.reliable?a("已按输入音域匹配音高","Pitch matched to the source"):a("有效基频较少，已保留原调","Too little pitch data. Kept original key."))},"auto").catch(()=>{}),la=(u,w=Be)=>{const z=u==="source"?ia:u==="back"?zt:oe[w]?.audio;if(z){if(w!==Be){if(De)return _e(a("请先应用混音","Apply the mix before switching voices"));Pe({})}s.stop(),He(u),Ee(w),l.playing&&l.play(z,l.time)}},Ot=async(u=!1)=>{if(!ne){aa.current?.click();return}if(j&&I.length<2){_e(a("请再选一个声线","Choose another voice"));return}tt(),await It(async w=>{E("");const z=et>10?Math.max(0,Math.min(Ne,et-10)):0,V=!u&&(ge||j)?[z,Math.min(z+10,et)]:void 0,pe={...w,input:ne,modelId:u&&q?q.modelIds[0]:Te.id,previewRangeSec:V,scene:D,overrides:ee,segments:Ve,crossfadeMs:Je},Le=Q(),at=j&&!u,rt=at&&C==="chorus"?"voice":C,ua=i?void 0:await oa(Le.inspectConversionAssets(pe,rt,at?I:void 0),w),Tt={...pe,allowedModelDownloads:ua},za=at?await Le.auditionMultipleVoices({...Tt,modelIds:I,mode:C==="song"?"song":"voice"}):[await(C==="song"?Le.convertSong:C==="chorus"?Le.convertChorus:Le.convertVoice)(Tt)];w.signal?.throwIfAborted(),st(za),Ee(0),He("render"),Pe({}),$e(!1),za[0].historyError&&_e(a("已生成，但本地空间不足，历史未保存","Ready. History could not be saved.")),gt()},u?"full":"convert")},Ht=()=>{P==="model-download"&&Et.current?Et.current(!1):L||x(void 0)},Wn={advanced:a("进阶调音","Advanced tuning"),collections:a("管理合集","Collections"),models:a("引擎与模型","Engine & models"),engine:a("选择引擎","Choose engine"),history:a("本地历史","Local history"),export:a("导出成品","Export audio"),"model-download":a("下载所需模型","Download required models")},qn=u=>{Ut(u.mode.startsWith("demo")),O(!1),be(!1),T(u.modelIds[0]),fe(u.params[u.modelIds[0]]);const w=u.mode.replace("demo-","");G(w),Ke(u.segments.length&&u.segments.every(z=>z.start<et)?u.segments:[{id:u.modelIds[0],start:0}]),Ht(),_e(a("声线和参数已恢复，请检查当前输入","Voice and settings restored. Check your input."))},Vn=u=>q&&ze(async w=>{const z=(i?"Demo · ":"")+(g.find(pe=>pe.id===q.modelIds[0])?.en??"Vela");let V;if(u==="mp4"||u==="webm"){const{canvas:pe,draw:Le}=Hi(q.audio,z);V=await Q().exportVideo(pe,q.audio,u,{...w,draw:Le})}else V=await Q().exportAudio(q.audio,u,w);ja(V,z+"."+(u==="wav16"?"wav":u)),x(void 0)}),La=e.jsx(yt,{on:L&&!p,children:L&&!p&&e.jsxs("section",{className:"task motion-enter",children:[e.jsxs("div",{role:"status",children:[e.jsx("strong",{children:y?a("检查本地缓存和模型来源…","Checking the local cache and model sources…"):$?t?$.humanMessageEn:$.humanMessageZh:a("正在本地处理…","Working on device…")})," ",$?$.percent+"%":"",e.jsxs("small",{children:[$?.etaSec?a("约 ","About ")+$.etaSec+" s ":"",$?.bytesLoaded?a("已校验 ","Verified ")+Zt($.bytesLoaded):"",$?.bytesTotal?" / "+Zt($.bytesTotal):""]}),e.jsx("div",{className:"taskTrack",role:"progressbar","aria-label":a("处理进度","Processing progress"),"aria-valuenow":$?Math.max(0,Math.min(100,$.percent)):void 0,"aria-valuemin":0,"aria-valuemax":100,"data-indeterminate":!$||void 0,children:e.jsx("i",{style:{transform:$?"scaleX("+Math.max(0,Math.min(1,$.percent/100))+")":void 0}})})]}),e.jsx("button",{"data-command":"ccb6ea3ca97f",onClick:()=>pt.current?.abort(),children:a("取消","Cancel")})]})}),Na=e.jsx(yt,{on:!!he,children:he&&e.jsxs("button",{"data-command":"de02543c6f89",role:"status",className:"notice motion-enter",onClick:()=>K(""),children:[e.jsx(Ue,{value:he,children:he}),e.jsx(ya,{})]})}),Gn=m.useMemo(()=>Te?e.jsx(Ni,{voices:g,id:Te.id,choose:Bn,preview:On,sounding:s.playing?J:"",fav:_t,favorite:u=>ze(async()=>{await Q().setCollection("♥",_t.includes(u.id)?_t.filter(w=>w!==u.id):[..._t,u.id]),await gt()}),compare:j,compared:I,comparison:()=>{Ye(),C==="chorus"&&G("voice"),O(!j),ue([Te.id])},collections:N,manage:()=>Ze("collections"),locked:Re}):null,[g,Te,t,N,j,I,Re,C,J,s.playing,i]);if(!Te)return e.jsx("main",{children:he||a("正在加载本地声线…","Loading voices…")});const Ze=u=>{tt(),x(u)},Da=[a("男声朗读","Narration"),a("女声清唱","Vocal melody"),a("日语台词","Japanese line")],ca=!(L||Dn||!In.webgl||(navigator.deviceMemory??8)<=2),At=j?I.map(u=>g.find(w=>w.id===u)).filter(u=>!!u):[Te],da=C==="chorus"&&Ve.length?Ve.map(({id:u})=>g.find(w=>w.id===u)):At,_a=!!da.length&&da.every(qi),Xn=xe?.clipped?a("存在削波，建议调低录音增益","Clipping detected. Lower the mic gain."):xe&&xe.lufs<-32?a("音量偏小，生成时会进行响度匹配","Quiet take. Loudness matching is active."):xe&&xe.noiseFloorDb>-38&&!xe.isSong?a("低电平段偏响，建议靠近麦克风","Try moving closer to the mic."):a("音频已载入","Audio loaded");return e.jsxs(ns.Provider,{value:ca,children:[e.jsx(ss,{}),e.jsxs("div",{className:"app "+(L?"busy":""),"data-inferring":L,children:[e.jsxs("header",{children:[e.jsxs("div",{className:"brand",children:[e.jsx("svg",{width:"38",height:"35",viewBox:"0 0 38 35","aria-hidden":!0,children:e.jsx("g",{stroke:"currentColor",strokeWidth:"4.8",strokeLinecap:"round",transform:"skewX(-12) translate(4 0)",children:e.jsx("path",{d:"M3 13v7M10 7v19M17 4v27M24 9v15M31 12v7"})})}),"Vela"]}),e.jsx("span",{className:"subtitle",children:a("变声工作台","Voice studio")}),e.jsxs("div",{className:"actions",children:[e.jsxs(Ae,{"data-command":"327f5d312eea",clear:!0,className:"status",disabled:Re,onClick:()=>Ze("engine"),title:a("切换引擎","Change engine"),children:[e.jsx("i",{className:"dot "+(i?"amber":"")}),i?a("演示模式","Demo"):a("本地 RVC","Local RVC"),e.jsx(Nt,{})]}),e.jsx("button",{"data-command":"c5836dad2b72",className:"topicon",title:a("引擎与模型","Engine & models"),disabled:Re,onClick:()=>Ze("models"),children:e.jsx(is,{})}),e.jsx("button",{"data-command":"968d57b8a5f7",className:"topicon",title:a("切换主题","Switch theme"),onClick:()=>ln(()=>c(u=>!u)),children:r?e.jsx(os,{}):e.jsx(rs,{})}),e.jsx("button",{"data-command":"722a2723ce00",className:"topicon",title:a("切换语言","Language"),onClick:n,children:t?"中":"EN"}),e.jsxs("button",{"data-command":"a1b5f5f65f97",className:"topicon recent",title:a("本地历史","Local history"),disabled:Re,onClick:()=>Ze("history"),children:[e.jsx(ls,{}),e.jsx("span",{children:a("历史记录","History")})]})]})]}),e.jsxs("main",{className:"workspace",inert:L,children:[Gn,e.jsxs("div",{className:"bench",children:[e.jsxs("section",{className:"inputZone "+(M?"drag":""),children:[e.jsx(Wi,{analyser:l.analyser,playing:l.playing,still:!ca}),e.jsx("div",{className:"inputTop",children:e.jsx(cs,{children:e.jsx(Kt,{"data-command":"7bde263a27ef",kind:"inputTabs",label:a("输入来源","Input source"),items:[["file",e.jsxs(e.Fragment,{children:[e.jsx(ds,{}),a("音频文件","File")]})],["mic",e.jsxs(e.Fragment,{children:[e.jsx(Ua,{}),a("录音","Record")]})],["tts",e.jsxs(e.Fragment,{children:[e.jsx(Ss,{}),a("文字转语音","Text to speech")]})]],value:ae,onChange:u=>{!Re&&u!==ae&&(Ea.current=!0,me(u))}})})}),e.jsx("input",{"data-command":"5693c5633d4f",ref:aa,className:"hidden",type:"file",accept:"audio/*,.wav,.mp3,.flac,.ogg,.m4a",onChange:u=>{const w=u.target.files?.[0];w&&Pa(w),u.target.value=""}}),e.jsxs("div",{className:Ea.current?"inputPane inputPane-enter":"inputPane",children:[ae==="file"?e.jsxs("button",{"data-command":"e1ab6cd77787",className:"drop",disabled:Re,onClick:()=>aa.current?.click(),children:[e.jsxs("span",{className:"cloud","data-glass-host":"",children:[e.jsx($t,{clear:!0,backdrop:".inputZone"}),e.jsx(us,{})]}),e.jsx("strong",{children:M?a("松开导入音频","Drop to load"):ne?re>=0?Da[re]+" · "+a("合成示例","Synthesized"):Qe:a("拖入音频，或点击上传","Drop audio or click to browse")}),e.jsx("span",{children:ne?ut(et)+" · "+(ne.sampleRate/1e3).toFixed(1)+" kHz · "+a("点击更换","Replace"):"WAV · MP3 · M4A · FLAC · OGG"})]}):ae==="mic"?e.jsxs("div",{className:"recorder",children:[e.jsx("div",{className:"time",children:ut(we?ka[1]:0)}),e.jsx("meter",{min:"0",max:".35",value:we?ka[0]:0}),e.jsxs("div",{className:"line",children:[we&&e.jsxs(Ae,{"data-command":"e068176d729c",onClick:()=>{Ge?we.resume():we.pause(),Ct(!Ge)},children:[Ge?e.jsx(ta,{}):e.jsx(rn,{}),Ge?a("继续","Resume"):a("暂停","Pause")]}),e.jsxs(Ae,{"data-command":"776a70f1ce99",className:"record",disabled:L,onClick:Hn,children:[e.jsx(Ue,{value:!!we,className:"motionIcon",decorative:!0,children:we?e.jsx(tn,{}):e.jsx(Ua,{})}),e.jsx(Ue,{value:!!we,children:we?a("结束并使用","Stop & use"):a("开始录音","Record audio")})]})]})]}):e.jsxs("div",{className:"typebox",children:[e.jsx("textarea",{"data-command":"4f805283007d",maxLength:1500,value:F,placeholder:a("输入要朗读的文字…","Type a line to speak…"),onChange:u=>X(u.target.value)}),e.jsxs("div",{className:"line",children:[e.jsx("select",{"data-command":"c62318509161",value:W,"aria-label":a("语种","Language"),onChange:u=>H(u.target.value),children:Q().listTtsVoices().map(u=>e.jsx("option",{value:u.language,children:u.name},u.name))}),e.jsxs("select",{"data-command":"0cc2ff7ce2bd","aria-label":a("声音","Voice"),value:U,onChange:u=>Y(u.target.value),children:[e.jsx("option",{value:"f3",children:a("女声","Feminine")}),e.jsx("option",{value:"m3",children:a("男声","Masculine")})]}),e.jsx(Ae,{"data-command":"99a565bc8923",disabled:L||!F.trim(),onClick:()=>ze(async u=>{const w=await Q().synthesizeLocalTts(F,{...u,language:W,voice:U,style:Fe,speed:Z});await Bt(w,a("本地合成","Local TTS"),u),l.play(w)}),children:a("合成试听","Speak")})]}),e.jsxs("div",{className:"line",children:[e.jsx(St,{"data-command":"77390f4a05f1",name:a("语速","Speed"),v:Z,min:90,max:300,step:1,set:de}),e.jsx(St,{"data-command":"42d78d2fc96f",name:a("语调","Style"),v:Fe,min:5,max:95,step:1,set:it})]})]}),ae==="file"&&e.jsxs("div",{className:"samples",children:[e.jsx("small",{children:a("试试示例","Samples")}),Da.map((u,w)=>e.jsxs(Ae,{"data-command":"f65ff09678c2",clear:!0,backdrop:".inputZone",disabled:L,title:a("本地合成示例","Synthesized sample"),onClick:()=>ze(async z=>{tt();const V=await xs(Q(),w,z);await Bt(V,u,z,w),l.play(V)}),children:[w===1?e.jsx(hs,{}):e.jsx(Qa,{}),u]},w))]})]},ae)]}),e.jsx(yt,{on:!!ne&&!!xe,children:ne&&xe&&e.jsxs("div",{className:"doctor motion-enter",children:[e.jsx(en,{}),e.jsx("strong",{children:C==="song"?a("翻唱","Song"):C==="chorus"?a("合唱","Chorus"):a("语音","Voice")}),e.jsxs("span",{children:[Xn," · ",xe.lufs.toFixed(1)," LUFS"]}),e.jsxs("button",{"data-command":"1af2c2ad08bd",onClick:()=>{Ye(),G(C==="voice"?"song":"voice")},children:[e.jsx(bs,{}),C==="voice"?a("改为翻唱","Use Song"):a("改为语音","Use Voice")]})]})}),e.jsxs("section",{className:"tone panel",children:[e.jsxs("div",{className:"toneTop",children:[e.jsx("h2",{children:a("声音调校","Voice settings")}),e.jsxs("button",{"data-command":"3e27f174824f",disabled:Re,className:"link",onClick:()=>Ze("advanced"),children:[e.jsx(Ja,{}),a("进阶调音","Advanced")]})]}),e.jsx("div",{className:"scene",children:e.jsx(Kt,{"data-command":"c93a0fb93297",label:a("场景","Preset"),value:D,onChange:u=>{ye(u),fe(w=>w.pitch===void 0?{}:{pitch:w.pitch})},items:[["natural",e.jsxs(e.Fragment,{children:[e.jsx(ws,{}),a("自然像原角","Natural")]})],["smooth",e.jsxs(e.Fragment,{children:[e.jsx(ks,{}),a("极致防电音","Smooth")]})],["song",e.jsxs(e.Fragment,{children:[e.jsx(ms,{}),a("K 歌翻唱感","Karaoke")]})],["subtle",e.jsxs(e.Fragment,{children:[e.jsx(fs,{}),a("原声微调","Subtle")]})]]})}),e.jsxs("div",{className:"pitchHead",children:[e.jsx("strong",{children:a("变调","Pitch")}),e.jsxs("b",{children:[Mt.pitch>0?"+":"",Mt.pitch]}),e.jsx("small",{children:a("半音","st")}),e.jsx("div",{className:"mini",children:[-12,0,12].map((u,w)=>e.jsx("button",{"data-command":"543ffffd6a3a","aria-pressed":Mt.pitch===u,onClick:()=>ra({pitch:u}),children:[a("女转男 −12","−12"),a("原调","Original"),a("男转女 +12","+12")][w]},u))}),e.jsxs("button",{"data-command":"fe32a64ef516",className:"link",disabled:Re||!ne,onClick:Fa,children:[e.jsx(js,{}),Xe?Math.round(Xe)+" Hz":a("智能匹配","Auto pitch")]})]}),e.jsx(Ui,{pitch:Mt.pitch,set:u=>ra({pitch:u})}),e.jsxs("div",{className:"runRow",children:[e.jsxs("div",{className:"picked",children:[e.jsx(Pn,{voice:At[0]??Te}),e.jsxs("div",{children:[e.jsx("strong",{children:e.jsx(Ue,{value:At.map(u=>u.id).join("/"),children:At.length?At.map(Aa).join(" / "):a("选择声线","Choose voices")})}),e.jsx("small",{children:i?a("演示移调","Demo effect"):(C==="chorus"?a("合唱","Chorus"):C==="song"?a("翻唱","Song"):a("语音","Voice"))+" · "+Te.rate/1e3+" kHz"})]})]}),!j&&e.jsx(Yt,{"data-command":"63e471222d56",label:a("先试听 10 秒","Preview 10s"),on:ge,change:()=>{Re||(be(!ge),q&&Ye())}}),ca?e.jsx(Li,{material:"tinted",size:"lg",disabled:Re||!ne||j&&I.length<2,onAction:()=>Ot(),onActionError:()=>{},pendingLabel:a("处理中","Working"),successLabel:a("已完成","Done"),resetAfter:1350,className:"convert bg-blue-600 text-white",children:j?a("生成对比","Compare"):ge?a("生成试听","Preview"):i?a("演示变声","Demo effect"):a("一键变声","Convert")},P==="engine"?"change":i?"demo":"real"):e.jsx("button",{"data-command":"57ebbffada14",className:"convert basic",disabled:Re||!ne||j&&I.length<2,onClick:()=>Ot().catch(()=>{}),children:L?a("处理中","Working"):j?a("生成对比","Compare"):ge?a("生成试听","Preview"):i?a("演示变声","Demo effect"):a("一键变声","Convert")})]}),!ne&&!i&&e.jsxs("button",{"data-command":"23e1344611bc",className:"subtleHelp",onClick:()=>Ze("engine"),children:[e.jsx(ps,{}),a("音频仅在本机处理 · 可导入自有模型，或体验免模型演示","On-device audio · Import licensed files or try Demo"),e.jsx(fa,{})]}),i&&e.jsx("small",{className:"subtleHelp",children:a("演示使用合成提示音和移调效果，不代表角色音色","Demo uses chimes and pitch effects, not a trained voice.")}),ne&&!i&&!q&&e.jsx("small",{className:"subtleHelp",children:a("仅处理已获授权的音频与模型 · 首次按所选声线准备本地资源","Authorized use only · First run prepares local files for the selected voice")}),!i&&!!da.length&&e.jsx("small",{className:"subtleHelp","data-voice-validation":_a?"historical":"pending",children:_a?a("该版本有历史技术记录。授权、安装和本机试算需另行确认。","Historical test only. Check permission, installation and a local trial separately."):a("部分声线缺少历史记录。使用前请确认授权并导入完整文件。","At least one selected revision is not browser-tested. File availability does not establish inference compatibility.")})]}),!!R&&e.jsxs("section",{className:"modelIssue motion-enter",role:"status",children:[e.jsxs("div",{children:[e.jsx("strong",{children:a("模型尚未就绪","Model files not ready")}),e.jsx("span",{children:R})]}),b&&e.jsx("button",{"data-command":"4bf00bff766a",className:"link",disabled:Re||!ne&&b!=="base",onClick:()=>{b==="base"?Ta():b==="auto"?Fa()?.catch(()=>{}):Ot(b==="full").catch(()=>{})},children:a("重试检查","Retry check")}),e.jsx("button",{"data-command":"39d3bb08f675",className:"link",onClick:()=>Ze("models"),children:a("导入已授权模型","Import authorized models")})]}),e.jsxs("section",{className:"deck panel",children:[e.jsxs("div",{className:"deckHead",children:[e.jsx("h2",{children:a("试听台","Listen")}),e.jsxs("div",{className:"tracks",children:[e.jsx("button",{"data-command":"03849c9c0c2c",disabled:!ia,"aria-pressed":Oe==="source",onClick:()=>la("source"),children:a("原声","Original")}),(C!=="voice"||zt)&&e.jsx("button",{"data-command":"f5e74fd67ebe",disabled:!zt,"aria-pressed":Oe==="back",onClick:()=>la("back"),children:a("伴奏","Backing")}),(oe.length?oe:[void 0]).map((u,w)=>e.jsx("button",{"data-command":"8b48c54fb5bd",disabled:!u,"aria-pressed":Oe==="render"&&Be===w,onClick:()=>la("render",w),children:oe.length>1?"ABC"[w]:a("变声","Result")},w))]}),e.jsxs("button",{"data-command":"f754fee789eb",className:"export",disabled:!q||L||De,onClick:()=>Ze("export"),children:[e.jsx(nn,{}),a("导出","Export"),e.jsx(Nt,{})]})]}),e.jsx(yt,{on:!!q&&!!q.params[q.modelIds[0]],children:q&&q.params[q.modelIds[0]]&&e.jsxs("small",{className:"resultMeta motion-enter",children:[a("已生成","Rendered")," ·"," ",Aa(g.find(u=>u.id===q.modelIds[0])??Te)," ·"," ",q.audio.sampleRate/1e3," kHz ·"," ",q.params[q.modelIds[0]].pitch>0?"+":"",q.params[q.modelIds[0]].pitch," ",a("半音","st")]})}),e.jsx(Oi,{p:l,audio:Un,range:ne&&et>10&&!q&&(ge||j)?Ne:void 0,setRange:Me,busy:L}),ne&&et>10&&!q&&(ge||j)&&e.jsx("small",{children:a("拖动波形选取 10 秒试听片段","Drag to select a 10-second clip")}),q?.previewRangeSec&&e.jsxs("button",{"data-command":"436f4f9c0588",className:"link full",disabled:Re,onClick:()=>{const u=q.modelIds[0];Ot(!0).then(()=>{O(!1),be(!1),T(u)}).catch(()=>{})},children:[a("选用当前声线生成完整版","Use this voice for full track"),e.jsx(fa,{})]}),De&&e.jsx("button",{"data-command":"ef735f0913c2",className:"link",onClick:()=>Ze("advanced"),children:a("请先应用混音","Apply your mix first")})]})]})]}),!P&&e.jsxs(e.Fragment,{children:[Na,La]}),e.jsxs(gs,{view:P,title:P?Wn[P]:void 0,close:Ht,children:[P==="model-download"&&p&&e.jsxs("div",{className:"modelConsent",children:[e.jsx("p",{children:a("将下载下列缺少的文件。完成后自动继续本次操作，音频只在本机处理，不会上传。","Download the missing files below and resume this operation. Audio stays on this device.")}),e.jsxs("div",{className:"readout",children:[e.jsx("div",{children:p.keys.join(" · ")}),e.jsx("div",{children:p.sources?.join(" · ")}),e.jsx("div",{children:p.licenses?.join(" · ")}),a("缺少 ","Missing "),p.keys.length,a(" 项模型资源"," model resources"),p.bytes?" · "+a(p.completeSize?"约 ":"已知至少 ",p.completeSize?"about ":"at least ")+Vi(p.bytes):"",e.jsx("br",{}),p.completeSize?a("网络用量不含重试。","Transfer estimate excludes retries."):a("部分文件的大小没有公布，实际下载可能更多。","Some file sizes are not published, so the download may be larger."),p.paired&&e.jsxs(e.Fragment,{children:[" ",a("包含旧资源的双来源校验。","Includes two-source verification for legacy files.")]})]}),e.jsx("p",{children:a("请确认你有权使用所选模型。校验通过的完整模型会保存在此浏览器，之后可以复用。","Confirm you are authorized to use these models. Verified files are cached in this browser for reuse.")}),e.jsxs("div",{className:"line",children:[e.jsx("button",{"data-command":"79d2ac9f0ef4","data-model-cancel":"",onClick:Ht,children:a("取消","Cancel")}),e.jsx(Ae,{"data-command":"550c4c3e60a4",className:"modelApprove","data-model-approve":"",onClick:()=>Et.current?.(!0),children:a("确认下载并继续","Download and continue")})]})]}),P==="engine"&&e.jsxs(e.Fragment,{children:[e.jsx("p",{children:a("选择本次工作方式，可随时切换。","Choose how to process audio. Switch any time.")}),[!1,!0].map(u=>e.jsxs("button",{"data-command":"55e62cba2357",className:"choice","aria-pressed":i===u,onClick:()=>{Ut(u),Ht()},children:[e.jsx("strong",{children:u?a("免模型演示","Try demo"):a("本地 RVC","Local RVC")}),e.jsx("span",{children:u?a("用本地移调体验流程，无需下载声线权重。","Pitch effects for the workflow. No voice weights required."):a("使用已获授权的模型。历史声线需要自行导入合法文件。","Import files you are licensed to use for legacy voices.")})]},String(u))),e.jsxs("button",{"data-command":"e0dbcc6b527c",className:"link",onClick:()=>x("models"),children:[a("管理本地模型","Manage models"),e.jsx(fa,{})]})]}),P==="collections"&&e.jsx(_i,{all:g,refresh:gt,lists:N,run:ze}),P==="history"&&e.jsx(zi,{run:ze,voices:g,restore:qn,play:u=>{x(void 0),s.play(u)}}),P==="models"&&e.jsx(Di,{all:g,voice:Te,refresh:gt,select:u=>{Ye(),T(u)},run:ze,mirror:d,configure:u=>{Ut(i,u),_e(a("已应用到本次会话","Applied to this session"))},demo:i,switchDemo:()=>Ut(!i),preload:Ta}),P==="advanced"&&e.jsx(Ii,{all:g,voice:Te,mode:C,setMode:u=>{u!==C&&Ye(),G(u),u==="chorus"&&O(!1)},settings:Mt,adjust:ra,reset:()=>{fe({}),Ce(0)},duration:et,cues:Ve,setCues:Ke,fade:Je,setFade:_,output:q,mix:qe,dirty:De,remix:u=>{Pe(u),$e(!0)},scene:D,apply:()=>q&&ze(async u=>{const w=await Q().renderMix(q.stems,qe,u);st(oe.map((z,V)=>V===Be?{...z,audio:w}:z)),$e(!1),_e(a("混音已更新","Mix updated"))})}),P==="export"&&q&&e.jsxs(e.Fragment,{children:[e.jsxs("p",{children:[ut(q.audio.duration)," · ",q.audio.sampleRate/1e3," ","kHz ·"," ",i?a("演示效果","Demo"):a("本地变声","Local RVC")]}),["wav","wav16","mp3","webm","mp4"].map((u,w)=>e.jsxs("button",{"data-command":"b1c885536889",disabled:L||w>2&&!Ma.includes(u),className:"choice",onClick:()=>Vn(u),children:[e.jsx("strong",{children:["WAV · Float32","WAV · PCM16","MP3 · 320 kbps","WebM","MP4"][w]}),e.jsx("span",{children:w<2?a("原生采样率","Native rate"):w===2?a("高码率音频","High bitrate"):Ma.includes(u)?a("动态波形视频，按时长录制","Waveform video, real-time recording"):a("此浏览器不支持","Unsupported in this browser")})]},u))]}),Na,La]})]})]})}as.createRoot(document.getElementById("root")).render(e.jsx(Xi,{}));
