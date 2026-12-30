import{C as pu,g as $a,F as Xp,R as Yp,S as Jp,m as wr,T as Ye,U as bi,V as ye,W as ba,X as ec,Y as cu,Z as ri,r as lt,_ as hu,$ as tc,a0 as ic,a1 as ac,a2 as fu,a3 as rc,a4 as nc,a5 as sc,a6 as oc,a7 as uc,a8 as lc,a9 as dc,aa as pc}from"./render.worker-V34ljLn_.js";import{inspect as cc,parameters as $r,advice as hc}from"./doctor-Bb5chPOx.js";class fc{watched=new WeakSet;unavailable=!1;get lost(){return this.unavailable}note(t){/device[_\s.-]*(was\s*)?(lost|destroyed|removed)|lost[^.]{0,25}device/i.test(String(t))&&(this.unavailable=!0)}check(){if(this.unavailable)throw Error("DEVICE LOST")}async checked(t,i){if(this.check(),!t?.lost||typeof t.lost.then!="function")throw Error("WEBGPU DEVICE MISSING");if(!this.watched.has(t)){this.watched.add(t);const r=()=>{this.unavailable=!0};t.lost.then(r,r),await Promise.resolve(),this.check()}const a=await i();return this.check(),a}}class mc{constructor(t=2,i=384*1024*1024){this.maxEntries=t,this.maxBytes=i}maxEntries;maxBytes;entries=new Map;async trim(t=0,i=0){let a=0;for(const r of this.entries.values())a+=r.bytes;for(const[r,s]of this.entries)s.readers||!s.discard&&this.entries.size+i<=this.maxEntries&&a+t<=this.maxBytes||(this.entries.delete(r),a-=s.bytes,await s.value.release().catch(()=>{}))}async use(t,i,a,r){let s=this.entries.get(t);s?this.entries.delete(t):(await this.trim(i,1),s={value:await a(),bytes:i,readers:0,discard:!1}),this.entries.set(t,s),s.readers++;try{return await r(s.value)}catch(n){throw s.discard=!0,n}finally{s.readers--,await this.trim()}}async clear(){for(const t of this.entries.values())t.discard=!0;await this.trim()}}const va=Object.freeze({"airi.onnx":[110427461,"d1f6d090b74cb8f88dea67d149cf6e8b67d3f582ede033d2d7c2eada4ffa0c79"],"akane.onnx":[110427461,"e5dd73b1968b1bfa9d4a6a10f451d3866197cb6adb4e53682f0a4c796ad7c9ec"],"ako.onnx":[115146053,"a0fc370bb8b8dff4a719109d533c3175dcac5b421067c7b5bb527f449a180295"],"arisu.onnx":[110813665,"772f9aa3a8396fca9ee092c11f93a6623b788e425a43a3c31fe06af7f0635e95"],"arona.onnx":[110813665,"bf9a5293f3178734e40c5f9a5d9c1933434f7f9aff353c63bb277288fdc56e0e"],"aru.onnx":[110813665,"d69cbf6b7c91aeaaa742c4b313489198663084562788d90e7ccd25787adbba63"],"asuna.onnx":[110813665,"1feab8f91332dc0a178b997baab0f0965b4b613df069c4b99185f0516b5129dc"],"ayane.onnx":[110813665,"162006ad3d8cdf159beca116db16ffb53be51e20d2990d840bf303b4bdebad5a"],"azusa.onnx":[110034245,"4121f460e157bc9589e9383ad366e143437f74c7c74a7e40f9c826ca896a7f49"],"geto.onnx":[115532257,"60b389b299b2fd43aa44710d58a0cb6abeb8fe7f297424141bffb3eb8ae968ca"],"gojo.onnx":[115532257,"d1896506134d26911266c5f23c99697a17d093a062b5caaabd5dbf13eabe8acb"],"hanae.onnx":[110427461,"06564b08a6986f4eb934d534f5940db722890d4cb18bcfdb11483aa75f2e68dd"],"hanako.onnx":[110427461,"bf283c2ac261f9da71976305fa3e0eccf7e17974692691756eab0ac49f6c6e50"],"haruna.onnx":[115146053,"9206df48064202107c61865ab7f09f6c142c2173268e85aa2d0bc95194ede9df"],"hasumi.onnx":[110427461,"e3fb3a26026c203036769e72c18516f2e4e245bb7447f1d5c6f199c66772fa20"],"hifumi.onnx":[110034245,"8550c35a71a69895b4fe0f3a4b38a3b1b98cce1c121d35e33921ab09b40d3119"],"hikari.onnx":[115146053,"60be1c408b2207d11892bce80d52c539e20064cfbec45585eaf48de35e19a486"],"himari.onnx":[110427461,"96ba10b135f72ef3fa029d1b5c33cd4f4cb2310db35d98c2a462eddace4a7c95"],"hina.onnx":[110813665,"7962512364d15808b48e8d4d59adc64cdb509c04e5e6dd6c0ce78fefee341846"],"hinata.onnx":[110427461,"3859e24b3241ceb5c8464d77f22017a8899cdd5db4fea52d61bf5c9b6b0d584f"],"hoshino.onnx":[110420449,"c72753b89ad18035827f8fc236c82722d6a4578bb8ec80ac353dfaa941c8635c"],"ichika.onnx":[110427461,"09fb500cfc2cd3d2b787853d9f0bd83ac0cf6381c1f842b84a37854d668f659d"],"iori.onnx":[110427461,"bd9a583d8377699964e37f659f29588f383eb10990b9dadcd32bb97045a976e0"],"karin.onnx":[110427461,"3198a890ff7595abf37cf96eb2b9a343eead0d52466674a704e623353f7165c8"],"kayoko.onnx":[110813665,"70eeb1e76926e1c193fde0da3cf3dfcd7c28a1ee6a951fc834f9239ea593a72f"],"kazusa.onnx":[110034245,"5153a66335fba7d14a53046ecf51564bda050a8e26e7de06c4bf941e42b41e40"],"key.onnx":[110813665,"a548c6d95a98a26beac11b0fd2cb9d9e4a72505a4f3f7846a67d09d0c686ce4a"],"kirara.onnx":[110813665,"f6e1cd66f26242da263e93bbc0e280151dd9b1ed2c451e5d9bbc652270e80601"],"koharu.onnx":[110813665,"be7aafff166c3c20baaf9908140d2bb0568c8321576deda0102beb325f2e6a2d"],"koyuki.onnx":[115532257,"dad207130d7acd347eff3a5002190358cd3c6553d36f8178e1d4f2e4ebb1cda7"],"maki.onnx":[110420449,"c33881471e8660ff4357bea9aa301bd75c0809f0b3b83735c6d1703a0dbfcf07"],"mari.onnx":[110034245,"8e046676025edd4e613c5243e9477fbce0d569bd45cd5d7bb113b641138c298b"],"mashiro.onnx":[110427461,"f65bb6999ed34bd3d116f2a351ae43a2ad5b146bde422235c1fb994c923a1b4e"],"megumi.onnx":[115532257,"33e691f9d79fce4983c4694f8ef1f457a475c61d6e3a4c5af44bbdfabb5e32e9"],"midori.onnx":[110813665,"ab5bd6c767e761936268fd924813902c1999dcc484bdac8f364809d5258362fc"],"mika.onnx":[112894433,"ed88a9717474c866b5f30edae491f33a913ad3443640d079cf55ceb8b41063e4"],"mine.onnx":[110427461,"e01fec428821e735439365733bd3dbc70dbd7924000e2adf66ba8cb668235cf8"],"miyako.onnx":[115146053,"6972c752f24ad851d19b2926b608f32298e7436f8da3c29c859699917cd9e85d"],"momoi.onnx":[110813665,"00c4d1f74f03d7caa468321d29d81df3c22981f105fd3aa7998c6cbb25e1c7ef"],"mutsuki.onnx":[110427461,"7d2853b331abda71d1d4cd3d640d07e3fff006d99a7acae26a06e951f1d1cb7e"],"nagisa.onnx":[110034245,"e2a115fe323e6d0506e8535e6ff6e89bf02b8faec05edb50ec5f1a03a7f470e4"],"natsu.onnx":[110427461,"4520b6e37b196bad45c77abecbefda7d9577ea984317adf4b1a3e5e3d8b3c096"],"noa.onnx":[110813665,"41f93d94f6e987764c6653b0731a837986b49edcc7a6390bcfb8ddace4bafabf"],"nonomi.onnx":[110813665,"b47bd717b9e7e34415a34f87d8c0a79295202f6c8d76bb279aa097b7275db6a4"],"nozomi.onnx":[115146053,"0be4c1458e488ade95fca9b7b9478ad28b3b6a437524fc132f9a8e0b3f16929f"],"reisa.onnx":[110813665,"e17d27c99477811fe14475fba18952d1903430c5f4fa1ed823eb957b4914c4bb"],"rio.onnx":[110427461,"b2219facf100a3c0b58492addf5e11f12405f0b6271fb94711b8df84dfce7fef"],"sakurako.onnx":[110427461,"d3203f7733ccb6a5496c5ecdf9137087416b21de20cf61eba7bbd7c1c0dbc49e"],"seia.onnx":[110813665,"e754de7890a5d9d66cca061caaf3c5c330b3435819d7c6fd6dc1c4778eb52b28"],"serika.onnx":[110813665,"c2aff7b5eb7fc6795e6a3b16c8b7104d0c95a279d039704559f447330737a6e8"],"serina.onnx":[110813665,"877539d8058aa4391fb6c3f7c810e969f72e5f6776f6fead5d25856fe17e6242"],"shiroko.onnx":[110813665,"e98fcfb3f84414398c4f7c867b5b847999639ad8f791d05e2f696e3000743061"],"sukuna.onnx":[115532257,"ae5ba5078720c93c37a17d0168fed24a00d612b2d0c7c66bda697d435a62c3bf"],"suzumi.onnx":[110427461,"ad6eeafe3d582ea0ac3bd0e11b449a6eceb001362d7ebd3ca90cb83ae341384e"],"toji.onnx":[115532257,"b3a86a7cf8df0a496ea02a948beb5354a13eb10de999f0bdbfb3c805e5255a0b"],"toki.onnx":[110813665,"183995e73947ebd56f30f2cf8a367ef8d7f9564d7034104e1932ba7f6275a373"],"tsurugi.onnx":[110427461,"b1a64ad790d1bf9d99ff96ecee903158181f99d97e9b38ea51d4a67b7ce9ef94"],"ui.onnx":[110034245,"26f6f74ec40970038c10444d9cb2c9a6492b109f0b91c6395efb0d85f2f10bb0"],"yoshimi.onnx":[110427461,"8d40a20265a3416e48b316290d4478c84d293b91e42114ce4822901a99eef073"],"yuuka.onnx":[110813665,"3e924d45ffcbd7af357a354c273f5a4574dddf883c8602b99b72bdedc56cf911"],"yuzu.onnx":[110813665,"827b147a83c1b7d59e373f4e8deb4f8e65b812441e169c329dd3e918ea059b18"]}),Se=()=>{throw Error("Unsupported relative-attention graph")},gc=new TextEncoder,pt=new TextDecoder;function*tt(e){let t=0;const i=()=>{let a=0,r=1;for(;t<e.length&&r<=2**49;){const s=e[t++];if(a+=(s&127)*r,s<128&&Number.isSafeInteger(a))return a;r*=128}return Se()};for(;t<e.length;){const a=t,r=i(),s=r%8,n=Math.floor(r/8);if(n||Se(),s===0){const l=t;let d=!0;for(let p=0;p<10&&d;p++)t>=e.length&&Se(),d=!!(e[t++]&128);d&&Se(),yield{id:n,wire:s,from:a,end:t,value:e.subarray(l,t)};continue}const o=s===2?i():s===1?8:s===5?4:Se();o>e.length-t&&Se();const u=e.subarray(t,t+o);t+=o,yield{id:n,wire:s,from:a,end:t,value:u}}}function _t(e){const t=[];for(;e>=128;)t.push(e%128|128),e=Math.floor(e/128);return t.push(e),Uint8Array.from(t)}function yt(e){const t=new Uint8Array(e.reduce((a,r)=>a+r.length,0));let i=0;for(const a of e)t.set(a,i),i+=a.length;return t}const xa=e=>gc.encode(e),wt=(e,t)=>[_t(e*8+2),_t(t.length),t],Nt=(e,t)=>[_t(e*8),_t(t)],Je=(e,t)=>wt(e,xa(t)),ka="vela_frozen_vits_relpos_v1_",Ae=e=>ka+e;function ct(e,t,i,a=[]){return yt([...t.flatMap(r=>Je(1,r)),...Je(2,Ae(i)),...Je(3,Ae(i)),...Je(4,e),...a.flatMap(r=>wt(5,r))])}function Ge(e,t){const i=new Uint8Array(t.length*8),a=new DataView(i.buffer);t.forEach((s,n)=>a.setBigInt64(n*8,BigInt(s),!0));const r=yt([...Nt(1,t.length),...Nt(2,7),...wt(9,i)]);return ct("Constant",[],e,[yt([...Je(1,"value"),...wt(5,r),...Nt(20,4)])])}function _c(){const e=yt([...Je(1,"axis"),...Nt(3,0),...Nt(20,2)]),t=(i,a)=>ct("Concat",i.map(Ae),a,[e]);return[Ge("axis_one",[1]),Ge("zero_2",[0,0]),Ge("zero_3",[0,0,0]),Ge("zero_5",[0,0,0,0,0]),Ge("zero_7",[0,0,0,0,0,0,0]),Ge("two",[2]),Ge("flatten",[0,0,-1]),ct("Shape",["phone"],"phone_shape"),ct("Gather",[Ae("phone_shape"),Ae("axis_one")],"length"),ct("Sub",[Ae("length"),Ae("axis_one")],"length_minus_one"),ct("Mul",[Ae("length"),Ae("two")],"double_length"),t(["zero_2","length","double_length"],"reverse_shape"),t(["zero_5","length_minus_one"],"flat_right"),t(["zero_7","length_minus_one"],"square_right"),t(["zero_2","length","zero_3"],"flat_left")].flatMap(i=>wt(1,i))}const br={Pad_2:{op:"Pad",suffix:"flat_right",input:"Cast_5_output_0",data:"Reshape_7_output_0"},Pad_3:{op:"Pad",suffix:"square_right",input:"Cast_8_output_0",data:"Softmax_output_0"},Pad_4:{op:"Pad",suffix:"flat_left",input:"Cast_10_output_0",data:"Reshape_13_output_0"},Reshape_13:{op:"Reshape",suffix:"flatten",input:"Concat_13_output_0",data:"Pad_3_output_0"},Reshape_16:{op:"Reshape",suffix:"reverse_shape",input:"Concat_17_output_0",data:"Pad_4_output_0"}},yc=new Set(["Cast","Concat","Constant","ConstantOfShape","Gather","Mul","Reshape","Shape","Slice","Sub","Transpose","Unsqueeze"]),wc=e=>"/enc_p/encoder/attn_layers."+e+"/",Sa=async e=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",e)),t=>t.toString(16).padStart(2,"0")).join(""),vr=e=>Array.from(e,t=>t.toString(16).padStart(2,"0")).join(""),$c=new Set(["1d502f987323ea8b12c0a1afbc47a7221ab950dea4379f4836c213ce49c08a29"]);function bc(e){const t=new Map,i=new Map;for(const a of tt(e)){if(a.id!==1)continue;a.wire!==2&&Se();const r=Array.from(tt(a.value)),s=r.filter(p=>p.id===1),n=p=>r.filter(c=>c.id===p),o=pt.decode(n(3)[0]?.value),u=pt.decode(n(4)[0]?.value),l=pt.decode(n(7)[0]?.value),d={field:a,nodeFields:r,op:l?l+"::"+u:u,id:o,outputs:n(2).map(p=>pt.decode(p.value)),inputs:s.map(p=>pt.decode(p.value)),rawInputs:s,attrs:n(5).map(p=>p.value)};(o.startsWith(ka)||o&&t.has(o))&&Se(),o&&t.set(o,d);for(const p of d.outputs)(!p||p.startsWith(ka)||i.has(p))&&Se(),i.set(p,d)}return{byId:t,producers:i}}function vc(e){const t=(i,a,r)=>Array.from(tt(i)).find(s=>s.id===a&&s.wire===r)?.value;for(const i of tt(e)){if(i.id!==11||i.wire!==2||pt.decode(t(i.value,1,2))!=="phone")continue;const a=t(i.value,2,2),r=a&&t(a,1,2),s=r&&t(r,1,0),n=r&&t(r,2,2);if(!n||!s||s.length!==1||s[0]!==1)return!1;const o=Array.from(tt(n)).filter(p=>p.id===1&&p.wire===2),u=o[0]&&t(o[0].value,1,0),l=o[1]&&t(o[1].value,2,2),d=o[2]&&t(o[2].value,1,0);return o.length===3&&u?.length===1&&u[0]===1&&!!l?.length&&d?.length===2&&d[0]===128&&(d[1]===2||d[1]===6)}return!1}async function xc(e){const t=Array.from(tt(e)).filter(d=>d.id===7);if(t.length!==1||t[0].wire!==2)return null;const i=t[0],a=i.value;if(!vc(a))return null;const{byId:r,producers:s}=bc(a),n=new Map,o=[],u=new Set(Object.keys(br)),l=/^\/enc_p\/encoder\/attn_layers\.(\d+)\/(Pad_[234]|Reshape_13|Reshape_16)$/;if(Array.from(r.keys()).filter(d=>l.test(d)).length!==30)return null;for(let d=0;d<6;d++){const p=wc(d),c=p+"Softmax_output_0";if(s.get(c)?.op!=="Softmax"||s.get(c)?.id!==p+"Softmax")return null;const h=new Set,m=new Map;let _=700;const w=(f,$=0)=>{if(!f)return"empty";if(f===c)return"layer-softmax-shape-anchor";const y=m.get(f);if(y)return y;const b=s.get(f);if(!b||!yc.has(b.op)||b.op!=="Constant"&&!b.id.startsWith(p)||b.outputs.length!==1||b.attrs.some(v=>v.length>160)||b.inputs.length>12||$>20||--_<0||h.has(f)||b.op!=="Shape"&&b.inputs.includes(c))return Se();h.add(f);const x=[b.op,b.attrs.map(vr),b.inputs.map(v=>w(v,$+1))];return h.delete(f),m.set(f,x),x},g=[];for(const f of u){const $=br[f],y=r.get(p+f);if(!y||y.op!==$.op||y.inputs[0]!==p+$.data||y.inputs[1]!==p+$.input||y.outputs.length!==1||y.outputs[0]!==p+f+"_output_0"||(y.op==="Pad"?y.inputs.length!==3||y.inputs[2]:y.inputs.length!==2))return null;const b=await Sa(xa(JSON.stringify([f,y.attrs.map(vr),w(y.inputs[1])])));g.push(b),n.set(y.field.from,{n:y,suffix:$.suffix})}o.push(g)}return{graph:a,field:i,edges:n,profile:await Sa(xa(JSON.stringify(o)))}}async function kc(e,t){const i=new Uint8Array(t),a=Object.hasOwn(va,e)?va[e]:void 0;if(!a||i.byteLength!==a[0]||await Sa(t)!==a[1])return i;let r;try{r=await xc(i)}catch{return i}if(!r||!$c.has(r.profile))return i;const s=_c();for(const n of tt(r.graph)){const o=r.edges.get(n.from);if(!o){s.push(r.graph.subarray(n.from,n.end));continue}const u=o.n,l=yt(u.nodeFields.flatMap(d=>d===u.rawInputs[1]?Je(1,Ae(o.suffix)):[u.field.value.subarray(d.from,d.end)]));s.push(...wt(1,l))}return yt([i.subarray(0,r.field.from),_t(58),_t(s.reduce((n,o)=>n+o.length,0)),...s,i.subarray(r.field.end)])}var Wa=Object.defineProperty,Sc=Object.getOwnPropertyDescriptor,Ic=Object.getOwnPropertyNames,Tc=Object.prototype.hasOwnProperty,zc=(e=>typeof require<"u"?require:typeof Proxy<"u"?new Proxy(e,{get:(t,i)=>(typeof require<"u"?require:t)[i]}):e)(function(e){if(typeof require<"u")return require.apply(this,arguments);throw Error('Dynamic require of "'+e+'" is not supported')}),C=(e,t)=>()=>(e&&(t=e(e=0)),t),Wt=(e,t)=>{for(var i in t)Wa(e,i,{get:t[i],enumerable:!0})},Ec=(e,t,i,a)=>{if(t&&typeof t=="object"||typeof t=="function")for(let r of Ic(t))!Tc.call(e,r)&&r!==i&&Wa(e,r,{get:()=>t[r],enumerable:!(a=Sc(t,r))||a.enumerable});return e},yi=e=>Ec(Wa({},"__esModule",{value:!0}),e),xt,Ne,ft,xr,mu,gu=C(()=>{xt=new Map,Ne=[],ft=(e,t,i)=>{if(t&&typeof t.init=="function"&&typeof t.createInferenceSessionHandler=="function"){let a=xt.get(e);if(a===void 0)xt.set(e,{backend:t,priority:i});else{if(a.priority>i)return;if(a.priority===i&&a.backend!==t)throw new Error(`cannot register backend "${e}" using priority ${i}`)}if(i>=0){let r=Ne.indexOf(e);r!==-1&&Ne.splice(r,1);for(let s=0;s<Ne.length;s++)if(xt.get(Ne[s]).priority<=i){Ne.splice(s,0,e);return}Ne.push(e)}return}throw new TypeError("not a valid backend")},xr=async e=>{let t=xt.get(e);if(!t)return"backend not found.";if(t.initialized)return t.backend;if(t.aborted)return t.error;{let i=!!t.initPromise;try{return i||(t.initPromise=t.backend.init(e)),await t.initPromise,t.initialized=!0,t.backend}catch(a){return i||(t.error=`${a}`,t.aborted=!0),t.error}finally{delete t.initPromise}}},mu=async e=>{let t=e.executionProviders||[],i=t.map(u=>typeof u=="string"?u:u.name),a=i.length===0?Ne:i,r,s=[],n=new Set;for(let u of a){let l=await xr(u);typeof l=="string"?s.push({name:u,err:l}):(r||(r=l),r===l&&n.add(u))}if(!r)throw new Error(`no available backend found. ERR: ${s.map(u=>`[${u.name}] ${u.err}`).join(", ")}`);for(let{name:u,err:l}of s)i.includes(u)&&console.warn(`removing requested execution provider "${u}" from session options because it is not available: ${l}`);let o=t.filter(u=>n.has(typeof u=="string"?u:u.name));return[r,new Proxy(e,{get:(u,l)=>l==="executionProviders"?o:Reflect.get(u,l)})]}}),Cc=C(()=>{gu()}),_u,Ac=C(()=>{_u="1.23.2"}),vi,le,yu=C(()=>{Ac(),vi="warning",le={wasm:{},webgl:{},webgpu:{},versions:{common:_u},set logLevel(e){if(e!==void 0){if(typeof e!="string"||["verbose","info","warning","error","fatal"].indexOf(e)===-1)throw new Error(`Unsupported logging level: ${e}`);vi=e}},get logLevel(){return vi}},Object.defineProperty(le,"logLevel",{enumerable:!0})}),ee,Oc=C(()=>{yu(),ee=le}),wu,$u,Bc=C(()=>{wu=(e,t)=>{let i=typeof document<"u"?document.createElement("canvas"):new OffscreenCanvas(1,1);i.width=e.dims[3],i.height=e.dims[2];let a=i.getContext("2d");if(a!=null){let r,s;t?.tensorLayout!==void 0&&t.tensorLayout==="NHWC"?(r=e.dims[2],s=e.dims[3]):(r=e.dims[3],s=e.dims[2]);let n=t?.format!==void 0?t.format:"RGB",o=t?.norm,u,l;o===void 0||o.mean===void 0?u=[255,255,255,255]:typeof o.mean=="number"?u=[o.mean,o.mean,o.mean,o.mean]:(u=[o.mean[0],o.mean[1],o.mean[2],0],o.mean[3]!==void 0&&(u[3]=o.mean[3])),o===void 0||o.bias===void 0?l=[0,0,0,0]:typeof o.bias=="number"?l=[o.bias,o.bias,o.bias,o.bias]:(l=[o.bias[0],o.bias[1],o.bias[2],0],o.bias[3]!==void 0&&(l[3]=o.bias[3]));let d=s*r,p=0,c=d,h=d*2,m=-1;n==="RGBA"?(p=0,c=d,h=d*2,m=d*3):n==="RGB"?(p=0,c=d,h=d*2):n==="RBG"&&(p=0,h=d,c=d*2);for(let _=0;_<s;_++)for(let w=0;w<r;w++){let g=(e.data[p++]-l[0])*u[0],f=(e.data[c++]-l[1])*u[1],$=(e.data[h++]-l[2])*u[2],y=m===-1?255:(e.data[m++]-l[3])*u[3];a.fillStyle="rgba("+g+","+f+","+$+","+y+")",a.fillRect(w,_,1,1)}if("toDataURL"in i)return i.toDataURL();throw new Error("toDataURL is not supported")}else throw new Error("Can not access image data")},$u=(e,t)=>{let i=typeof document<"u"?document.createElement("canvas").getContext("2d"):new OffscreenCanvas(1,1).getContext("2d"),a;if(i!=null){let r,s,n;t?.tensorLayout!==void 0&&t.tensorLayout==="NHWC"?(r=e.dims[2],s=e.dims[1],n=e.dims[3]):(r=e.dims[3],s=e.dims[2],n=e.dims[1]);let o=t!==void 0&&t.format!==void 0?t.format:"RGB",u=t?.norm,l,d;u===void 0||u.mean===void 0?l=[255,255,255,255]:typeof u.mean=="number"?l=[u.mean,u.mean,u.mean,u.mean]:(l=[u.mean[0],u.mean[1],u.mean[2],255],u.mean[3]!==void 0&&(l[3]=u.mean[3])),u===void 0||u.bias===void 0?d=[0,0,0,0]:typeof u.bias=="number"?d=[u.bias,u.bias,u.bias,u.bias]:(d=[u.bias[0],u.bias[1],u.bias[2],0],u.bias[3]!==void 0&&(d[3]=u.bias[3]));let p=s*r;if(t!==void 0&&(t.format!==void 0&&n===4&&t.format!=="RGBA"||n===3&&t.format!=="RGB"&&t.format!=="BGR"))throw new Error("Tensor format doesn't match input tensor dims");let c=4,h=0,m=1,_=2,w=3,g=0,f=p,$=p*2,y=-1;o==="RGBA"?(g=0,f=p,$=p*2,y=p*3):o==="RGB"?(g=0,f=p,$=p*2):o==="RBG"&&(g=0,$=p,f=p*2),a=i.createImageData(r,s);for(let b=0;b<s*r;h+=c,m+=c,_+=c,w+=c,b++)a.data[h]=(e.data[g++]-d[0])*l[0],a.data[m]=(e.data[f++]-d[1])*l[1],a.data[_]=(e.data[$++]-d[2])*l[2],a.data[w]=y===-1?255:(e.data[y++]-d[3])*l[3]}else throw new Error("Can not access image data");return a}}),Gt,bu,vu,xu,ku,Su,Rc=C(()=>{Ga(),Gt=(e,t)=>{if(e===void 0)throw new Error("Image buffer must be defined");if(t.height===void 0||t.width===void 0)throw new Error("Image height and width must be defined");if(t.tensorLayout==="NHWC")throw new Error("NHWC Tensor layout is not supported yet");let{height:i,width:a}=t,r=t.norm??{mean:255,bias:0},s,n;typeof r.mean=="number"?s=[r.mean,r.mean,r.mean,r.mean]:s=[r.mean[0],r.mean[1],r.mean[2],r.mean[3]??255],typeof r.bias=="number"?n=[r.bias,r.bias,r.bias,r.bias]:n=[r.bias[0],r.bias[1],r.bias[2],r.bias[3]??0];let o=t.format!==void 0?t.format:"RGBA",u=t.tensorFormat!==void 0&&t.tensorFormat!==void 0?t.tensorFormat:"RGB",l=i*a,d=u==="RGBA"?new Float32Array(l*4):new Float32Array(l*3),p=4,c=0,h=1,m=2,_=3,w=0,g=l,f=l*2,$=-1;o==="RGB"&&(p=3,c=0,h=1,m=2,_=-1),u==="RGBA"?$=l*3:u==="RBG"?(w=0,f=l,g=l*2):u==="BGR"&&(f=0,g=l,w=l*2);for(let y=0;y<l;y++,c+=p,m+=p,h+=p,_+=p)d[w++]=(e[c]+n[0])/s[0],d[g++]=(e[h]+n[1])/s[1],d[f++]=(e[m]+n[2])/s[2],$!==-1&&_!==-1&&(d[$++]=(e[_]+n[3])/s[3]);return u==="RGBA"?new fe("float32",d,[1,4,i,a]):new fe("float32",d,[1,3,i,a])},bu=async(e,t)=>{let i=typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement,a=typeof ImageData<"u"&&e instanceof ImageData,r=typeof ImageBitmap<"u"&&e instanceof ImageBitmap,s=typeof e=="string",n,o=t??{},u=()=>{if(typeof document<"u")return document.createElement("canvas");if(typeof OffscreenCanvas<"u")return new OffscreenCanvas(1,1);throw new Error("Canvas is not supported")},l=d=>typeof HTMLCanvasElement<"u"&&d instanceof HTMLCanvasElement||d instanceof OffscreenCanvas?d.getContext("2d"):null;if(i){let d=u();d.width=e.width,d.height=e.height;let p=l(d);if(p!=null){let c=e.height,h=e.width;if(t!==void 0&&t.resizedHeight!==void 0&&t.resizedWidth!==void 0&&(c=t.resizedHeight,h=t.resizedWidth),t!==void 0){if(o=t,t.tensorFormat!==void 0)throw new Error("Image input config format must be RGBA for HTMLImageElement");o.tensorFormat="RGBA",o.height=c,o.width=h}else o.tensorFormat="RGBA",o.height=c,o.width=h;p.drawImage(e,0,0),n=p.getImageData(0,0,h,c).data}else throw new Error("Can not access image data")}else if(a){let d,p;if(t!==void 0&&t.resizedWidth!==void 0&&t.resizedHeight!==void 0?(d=t.resizedHeight,p=t.resizedWidth):(d=e.height,p=e.width),t!==void 0&&(o=t),o.format="RGBA",o.height=d,o.width=p,t!==void 0){let c=u();c.width=p,c.height=d;let h=l(c);if(h!=null)h.putImageData(e,0,0),n=h.getImageData(0,0,p,d).data;else throw new Error("Can not access image data")}else n=e.data}else if(r){if(t===void 0)throw new Error("Please provide image config with format for Imagebitmap");let d=u();d.width=e.width,d.height=e.height;let p=l(d);if(p!=null){let c=e.height,h=e.width;return p.drawImage(e,0,0,h,c),n=p.getImageData(0,0,h,c).data,o.height=c,o.width=h,Gt(n,o)}else throw new Error("Can not access image data")}else{if(s)return new Promise((d,p)=>{let c=u(),h=l(c);if(!e||!h)return p();let m=new Image;m.crossOrigin="Anonymous",m.src=e,m.onload=()=>{c.width=m.width,c.height=m.height,h.drawImage(m,0,0,c.width,c.height);let _=h.getImageData(0,0,c.width,c.height);o.height=c.height,o.width=c.width,d(Gt(_.data,o))}});throw new Error("Input data provided is not supported - aborted tensor creation")}if(n!==void 0)return Gt(n,o);throw new Error("Input data provided is not supported - aborted tensor creation")},vu=(e,t)=>{let{width:i,height:a,download:r,dispose:s}=t,n=[1,a,i,4];return new fe({location:"texture",type:"float32",texture:e,dims:n,download:r,dispose:s})},xu=(e,t)=>{let{dataType:i,dims:a,download:r,dispose:s}=t;return new fe({location:"gpu-buffer",type:i??"float32",gpuBuffer:e,dims:a,download:r,dispose:s})},ku=(e,t)=>{let{dataType:i,dims:a,download:r,dispose:s}=t;return new fe({location:"ml-tensor",type:i??"float32",mlTensor:e,dims:a,download:r,dispose:s})},Su=(e,t,i)=>new fe({location:"cpu-pinned",type:e,data:t,dims:i??[t.length]})}),Ze,Mt,xi,Iu,Mc=C(()=>{Ze=new Map([["float32",Float32Array],["uint8",Uint8Array],["int8",Int8Array],["uint16",Uint16Array],["int16",Int16Array],["int32",Int32Array],["bool",Uint8Array],["float64",Float64Array],["uint32",Uint32Array],["int4",Uint8Array],["uint4",Uint8Array]]),Mt=new Map([[Float32Array,"float32"],[Uint8Array,"uint8"],[Int8Array,"int8"],[Uint16Array,"uint16"],[Int16Array,"int16"],[Int32Array,"int32"],[Float64Array,"float64"],[Uint32Array,"uint32"]]),xi=!1,Iu=()=>{if(!xi){xi=!0;let e=typeof BigInt64Array<"u"&&BigInt64Array.from,t=typeof BigUint64Array<"u"&&BigUint64Array.from,i=globalThis.Float16Array,a=typeof i<"u"&&i.from;e&&(Ze.set("int64",BigInt64Array),Mt.set(BigInt64Array,"int64")),t&&(Ze.set("uint64",BigUint64Array),Mt.set(BigUint64Array,"uint64")),a?(Ze.set("float16",i),Mt.set(i,"float16")):Ze.set("float16",Uint16Array)}}}),Tu,zu,Dc=C(()=>{Ga(),Tu=e=>{let t=1;for(let i=0;i<e.length;i++){let a=e[i];if(typeof a!="number"||!Number.isSafeInteger(a))throw new TypeError(`dims[${i}] must be an integer, got: ${a}`);if(a<0)throw new RangeError(`dims[${i}] must be a non-negative integer, got: ${a}`);t*=a}return t},zu=(e,t)=>{switch(e.location){case"cpu":return new fe(e.type,e.data,t);case"cpu-pinned":return new fe({location:"cpu-pinned",data:e.data,type:e.type,dims:t});case"texture":return new fe({location:"texture",texture:e.texture,type:e.type,dims:t});case"gpu-buffer":return new fe({location:"gpu-buffer",gpuBuffer:e.gpuBuffer,type:e.type,dims:t});case"ml-tensor":return new fe({location:"ml-tensor",mlTensor:e.mlTensor,type:e.type,dims:t});default:throw new Error(`tensorReshape: tensor location ${e.location} is not supported`)}}}),fe,Ga=C(()=>{Bc(),Rc(),Mc(),Dc(),fe=class{constructor(e,t,i){Iu();let a,r;if(typeof e=="object"&&"location"in e)switch(this.dataLocation=e.location,a=e.type,r=e.dims,e.location){case"cpu-pinned":{let n=Ze.get(a);if(!n)throw new TypeError(`unsupported type "${a}" to create tensor from pinned buffer`);if(!(e.data instanceof n))throw new TypeError(`buffer should be of type ${n.name}`);this.cpuData=e.data;break}case"texture":{if(a!=="float32")throw new TypeError(`unsupported type "${a}" to create tensor from texture`);this.gpuTextureData=e.texture,this.downloader=e.download,this.disposer=e.dispose;break}case"gpu-buffer":{if(a!=="float32"&&a!=="float16"&&a!=="int32"&&a!=="int64"&&a!=="uint32"&&a!=="uint8"&&a!=="bool"&&a!=="uint4"&&a!=="int4")throw new TypeError(`unsupported type "${a}" to create tensor from gpu buffer`);this.gpuBufferData=e.gpuBuffer,this.downloader=e.download,this.disposer=e.dispose;break}case"ml-tensor":{if(a!=="float32"&&a!=="float16"&&a!=="int32"&&a!=="int64"&&a!=="uint32"&&a!=="uint64"&&a!=="int8"&&a!=="uint8"&&a!=="bool"&&a!=="uint4"&&a!=="int4")throw new TypeError(`unsupported type "${a}" to create tensor from MLTensor`);this.mlTensorData=e.mlTensor,this.downloader=e.download,this.disposer=e.dispose;break}default:throw new Error(`Tensor constructor: unsupported location '${this.dataLocation}'`)}else{let n,o;if(typeof e=="string")if(a=e,o=i,e==="string"){if(!Array.isArray(t))throw new TypeError("A string tensor's data must be a string array.");n=t}else{let u=Ze.get(e);if(u===void 0)throw new TypeError(`Unsupported tensor type: ${e}.`);if(Array.isArray(t)){if(e==="float16"&&u===Uint16Array||e==="uint4"||e==="int4")throw new TypeError(`Creating a ${e} tensor from number array is not supported. Please use ${u.name} as data.`);e==="uint64"||e==="int64"?n=u.from(t,BigInt):n=u.from(t)}else if(t instanceof u)n=t;else if(t instanceof Uint8ClampedArray)if(e==="uint8")n=Uint8Array.from(t);else throw new TypeError("A Uint8ClampedArray tensor's data must be type of uint8");else if(e==="float16"&&t instanceof Uint16Array&&u!==Uint16Array)n=new globalThis.Float16Array(t.buffer,t.byteOffset,t.length);else throw new TypeError(`A ${a} tensor's data must be type of ${u}`)}else if(o=t,Array.isArray(e)){if(e.length===0)throw new TypeError("Tensor type cannot be inferred from an empty array.");let u=typeof e[0];if(u==="string")a="string",n=e;else if(u==="boolean")a="bool",n=Uint8Array.from(e);else throw new TypeError(`Invalid element type of data array: ${u}.`)}else if(e instanceof Uint8ClampedArray)a="uint8",n=Uint8Array.from(e);else{let u=Mt.get(e.constructor);if(u===void 0)throw new TypeError(`Unsupported type for tensor data: ${e.constructor}.`);a=u,n=e}if(o===void 0)o=[n.length];else if(!Array.isArray(o))throw new TypeError("A tensor's dims must be a number array");r=o,this.cpuData=n,this.dataLocation="cpu"}let s=Tu(r);if(this.cpuData&&s!==this.cpuData.length&&!((a==="uint4"||a==="int4")&&Math.ceil(s/2)===this.cpuData.length))throw new Error(`Tensor's size(${s}) does not match data length(${this.cpuData.length}).`);this.type=a,this.dims=r,this.size=s}static async fromImage(e,t){return bu(e,t)}static fromTexture(e,t){return vu(e,t)}static fromGpuBuffer(e,t){return xu(e,t)}static fromMLTensor(e,t){return ku(e,t)}static fromPinnedBuffer(e,t,i){return Su(e,t,i)}toDataURL(e){return wu(this,e)}toImageData(e){return $u(this,e)}get data(){if(this.ensureValid(),!this.cpuData)throw new Error("The data is not on CPU. Use `getData()` to download GPU data to CPU, or use `texture` or `gpuBuffer` property to access the GPU data directly.");return this.cpuData}get location(){return this.dataLocation}get texture(){if(this.ensureValid(),!this.gpuTextureData)throw new Error("The data is not stored as a WebGL texture.");return this.gpuTextureData}get gpuBuffer(){if(this.ensureValid(),!this.gpuBufferData)throw new Error("The data is not stored as a WebGPU buffer.");return this.gpuBufferData}get mlTensor(){if(this.ensureValid(),!this.mlTensorData)throw new Error("The data is not stored as a WebNN MLTensor.");return this.mlTensorData}async getData(e){switch(this.ensureValid(),this.dataLocation){case"cpu":case"cpu-pinned":return this.data;case"texture":case"gpu-buffer":case"ml-tensor":{if(!this.downloader)throw new Error("The current tensor is not created with a specified data downloader.");if(this.isDownloading)throw new Error("The current tensor is being downloaded.");try{this.isDownloading=!0;let t=await this.downloader();return this.downloader=void 0,this.dataLocation="cpu",this.cpuData=t,e&&this.disposer&&(this.disposer(),this.disposer=void 0),t}finally{this.isDownloading=!1}}default:throw new Error(`cannot get data from location: ${this.dataLocation}`)}}dispose(){if(this.isDownloading)throw new Error("The current tensor is being downloaded.");this.disposer&&(this.disposer(),this.disposer=void 0),this.cpuData=void 0,this.gpuTextureData=void 0,this.gpuBufferData=void 0,this.mlTensorData=void 0,this.downloader=void 0,this.isDownloading=void 0,this.dataLocation="none"}ensureValid(){if(this.dataLocation==="none")throw new Error("The tensor is disposed.")}reshape(e){if(this.ensureValid(),this.downloader||this.disposer)throw new Error("Cannot reshape a tensor that owns GPU resource.");return zu(this,e)}}}),me,Eu=C(()=>{Ga(),me=fe}),ui,ki,Oe,Te,it,at,Cu=C(()=>{yu(),ui=(e,t)=>{(typeof le.trace>"u"?!le.wasm.trace:!le.trace)||console.timeStamp(`${e}::ORT::${t}`)},ki=(e,t)=>{let i=new Error().stack?.split(/\r\n|\r|\n/g)||[],a=!1;for(let r=0;r<i.length;r++){if(a&&!i[r].includes("TRACE_FUNC")){let s=`FUNC_${e}::${i[r].trim().split(" ")[1]}`;t&&(s+=`::${t}`),ui("CPU",s);return}i[r].includes("TRACE_FUNC")&&(a=!0)}},Oe=e=>{(typeof le.trace>"u"?!le.wasm.trace:!le.trace)||ki("BEGIN",e)},Te=e=>{(typeof le.trace>"u"?!le.wasm.trace:!le.trace)||ki("END",e)},it=e=>{(typeof le.trace>"u"?!le.wasm.trace:!le.trace)||console.time(`ORT::${e}`)},at=e=>{(typeof le.trace>"u"?!le.wasm.trace:!le.trace)||console.timeEnd(`ORT::${e}`)}}),Au,Uc=C(()=>{gu(),Eu(),Cu(),Au=class Ou{constructor(t){this.handler=t}async run(t,i,a){Oe(),it("InferenceSession.run");let r={},s={};if(typeof t!="object"||t===null||t instanceof me||Array.isArray(t))throw new TypeError("'feeds' must be an object that use input names as keys and OnnxValue as corresponding values.");let n=!0;if(typeof i=="object"){if(i===null)throw new TypeError("Unexpected argument[1]: cannot be null.");if(i instanceof me)throw new TypeError("'fetches' cannot be a Tensor");if(Array.isArray(i)){if(i.length===0)throw new TypeError("'fetches' cannot be an empty array.");n=!1;for(let l of i){if(typeof l!="string")throw new TypeError("'fetches' must be a string array or an object.");if(this.outputNames.indexOf(l)===-1)throw new RangeError(`'fetches' contains invalid output name: ${l}.`);r[l]=null}if(typeof a=="object"&&a!==null)s=a;else if(typeof a<"u")throw new TypeError("'options' must be an object.")}else{let l=!1,d=Object.getOwnPropertyNames(i);for(let p of this.outputNames)if(d.indexOf(p)!==-1){let c=i[p];(c===null||c instanceof me)&&(l=!0,n=!1,r[p]=c)}if(l){if(typeof a=="object"&&a!==null)s=a;else if(typeof a<"u")throw new TypeError("'options' must be an object.")}else s=i}}else if(typeof i<"u")throw new TypeError("Unexpected argument[1]: must be 'fetches' or 'options'.");for(let l of this.inputNames)if(typeof t[l]>"u")throw new Error(`input '${l}' is missing in 'feeds'.`);if(n)for(let l of this.outputNames)r[l]=null;let o=await this.handler.run(t,r,s),u={};for(let l in o)if(Object.hasOwnProperty.call(o,l)){let d=o[l];d instanceof me?u[l]=d:u[l]=new me(d.type,d.data,d.dims)}return at("InferenceSession.run"),Te(),u}async release(){return this.handler.dispose()}static async create(t,i,a,r){Oe(),it("InferenceSession.create");let s,n={};if(typeof t=="string"){if(s=t,typeof i=="object"&&i!==null)n=i;else if(typeof i<"u")throw new TypeError("'options' must be an object.")}else if(t instanceof Uint8Array){if(s=t,typeof i=="object"&&i!==null)n=i;else if(typeof i<"u")throw new TypeError("'options' must be an object.")}else if(t instanceof ArrayBuffer||typeof SharedArrayBuffer<"u"&&t instanceof SharedArrayBuffer){let d=t,p=0,c=t.byteLength;if(typeof i=="object"&&i!==null)n=i;else if(typeof i=="number"){if(p=i,!Number.isSafeInteger(p))throw new RangeError("'byteOffset' must be an integer.");if(p<0||p>=d.byteLength)throw new RangeError(`'byteOffset' is out of range [0, ${d.byteLength}).`);if(c=t.byteLength-p,typeof a=="number"){if(c=a,!Number.isSafeInteger(c))throw new RangeError("'byteLength' must be an integer.");if(c<=0||p+c>d.byteLength)throw new RangeError(`'byteLength' is out of range (0, ${d.byteLength-p}].`);if(typeof r=="object"&&r!==null)n=r;else if(typeof r<"u")throw new TypeError("'options' must be an object.")}else if(typeof a<"u")throw new TypeError("'byteLength' must be a number.")}else if(typeof i<"u")throw new TypeError("'options' must be an object.");s=new Uint8Array(d,p,c)}else throw new TypeError("Unexpected argument[0]: must be 'path' or 'buffer'.");let[o,u]=await mu(n),l=await o.createInferenceSessionHandler(s,u);return at("InferenceSession.create"),Te(),new Ou(l)}startProfiling(){this.handler.startProfiling()}endProfiling(){this.handler.endProfiling()}get inputNames(){return this.handler.inputNames}get outputNames(){return this.handler.outputNames}get inputMetadata(){return this.handler.inputMetadata}get outputMetadata(){return this.handler.outputMetadata}}}),Ha,Pc=C(()=>{Uc(),Ha=Au}),Nc=C(()=>{}),qc=C(()=>{}),Vc=C(()=>{}),Lc=C(()=>{}),Wc={};Wt(Wc,{InferenceSession:()=>Ha,TRACE:()=>ui,TRACE_EVENT_BEGIN:()=>it,TRACE_EVENT_END:()=>at,TRACE_FUNC_BEGIN:()=>Oe,TRACE_FUNC_END:()=>Te,Tensor:()=>me,env:()=>ee,registerBackend:()=>ft});var we=C(()=>{Cc(),Oc(),Pc(),Eu(),Nc(),qc(),Cu(),Vc(),Lc()}),Fa=C(()=>{}),Bu={};Wt(Bu,{default:()=>Ru});var Si,Ii,Ru,Gc=C(()=>{Dp(),ot(),ja(),Si="ort-wasm-proxy-worker",Ii=globalThis.self?.name===Si,Ii&&(self.onmessage=e=>{let{type:t,in:i}=e.data;try{switch(t){case"init-wasm":Za(i.wasm).then(()=>{cr(i).then(()=>{postMessage({type:t})},a=>{postMessage({type:t,err:a})})},a=>{postMessage({type:t,err:a})});break;case"init-ep":{let{epName:a,env:r}=i;hr(r,a).then(()=>{postMessage({type:t})},s=>{postMessage({type:t,err:s})});break}case"copy-from":{let{buffer:a}=i,r=mi(a);postMessage({type:t,out:r});break}case"create":{let{model:a,options:r}=i;fr(a,r).then(s=>{postMessage({type:t,out:s})},s=>{postMessage({type:t,err:s})});break}case"release":mr(i),postMessage({type:t});break;case"run":{let{sessionId:a,inputIndices:r,inputs:s,outputIndices:n,options:o}=i;gr(a,r,s,n,new Array(n.length).fill(null),o).then(u=>{u.some(l=>l[3]!=="cpu")?postMessage({type:t,err:"Proxy does not support non-cpu tensor location."}):postMessage({type:t,out:u},yr([...s,...u]))},u=>{postMessage({type:t,err:u})});break}case"end-profiling":_r(i),postMessage({type:t});break;default:}}catch(a){postMessage({type:t,err:a})}}),Ru=Ii?null:e=>new Worker(e??he,{type:"module",name:Si})}),Ti,kr,Sr,he,Ka,Ht,Ir,Tr,zi,zr,Ei,Mu,Ci,Du,ja=C(()=>{Fa(),Ti=typeof location>"u"?void 0:location.origin,kr=import.meta.url>"file:"&&import.meta.url<"file;",Sr=()=>{{if(kr){let e=URL;return new URL(new e("ort.min.mjs",import.meta.url).href,Ti).href}return import.meta.url}},he=Sr(),Ka=()=>{if(he&&!he.startsWith("blob:"))return he.substring(0,he.lastIndexOf("/")+1)},Ht=(e,t)=>{try{let i=t??he;return(i?new URL(e,i):new URL(e)).origin===Ti}catch{return!1}},Ir=(e,t)=>{let i=t??he;try{return(i?new URL(e,i):new URL(e)).href}catch{return}},Tr=(e,t)=>`${t??"./"}${e}`,zi=async e=>{let t=await(await fetch(e,{credentials:"same-origin"})).blob();return URL.createObjectURL(t)},zr=async e=>(await import(e)).default,Ei=(Gc(),yi(Bu)).default,Mu=async()=>{if(!he)throw new Error("Failed to load proxy worker: cannot determine the script source URL.");if(Ht(he))return[void 0,Ei()];let e=await zi(he);return[e,Ei(e)]},Ci=void 0,Du=async(e,t,i,a)=>{let r=Ci&&!(e||t);if(r)if(he)r=Ht(he);else if(a&&!i)r=!0;else throw new Error("cannot determine the script source URL.");if(r)return[void 0,Ci];{let s="ort-wasm-simd-threaded.jsep.mjs",n=e??Ir(s,t),o=i&&n&&!Ht(n,t),u=o?await zi(n):n??Tr(s,t);return[o?u:void 0,await zr(u)]}}}),Ai,Ft,kt,Oi,Er,Cr,Ar,Za,te,ot=C(()=>{ja(),Ft=!1,kt=!1,Oi=!1,Er=()=>{if(typeof SharedArrayBuffer>"u")return!1;try{return typeof MessageChannel<"u"&&new MessageChannel().port1.postMessage(new SharedArrayBuffer(1)),WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,2,1,0,5,4,1,3,1,1,10,11,1,9,0,65,0,254,16,2,0,26,11]))}catch{return!1}},Cr=()=>{try{return WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,2,1,0,10,30,1,28,0,65,0,253,15,253,12,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,253,186,1,26,11]))}catch{return!1}},Ar=()=>{try{return WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,19,1,17,0,65,1,253,15,65,2,253,15,65,3,253,15,253,147,2,11]))}catch{return!1}},Za=async e=>{if(Ft)return Promise.resolve();if(kt)throw new Error("multiple calls to 'initializeWebAssembly()' detected.");if(Oi)throw new Error("previous call to 'initializeWebAssembly()' failed.");kt=!0;let t=e.initTimeout,i=e.numThreads;if(e.simd!==!1){if(e.simd==="relaxed"){if(!Ar())throw new Error("Relaxed WebAssembly SIMD is not supported in the current environment.")}else if(!Cr())throw new Error("WebAssembly SIMD is not supported in the current environment.")}let a=Er();i>1&&!a&&(typeof self<"u"&&!self.crossOriginIsolated&&console.warn("env.wasm.numThreads is set to "+i+", but this will not work unless you enable crossOriginIsolated mode. See https://web.dev/cross-origin-isolation-guide/ for more info."),console.warn("WebAssembly multi-threading is not supported in the current environment. Falling back to single-threading."),e.numThreads=i=1);let r=e.wasmPaths,s=typeof r=="string"?r:void 0,n=r?.mjs,o=n?.href??n,u=r?.wasm,l=u?.href??u,d=e.wasmBinary,[p,c]=await Du(o,s,i>1,!!d||!!l),h=!1,m=[];if(t>0&&m.push(new Promise(_=>{setTimeout(()=>{h=!0,_()},t)})),m.push(new Promise((_,w)=>{let g={numThreads:i};if(d)g.wasmBinary=d;else if(l||s)g.locateFile=f=>l??s+f;else if(o&&o.indexOf("blob:")!==0)g.locateFile=f=>new URL(f,o).href;else if(p){let f=Ka();f&&(g.locateFile=$=>f+$)}c(g).then(f=>{kt=!1,Ft=!0,Ai=f,_(),p&&URL.revokeObjectURL(p)},f=>{kt=!1,Oi=!0,w(f)})})),await Promise.race(m),h)throw new Error(`WebAssembly backend initializing failed due to timeout: ${t}ms`)},te=()=>{if(Ft&&Ai)return Ai;throw new Error("WebAssembly is not initialized yet.")}}),Ie,li,J,Qa=C(()=>{ot(),Ie=(e,t)=>{let i=te(),a=i.lengthBytesUTF8(e)+1,r=i._malloc(a);return i.stringToUTF8(e,r,a),t.push(r),r},li=(e,t,i,a)=>{if(typeof e=="object"&&e!==null){if(i.has(e))throw new Error("Circular reference in options");i.add(e)}Object.entries(e).forEach(([r,s])=>{let n=t?t+r:r;if(typeof s=="object")li(s,n+".",i,a);else if(typeof s=="string"||typeof s=="number")a(n,s.toString());else if(typeof s=="boolean")a(n,s?"1":"0");else throw new Error(`Can't handle extra config type: ${typeof s}`)})},J=e=>{let t=te(),i=t.stackSave();try{let a=t.PTR_SIZE,r=t.stackAlloc(2*a);t._OrtGetLastError(r,r+a);let s=Number(t.getValue(r,a===4?"i32":"i64")),n=t.getValue(r+a,"*"),o=n?t.UTF8ToString(n):"";throw new Error(`${e} ERROR_CODE: ${s}, ERROR_MESSAGE: ${o}`)}finally{t.stackRestore(i)}}}),Uu,Hc=C(()=>{ot(),Qa(),Uu=e=>{let t=te(),i=0,a=[],r=e||{};try{if(e?.logSeverityLevel===void 0)r.logSeverityLevel=2;else if(typeof e.logSeverityLevel!="number"||!Number.isInteger(e.logSeverityLevel)||e.logSeverityLevel<0||e.logSeverityLevel>4)throw new Error(`log severity level is not valid: ${e.logSeverityLevel}`);if(e?.logVerbosityLevel===void 0)r.logVerbosityLevel=0;else if(typeof e.logVerbosityLevel!="number"||!Number.isInteger(e.logVerbosityLevel))throw new Error(`log verbosity level is not valid: ${e.logVerbosityLevel}`);e?.terminate===void 0&&(r.terminate=!1);let s=0;return e?.tag!==void 0&&(s=Ie(e.tag,a)),i=t._OrtCreateRunOptions(r.logSeverityLevel,r.logVerbosityLevel,!!r.terminate,s),i===0&&J("Can't create run options."),e?.extra!==void 0&&li(e.extra,"",new WeakSet,(n,o)=>{let u=Ie(n,a),l=Ie(o,a);t._OrtAddRunConfigEntry(i,u,l)!==0&&J(`Can't set a run config entry: ${n} - ${o}.`)}),[i,a]}catch(s){throw i!==0&&t._OrtReleaseRunOptions(i),a.forEach(n=>t._free(n)),s}}}),Or,Br,Rr,St,Mr,Pu,Fc=C(()=>{ot(),Qa(),Or=e=>{switch(e){case"disabled":return 0;case"basic":return 1;case"extended":return 2;case"layout":return 3;case"all":return 99;default:throw new Error(`unsupported graph optimization level: ${e}`)}},Br=e=>{switch(e){case"sequential":return 0;case"parallel":return 1;default:throw new Error(`unsupported execution mode: ${e}`)}},Rr=e=>{e.extra||(e.extra={}),e.extra.session||(e.extra.session={});let t=e.extra.session;t.use_ort_model_bytes_directly||(t.use_ort_model_bytes_directly="1"),e.executionProviders&&e.executionProviders.some(i=>(typeof i=="string"?i:i.name)==="webgpu")&&(e.enableMemPattern=!1)},St=(e,t,i,a)=>{let r=Ie(t,a),s=Ie(i,a);te()._OrtAddSessionConfigEntry(e,r,s)!==0&&J(`Can't set a session config entry: ${t} - ${i}.`)},Mr=async(e,t,i)=>{for(let a of t){let r=typeof a=="string"?a:a.name,s=[];switch(r){case"webnn":if(r="WEBNN",typeof a!="string"){let d=a?.deviceType;d&&St(e,"deviceType",d,i)}break;case"webgpu":if(r="JS",typeof a!="string"){let d=a;if(d?.preferredLayout){if(d.preferredLayout!=="NCHW"&&d.preferredLayout!=="NHWC")throw new Error(`preferredLayout must be either 'NCHW' or 'NHWC': ${d.preferredLayout}`);St(e,"preferredLayout",d.preferredLayout,i)}}break;case"wasm":case"cpu":continue;default:throw new Error(`not supported execution provider: ${r}`)}let n=Ie(r,i),o=s.length,u=0,l=0;if(o>0){u=te()._malloc(o*te().PTR_SIZE),i.push(u),l=te()._malloc(o*te().PTR_SIZE),i.push(l);for(let d=0;d<o;d++)te().setValue(u+d*te().PTR_SIZE,s[d][0],"*"),te().setValue(l+d*te().PTR_SIZE,s[d][1],"*")}await te()._OrtAppendExecutionProvider(e,n,u,l,o)!==0&&J(`Can't append execution provider: ${r}.`)}},Pu=async e=>{let t=te(),i=0,a=[],r=e||{};Rr(r);try{let s=Or(r.graphOptimizationLevel??"all"),n=Br(r.executionMode??"sequential"),o=typeof r.logId=="string"?Ie(r.logId,a):0,u=r.logSeverityLevel??2;if(!Number.isInteger(u)||u<0||u>4)throw new Error(`log severity level is not valid: ${u}`);let l=r.logVerbosityLevel??0;if(!Number.isInteger(l)||l<0||l>4)throw new Error(`log verbosity level is not valid: ${l}`);let d=typeof r.optimizedModelFilePath=="string"?Ie(r.optimizedModelFilePath,a):0;if(i=t._OrtCreateSessionOptions(s,!!r.enableCpuMemArena,!!r.enableMemPattern,n,!!r.enableProfiling,0,o,u,l,d),i===0&&J("Can't create session options."),r.executionProviders&&await Mr(i,r.executionProviders,a),r.enableGraphCapture!==void 0){if(typeof r.enableGraphCapture!="boolean")throw new Error(`enableGraphCapture must be a boolean value: ${r.enableGraphCapture}`);St(i,"enableGraphCapture",r.enableGraphCapture.toString(),a)}if(r.freeDimensionOverrides)for(let[p,c]of Object.entries(r.freeDimensionOverrides)){if(typeof p!="string")throw new Error(`free dimension override name must be a string: ${p}`);if(typeof c!="number"||!Number.isInteger(c)||c<0)throw new Error(`free dimension override value must be a non-negative integer: ${c}`);let h=Ie(p,a);t._OrtAddFreeDimensionOverride(i,h,c)!==0&&J(`Can't set a free dimension override: ${p} - ${c}.`)}return r.extra!==void 0&&li(r.extra,"",new WeakSet,(p,c)=>{St(i,p,c,a)}),[i,a]}catch(s){throw i!==0&&t._OrtReleaseSessionOptions(i)!==0&&J("Can't release session options."),a.forEach(n=>t._free(n)),s}}}),Qe,De,Xe,wi,di,Xa,Ya,Ia,W=C(()=>{Qe=e=>{switch(e){case"int8":return 3;case"uint8":return 2;case"bool":return 9;case"int16":return 5;case"uint16":return 4;case"int32":return 6;case"uint32":return 12;case"float16":return 10;case"float32":return 1;case"float64":return 11;case"string":return 8;case"int64":return 7;case"uint64":return 13;case"int4":return 22;case"uint4":return 21;default:throw new Error(`unsupported data type: ${e}`)}},De=e=>{switch(e){case 3:return"int8";case 2:return"uint8";case 9:return"bool";case 5:return"int16";case 4:return"uint16";case 6:return"int32";case 12:return"uint32";case 10:return"float16";case 1:return"float32";case 11:return"float64";case 8:return"string";case 7:return"int64";case 13:return"uint64";case 22:return"int4";case 21:return"uint4";default:throw new Error(`unsupported data type: ${e}`)}},Xe=(e,t)=>{let i=[-1,4,1,1,2,2,4,8,-1,1,2,8,4,8,-1,-1,-1,-1,-1,-1,-1,.5,.5][e],a=typeof t=="number"?t:t.reduce((r,s)=>r*s,1);return i>0?Math.ceil(a*i):void 0},wi=e=>{switch(e){case"float16":return typeof Float16Array<"u"&&Float16Array.from?Float16Array:Uint16Array;case"float32":return Float32Array;case"uint8":return Uint8Array;case"int8":return Int8Array;case"uint16":return Uint16Array;case"int16":return Int16Array;case"int32":return Int32Array;case"bool":return Uint8Array;case"float64":return Float64Array;case"uint32":return Uint32Array;case"int64":return BigInt64Array;case"uint64":return BigUint64Array;default:throw new Error(`unsupported type: ${e}`)}},di=e=>{switch(e){case"verbose":return 0;case"info":return 1;case"warning":return 2;case"error":return 3;case"fatal":return 4;default:throw new Error(`unsupported logging level: ${e}`)}},Xa=e=>e==="float32"||e==="float16"||e==="int32"||e==="int64"||e==="uint32"||e==="uint8"||e==="bool"||e==="uint4"||e==="int4",Ya=e=>e==="float32"||e==="float16"||e==="int32"||e==="int64"||e==="uint32"||e==="uint64"||e==="int8"||e==="uint8"||e==="bool"||e==="uint4"||e==="int4",Ia=e=>{switch(e){case"none":return 0;case"cpu":return 1;case"cpu-pinned":return 2;case"texture":return 3;case"gpu-buffer":return 4;case"ml-tensor":return 5;default:throw new Error(`unsupported data location: ${e}`)}}}),Ja,Nu=C(()=>{Fa(),Ja=async e=>{if(typeof e=="string"){let t=await fetch(e);if(!t.ok)throw new Error(`failed to load external data file: ${e}`);let i=t.headers.get("Content-Length"),a=i?parseInt(i,10):0;if(a<1073741824)return new Uint8Array(await t.arrayBuffer());{if(!t.body)throw new Error(`failed to load external data file: ${e}, no response body.`);let r=t.body.getReader(),s;try{s=new ArrayBuffer(a)}catch(o){if(o instanceof RangeError){let u=Math.ceil(a/65536);s=new WebAssembly.Memory({initial:u,maximum:u}).buffer}else throw o}let n=0;for(;;){let{done:o,value:u}=await r.read();if(o)break;let l=u.byteLength;new Uint8Array(s,n,l).set(u),n+=l}return new Uint8Array(s,0,a)}}else return e instanceof Blob?new Uint8Array(await e.arrayBuffer()):e instanceof Uint8Array?e:new Uint8Array(e)}}),Dr,Ur,Pr,Nr,er,qr,Z,Pe=C(()=>{W(),Dr=["V","I","W","E","F"],Ur=(e,t)=>{console.log(`[${Dr[e]},${new Date().toISOString()}]${t}`)},er=(e,t)=>{Pr=e,Nr=t},qr=(e,t)=>{let i=di(e),a=di(Pr);i>=a&&Ur(i,typeof t=="function"?t():t)},Z=(...e)=>{Nr&&qr(...e)}}),Vr,$t,k,pi,qu,Vu,Lu,G=C(()=>{Vr=class{static calcMatMulShape(e,t){return e[1]!==t[0]?void 0:[e[0],t[1]]}},$t=class{static calcShape(e,t,i=!1){let a=e.length,r=t.length;if(a===0)return t;if(r===0)return e;let s=Math.max(e.length,t.length),n=new Array(s);if(i){if(a<2||r<2)return;let o=Vr.calcMatMulShape([e[a-2],e[a-1]],[t[r-2],t[r-1]]);if(o===void 0)return;[n[s-2],n[s-1]]=o}for(let o=i?3:1;o<=s;o++){let u=a-o<0?1:e[a-o],l=r-o<0?1:t[r-o];if(u!==l&&u>1&&l>1)return;let d=Math.max(u,l);if(u&&l)n[s-o]=Math.max(u,l);else{if(d>1)return;n[s-o]=0}}return n}static isValidBroadcast(e,t){let i=e.length,a=t.length;if(i>a)return!1;for(let r=1;r<=i;r++)if(e[i-r]!==1&&e[i-r]!==t[a-r])return!1;return!0}},k=class ni{static size(t){return ni.getSizeFromDimensionRange(t,0,t.length)}static convertShape(t,i=4){let a=t.length;if(a===0)return[];let r=new Array(a),s=a-1;for(;s>=0;){if(t[s]%i===0){r[s]=t[s]/i;break}if(i%t[s]!==0)throw new Error("cannot convert shape");r[s]=1,i/=t[s],s--}for(s--;s>=0;s--)r[s]=t[s];return r}static sizeFromDimension(t,i){if(i<0||i>t.length)throw new Error(`invalid dimension of ${i} for sizeFromDimension as Tensor has ${t.length} dimensions.`);return ni.getSizeFromDimensionRange(t,i,t.length)}static sizeToDimension(t,i){if(i<0||i>t.length)throw new Error(`invalid dimension of ${i} for sizeToDimension as Tensor has ${t.length} dimensions.`);return ni.getSizeFromDimensionRange(t,0,i)}static getSizeFromDimensionRange(t,i,a){let r=1;for(let s=i;s<a;s++){if(t[s]<0)throw new Error("cannot get valid size from specified dimension range. Most likely the range contains negative values in them.");r*=Number(t[s])}return r}static computeStrides(t){let i=t.length;if(i===0)return[];if(i===1)return[1];let a=new Array(i);a[i-1]=1,a[i-2]=t[i-1];for(let r=i-3;r>=0;--r)a[r]=a[r+1]*t[r+1];return a}static normalizeAxis(t,i){if(t<-i&&t>=i)throw new Error("unsupported axis for this operation.");return t<0?t+i:t}static normalizeAxes(t,i){return t.map(a=>this.normalizeAxis(a,i??t.length))}static sortBasedOnPerm(t,i){return i?i.map(a=>t[a]):t.slice().reverse()}static padShape(t,i){let a=t.length;return t.map((r,s)=>r+i[s]+i[s+a])}static areEqual(t,i){return t.length!==i.length?!1:t.every((a,r)=>a===i[r])}},pi=class Dt{static adjustPoolAttributes(t,i,a,r,s,n){if(!t&&a.length!==i.length-2)throw new Error("length of specified kernel shapes should be 2 less than length of input dimensions");if(t)for(let o=0;o<i.length-2;o++)o>=a.length?a.push(i[o+2]):a[o]=i[o+2];for(let o=0;o<a.length;o++)if(o<r.length){if(r[o]<0)throw new Error("strides should be greater than or equal to 1")}else r.push(1);for(let o=0;o<a.length;o++)if(o<s.length){if(s[o]<0)throw new Error("dilations should be greater than or equal to 1")}else s.push(1);for(let o=0;o<a.length*2;o++)if(o<n.length){if(n[o]<0)throw new Error("pad should be greater than or equal to 1")}else n.push(0);for(let o=0;o<a.length;o++){if(a[o]<=0)throw new Error("kernel shapes need to be greater than 0");if(n[o]>=a[o]||n[o+a.length]>=a[o])throw new Error("pads should be smaller than kernel")}}static adjustPadsBasedOnAutoPad(t,i,a,r,s,n,o){if(o){if(s.length!==2*(t.length-2))throw new Error("length of pads should be twice the length of data dimensions");if(i.length!==t.length-2)throw new Error("length of strides should be the length of data dimensions");if(r.length!==t.length-2)throw new Error("length of kernel shapes should be the length of data dimensions");for(let u=0;u<t.length-2;u++)Dt.adjustPadAndReturnShape(t[u+(n?1:2)],i[u],a[u],r[u],s,u,u+t.length-2,o)}}static computePoolOutputShape(t,i,a,r,s,n,o){if(i.length<=0)throw new Error("input shape must be of size greater than 0");let u=[i[0],i[1]];return Dt.computeShapeHelper(t,i,u,a,r,s,n,o),u}static computeConvOutputShape(t,i,a,r,s,n,o){if(t.length<=0||i.length<=0)throw new Error("invalid input tensor dims or invalid filter tensor dims");let u=[t[0],i[0]];return Dt.computeShapeHelper(!1,t,u,a,r,s,n,o),u}static computeShapeHelper(t,i,a,r,s,n,o,u){if(t)for(let l=0;l<i.length-2;l++)a.push(1);else for(let l=0;l<i.length-2;l++)a.push(Dt.adjustPadAndReturnShape(i[l+2],r[l],s[l],n[l],o,l,l+i.length-2,u))}static adjustPadAndReturnShape(t,i,a,r,s,n,o,u){let l=a*(r-1)+1;if(u&&u!=="NOTSET")switch(u){case"VALID":return s[n]=0,s[o]=0,Math.floor((t-l)/i+1);case"SAME_LOWER":case"SAME_UPPER":if(a!==1)throw new Error("Dilation not supported for SAME_UPPER or SAME_LOWER");{let d=((t+i-1)/i-1)*i+r-t;return s[n]=Math.floor(u==="SAME_LOWER"?(d+1)/2:d/2),s[o]=d-s[n],Math.floor((t+d-r)/i+1)}default:throw new Error("Unsupported AutoPad type")}else return Math.floor((t+s[n]+s[o]-l)/i+1)}},qu=class{static getShapeOfGemmResult(e,t,i,a,r){if(e.length!==2||i.length!==2)throw new Error("shape need to be of size 2");let s,n,o;t?(s=e[1],n=e[0]):(s=e[0],n=e[1]);let u=-1;if(a?(o=i[0],u=1):(o=i[1],u=0),i[u]!==n)throw new Error("dimension mismatch");if(s<=0||o<=0||n<=0)throw new Error("invalid shape specified");if(r&&!$t.isValidBroadcast(r,[s,o]))throw new Error("gemm: invalid bias shape for broadcast");return[s,o,n]}},Vu=-34028234663852886e22,Lu=34028234663852886e22}),tr,Wu=C(()=>{W(),tr=(e,t)=>new(wi(t))(e)}),Bi,Ta,Ri,Lr,Mi,Wr,Di,Ui,Pi,Gr,Gu,Kc=C(()=>{W(),Pe(),Bi=new Map([["float32",32],["float16",16],["int32",32],["uint32",32],["int64",64],["uint64",64],["int8",8],["uint8",8],["int4",4],["uint4",4]]),Ta=(e,t)=>{if(t==="int32")return e;let i=Bi.get(t);if(!i)throw new Error(`WebNN backend does not support data type: ${t}`);let a=i/8;if(e.byteLength%a!==0)throw new Error(`Invalid Uint8Array length - must be a multiple of ${a}.`);let r=e.byteLength/a,s=new(wi(t))(e.buffer,e.byteOffset,r);switch(t){case"int64":case"uint64":{let n=new Int32Array(r);for(let o=0;o<r;o++){let u=s[o];if(u>2147483647n||u<-2147483648n)throw new Error("Can not convert int64 data to int32 - value out of range.");n[o]=Number(u)}return new Uint8Array(n.buffer)}case"int8":case"uint8":case"uint32":{if(t==="uint32"&&s.some(o=>o>2147483647))throw new Error("Can not convert uint32 data to int32 - value out of range.");let n=Int32Array.from(s,Number);return new Uint8Array(n.buffer)}default:throw new Error(`Unsupported data conversion from ${t} to 'int32'`)}},Ri=(e,t)=>{if(t==="int32")return e;if(e.byteLength%4!==0)throw new Error("Invalid Uint8Array length - must be a multiple of 4 (int32).");let i=e.byteLength/4,a=new Int32Array(e.buffer,e.byteOffset,i);switch(t){case"int64":{let r=BigInt64Array.from(a,BigInt);return new Uint8Array(r.buffer)}case"uint64":{if(a.some(s=>s<0))throw new Error("Can not convert int32 data to uin64 - negative value found.");let r=BigUint64Array.from(a,BigInt);return new Uint8Array(r.buffer)}case"int8":{if(a.some(s=>s<-128||s>127))throw new Error("Can not convert int32 data to int8 - value out of range.");let r=Int8Array.from(a,Number);return new Uint8Array(r.buffer)}case"uint8":{if(a.some(r=>r<0||r>255))throw new Error("Can not convert int32 data to uint8 - value out of range.");return Uint8Array.from(a,Number)}case"uint32":{if(a.some(s=>s<0))throw new Error("Can not convert int32 data to uint32 - negative value found.");let r=Uint32Array.from(a,Number);return new Uint8Array(r.buffer)}default:throw new Error(`Unsupported data conversion from 'int32' to ${t}`)}},Lr=1,Mi=()=>Lr++,Wr=new Map([["int8","int32"],["uint8","int32"],["uint32","int32"],["int64","int32"]]),Di=(e,t)=>{let i=Bi.get(e);if(!i)throw new Error(`WebNN backend does not support data type: ${e}`);return t.length>0?Math.ceil(t.reduce((a,r)=>a*r)*i/8):0},Ui=class{constructor(e){this.isDataConverted=!1;let{sessionId:t,context:i,tensor:a,dataType:r,shape:s,fallbackDataType:n}=e;this.sessionId=t,this.mlContext=i,this.mlTensor=a,this.dataType=r,this.tensorShape=s,this.fallbackDataType=n}get tensor(){return this.mlTensor}get type(){return this.dataType}get fallbackType(){return this.fallbackDataType}get shape(){return this.tensorShape}get byteLength(){return Di(this.dataType,this.tensorShape)}destroy(){Z("verbose",()=>"[WebNN] TensorWrapper.destroy"),this.mlTensor.destroy()}write(e){this.mlContext.writeTensor(this.mlTensor,e)}async read(e){if(this.fallbackDataType){let t=await this.mlContext.readTensor(this.mlTensor),i=Ri(new Uint8Array(t),this.dataType);if(e){(e instanceof ArrayBuffer?new Uint8Array(e):new Uint8Array(e.buffer,e.byteOffset,e.byteLength)).set(i);return}else return i.buffer}else return e?this.mlContext.readTensor(this.mlTensor,e):this.mlContext.readTensor(this.mlTensor)}canReuseTensor(e,t,i){return this.mlContext===e&&this.dataType===t&&this.tensorShape.length===i.length&&this.tensorShape.every((a,r)=>a===i[r])}setIsDataConverted(e){this.isDataConverted=e}},Pi=class{constructor(e,t){this.tensorManager=e,this.wrapper=t}get tensorWrapper(){return this.wrapper}releaseTensor(){this.tensorWrapper&&(this.tensorManager.releaseTensor(this.tensorWrapper),this.wrapper=void 0)}async ensureTensor(e,t,i,a){let r=this.tensorManager.getMLContext(e),s;if(!r.opSupportLimits().input.dataTypes.includes(t)){if(s=Wr.get(t),!s||!r.opSupportLimits().input.dataTypes.includes(s))throw new Error(`WebNN backend does not support data type: ${t}`);Z("verbose",()=>`[WebNN] TensorIdTracker.ensureTensor: fallback dataType from ${t} to ${s}`)}if(this.wrapper){if(this.wrapper.canReuseTensor(r,t,i))return this.wrapper.tensor;if(a){if(this.wrapper.byteLength!==Di(t,i))throw new Error("Unable to copy data to tensor with different size.");this.activeUpload=new Uint8Array(await this.wrapper.read())}this.tensorManager.releaseTensor(this.wrapper)}let n=typeof MLTensorUsage>"u"?void 0:MLTensorUsage.READ|MLTensorUsage.WRITE;return this.wrapper=await this.tensorManager.getCachedTensor(e,t,i,n,!0,!0,s),a&&this.activeUpload&&(this.wrapper.write(this.activeUpload),this.activeUpload=void 0),this.wrapper.tensor}upload(e){let t=e;if(this.wrapper){if(this.wrapper.fallbackType)if(this.wrapper.fallbackType==="int32")t=Ta(e,this.wrapper.type),this.wrapper.setIsDataConverted(!0);else throw new Error(`Unsupported fallback data type: ${this.wrapper.fallbackType}`);if(e.byteLength===this.wrapper.byteLength){this.wrapper.write(t);return}else Z("verbose",()=>"Data size does not match tensor size. Releasing tensor."),this.releaseTensor()}this.activeUpload?this.activeUpload.set(t):this.activeUpload=new Uint8Array(t)}async download(e){if(this.activeUpload){let t=this.wrapper?.isDataConverted?Ri(this.activeUpload,this.wrapper?.type):this.activeUpload;if(e){e instanceof ArrayBuffer?new Uint8Array(e).set(t):new Uint8Array(e.buffer,e.byteOffset,e.byteLength).set(t);return}else return t.buffer}if(!this.wrapper)throw new Error("Tensor has not been created.");return e?this.wrapper.read(e):this.wrapper.read()}},Gr=class{constructor(e){this.backend=e,this.tensorTrackersById=new Map,this.freeTensors=[],this.externalTensors=new Set}getMLContext(e){let t=this.backend.getMLContext(e);if(!t)throw new Error("MLContext not found for session.");return t}reserveTensorId(){let e=Mi();return this.tensorTrackersById.set(e,new Pi(this)),e}releaseTensorId(e){let t=this.tensorTrackersById.get(e);t&&(this.tensorTrackersById.delete(e),t.tensorWrapper&&this.releaseTensor(t.tensorWrapper))}async ensureTensor(e,t,i,a,r){Z("verbose",()=>`[WebNN] TensorManager.ensureTensor {tensorId: ${t}, dataType: ${i}, shape: ${a}, copyOld: ${r}}`);let s=this.tensorTrackersById.get(t);if(!s)throw new Error("Tensor not found.");return s.ensureTensor(e,i,a,r)}upload(e,t){let i=this.tensorTrackersById.get(e);if(!i)throw new Error("Tensor not found.");i.upload(t)}async download(e,t){Z("verbose",()=>`[WebNN] TensorManager.download {tensorId: ${e}, dstBuffer: ${t?.byteLength}}`);let i=this.tensorTrackersById.get(e);if(!i)throw new Error("Tensor not found.");return i.download(t)}releaseTensorsForSession(e){for(let t of this.freeTensors)t.sessionId===e&&t.destroy();this.freeTensors=this.freeTensors.filter(t=>t.sessionId!==e)}registerTensor(e,t,i,a){let r=this.getMLContext(e),s=Mi(),n=new Ui({sessionId:e,context:r,tensor:t,dataType:i,shape:a});return this.tensorTrackersById.set(s,new Pi(this,n)),this.externalTensors.add(n),s}async getCachedTensor(e,t,i,a,r,s,n){let o=this.getMLContext(e);for(let[l,d]of this.freeTensors.entries())if(d.canReuseTensor(o,t,i)){Z("verbose",()=>`[WebNN] Reusing tensor {dataType: ${t}, ${n?`fallbackDataType: ${n},`:""} shape: ${i}`);let p=this.freeTensors.splice(l,1)[0];return p.sessionId=e,p}Z("verbose",()=>`[WebNN] MLContext.createTensor {dataType: ${t}, ${n?`fallbackDataType: ${n},`:""} shape: ${i}}`);let u=await o.createTensor({dataType:n??t,shape:i,dimensions:i,usage:a,writable:r,readable:s});return new Ui({sessionId:e,context:o,tensor:u,dataType:t,shape:i,fallbackDataType:n})}releaseTensor(e){this.externalTensors.has(e)&&this.externalTensors.delete(e),this.freeTensors.push(e)}},Gu=(...e)=>new Gr(...e)}),It,Hr,Hu,jc=C(()=>{W(),ot(),Wu(),Kc(),Pe(),It=new Map([[1,"float32"],[10,"float16"],[6,"int32"],[12,"uint32"],[7,"int64"],[13,"uint64"],[22,"int4"],[21,"uint4"],[3,"int8"],[2,"uint8"],[9,"uint8"]]),Hr=(e,t)=>{if(e===t)return!0;if(e===void 0||t===void 0)return!1;let i=Object.keys(e).sort(),a=Object.keys(t).sort();return i.length===a.length&&i.every((r,s)=>r===a[s]&&e[r]===t[r])},Hu=class{constructor(e){this.tensorManager=Gu(this),this.mlContextBySessionId=new Map,this.sessionIdsByMLContext=new Map,this.mlContextCache=[],this.sessionGraphInputs=new Map,this.sessionGraphOutputs=new Map,this.temporaryGraphInputs=[],this.temporaryGraphOutputs=[],this.temporarySessionTensorIds=new Map,er(e.logLevel,!!e.debug)}get currentSessionId(){if(this.activeSessionId===void 0)throw new Error("No active session");return this.activeSessionId}onRunStart(e){Z("verbose",()=>`[WebNN] onRunStart {sessionId: ${e}}`),this.activeSessionId=e}onRunEnd(e){Z("verbose",()=>`[WebNN] onRunEnd {sessionId: ${e}}`);let t=this.temporarySessionTensorIds.get(e);if(t){for(let i of t)Z("verbose",()=>`[WebNN] releasing temporary tensor {tensorId: ${i}}`),this.tensorManager.releaseTensorId(i);this.temporarySessionTensorIds.delete(e),this.activeSessionId=void 0}}async createMLContext(e){if(e instanceof GPUDevice){let i=this.mlContextCache.findIndex(a=>a.gpuDevice===e);if(i!==-1)return this.mlContextCache[i].mlContext;{let a=await navigator.ml.createContext(e);return this.mlContextCache.push({gpuDevice:e,mlContext:a}),a}}else if(e===void 0){let i=this.mlContextCache.findIndex(a=>a.options===void 0&&a.gpuDevice===void 0);if(i!==-1)return this.mlContextCache[i].mlContext;{let a=await navigator.ml.createContext();return this.mlContextCache.push({mlContext:a}),a}}let t=this.mlContextCache.findIndex(i=>Hr(i.options,e));if(t!==-1)return this.mlContextCache[t].mlContext;{let i=await navigator.ml.createContext(e);return this.mlContextCache.push({options:e,mlContext:i}),i}}registerMLContext(e,t){this.mlContextBySessionId.set(e,t);let i=this.sessionIdsByMLContext.get(t);i||(i=new Set,this.sessionIdsByMLContext.set(t,i)),i.add(e),this.temporaryGraphInputs.length>0&&(this.sessionGraphInputs.set(e,this.temporaryGraphInputs),this.temporaryGraphInputs=[]),this.temporaryGraphOutputs.length>0&&(this.sessionGraphOutputs.set(e,this.temporaryGraphOutputs),this.temporaryGraphOutputs=[])}onReleaseSession(e){this.sessionGraphInputs.delete(e),this.sessionGraphOutputs.delete(e);let t=this.mlContextBySessionId.get(e);if(!t)return;this.tensorManager.releaseTensorsForSession(e),this.mlContextBySessionId.delete(e);let i=this.sessionIdsByMLContext.get(t);if(i.delete(e),i.size===0){this.sessionIdsByMLContext.delete(t);let a=this.mlContextCache.findIndex(r=>r.mlContext===t);a!==-1&&this.mlContextCache.splice(a,1)}}getMLContext(e){return this.mlContextBySessionId.get(e)}reserveTensorId(){return this.tensorManager.reserveTensorId()}releaseTensorId(e){Z("verbose",()=>`[WebNN] releaseTensorId {tensorId: ${e}}`),this.tensorManager.releaseTensorId(e)}async ensureTensor(e,t,i,a,r){let s=It.get(i);if(!s)throw new Error(`Unsupported ONNX data type: ${i}`);return this.tensorManager.ensureTensor(e??this.currentSessionId,t,s,a,r)}async createTemporaryTensor(e,t,i){Z("verbose",()=>`[WebNN] createTemporaryTensor {onnxDataType: ${t}, shape: ${i}}`);let a=It.get(t);if(!a)throw new Error(`Unsupported ONNX data type: ${t}`);let r=this.tensorManager.reserveTensorId();await this.tensorManager.ensureTensor(e,r,a,i,!1);let s=this.temporarySessionTensorIds.get(e);return s?s.push(r):this.temporarySessionTensorIds.set(e,[r]),r}uploadTensor(e,t){if(!te().shouldTransferToMLTensor)throw new Error("Trying to upload to a MLTensor while shouldTransferToMLTensor is false");Z("verbose",()=>`[WebNN] uploadTensor {tensorId: ${e}, data: ${t.byteLength}}`),this.tensorManager.upload(e,t)}async downloadTensor(e,t){return this.tensorManager.download(e,t)}createMLTensorDownloader(e,t){return async()=>{let i=await this.tensorManager.download(e);return tr(i,t)}}registerMLTensor(e,t,i,a){let r=It.get(i);if(!r)throw new Error(`Unsupported ONNX data type: ${i}`);let s=this.tensorManager.registerTensor(e,t,r,a);return Z("verbose",()=>`[WebNN] registerMLTensor {tensor: ${t}, dataType: ${r}, dimensions: ${a}} -> {tensorId: ${s}}`),s}registerMLConstant(e,t,i,a,r,s,n=!1){if(!s)throw new Error("External mounted files are not available.");let o=e;e.startsWith("./")&&(o=e.substring(2));let u=s.get(o);if(!u)throw new Error(`File with name ${o} not found in preloaded files.`);if(t+i>u.byteLength)throw new Error("Out of bounds: data offset and length exceed the external file data size.");let l=u.slice(t,t+i).buffer,d;switch(r.dataType){case"float32":d=new Float32Array(l);break;case"float16":d=typeof Float16Array<"u"&&Float16Array.from?new Float16Array(l):new Uint16Array(l);break;case"int32":d=new Int32Array(l);break;case"uint32":d=new Uint32Array(l);break;case"int64":if(n){let p=Ta(new Uint8Array(l),"int64");d=new Int32Array(p.buffer),r.dataType="int32"}else d=new BigInt64Array(l);break;case"uint64":d=new BigUint64Array(l);break;case"int8":d=new Int8Array(l);break;case"int4":case"uint4":case"uint8":d=new Uint8Array(l);break;default:throw new Error(`Unsupported data type: ${r.dataType} in creating WebNN Constant from external data.`)}return Z("verbose",()=>`[WebNN] registerMLConstant {dataType: ${r.dataType}, shape: ${r.shape}}} ${n?"(Note: it was int64 data type and registered to int32 as workaround)":""}`),a.constant(r,d)}registerGraphInput(e){this.temporaryGraphInputs.push(e)}registerGraphOutput(e){this.temporaryGraphOutputs.push(e)}isGraphInput(e,t){let i=this.sessionGraphInputs.get(e);return i?i.includes(t):!1}isGraphOutput(e,t){let i=this.sessionGraphOutputs.get(e);return i?i.includes(t):!1}isGraphInputOutputTypeSupported(e,t,i=!0){let a=this.mlContextBySessionId.get(e),r=It.get(Qe(t));return typeof r>"u"?!1:i?!!a?.opSupportLimits().input.dataTypes.includes(r):!!a?.opSupportLimits().output.dataTypes.includes(r)}flush(){}}}),ir=C(()=>{}),Ni,Kt,jt,Fr,Kr,qi,za,jr,Fu,Zc=C(()=>{Pe(),ir(),Ni=new Map([[64,250],[128,200],[256,200],[512,200],[2048,230],[4096,200],[8192,50],[16384,50],[32768,50],[65536,50],[131072,50],[262144,50],[524288,50],[1048576,50],[2097152,30],[4194304,20],[8388608,10],[12582912,10],[16777216,10],[26214400,15],[33554432,22],[44236800,2],[58982400,6],[67108864,6],[134217728,6],[167772160,6]]),Kt=[],jt=e=>Math.ceil(Number(e)/16)*16,Fr=e=>{for(let t=0;t<Kt.length;t++){let i=Kt[t];if(e<=i)return i}return Math.ceil(e/16)*16},Kr=1,qi=()=>Kr++,za=async(e,t,i,a)=>{let r=jt(i),s=e.device.createBuffer({size:r,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});try{let n=e.getCommandEncoder();e.endComputePass(),n.copyBufferToBuffer(t,0,s,0,r),e.flush(),await s.mapAsync(GPUMapMode.READ);let o=s.getMappedRange();if(a){let u=a();return u.set(new Uint8Array(o,0,i)),u}else return new Uint8Array(o.slice(0,i))}finally{s.destroy()}},jr=class{constructor(e){this.backend=e,this.storageCache=new Map,this.freeBuffers=new Map,this.freeUniformBuffers=new Map,this.buffersPending=[],this.capturedPendingBuffers=new Map;for(let[t]of Ni)Kt.push(t),this.freeBuffers.set(t,[]),this.freeUniformBuffers.set(t,[]);this.sessionCount=0}upload(e,t){let i=t.buffer,a=t.byteOffset,r=t.byteLength,s=jt(r),n=this.storageCache.get(e);if(!n)throw new Error("gpu data for uploading does not exist");if(Number(n.originalSize)!==r)throw new Error(`inconsistent data size. gpu data size=${n.originalSize}, data size=${r}`);let o=this.backend.device.createBuffer({mappedAtCreation:!0,size:s,usage:GPUBufferUsage.MAP_WRITE|GPUBufferUsage.COPY_SRC}),u=o.getMappedRange();new Uint8Array(u).set(new Uint8Array(i,a,r)),o.unmap();let l=this.backend.device.createCommandEncoder();l.copyBufferToBuffer(o,0,n.gpuData.buffer,0,s),this.backend.device.queue.submit([l.finish()]),o.destroy(),Z("verbose",()=>`[WebGPU] GpuDataManager.upload(id=${e})`)}memcpy(e,t){let i=this.storageCache.get(e);if(!i)throw new Error("source gpu data for memcpy does not exist");let a=this.storageCache.get(t);if(!a)throw new Error("destination gpu data for memcpy does not exist");if(i.originalSize!==a.originalSize)throw new Error("inconsistent source and destination gpu data size");let r=jt(i.originalSize),s=this.backend.getCommandEncoder();this.backend.endComputePass(),s.copyBufferToBuffer(i.gpuData.buffer,0,a.gpuData.buffer,0,r)}registerExternalBuffer(e,t,i){let a;if(i){if(a=i[0],e===i[1])return Z("verbose",()=>`[WebGPU] GpuDataManager.registerExternalBuffer(size=${t}) => id=${a}, buffer is the same, skip.`),a;if(this.backend.capturedCommandList.has(this.backend.currentSessionId))throw new Error(`Registering a different external buffer under graph capture mode is not supported yet.
             Please use the previous external buffer!`)}else a=qi();return this.storageCache.set(a,{gpuData:{id:a,type:0,buffer:e},originalSize:t}),Z("verbose",()=>`[WebGPU] GpuDataManager.registerExternalBuffer(size=${t}) => id=${a}, registered.`),a}unregisterExternalBuffer(e){e!==void 0&&(this.storageCache.delete(e),Z("verbose",()=>`[WebGPU] GpuDataManager.unregisterExternalBuffer() => id=${e}`))}create(e,t=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST){let i=Fr(e),a,r=(t&GPUBufferUsage.STORAGE)===GPUBufferUsage.STORAGE,s=(t&GPUBufferUsage.UNIFORM)===GPUBufferUsage.UNIFORM;if(r||s){let o=(r?this.freeBuffers:this.freeUniformBuffers).get(i);o?o.length>0?a=o.pop():a=this.backend.device.createBuffer({size:i,usage:t}):a=this.backend.device.createBuffer({size:i,usage:t})}else a=this.backend.device.createBuffer({size:i,usage:t});let n={id:qi(),type:0,buffer:a};return this.storageCache.set(n.id,{gpuData:n,originalSize:Number(e)}),Z("verbose",()=>`[WebGPU] GpuDataManager.create(size=${e}) => id=${n.id}`),n}get(e){return this.storageCache.get(e)?.gpuData}release(e){let t=typeof e=="bigint"?Number(e):e,i=this.storageCache.get(t);if(!i){if(this.storageCache.size===0)return 0;throw new Error("releasing data does not exist")}return Z("verbose",()=>`[WebGPU] GpuDataManager.release(id=${t}), gpuDataId=${i.gpuData.id}`),this.storageCache.delete(t),this.buffersPending.push(i.gpuData.buffer),i.originalSize}async download(e,t){let i=this.storageCache.get(Number(e));if(!i)throw new Error("data does not exist");await za(this.backend,i.gpuData.buffer,i.originalSize,t)}refreshPendingBuffers(){if(this.buffersPending.length!==0)if(this.backend.sessionStatus==="default"){for(let e of this.buffersPending){let t=Ni.get(e.size);if((e.usage&GPUBufferUsage.STORAGE)===GPUBufferUsage.STORAGE){let i=this.freeBuffers.get(e.size)||[];t===void 0||i.length>=t?e.destroy():i.push(e)}else if((e.usage&GPUBufferUsage.UNIFORM)===GPUBufferUsage.UNIFORM){let i=this.freeUniformBuffers.get(e.size)||[];t===void 0||i.length>=t?e.destroy():i.push(e)}else e.destroy()}this.buffersPending=[]}else{let e=this.capturedPendingBuffers.get(this.backend.currentSessionId);e||(e=[],this.capturedPendingBuffers.set(this.backend.currentSessionId,e));for(let t of this.buffersPending)e.push(t);this.buffersPending=[]}}dispose(){this.freeBuffers.forEach(e=>{e.forEach(t=>{t.destroy()})}),this.freeUniformBuffers.forEach(e=>{e.forEach(t=>{t.destroy()})}),this.storageCache.forEach(e=>{e.gpuData.buffer.destroy()}),this.capturedPendingBuffers.forEach(e=>{e.forEach(t=>{t.destroy()})}),this.storageCache=new Map,this.freeBuffers=new Map,this.freeUniformBuffers=new Map,this.capturedPendingBuffers=new Map}onCreateSession(){this.sessionCount+=1}onReleaseSession(e){let t=this.capturedPendingBuffers.get(e);t&&(t.forEach(i=>{i.destroy()}),this.capturedPendingBuffers.delete(e)),this.sessionCount-=1,this.sessionCount===0&&(Z("warning",()=>"[WebGPU] Clearing webgpu buffer cache"),this.storageCache.forEach(i=>{i.gpuData.buffer.destroy()}),this.storageCache=new Map)}},Fu=(...e)=>new jr(...e)}),Zr,X,ae=C(()=>{Zr=class{constructor(e){Object.assign(this,e)}get cacheKey(){return this.key||(this.key=Object.getOwnPropertyNames(this).sort().map(e=>`${this[e]}`).join(";")),this.key}},X=e=>new Zr(e)}),bt,Zt,se,pe,q,ie,Ea,mt,Le,N,Tt,I,U,Ku,ar,Qr,ju,F=C(()=>{W(),G(),bt=64,Zt=(e,t)=>{if(t===3)throw new Error("vec3 has same alignment as vec4, use vec4 instead");switch(Number(e)){case 10:return t>1?`vec${t}<f16>`:"f16";case 1:return t>1?`vec${t}<f32>`:"f32";case 6:return t>1?`vec${t}<i32>`:"i32";case 12:return t>1?`vec${t}<u32>`:"u32";case 7:if(t>1)throw new Error("currently not supported vecX of uint64 yet");return["vec2<u32>","i32"];case 13:if(t>1)throw new Error("currently not supported vecX of uint64 yet");return["vec2<u32>","u32"];case 9:if(t!==4)throw new Error("bool must be vec4");return["u32","vec4<bool>"];case 22:return"i32";case 21:return"u32";default:throw new Error(`Unknown data type: ${e}`)}},se=(e,t=1)=>{let i=Zt(e,t);return typeof i=="string"?i:i[0]},pe=(e,t=1)=>{let i=Zt(e,t);return typeof i=="string"?i:i[1]},q=(...e)=>{let t=[];return e.forEach(i=>{i.length!==0&&t.push({type:12,data:i},{type:12,data:k.computeStrides(i)})}),t},ie=e=>e%4===0?4:e%2===0?2:1,Ea=(e="f32",t,i="0")=>!t||t===1?`${e}(${i})`:`vec${t}<${e}>(${i})`,mt=(e,t,i)=>e==="f32"?i:t===1?`f32(${i})`:`vec${t}<f32>(${i})`,Le=(e,t)=>t===4?`(${e}.x + ${e}.y + ${e}.z + ${e}.w)`:t===2?`(${e}.x + ${e}.y)`:t===3?`(${e}.x + ${e}.y + ${e}.z)`:e,N=(e,t,i,a)=>e.startsWith("uniforms.")&&i>4?typeof t=="string"?a==="f16"?`${e}[(${t}) / 8][(${t}) % 8 / 4][(${t}) % 8 % 4]`:`${e}[(${t}) / 4][(${t}) % 4]`:a==="f16"?`${e}[${Math.floor(t/8)}][${Math.floor(t%8/4)}][${t%8%4}]`:`${e}[${Math.floor(t/4)}][${t%4}]`:i>1?`${e}[${t}]`:e,Tt=(e,t,i,a,r)=>{let s=typeof i=="number",n=s?i:i.length,o=[...new Array(n).keys()],u=n<2?"u32":n<=4?`vec${n}<u32>`:`array<u32, ${n}>`,l=Zt(t,r),d=typeof l=="string"?l:l[1],p=typeof l=="string"?l:l[0],c={indices:u,value:d,storage:p,tensor:t},h=z=>typeof z=="string"?z:`${z}u`,m={offsetToIndices:!1,indicesToOffset:!1,broadcastedIndicesToOffset:!1,set:!1,setByIndices:!1,get:!1,getByIndices:!1},_=s?"uniforms.":"",w=`${_}${e}_shape`,g=`${_}${e}_strides`,f="";for(let z=0;z<n-1;z++)f+=`
    let dim${z} = current / ${N(g,z,n)};
    let rest${z} = current % ${N(g,z,n)};
    indices[${z}] = dim${z};
    current = rest${z};
    `;f+=`indices[${n-1}] = current;`;let $=n<2?"":`
  fn o2i_${e}(offset: u32) -> ${c.indices} {
    var indices: ${c.indices};
    var current = offset;
    ${f}
    return indices;
  }`,y=z=>(m.offsetToIndices=!0,n<2?z:`o2i_${e}(${z})`),b=[];if(n>=2)for(let z=n-1;z>=0;z--)b.push(`${N(g,z,n)} * (indices[${z}])`);let x=n<2?"":`
  fn i2o_${e}(indices: ${c.indices}) -> u32 {
    return ${b.join("+")};
  }`,v=z=>(m.indicesToOffset=!0,n<2?z:`i2o_${e}(${z})`),S=(...z)=>n===0?"0u":`${c.indices}(${z.map(h).join(",")})`,T=(z,A)=>n<2?`${z}`:`${N(z,A,n)}`,O=(z,A,H)=>n<2?`${z}=${H};`:`${N(z,A,n)}=${H};`,V={},P=(z,A)=>{m.broadcastedIndicesToOffset=!0;let H=`${A.name}broadcastedIndicesTo${e}Offset`;if(H in V)return`${H}(${z})`;let Y=[];for(let oe=n-1;oe>=0;oe--){let ze=A.indicesGet("outputIndices",oe+A.rank-n);Y.push(`${T(g,oe)} * (${ze} % ${T(w,oe)})`)}return V[H]=`fn ${H}(outputIndices: ${A.type.indices}) -> u32 {
             return ${Y.length>0?Y.join("+"):"0u"};
           }`,`${H}(${z})`},L=(z,A)=>(()=>{if(c.storage===c.value)return`${e}[${z}]=${A};`;if(c.storage==="vec2<u32>"&&c.value==="i32")return`${e}[${z}]=vec2<u32>(u32(${A}), select(0u, 0xFFFFFFFFu, ${A} < 0));`;if(c.storage==="vec2<u32>"&&c.value==="u32")return`${e}[${z}]=vec2<u32>(u32(${A}), 0u);`;if(c.storage==="u32"&&c.value==="vec4<bool>")return`${e}[${z}]=dot(vec4<u32>(0x1, 0x100, 0x10000, 0x1000000), vec4<u32>(${A}));`;throw new Error(`not supported combination of storage type ${c.storage} and value type ${c.value} yet`)})(),M=z=>(()=>{if(c.storage===c.value)return`${e}[${z}]`;if(c.storage==="vec2<u32>"&&c.value==="i32")return`i32(${e}[${z}].x)`;if(c.storage==="vec2<u32>"&&c.value==="u32")return`u32(${e}[${z}].x)`;if(c.storage==="u32"&&c.value==="vec4<bool>")return`vec4<bool>(bool(${e}[${z}] & 0xFFu), bool(${e}[${z}] & 0xFF00u), bool(${e}[${z}] & 0xFF0000u), bool(${e}[${z}] & 0xFF000000u))`;throw new Error(`not supported combination of storage type ${c.storage} and value type ${c.value} yet`)})(),E=n<2?"":`
  fn get_${e}ByIndices(indices: ${c.indices}) -> ${d} {
    return ${M(`i2o_${e}(indices)`)};
  }`,B=n<2?"":(()=>{let z=o.map(H=>`d${H}: u32`).join(", "),A=o.map(H=>`d${H}`).join(", ");return`
  fn get_${e}(${z}) -> ${d} {
    return get_${e}ByIndices(${S(A)});
  }`})(),R=(...z)=>{if(z.length!==n)throw new Error(`indices length must be ${n}`);let A=z.map(h).join(",");return n===0?M("0u"):n===1?M(A[0]):(m.get=!0,m.getByIndices=!0,m.indicesToOffset=!0,`get_${e}(${A})`)},K=z=>n<2?M(z):(m.getByIndices=!0,m.indicesToOffset=!0,`get_${e}ByIndices(${z})`),D=n<2?"":`
  fn set_${e}ByIndices(indices: ${c.indices}, value: ${d}) {
    ${L(`i2o_${e}(indices)`,"value")}
  }`,j=n<2?"":(()=>{let z=o.map(H=>`d${H}: u32`).join(", "),A=o.map(H=>`d${H}`).join(", ");return`
  fn set_${e}(${z}, value: ${d}) {
    set_${e}ByIndices(${S(A)}, value);
  }`})();return{impl:()=>{let z=[],A=!1;return m.offsetToIndices&&(z.push($),A=!0),m.indicesToOffset&&(z.push(x),A=!0),m.broadcastedIndicesToOffset&&(Object.values(V).forEach(H=>z.push(H)),A=!0),m.set&&(z.push(j),A=!0),m.setByIndices&&(z.push(D),A=!0),m.get&&(z.push(B),A=!0),m.getByIndices&&(z.push(E),A=!0),!s&&A&&z.unshift(`const ${w} = ${c.indices}(${i.join(",")});`,`const ${g} = ${c.indices}(${k.computeStrides(i).join(",")});`),z.join(`
`)},type:c,offsetToIndices:y,indicesToOffset:v,broadcastedIndicesToOffset:P,indices:S,indicesGet:T,indicesSet:O,set:(...z)=>{if(z.length!==n+1)throw new Error(`indices length must be ${n}`);let A=z[n];if(typeof A!="string")throw new Error("value must be string");let H=z.slice(0,n).map(h).join(",");return n===0?L("0u",A):n===1?L(H[0],A):(m.set=!0,m.setByIndices=!0,m.indicesToOffset=!0,`set_${e}(${H}, ${A})`)},setByOffset:L,setByIndices:(z,A)=>n<2?L(z,A):(m.setByIndices=!0,m.indicesToOffset=!0,`set_${e}ByIndices(${z}, ${A});`),get:R,getByOffset:M,getByIndices:K,usage:a,name:e,strides:g,shape:w,rank:n}},I=(e,t,i,a=1)=>Tt(e,t,i,"input",a),U=(e,t,i,a=1)=>Tt(e,t,i,"output",a),Ku=(e,t,i)=>Tt(e,t,i,"atomicOutput",1),ar=(e,t,i,a=1)=>Tt(e,t,i,"internal",a),Qr=class{constructor(e,t){this.normalizedDispatchGroup=e,this.limits=t,this.internalVariables=[],this.variables=[],this.uniforms=[],this.variableIndex=0}guardAgainstOutOfBoundsWorkgroupSizes(e){return`if (global_idx >= ${typeof e=="number"?`${e}u`:e}) { return; }`}mainStart(e=bt){let t=typeof e=="number"?e:e[0],i=typeof e=="number"?1:e[1],a=typeof e=="number"?1:e[2];if(t>this.limits.maxComputeWorkgroupSizeX||i>this.limits.maxComputeWorkgroupSizeY||a>this.limits.maxComputeWorkgroupSizeZ)throw new Error(`workgroup size [${t}, ${i}, ${a}] exceeds the maximum workgroup size [${this.limits.maxComputeWorkgroupSizeX}, ${this.limits.maxComputeWorkgroupSizeY}, ${this.limits.maxComputeWorkgroupSizeZ}].`);if(t*i*a>this.limits.maxComputeInvocationsPerWorkgroup)throw new Error(`workgroup size [${t}, ${i}, ${a}] exceeds the maximum workgroup invocations ${this.limits.maxComputeInvocationsPerWorkgroup}.`);let r=this.normalizedDispatchGroup[1]===1&&this.normalizedDispatchGroup[2]===1,s=r?`@builtin(global_invocation_id) global_id : vec3<u32>,
    @builtin(workgroup_id) workgroup_id : vec3<u32>,
    @builtin(local_invocation_index) local_idx : u32,
    @builtin(local_invocation_id) local_id : vec3<u32>`:`@builtin(global_invocation_id) global_id : vec3<u32>,
                                             @builtin(local_invocation_id) local_id : vec3<u32>,
    @builtin(local_invocation_index) local_idx : u32,
    @builtin(workgroup_id) workgroup_id : vec3<u32>,
    @builtin(num_workgroups) num_workgroups : vec3<u32>`,n=r?`let global_idx = global_id.x;
         let workgroup_index = workgroup_id.x;`:`let workgroup_index = workgroup_id.z * num_workgroups[0] * num_workgroups[1] +
             workgroup_id.y * num_workgroups[0] + workgroup_id.x;
         let global_idx = workgroup_index * ${t*i*a}u + local_idx;`;return`@compute @workgroup_size(${t}, ${i}, ${a})
  fn main(${s}) {
    ${n}
  `}appendVariableUniforms(e){e.rank!==0&&(e.shape.startsWith("uniforms.")&&this.uniforms.push({name:e.shape.replace("uniforms.",""),type:"u32",length:e.rank}),e.strides.startsWith("uniforms.")&&this.uniforms.push({name:e.strides.replace("uniforms.",""),type:"u32",length:e.rank}))}declareVariable(e,t){if(e.usage==="internal")throw new Error("cannot use internal variable with declareVariable(). use registerInternalVariables() instead.");this.variables.push(e),this.appendVariableUniforms(e);let i=e.usage==="input"?"read":"read_write",a=e.usage==="atomicOutput"?"atomic<i32>":e.type.storage;return`@group(0) @binding(${t}) var<storage, ${i}> ${e.name}: array<${a}>;`}declareVariables(...e){return e.map(t=>this.declareVariable(t,this.variableIndex++)).join(`
`)}registerInternalVariable(e){if(e.usage!=="internal")throw new Error("cannot use input or output variable with registerInternalVariable(). use declareVariables() instead.");this.internalVariables.push(e),this.appendVariableUniforms(e)}registerInternalVariables(...e){return e.forEach(t=>this.registerInternalVariable(t)),this}registerUniform(e,t,i=1){return this.uniforms.push({name:e,type:t,length:i}),this}registerUniforms(e){return this.uniforms=this.uniforms.concat(e),this}uniformDeclaration(){if(this.uniforms.length===0)return"";let e=[];for(let{name:t,type:i,length:a}of this.uniforms)if(a&&a>4)i==="f16"?e.push(`@align(16) ${t}:array<mat2x4<${i}>, ${Math.ceil(a/8)}>`):e.push(`${t}:array<vec4<${i}>, ${Math.ceil(a/4)}>`);else{let r=a==null||a===1?i:`vec${a}<${i}>`;e.push(`${t}:${r}`)}return`
      struct Uniforms { ${e.join(", ")} };
      @group(0) @binding(${this.variableIndex}) var<uniform> uniforms: Uniforms;`}get additionalImplementations(){return this.uniformDeclaration()+this.variables.map(e=>e.impl()).join(`
`)+this.internalVariables.map(e=>e.impl()).join(`
`)}get variablesInfo(){if(this.uniforms.length===0)return;let e=t=>[12,10,1,6][["u32","f16","f32","i32"].indexOf(t)];return this.uniforms.map(t=>[e(t.type),t.length??1])}},ju=(e,t)=>new Qr(e,t)}),Xr,Vi,Yr,Jr,en,tn,ge,Zu,Qu,We=C(()=>{W(),G(),ae(),F(),Xr=(e,t)=>{if(!e||e.length!==1)throw new Error("Transpose requires 1 input.");if(t.length!==0&&t.length!==e[0].dims.length)throw new Error(`perm size ${t.length} does not match input rank ${e[0].dims.length}`)},Vi=(e,t)=>t.length!==0?t:[...new Array(e).keys()].reverse(),Yr=(e,t)=>k.sortBasedOnPerm(e,Vi(e.length,t)),Jr=(e,t,i,a)=>{let r=`fn perm(i: ${a.type.indices}) -> ${i.type.indices} {
    var a: ${i.type.indices};`;for(let s=0;s<t;++s)r+=`a[${e[s]}]=i[${s}];`;return r+="return a;}"},en=(e,t)=>{let i=[],a=[];for(let r=0;r<e.length;++r)e[r]!==1&&i.push(e[r]),e[t[r]]!==1&&a.push(t[r]);return{newShape:i,newPerm:a}},tn=(e,t)=>{let i=0;for(let a=0;a<e.length;++a)if(t[e[a]]!==1){if(e[a]<i)return!1;i=e[a]}return!0},ge=(e,t)=>{let i=e.dataType,a=e.dims.length,r=Vi(a,t),s=Yr(e.dims,r),n=e.dims,o=s,u=a<2||tn(r,e.dims),l;if(u)return l=m=>{let _=I("input",i,n,4),w=U("output",i,o,4);return`
  ${m.registerUniform("output_size","u32").declareVariables(_,w)}
  ${m.mainStart()}
    ${m.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
    output[global_idx] = input[global_idx];
  }`},{name:"TransposeCopy",shaderCache:{inputDependencies:["type"]},getRunData:()=>{let m=k.size(s);return{outputs:[{dims:s,dataType:e.dataType}],dispatchGroup:{x:Math.ceil(m/64/4)},programUniforms:[{type:12,data:Math.ceil(m/4)}]}},getShaderSource:l};let{newShape:d,newPerm:p}=en(e.dims,r),c=k.areEqual(p,[2,3,1]),h=k.areEqual(p,[3,1,2]);if(d.length===2||c||h){n=c?[d[0],d[1]*d[2]]:h?[d[0]*d[1],d[2]]:d,o=[n[1],n[0]];let m=16;return l=_=>{let w=I("a",i,n.length),g=U("output",i,o.length);return`
  ${_.registerUniform("output_size","u32").declareVariables(w,g)}
  var<workgroup> tile : array<array<${g.type.value}, ${m+1}>, ${m}>;
  ${_.mainStart([m,m,1])}
    let stride = (uniforms.output_shape[1] - 1) / ${m} + 1;
    let workgroup_id_x = workgroup_index % stride;
    let workgroup_id_y = workgroup_index / stride;
    let input_col = workgroup_id_y * ${m}u + local_id.x;
    let input_row = workgroup_id_x * ${m}u + local_id.y;
    if (input_row < uniforms.a_shape[0] && input_col < uniforms.a_shape[1]) {
      tile[local_id.y][local_id.x] = ${w.getByIndices(`${w.type.indices}(input_row, input_col)`)};
    }
    workgroupBarrier();

    let output_col = workgroup_id_x * ${m}u + local_id.x;
    let output_row = workgroup_id_y * ${m}u + local_id.y;
    if (output_row < uniforms.output_shape[0] && output_col < uniforms.output_shape[1]) {
      ${g.setByIndices(`${g.type.indices}(output_row, output_col)`,"tile[local_id.x][local_id.y]")}
    }
  }`},{name:"TransposeShared",shaderCache:{inputDependencies:["type"]},getRunData:()=>{let _=k.size(s);return{outputs:[{dims:s,dataType:e.dataType}],dispatchGroup:{x:Math.ceil(o[1]/m),y:Math.ceil(o[0]/m)},programUniforms:[{type:12,data:_},...q(n,o)]}},getShaderSource:l}}return l=m=>{let _=I("a",i,n.length),w=U("output",i,o.length);return`
  ${m.registerUniform("output_size","u32").declareVariables(_,w)}

  ${Jr(r,a,_,w)}

  ${m.mainStart()}
    ${m.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}

    let indices = ${w.offsetToIndices("global_idx")};
    let aIndices = perm(indices);

    ${w.setByOffset("global_idx",_.getByIndices("aIndices"))}
  }`},{name:"Transpose",shaderCache:{hint:`${t}`,inputDependencies:["rank"]},getRunData:()=>{let m=k.size(s);return{outputs:[{dims:s,dataType:e.dataType}],dispatchGroup:{x:Math.ceil(m/64)},programUniforms:[{type:12,data:m},...q(n,o)]}},getShaderSource:l}},Zu=(e,t)=>{Xr(e.inputs,t.perm),e.compute(ge(e.inputs[0],t.perm))},Qu=e=>X({perm:e.perm})}),an,rn,nn,sn,on,un,ln,dn,pn,cn,$e,Xu,Yu,Ju,el,tl,il,al,rl,nl,sl,Qc=C(()=>{W(),G(),F(),rr(),We(),an={max:"select(bestValue, candidate, candidate > bestValue)",min:"select(bestValue, candidate, candidate < bestValue)",mean:"bestValue + candidate",sum:"bestValue + candidate",prod:"bestValue * candidate",sumSquare:"bestValue + candidate * candidate",logSumExp:"bestValue + exp(candidate)",l1:"bestValue + abs(candidate)",l2:"bestValue + candidate * candidate",logSum:"bestValue + candidate"},rn={max:"select(bestValue, candidate, candidate > bestValue)",min:"select(bestValue, candidate, candidate < bestValue)",mean:"bestValue + candidate",sum:"bestValue + candidate",prod:"bestValue * candidate",sumSquare:"bestValue + candidate",logSumExp:"bestValue + candidate",l1:"bestValue + candidate",l2:"bestValue + candidate",logSum:"bestValue + candidate"},nn={max:"_A[offset]",min:"_A[offset]",mean:"0",sum:"0",prod:"1",sumSquare:"0",logSumExp:"0",l1:"0",l2:"0",logSum:"0"},sn={max:"bestValue",min:"bestValue",sum:"bestValue",prod:"bestValue",sumSquare:"bestValue",logSumExp:"log(bestValue)",l1:"bestValue",l2:"sqrt(bestValue)",logSum:"log(bestValue)"},on=(e,t)=>{let i=[];for(let a=t-e;a<t;++a)i.push(a);return i},un=(e,t)=>{let i=[],a=e.length;for(let s=0;s<a;s++)t.indexOf(s)===-1&&i.push(e[s]);let r=t.map(s=>e[s]);return[i,r]},ln=(e,t)=>{let i=e.length+t.length,a=[],r=0;for(let s=0;s<i;s++)t.indexOf(s)===-1?a.push(e[r++]):a.push(1);return a},dn=(e,t)=>{for(let i=0;i<e.length;++i)if(e[e.length-i-1]!==t-1-i)return!1;return!0},pn=(e,t)=>{let i=[];if(!dn(e,t)){for(let a=0;a<t;++a)e.indexOf(a)===-1&&i.push(a);e.forEach(a=>i.push(a))}return i},cn=(e,t,i,a,r,s,n)=>{let o=i[0].dims,u=k.size(s),l=k.size(n),d=I("_A",i[0].dataType,o),p=U("output",r,s),c=64;u===1&&(c=256);let h=`
          var<workgroup> aBestValues : array<f32, ${c}>;
       `,m=_=>`
        ${_.registerUniform("reduceSize","u32").declareVariables(d,p)}
        ${h}
        fn DIV_CEIL(a : u32, b : u32) -> u32 {
          return ((a - 1u) / b + 1u);
         }
         ${_.mainStart(c)}

          let outputIndex = global_idx / ${c};
          let offset = outputIndex * uniforms.reduceSize;

          var bestValue = f32(${nn[a]});
          let Length = uniforms.reduceSize;
          for (var k = local_idx; k < Length; k = k + ${c}) {
           let candidate = f32(${d.getByOffset("offset + k")});
           bestValue = ${an[a]};
          }
          aBestValues[local_idx] = bestValue;
          workgroupBarrier();

         var reduceSize = min(Length, ${c}u);
         for (var currentSize = reduceSize / 2u; reduceSize > 1u;
             currentSize = reduceSize / 2u) {
           let interval = DIV_CEIL(reduceSize, 2u);
           if (local_idx < currentSize) {
            let candidate = aBestValues[local_idx + interval];
            bestValue = ${rn[a]};
            aBestValues[local_idx] = bestValue;
           }
           reduceSize = interval;
           workgroupBarrier();
         }

         if (local_idx == 0u) {
          ${p.setByOffset("outputIndex",`${a==="mean"?`${p.type.storage}(bestValue / f32(uniforms.reduceSize))`:`${p.type.storage}(${sn[a]})`}`)};
         }
        }`;return{name:e,shaderCache:{hint:`${t};${c}`,inputDependencies:["type"]},getShaderSource:m,getRunData:()=>({outputs:[{dims:s,dataType:r}],dispatchGroup:{x:u},programUniforms:[{type:12,data:l}]})}},$e=(e,t,i,a)=>{let r=e.inputs.length===1?i:Ca(e.inputs,i),s=r.axes;s.length===0&&!r.noopWithEmptyAxes&&(s=e.inputs[0].dims.map((h,m)=>m));let n=k.normalizeAxes(s,e.inputs[0].dims.length),o=n,u=e.inputs[0],l=pn(o,e.inputs[0].dims.length);l.length>0&&(u=e.compute(ge(e.inputs[0],l),{inputs:[0],outputs:[-1]})[0],o=on(o.length,u.dims.length));let[d,p]=un(u.dims,o),c=d;r.keepDims&&(c=ln(d,n)),e.compute(cn(t,r.cacheKey,[u],a,e.inputs[0].dataType,c,p),{inputs:[u]})},Xu=(e,t)=>{$e(e,"ReduceMeanShared",t,"mean")},Yu=(e,t)=>{$e(e,"ReduceL1Shared",t,"l1")},Ju=(e,t)=>{$e(e,"ReduceL2Shared",t,"l2")},el=(e,t)=>{$e(e,"ReduceLogSumExpShared",t,"logSumExp")},tl=(e,t)=>{$e(e,"ReduceMaxShared",t,"max")},il=(e,t)=>{$e(e,"ReduceMinShared",t,"min")},al=(e,t)=>{$e(e,"ReduceProdShared",t,"prod")},rl=(e,t)=>{$e(e,"ReduceSumShared",t,"sum")},nl=(e,t)=>{$e(e,"ReduceSumSquareShared",t,"sumSquare")},sl=(e,t)=>{$e(e,"ReduceLogSumShared",t,"logSum")}}),be,hn,ci,Ca,ve,fn,mn,gn,_n,yn,wn,$n,bn,vn,xn,xe,ol,ul,ll,dl,pl,cl,hl,fl,ml,gl,rr=C(()=>{W(),G(),ae(),F(),Qc(),be=e=>{if(!e||e.length===0||e.length>2)throw new Error("Reduce op requires 1 or 2 inputs.");if(e.length===2&&e[1].dims.length!==1)throw new Error("Invalid axes input dims.")},hn=e=>["","",`var value = ${e.getByIndices("input_indices")};`,""],ci=(e,t,i,a,r,s,n=!1,o=!1)=>{let u=[],l=i[0].dims,d=l.length,p=k.normalizeAxes(r,d),c=!o&&p.length===0;l.forEach((_,w)=>{c||p.indexOf(w)>=0?n&&u.push(1):u.push(_)});let h=u.length,m=k.size(u);return{name:e,shaderCache:t,getShaderSource:_=>{let w=[],g=I("_A",i[0].dataType,d),f=U("output",s,h),$=a(g,f,p),y=$[2];for(let b=0,x=0;b<d;b++)c||p.indexOf(b)>=0?(n&&x++,y=`for(var j${b}: u32 = 0; j${b} < ${l[b]}; j${b}++) {
                  ${$[2].includes("last_index")?`let last_index = j${b};`:""}
                  ${g.indicesSet("input_indices",b,`j${b}`)}
                  ${y}
                }`):(w.push(`${g.indicesSet("input_indices",b,f.indicesGet("output_indices",x))};`),x++);return`

        ${_.registerUniform("output_size","u32").declareVariables(g,f)}

        ${_.mainStart()}
          ${_.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
          var input_indices: ${g.type.indices};
          let output_indices = ${f.offsetToIndices("global_idx")};

          ${w.join(`
`)}
          ${$[0]}       // init ops for reduce max/min
          ${$[1]}
          ${y}
          ${$[3]}
          ${$.length===4?f.setByOffset("global_idx","value"):$.slice(4).join(`
`)}
        }`},getRunData:()=>({outputs:[{dims:u,dataType:s}],dispatchGroup:{x:Math.ceil(m/64)},programUniforms:[{type:12,data:m},...q(l,u)]})}},Ca=(e,t)=>{let i=[];return e[1].dims[0]>0&&e[1].getBigInt64Array().forEach(a=>i.push(Number(a))),X({axes:i,keepDims:t.keepDims,noopWithEmptyAxes:t.noopWithEmptyAxes})},ve=(e,t,i,a)=>{let r=e.inputs,s=r.length===1?i:Ca(r,i);e.compute(ci(t,{hint:s.cacheKey,inputDependencies:["rank"]},[r[0]],s.noopWithEmptyAxes&&s.axes.length===0?hn:a,s.axes,r[0].dataType,s.keepDims,s.noopWithEmptyAxes),{inputs:[0]})},fn=(e,t)=>{be(e.inputs),ve(e,"ReduceLogSum",t,(i,a)=>[`var value = ${a.type.storage}(0);`,"",`value += ${i.getByIndices("input_indices")};`,"value = log(value);"])},mn=(e,t)=>{be(e.inputs),ve(e,"ReduceL1",t,(i,a)=>[`var value = ${a.type.storage}(0);`,"",`value += abs(${i.getByIndices("input_indices")});`,""])},gn=(e,t)=>{be(e.inputs),ve(e,"ReduceL2",t,(i,a)=>[`var t = ${a.type.value}(0); var value = ${a.type.value}(0);`,"",`t = ${i.getByIndices("input_indices")}; value += (t * t);`,"value = sqrt(value);"])},_n=(e,t)=>{be(e.inputs),ve(e,"ReduceLogSumExp",t,(i,a)=>[`var value = ${a.type.storage}(0);`,"",`value += exp(${i.getByIndices("input_indices")});`,"value = log(value);"])},yn=(e,t)=>{be(e.inputs),ve(e,"ReduceMax",t,(i,a,r)=>{let s=[];for(let n=0;n<i.rank;n++)(r.indexOf(n)>=0||r.length===0)&&s.push(i.indicesSet("input_indices",n,0));return[`${s.join(`
`)}`,`var value = ${i.getByIndices("input_indices")};`,`value = max(value, ${i.getByIndices("input_indices")});`,""]})},wn=(e,t)=>{be(e.inputs),ve(e,"ReduceMean",t,(i,a,r)=>{let s=1;for(let n=0;n<i.rank;n++)(r.indexOf(n)>=0||r.length===0)&&(s*=e.inputs[0].dims[n]);return["var sum = f32(0);","",`sum += f32(${i.getByIndices("input_indices")});`,`let value = ${a.type.value}(sum / ${s});`]})},$n=(e,t)=>{be(e.inputs),ve(e,"ReduceMin",t,(i,a,r)=>{let s=[];for(let n=0;n<i.rank;n++)(r.indexOf(n)>=0||r.length===0)&&s.push(`input_indices[${n}] = 0;`);return[`${s.join(`
`)}`,`var value = ${i.getByIndices("input_indices")};`,`value = min(value, ${i.getByIndices("input_indices")});`,""]})},bn=(e,t)=>{be(e.inputs),ve(e,"ReduceProd",t,(i,a)=>[`var value = ${a.type.storage}(1);`,"",`value *= ${i.getByIndices("input_indices")};`,""])},vn=(e,t)=>{be(e.inputs),ve(e,"ReduceSum",t,(i,a)=>[`var value = ${a.type.storage}(0);`,"",`value += ${i.getByIndices("input_indices")};`,""])},xn=(e,t)=>{be(e.inputs),ve(e,"ReduceSumSquare",t,(i,a)=>[`var t = ${a.type.value}(0); var value = ${a.type.value}(0);`,"",`t = ${i.getByIndices("input_indices")}; value += t * t;`,""])},xe=(e,t,i)=>{if(t.length===0)return i;let a=1,r=1;for(let s=0;s<t.length;s++)t.indexOf(s)===-1?a*=e[s]:r*=e[s];return r<32&&a>1024},ol=(e,t)=>{xe(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?wn(e,t):Xu(e,t)},ul=(e,t)=>{xe(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?mn(e,t):Yu(e,t)},ll=(e,t)=>{xe(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?gn(e,t):Ju(e,t)},dl=(e,t)=>{xe(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?_n(e,t):el(e,t)},pl=(e,t)=>{xe(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?yn(e,t):tl(e,t)},cl=(e,t)=>{xe(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?$n(e,t):il(e,t)},hl=(e,t)=>{xe(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?bn(e,t):al(e,t)},fl=(e,t)=>{xe(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?vn(e,t):rl(e,t)},ml=(e,t)=>{xe(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?xn(e,t):nl(e,t)},gl=(e,t)=>{xe(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?fn(e,t):sl(e,t)}}),Li,_l,yl,Aa,Xc=C(()=>{W(),ae(),rr(),Li=e=>{if(!e||e.length===0||e.length>2)throw new Error("ArgMinMaxOp op requires 1 or 2 inputs.");if(e[0].dataType!==1)throw new Error("Invalid input type.")},_l=(e,t)=>{Li(e.inputs);let i=(a,r,s)=>{let n=[];for(let o=0;o<a.rank;o++)(s.indexOf(o)>=0||s.length===0)&&n.push(`input_indices[${o}] = 0;`);return[`${n.join(`
`)}`,`var value = ${a.getByIndices("input_indices")};
var best_index : i32 = 0;`,`if (${a.getByIndices("input_indices")} ${t.selectLastIndex>0?"<=":"<"} value) {
         value = ${a.getByIndices("input_indices")};
         best_index = i32(last_index);
       }`,"",r.setByOffset("global_idx","best_index")]};e.compute(ci("ArgMin",{hint:t.cacheKey,inputDependencies:["rank"]},[e.inputs[0]],i,[t.axis],7,t.keepDims),{inputs:[0]})},yl=(e,t)=>{Li(e.inputs);let i=(a,r,s)=>{let n=[];for(let o=0;o<a.rank;o++)(s.indexOf(o)>=0||s.length===0)&&n.push(`input_indices[${o}] = 0;`);return[`${n.join(`
`)}`,`var value = ${a.getByIndices("input_indices")};
var best_index : i32 = 0;`,`if (${a.getByIndices("input_indices")} ${t.selectLastIndex>0?">=":">"} value) {
         value = ${a.getByIndices("input_indices")};
         best_index = i32(last_index);
       }`,"",r.setByOffset("global_idx","best_index")]};e.compute(ci("argMax",{hint:t.cacheKey,inputDependencies:["rank"]},[e.inputs[0]],i,[t.axis],7,t.keepDims),{inputs:[0]})},Aa=e=>X(e)}),kn,Qt,Sn,In,Tn,Lt,zn,wl,nr=C(()=>{W(),G(),ir(),F(),kn=(e,t)=>{let i=e[0],a=e[1],r=e[2],s=e[3],n=e[4],o=e[5];if(n&&o)throw new Error("Attention cannot have both past and attention_bias");if(i.dims.length!==3)throw new Error('Input "input" must have 3 dimensions');let u=i.dims[0],l=i.dims[1],d=i.dims[2];if(r.dims.length!==1)throw new Error('Input "bias" is expected to have 1 dimensions');if(a.dims.length!==2)throw new Error('Input "weights" is expected to have 2 dimensions');if(a.dims[0]!==d)throw new Error("Input 1 dimension 0 should have same length as dimension 2 of input 0");if(r.dims[0]!==a.dims[1])throw new Error('Input "bias" dimension 0 should have same length as dimension 1 of input "weights"');let p=r.dims[0]/3,c=p,h=c;if(t.qkvHiddenSizes.length>0){if(t.qkvHiddenSizes.length!==3)throw new Error("qkv_hidden_sizes attribute should have 3 elements");for(let $ of t.qkvHiddenSizes)if($%t.numHeads!==0)throw new Error("qkv_hidden_sizes should be divisible by num_heads");p=t.qkvHiddenSizes[0],c=t.qkvHiddenSizes[1],h=t.qkvHiddenSizes[2]}let m=l;if(p!==c)throw new Error("qkv_hidden_sizes first element should be same as the second");if(r.dims[0]!==p+c+h)throw new Error('Input "bias" dimension 0 should have same length as sum of Q/K/V hidden sizes');let _=0;if(n){if(c!==h)throw new Error('Input "past" expect k_hidden_size == v_hidden_size');if(n.dims.length!==5)throw new Error('Input "past" must have 5 dimensions');if(n.dims[0]!==2)throw new Error('Input "past" first dimension must be 2');if(n.dims[1]!==u)throw new Error('Input "past" second dimension must be batch_size');if(n.dims[2]!==t.numHeads)throw new Error('Input "past" third dimension must be num_heads');if(n.dims[4]!==c/t.numHeads)throw new Error('Input "past" fifth dimension must be k_hidden_size / num_heads');t.pastPresentShareBuffer||(_=n.dims[3])}let w=m+_,g=-1,f=0;if(s)throw new Error("Mask not supported");if(n)throw new Error("past is not supported");if(o){if(o.dims.length!==4)throw new Error('Input "attention_bias" must have 4 dimensions');if(o.dims[0]!==u||o.dims[1]!==t.numHeads||o.dims[2]!==l||o.dims[3]!==w)throw new Error('Expect "attention_bias" shape (batch_size, num_heads, sequence_length, total_sequence_length)')}return{batchSize:u,sequenceLength:l,pastSequenceLength:_,kvSequenceLength:m,totalSequenceLength:w,maxSequenceLength:g,inputHiddenSize:d,hiddenSize:p,vHiddenSize:h,headSize:Math.floor(p/t.numHeads),vHeadSize:Math.floor(h/t.numHeads),numHeads:t.numHeads,isUnidirectional:!1,pastPresentShareBuffer:!1,maskFilterValue:t.maskFilterValue,maskType:f,scale:t.scale,broadcastResPosBias:!1,passPastInKv:!1,qkvFormat:1}},Qt=(e,t,i)=>t&&e?`
      let total_sequence_length_input = u32(${t.getByOffset("0")});
      let present_sequence_length = max(total_sequence_length_input, uniforms.past_sequence_length);
      let is_subsequent_prompt: bool = sequence_length > 1 && sequence_length != total_sequence_length_input;
      let is_first_prompt: bool = is_subsequent_prompt == false && sequence_length == total_sequence_length_input;
      total_sequence_length = u32(${e?.getByOffset("batchIdx")}) + 1;
      var past_sequence_length: u32 = 0;
      if (is_first_prompt == false) {
        past_sequence_length = total_sequence_length - sequence_length;
      }
       `:`
    ${i?"let past_sequence_length = uniforms.past_sequence_length":""};
    let present_sequence_length = total_sequence_length;
    `,Sn=(e,t,i,a,r,s,n,o)=>{let u=ie(n?1:s),l=64,d=s/u;d<l&&(l=32);let p=Math.ceil(s/u/l),c=[{type:12,data:t},{type:12,data:i},{type:12,data:a},{type:12,data:r},{type:12,data:d},{type:12,data:p}],h=se(e.dataType,u),m=pe(1,u),_=["type"];n&&_.push("type"),o&&_.push("type");let w=g=>{let f=U("x",e.dataType,e.dims,u),$=[f],y=n?I("seq_lens",n.dataType,n.dims):void 0;y&&$.push(y);let b=o?I("total_sequence_length_input",o.dataType,o.dims):void 0;b&&$.push(b);let x=pe(e.dataType),v=[{name:"batch_size",type:"u32"},{name:"num_heads",type:"u32"},{name:"past_sequence_length",type:"u32"},{name:"sequence_length",type:"u32"},{name:"total_sequence_length",type:"u32"},{name:"elements_per_thread",type:"u32"}];return`
  var<workgroup> thread_max: array<f32, ${l}>;
  var<workgroup> thread_sum: array<f32, ${l}>;
  ${g.registerUniforms(v).declareVariables(...$)}
  ${g.mainStart([l,1,1])}
    let batchIdx = workgroup_id.z / uniforms.num_heads;
    let headIdx = workgroup_id.z % uniforms.num_heads;
    let sequence_length = uniforms.sequence_length;
    var total_sequence_length = uniforms.total_sequence_length;
    ${Qt(y,b,!1)}
    let local_offset = local_idx * uniforms.elements_per_thread;
    let offset = (global_idx / ${l}) * uniforms.total_sequence_length + local_offset;
    let seq_causal_length = ${n?"u32(past_sequence_length + workgroup_id.y + 1)":"total_sequence_length"};
    var thread_max_vector = ${m}(-3.402823e+38f);
    for (var i: u32 = 0; i < uniforms.elements_per_thread && i + local_offset < seq_causal_length; i++) {
      thread_max_vector = max(${m}(x[offset + i]), thread_max_vector);
    }
    thread_max[local_idx] = ${(()=>{switch(u){case 1:return"thread_max_vector";case 2:return"max(thread_max_vector.x, thread_max_vector.y)";case 4:return"max(max(thread_max_vector.x, thread_max_vector.y), max(thread_max_vector.z, thread_max_vector.w))";default:throw new Error(`Unsupported components: ${u}`)}})()};
    workgroupBarrier();

    var max_value =  f32(-3.402823e+38f);
    for (var i = 0u; i < ${l}; i++) {
      max_value = max(thread_max[i], max_value);
    }

    var sum_vector = ${m}(0);
    for (var i: u32 = 0; i < uniforms.elements_per_thread && i + local_offset < seq_causal_length; i++) {
      sum_vector += exp(${m}(x[offset + i]) - max_value);
    }
    thread_sum[local_idx] = ${(()=>{switch(u){case 1:return"sum_vector";case 2:return"sum_vector.x + sum_vector.y";case 4:return"sum_vector.x + sum_vector.y + sum_vector.z + sum_vector.w";default:throw new Error(`Unsupported components: ${u}`)}})()};
    workgroupBarrier();

    var sum: f32 = 0;
    for (var i = 0u; i < ${l}; i++) {
      sum += thread_sum[i];
    }

    if (sum == 0) {
      for (var i: u32 = 0; i < uniforms.elements_per_thread && i + local_offset < seq_causal_length; i++) {
        x[offset + i] = ${f.type.value}(${x}(1.0) / ${x}(seq_causal_length));
      }
    } else {
      for (var i: u32 = 0; i < uniforms.elements_per_thread && i + local_offset < seq_causal_length; i++) {
        var f32input = ${m}(x[offset + i]);
        x[offset + i] = ${f.type.value}(exp(f32input - max_value) / sum);
      }
    }
      ${n?`
        for (var total_seq_id: u32 = seq_causal_length; total_seq_id + local_offset < uniforms.total_sequence_length; total_seq_id++) {
          x[offset + total_seq_id] = ${f.type.value}(${x}(0));
        }`:""};
  }`};return{name:"AttentionProbsSoftmax",shaderCache:{hint:`${l};${h};${u}`,inputDependencies:_},getShaderSource:w,getRunData:()=>({outputs:[],dispatchGroup:{x:1,y:r,z:t*i},programUniforms:c})}},In=(e,t,i,a,r,s,n,o,u)=>{let l=n+s.kvSequenceLength,d=[s.batchSize,s.numHeads,s.sequenceLength,l],p=e>1&&a,c=s.kvNumHeads?s.kvNumHeads:s.numHeads,h=p?[s.batchSize,c,l,s.headSize]:void 0,m=s.nReps?s.nReps:1,_=s.scale===0?1/Math.sqrt(s.headSize):s.scale,w=ie(s.headSize),g=s.headSize/w,f=12,$={x:Math.ceil(l/f),y:Math.ceil(s.sequenceLength/f),z:s.batchSize*s.numHeads},y=[{type:12,data:s.sequenceLength},{type:12,data:g},{type:12,data:l},{type:12,data:s.numHeads},{type:12,data:s.headSize},{type:1,data:_},{type:12,data:n},{type:12,data:s.kvSequenceLength},{type:12,data:m}],b=p&&a&&k.size(a.dims)>0,x=["type","type"];b&&x.push("type"),r&&x.push("type"),o&&x.push("type"),u&&x.push("type");let v=[{dims:d,dataType:t.dataType,gpuDataType:0}];p&&v.push({dims:h,dataType:t.dataType,gpuDataType:0});let S=T=>{let O=I("q",t.dataType,t.dims,w),V=I("key",i.dataType,i.dims,w),P=[O,V];if(b){let D=I("past_key",a.dataType,a.dims,w);P.push(D)}r&&P.push(I("attention_bias",r.dataType,r.dims));let L=o?I("seq_lens",o.dataType,o.dims):void 0;L&&P.push(L);let M=u?I("total_sequence_length_input",u.dataType,u.dims):void 0;M&&P.push(M);let E=U("output",t.dataType,d),B=[E];p&&B.push(U("present_key",t.dataType,h,w));let R=pe(1,w),K=[{name:"M",type:"u32"},{name:"K",type:"u32"},{name:"N",type:"u32"},{name:"num_heads",type:"u32"},{name:"head_size",type:"u32"},{name:"alpha",type:"f32"},{name:"past_sequence_length",type:"u32"},{name:"kv_sequence_length",type:"u32"},{name:"n_reps",type:"u32"}];return`
  const TILE_SIZE = ${f}u;

  var<workgroup> tileQ: array<${O.type.storage}, ${f*f}>;
  var<workgroup> tileK: array<${O.type.storage}, ${f*f}>;
  ${T.registerUniforms(K).declareVariables(...P,...B)}
  ${T.mainStart([f,f,1])}
    // x holds the N and y holds the M
    let headIdx = workgroup_id.z % uniforms.num_heads;
    let kvHeadIdx = ${m===1?"headIdx":"headIdx / uniforms.n_reps"};
    let kv_num_heads = ${m===1?"uniforms.num_heads":"uniforms.num_heads / uniforms.n_reps"};
    let batchIdx = workgroup_id.z / uniforms.num_heads;
    let m = workgroup_id.y * TILE_SIZE;
    let n = workgroup_id.x * TILE_SIZE;
    let sequence_length = uniforms.M;
    var total_sequence_length = uniforms.N;
    ${Qt(L,M,!0)}
    let absKvHeadIdx = batchIdx * kv_num_heads + kvHeadIdx;
    let qOffset = workgroup_id.z * uniforms.M * uniforms.K + m * uniforms.K;
    ${b&&p?"let pastKeyOffset = absKvHeadIdx * uniforms.past_sequence_length * uniforms.K;":""};
    let kOffset = absKvHeadIdx * uniforms.kv_sequence_length * uniforms.K;
    ${p?"let presentKeyOffset = absKvHeadIdx * uniforms.N * uniforms.K;":""}
    var value = ${R}(0);
    for (var w: u32 = 0u; w < uniforms.K; w += TILE_SIZE) {
      if (global_id.y < uniforms.M && w + local_id.x < uniforms.K) {
        tileQ[TILE_SIZE * local_id.y + local_id.x] = q[qOffset + local_id.y * uniforms.K + w + local_id.x];
      }
      if (n + local_id.y < uniforms.N && w + local_id.x < uniforms.K) {
        var idx = TILE_SIZE * local_id.y + local_id.x;
      ${b&&p?`
              if (n + local_id.y < past_sequence_length) {
                tileK[idx] = past_key[pastKeyOffset + (n + local_id.y) * uniforms.K + w + local_id.x];
              } else if (n + local_id.y - past_sequence_length < uniforms.kv_sequence_length) {
                tileK[idx] = key[kOffset + (n + local_id.y - past_sequence_length) * uniforms.K + w + local_id.x];
              }`:`
          if (n + local_id.y < uniforms.kv_sequence_length) {
            tileK[idx] = key[kOffset + (n + local_id.y) * uniforms.K + w + local_id.x];
          }`}
      ${p?`if (n + local_id.y < present_sequence_length) {
        present_key[presentKeyOffset + (n + local_id.y) * uniforms.K + w + local_id.x] = tileK[idx];
      }`:""}
      }
      workgroupBarrier();

      for (var k: u32 = 0u; k < TILE_SIZE && w+k < uniforms.K; k++) {
          value += ${R}(tileQ[TILE_SIZE * local_id.y + k] * tileK[TILE_SIZE * local_id.x + k]);
      }

      workgroupBarrier();
    }

    if (global_id.y < uniforms.M && global_id.x < total_sequence_length) {
      let headOffset = workgroup_id.z * uniforms.M * uniforms.N;
      let outputIdx = headOffset + global_id.y * uniforms.N + global_id.x;
      var sum: f32 = ${(()=>{switch(w){case 1:return"value";case 2:return"value.x + value.y";case 4:return"value.x + value.y + value.z + value.w";default:throw new Error(`Unsupported components: ${w}`)}})()};
        output[outputIdx] = ${E.type.value} (sum * uniforms.alpha) + ${r?"attention_bias[outputIdx]":"0.0"};
    }
  }`};return{name:"AttentionProbs",shaderCache:{hint:`${w};${r!==void 0};${a!==void 0};${e}`,inputDependencies:x},getRunData:()=>({outputs:v,dispatchGroup:$,programUniforms:y}),getShaderSource:S}},Tn=(e,t,i,a,r,s,n=void 0,o=void 0)=>{let u=s+r.kvSequenceLength,l=r.nReps?r.nReps:1,d=r.vHiddenSize*l,p=e>1&&a,c=r.kvNumHeads?r.kvNumHeads:r.numHeads,h=p?[r.batchSize,c,u,r.headSize]:void 0,m=[r.batchSize,r.sequenceLength,d],_=12,w={x:Math.ceil(r.vHeadSize/_),y:Math.ceil(r.sequenceLength/_),z:r.batchSize*r.numHeads},g=[{type:12,data:r.sequenceLength},{type:12,data:u},{type:12,data:r.vHeadSize},{type:12,data:r.numHeads},{type:12,data:r.headSize},{type:12,data:d},{type:12,data:s},{type:12,data:r.kvSequenceLength},{type:12,data:l}],f=p&&a&&k.size(a.dims)>0,$=["type","type"];f&&$.push("type"),n&&$.push("type"),o&&$.push("type");let y=[{dims:m,dataType:t.dataType,gpuDataType:0}];p&&y.push({dims:h,dataType:t.dataType,gpuDataType:0});let b=x=>{let v=I("probs",t.dataType,t.dims),S=I("v",i.dataType,i.dims),T=[v,S];f&&T.push(I("past_value",a.dataType,a.dims));let O=n?I("seq_lens",n.dataType,n.dims):void 0;n&&T.push(O);let V=o?I("total_sequence_length_input",o.dataType,o.dims):void 0;o&&T.push(V);let P=[U("output",t.dataType,m)];p&&P.push(U("present_value",t.dataType,h));let L=[{name:"M",type:"u32"},{name:"K",type:"u32"},{name:"N",type:"u32"},{name:"num_heads",type:"u32"},{name:"head_size",type:"u32"},{name:"v_hidden_size",type:"u32"},{name:"past_sequence_length",type:"u32"},{name:"kv_sequence_length",type:"u32"},{name:"n_reps",type:"u32"}];return`
  const TILE_SIZE = ${_}u;
  var<workgroup> tileQ: array<${v.type.value}, ${_*_}>;
  var<workgroup> tileV: array<${v.type.value}, ${_*_}>;
  ${x.registerUniforms(L).declareVariables(...T,...P)}
  ${x.mainStart([_,_,1])}
   let headIdx = workgroup_id.z % uniforms.num_heads;
   let batchIdx = workgroup_id.z / uniforms.num_heads;
   let kvHeadIdx = ${l===1?"headIdx":"headIdx / uniforms.n_reps"};
   let kv_num_heads = ${l===1?"uniforms.num_heads":"uniforms.num_heads / uniforms.n_reps"};
   let m = global_id.y;
   let n = global_id.x;
   let sequence_length = uniforms.M;
   var total_sequence_length = uniforms.K;
   ${Qt(O,V,!0)}
   let offsetA = workgroup_id.z * uniforms.M * uniforms.K + m * uniforms.K;
   let absKvHeadIdx = batchIdx * kv_num_heads + kvHeadIdx; // kvHeadIdx is relative to the batch
   ${f&&p?"let pastValueOffset = absKvHeadIdx * uniforms.N * uniforms.past_sequence_length + n;":""};
   let vOffset = absKvHeadIdx * uniforms.N * uniforms.kv_sequence_length + n;
   ${p?"let presentValueOffset = absKvHeadIdx * uniforms.N * uniforms.K + n;":""}
   var value = ${v.type.storage}(0);
   for (var w: u32 = 0u; w < uniforms.K; w += TILE_SIZE) {
      if (m < uniforms.M && w + local_id.x < uniforms.K) {
        tileQ[TILE_SIZE * local_id.y + local_id.x] = probs[offsetA + w + local_id.x];
      }
      if (n < uniforms.N && w + local_id.y < uniforms.K) {
        var idx = TILE_SIZE * local_id.y + local_id.x;
        ${f&&p?`
        if (w + local_id.y < past_sequence_length) {
          tileV[idx] = past_value[pastValueOffset + (w + local_id.y) * uniforms.N];
        } else if (w + local_id.y - past_sequence_length < uniforms.kv_sequence_length) {
          tileV[idx] = v[vOffset + (w + local_id.y - past_sequence_length) * uniforms.N];
        }
      `:`
            if (w + local_id.y < uniforms.kv_sequence_length) {
              tileV[idx] = v[vOffset + (w + local_id.y) * uniforms.N];
            }`}
        ${p?`
            if (w + local_id.y < present_sequence_length) {
          present_value[presentValueOffset + (w + local_id.y) * uniforms.N] = tileV[idx];
        }`:""}
      }
     workgroupBarrier();
     for (var k: u32 = 0u; k < TILE_SIZE && w+k < total_sequence_length; k++) {
       value += tileQ[TILE_SIZE * local_id.y + k] * tileV[TILE_SIZE * k + local_id.x];
     }
     workgroupBarrier();
   }

   // we need to transpose output from BNSH_v to BSND_v
   if (m < uniforms.M && n < uniforms.N) {
     let outputIdx = batchIdx * uniforms.M * uniforms.v_hidden_size + m * uniforms.v_hidden_size
       + headIdx * uniforms.N + n;
     output[outputIdx] = value;
   }
  }`};return{name:"AttentionScore",shaderCache:{hint:`${a!==void 0};${e}`,inputDependencies:$},getRunData:()=>({outputs:y,dispatchGroup:w,programUniforms:g}),getShaderSource:b}},Lt=(e,t,i,a,r,s,n,o,u,l,d=void 0,p=void 0)=>{let c=Math.min(e.outputCount,1+(n?1:0)+(o?1:0)),h=c>1?l.pastSequenceLength:0,m=h+l.kvSequenceLength,_=u&&k.size(u.dims)>0?u:void 0,w=[t,i];c>1&&n&&k.size(n.dims)>0&&w.push(n),_&&w.push(_),d&&w.push(d),p&&w.push(p);let g=e.compute(In(c,t,i,n,_,l,h,d,p),{inputs:w,outputs:c>1?[-1,1]:[-1]})[0];e.compute(Sn(g,l.batchSize,l.numHeads,h,l.sequenceLength,m,d,p),{inputs:d&&p?[g,d,p]:[g],outputs:[]});let f=[g,a];c>1&&o&&k.size(o.dims)>0&&f.push(o),d&&f.push(d),p&&f.push(p),e.compute(Tn(c,g,a,o,l,h,d,p),{inputs:f,outputs:c>1?[0,2]:[0]})},zn=(e,t)=>{let i=[t.batchSize,t.numHeads,t.sequenceLength,t.headSize],a=t.sequenceLength,r=t.inputHiddenSize,s=t.headSize,n=12,o={x:Math.ceil(t.headSize/n),y:Math.ceil(t.sequenceLength/n),z:t.batchSize*t.numHeads},u=[e.inputs[0],e.inputs[1],e.inputs[2]],l=[{type:12,data:a},{type:12,data:r},{type:12,data:s},{type:12,data:t.numHeads},{type:12,data:t.headSize},{type:12,data:t.hiddenSize},{type:12,data:t.hiddenSize+t.hiddenSize+t.vHiddenSize}],d=p=>{let c=U("output_q",u[0].dataType,i),h=U("output_k",u[0].dataType,i),m=U("output_v",u[0].dataType,i),_=I("input",u[0].dataType,u[0].dims),w=I("weight",u[1].dataType,u[1].dims),g=I("bias",u[2].dataType,u[2].dims),f=_.type.storage,$=[{name:"M",type:"u32"},{name:"K",type:"u32"},{name:"N",type:"u32"},{name:"num_heads",type:"u32"},{name:"head_size",type:"u32"},{name:"hidden_size",type:"u32"},{name:"ldb",type:"u32"}];return`
  const TILE_SIZE = ${n}u;
  var<workgroup> tileInput: array<${f}, ${n*n}>;
  var<workgroup> tileWeightQ: array<${f}, ${n*n}>;
  var<workgroup> tileWeightK: array<${f}, ${n*n}>;
  var<workgroup> tileWeightV: array<${f}, ${n*n}>;
  ${p.registerUniforms($).declareVariables(_,w,g,c,h,m)}
  ${p.mainStart([n,n,1])}
    let batchIndex = workgroup_id.z / uniforms.num_heads;
    let headNumber = workgroup_id.z % uniforms.num_heads;
    let m = global_id.y;
    let n = global_id.x;

    let inputOffset = batchIndex * (uniforms.M * uniforms.K) + m * uniforms.K;
    let biasOffsetQ = headNumber * uniforms.head_size;
    let biasOffsetK = uniforms.hidden_size + biasOffsetQ;
    let biasOffsetV = uniforms.hidden_size + biasOffsetK;

    var valueQ = ${f}(0);
    var valueK = ${f}(0);
    var valueV = ${f}(0);
    for (var w: u32 = 0u; w < uniforms.K; w += TILE_SIZE) {
      if (m < uniforms.M && w + local_id.x < uniforms.K) {
        tileInput[TILE_SIZE * local_id.y + local_id.x] = input[inputOffset + w + local_id.x];
      }
      if (n < uniforms.N && w + local_id.y < uniforms.K) {
        let offset = n + (w + local_id.y) * uniforms.ldb;
        tileWeightQ[TILE_SIZE * local_id.y + local_id.x] = weight[biasOffsetQ + offset];
        tileWeightK[TILE_SIZE * local_id.y + local_id.x] = weight[biasOffsetK + offset];
        tileWeightV[TILE_SIZE * local_id.y + local_id.x] = weight[biasOffsetV + offset];
      }
      workgroupBarrier();
      for (var k: u32 = 0u; k<TILE_SIZE && w+k < uniforms.K; k++) {
        let inputTileOffset = TILE_SIZE * local_id.y + k;
        let weightTileOffset = TILE_SIZE * k + local_id.x;
        valueQ += tileInput[inputTileOffset] * tileWeightQ[weightTileOffset];
        valueK += tileInput[inputTileOffset] * tileWeightK[weightTileOffset];
        valueV += tileInput[inputTileOffset] * tileWeightV[weightTileOffset];
      }

      workgroupBarrier();
    }

    let headOffset = (m * uniforms.N + n) % uniforms.head_size;
    valueQ += bias[headOffset + biasOffsetQ];
    valueK += bias[headOffset + biasOffsetK];
    valueV += bias[headOffset + biasOffsetV];

    let offset = workgroup_id.z * uniforms.M * uniforms.N;
    if (m < uniforms.M && n < uniforms.N) {
      let outputIdx = offset + m * uniforms.N + n;
      output_q[outputIdx] = valueQ;
      output_k[outputIdx] = valueK;
      output_v[outputIdx] = valueV;
    }
  }`};return e.compute({name:"AttentionPrepare",shaderCache:{inputDependencies:["type","type","type"]},getRunData:()=>({outputs:[{dims:i,dataType:e.inputs[0].dataType,gpuDataType:0},{dims:i,dataType:e.inputs[0].dataType,gpuDataType:0},{dims:i,dataType:e.inputs[0].dataType,gpuDataType:0}],dispatchGroup:o,programUniforms:l}),getShaderSource:d},{inputs:u,outputs:[-1,-1,-1]})},wl=(e,t)=>{let i=kn(e.inputs,t),[a,r,s]=zn(e,i);return Lt(e,a,r,s,e.inputs[4],void 0,void 0,void 0,e.inputs[5],i)}}),En,Cn,An,$l,Yc=C(()=>{we(),W(),G(),ae(),F(),En=(e,t)=>{if(!e||e.length!==5)throw new Error("BatchNormalization requires 5 inputs");let i=(a,r,s)=>{let n=r.length;if(n!==a.length)throw new Error(`${s}: num dimensions != ${n}`);r.forEach((o,u)=>{if(o!==a[u])throw new Error(`${s}: dim[${u}] do not match`)})};if(e[0].dims.length>1){let a=t.format==="NHWC"?t.spatial?e[0].dims.slice(-1):e[0].dims.slice(-1).concat(e[0].dims.slice(1,e[0].dims.length-1)):e[0].dims.slice(1,t.spatial?2:void 0);i(e[1].dims,a,"Invalid input scale"),i(e[2].dims,a,"Invalid input B"),i(e[3].dims,a,"Invalid input mean"),i(e[4].dims,a,"Invalid input var")}else i(e[1].dims,[1],"Invalid input scale"),i(e[2].dims,[1],"Invalid input B"),i(e[3].dims,[1],"Invalid input mean"),i(e[4].dims,[1],"Invalid input var")},Cn=(e,t)=>{let{epsilon:i,spatial:a,format:r}=t,s=e[0].dims,n=a?ie(s[s.length-1]):1,o=r==="NHWC"&&s.length>1?n:1,u=k.size(s)/n,l=a,d=l?s.length:s,p=I("x",e[0].dataType,e[0].dims,n),c=I("scale",e[1].dataType,e[1].dims,o),h=I("bias",e[2].dataType,e[2].dims,o),m=I("inputMean",e[3].dataType,e[3].dims,o),_=I("inputVar",e[4].dataType,e[4].dims,o),w=U("y",e[0].dataType,d,n),g=()=>{let $="";if(a)$=`let cOffset = ${s.length===1?"0u":r==="NHWC"?`outputIndices[${s.length-1}] / ${n}`:"outputIndices[1]"};`;else if(r==="NCHW")$=`
            ${w.indicesSet("outputIndices","0","0")}
            let cOffset = ${w.indicesToOffset("outputIndices")};`;else{$=`var cIndices = ${c.type.indices}(0);
                       cIndices[0] = outputIndices[${s.length-1}];`;for(let y=1;y<c.rank;y++)$+=`cIndices[${y}] = outputIndices[${y}];`;$+=`let cOffset = ${c.indicesToOffset("cIndices")};`}return $},f=$=>`
  const epsilon = ${i};
  ${$.registerUniform("outputSize","u32").declareVariables(p,c,h,m,_,w)}
  ${$.mainStart()}
  ${$.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
    var outputIndices = ${w.offsetToIndices(`global_idx * ${n}`)};
    ${g()}
    let scale = ${c.getByOffset("cOffset")};
    let bias = ${h.getByOffset("cOffset")};
    let inputMean = ${m.getByOffset("cOffset")};
    let inputVar = ${_.getByOffset("cOffset")};
    let x = ${p.getByOffset("global_idx")};
    let value = (x - inputMean) * inverseSqrt(inputVar + epsilon) * scale + bias;
    ${w.setByOffset("global_idx","value")}
  }`;return{name:"BatchNormalization",shaderCache:{hint:`${t.epsilon}_${t.format}_${a}_${n}`,inputDependencies:l?["rank","type","type","type","type"]:void 0},getShaderSource:f,getRunData:()=>({outputs:[{dims:e[0].dims,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(u/64)},programUniforms:l?[{type:12,data:u},...q(s)]:[{type:12,data:u}]})}},An=e=>X(e),$l=(e,t)=>{let{inputs:i,outputCount:a}=e,r=An({...t,outputCount:a});if(ee.webgpu.validateInputContent&&En(i,r),t.trainingMode)throw new Error("BatchNormalization trainingMode is not supported yet.");e.compute(Cn(i,r))}}),On,Bn,bl,Jc=C(()=>{G(),F(),On=e=>{if(e[0].dims.length!==3)throw new Error("input should have 3 dimensions");if(![320,640,1280].includes(e[0].dims[2]))throw new Error("number of channels should be 320, 640 or 1280");if(e[1].dims.length!==1)throw new Error("bias is expected to have 1 dimensions");if(e[0].dims[2]!==e[1].dims[0])throw new Error("last dimension of input and bias are not the same")},Bn=e=>{let t=e[0].dims,i=e[0].dims[2],a=k.size(t)/4,r=e[0].dataType,s=I("input",r,t,4),n=I("bias",r,[i],4),o=I("residual",r,t,4),u=U("output",r,t,4);return{name:"BiasAdd",getRunData:()=>({outputs:[{dims:t,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(a/64)}}),getShaderSource:l=>`
  const channels = ${i}u / 4;
  ${l.declareVariables(s,n,o,u)}

  ${l.mainStart()}
    ${l.guardAgainstOutOfBoundsWorkgroupSizes(a)}
    let value = ${s.getByOffset("global_idx")}
      + ${n.getByOffset("global_idx % channels")} + ${o.getByOffset("global_idx")};
    ${u.setByOffset("global_idx","value")}
  }`}},bl=e=>{On(e.inputs),e.compute(Bn(e.inputs))}}),Rn,Q,vl,xl,kl,Sl,Il,Tl,zl,El,Cl,Mn,Al,Ol,Bl,Rl,Ut,Ml,si,Dl,Ul,Pl,Nl,ql,Vl,Ll,Wl,Gl,Hl,Fl,Kl,jl,Zl,Ql,Xl,Wi,Yl,Oa,Ba,Jl,ed,td,Dn,Un,id,sr=C(()=>{W(),G(),ae(),F(),Rn=(e,t,i,a,r,s,n)=>{let o=Math.ceil(t/4),u="";typeof r=="string"?u=`${r}(a)`:u=r("a");let l=I("inputData",i,[o],4),d=U("outputData",a,[o],4),p=[{name:"vec_size",type:"u32"}];return n&&p.push(...n),`
      ${e.registerUniforms(p).declareVariables(l,d)}

  ${s??""}

  ${e.mainStart()}
    ${e.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.vec_size")}

    let a = ${l.getByOffset("global_idx")};
    ${d.setByOffset("global_idx",u)}
  }`},Q=(e,t,i,a,r,s=e.dataType,n,o)=>{let u=[{type:12,data:Math.ceil(k.size(e.dims)/4)}];return n&&u.push(...n),{name:t,shaderCache:{hint:r,inputDependencies:["type"]},getShaderSource:l=>Rn(l,k.size(e.dims),e.dataType,s,i,a,o),getRunData:l=>({outputs:[{dims:e.dims,dataType:s}],dispatchGroup:{x:Math.ceil(k.size(l[0].dims)/64/4)},programUniforms:u})}},vl=e=>{e.compute(Q(e.inputs[0],"Abs","abs"))},xl=e=>{e.compute(Q(e.inputs[0],"Acos","acos"))},kl=e=>{e.compute(Q(e.inputs[0],"Acosh","acosh"))},Sl=e=>{e.compute(Q(e.inputs[0],"Asin","asin"))},Il=e=>{e.compute(Q(e.inputs[0],"Asinh","asinh"))},Tl=e=>{e.compute(Q(e.inputs[0],"Atan","atan"))},zl=e=>{e.compute(Q(e.inputs[0],"Atanh","atanh"))},El=e=>X(e),Cl=(e,t)=>{let i;switch(t.to){case 10:i="vec4<f16>";break;case 1:i="vec4<f32>";break;case 12:i="vec4<u32>";break;case 6:i="vec4<i32>";break;case 9:i="vec4<bool>";break;default:throw new RangeError(`not supported type (specified in attribute 'to' from 'Cast' operator): ${t.to}`)}e.compute(Q(e.inputs[0],"Cast",i,void 0,t.cacheKey,t.to))},Mn=e=>{let t,i,a=e.length>=2&&e[1].data!==0,r=e.length>=3&&e[2].data!==0;switch(e[0].dataType){case 1:t=a?e[1].getFloat32Array()[0]:-34028234663852886e22,i=r?e[2].getFloat32Array()[0]:34028234663852886e22;break;case 10:t=a?e[1].getUint16Array()[0]:64511,i=r?e[2].getUint16Array()[0]:31743;break;default:throw new Error("Unsupport data type")}return X({min:t,max:i})},Al=(e,t)=>{let i=t||Mn(e.inputs),a=pe(e.inputs[0].dataType);e.compute(Q(e.inputs[0],"Clip",r=>`clamp(${r}, vec4<${a}>(uniforms.min), vec4<${a}>(uniforms.max))`,void 0,i.cacheKey,void 0,[{type:e.inputs[0].dataType,data:i.min},{type:e.inputs[0].dataType,data:i.max}],[{name:"min",type:a},{name:"max",type:a}]),{inputs:[0]})},Ol=e=>{e.compute(Q(e.inputs[0],"Ceil","ceil"))},Bl=e=>{e.compute(Q(e.inputs[0],"Cos","cos"))},Rl=e=>{e.compute(Q(e.inputs[0],"Cosh","cosh"))},Ut=e=>X(e),Ml=(e,t)=>{let i=pe(e.inputs[0].dataType);e.compute(Q(e.inputs[0],"Elu",a=>`elu_vf32(${a})`,`
  const elu_alpha_ = ${i}(${t.alpha});

  fn elu_f32(a: ${i}) -> ${i} {
  return select((exp(a) - 1.0) * elu_alpha_, a, a >= 0.0);
  }

  fn elu_vf32(v: vec4<${i}>) -> vec4<${i}> {
  return vec4(elu_f32(v.x), elu_f32(v.y), elu_f32(v.z), elu_f32(v.w));
  }`,t.cacheKey))},si=(e="f32")=>`
const r0: ${e} = 0.3275911;
const r1: ${e} = 0.254829592;
const r2: ${e} = -0.284496736;
const r3: ${e} = 1.421413741;
const r4: ${e} = -1.453152027;
const r5: ${e} = 1.061405429;

fn erf_vf32(v: vec4<${e}>) -> vec4<${e}> {
  let absv = abs(v);
  let x = 1.0 / (1.0 + r0 * absv);
  return sign(v) * (1.0 - ((((r5 * x + r4) * x + r3) * x + r2) * x + r1) * x * exp(-absv * absv));
}`,Dl=e=>{let t=pe(e.inputs[0].dataType);e.compute(Q(e.inputs[0],"Erf",i=>`erf_vf32(${i})`,si(t)))},Ul=e=>{e.compute(Q(e.inputs[0],"Exp","exp"))},Pl=e=>{e.compute(Q(e.inputs[0],"Floor","floor"))},Nl=e=>{let t=pe(e.inputs[0].dataType);e.compute(Q(e.inputs[0],"Gelu",i=>`0.5 * ${i} * (1.0 + erf_vf32(${i} * 0.7071067811865475))`,si(t)))},ql=(e,t)=>{let i=pe(e.inputs[0].dataType);e.compute(Q(e.inputs[0],"LeakyRelu",a=>`select(leaky_relu_alpha_ * ${a}, ${a}, ${a} >= vec4<${i}>(0.0))`,`const leaky_relu_alpha_ = ${i}(${t.alpha});`,t.cacheKey))},Vl=e=>{e.compute(Q(e.inputs[0],"Not",t=>`!${t}`))},Ll=e=>{e.compute(Q(e.inputs[0],"Neg",t=>`-${t}`))},Wl=e=>{e.compute(Q(e.inputs[0],"Reciprocal",t=>`1.0/${t}`))},Gl=e=>{let t=pe(e.inputs[0].dataType);e.compute(Q(e.inputs[0],"Relu",i=>`select(vec4<${t}>(0.0), ${i}, ${i} > vec4<${t}>(0.0))`))},Hl=e=>{e.compute(Q(e.inputs[0],"Sigmoid",t=>`(1.0 / (1.0 + exp(-${t})))`))},Fl=e=>X(e),Kl=(e,t)=>{let i=pe(e.inputs[0].dataType);e.compute(Q(e.inputs[0],"HardSigmoid",a=>`max(vec4<${i}>(0.0), min(vec4<${i}>(1.0), ${t.alpha} * ${a} + vec4<${i}>(${t.beta})))`,void 0,t.cacheKey))},jl=e=>{e.compute(Q(e.inputs[0],"Sin","sin"))},Zl=e=>{e.compute(Q(e.inputs[0],"Sinh","sinh"))},Ql=e=>{e.compute(Q(e.inputs[0],"Sqrt","sqrt"))},Xl=e=>{e.compute(Q(e.inputs[0],"Tan","tan"))},Wi=e=>`sign(${e}) * (1 - exp(-2 * abs(${e}))) / (1 + exp(-2 * abs(${e})))`,Yl=e=>{e.compute(Q(e.inputs[0],"Tanh",Wi))},Oa=(e="f32")=>`
const fast_gelu_a: ${e} = 0.5;
const fast_gelu_b: ${e} = 0.7978845608028654;
const fast_gelu_c: ${e} = 0.035677408136300125;

fn tanh_v(v: vec4<${e}>) -> vec4<${e}> {
  return ${Wi("v")};
}
`,Ba=e=>`(fast_gelu_a + fast_gelu_a * tanh_v(${e} * (fast_gelu_c * ${e} * ${e} + fast_gelu_b))) * ${e}`,Jl=e=>{let t=pe(e.inputs[0].dataType);e.compute(Q(e.inputs[0],"FastGelu",Ba,Oa(t),void 0,e.inputs[0].dataType))},ed=(e,t)=>{let i=pe(e.inputs[0].dataType);return e.compute(Q(e.inputs[0],"ThresholdedRelu",a=>`select(vec4<${i}>(0.0), ${a}, ${a} > thresholded_relu_alpha_)`,`const thresholded_relu_alpha_ = vec4<${i}>(${t.alpha});`,t.cacheKey)),0},td=e=>{e.compute(Q(e.inputs[0],"Log","log"))},Dn=(e,t)=>`
const alpha = vec4<${e}>(${t});
const one = ${e}(1.0);
const zero = ${e}(0.0);

fn quick_gelu_impl(x: vec4<${e}>) -> vec4<${e}> {
  let v = x *alpha;
  var x1 : vec4<${e}>;
  for (var i = 0; i < 4; i = i + 1) {
    if (v[i] >= zero) {
      x1[i] = one / (one + exp(-v[i]));
    } else {
      x1[i] = one - one / (one + exp(v[i]));
    }
  }
  return x * x1;
}
`,Un=e=>`quick_gelu_impl(${e})`,id=(e,t)=>{let i=pe(e.inputs[0].dataType);e.compute(Q(e.inputs[0],"QuickGelu",Un,Dn(i,t.alpha),t.cacheKey,e.inputs[0].dataType))}}),Pn,Nn,ad,eh=C(()=>{G(),F(),sr(),Pn=e=>{if(e[0].dims.length!==3)throw new Error("input should have 3 dimensions");if(![2560,5120,10240].includes(e[0].dims[2]))throw new Error("hidden state should be 2560, 5120 or 10240");if(e[1].dims.length!==1)throw new Error("bias is expected to have 1 dimensions");if(e[0].dims[2]!==e[1].dims[0])throw new Error("last dimension of input and bias are not the same")},Nn=e=>{let t=e[0].dims.slice();t[2]=t[2]/2;let i=I("input",e[0].dataType,e[0].dims,4),a=I("bias",e[0].dataType,[e[0].dims[2]],4),r=U("output",e[0].dataType,t,4),s=k.size(t)/4,n=se(e[0].dataType);return{name:"BiasSplitGelu",getRunData:()=>({outputs:[{dims:t,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(s/64)}}),getShaderSource:o=>`
  const M_SQRT2 = sqrt(2.0);
  const halfChannels = ${e[0].dims[2]/4/2}u;

  ${o.declareVariables(i,a,r)}

  ${si(n)}

  ${o.mainStart()}
    ${o.guardAgainstOutOfBoundsWorkgroupSizes(s)}
    let biasIdx = global_idx % halfChannels;
    let batchIndex = global_idx / halfChannels;
    let inputOffset = biasIdx + batchIndex * halfChannels * 2;
    let valueLeft = input[inputOffset] + bias[biasIdx];
    let valueRight = input[inputOffset + halfChannels] + bias[biasIdx + halfChannels];
    let geluRight = valueRight * 0.5 * (erf_vf32(valueRight / M_SQRT2) + 1);

    ${r.setByOffset("global_idx","valueLeft * geluRight")}
  }`}},ad=e=>{Pn(e.inputs),e.compute(Nn(e.inputs))}}),qn,Vn,ke,rd,nd,sd,od,ud,ld,dd,pd,cd,hd,th=C(()=>{W(),G(),F(),qn=(e,t,i,a,r,s,n,o,u,l,d,p)=>{let c,h;typeof o=="string"?c=h=(f,$)=>`${o}((${f}),(${$}))`:typeof o=="function"?c=h=o:(c=o.scalar,h=o.vector);let m=U("outputData",d,a.length,4),_=I("aData",u,t.length,4),w=I("bData",l,i.length,4),g;if(r)if(s){let f=k.size(t)===1,$=k.size(i)===1,y=t.length>0&&t[t.length-1]%4===0,b=i.length>0&&i[i.length-1]%4===0;f||$?g=m.setByOffset("global_idx",h(f?`${_.type.value}(${_.getByOffset("0")}.x)`:_.getByOffset("global_idx"),$?`${w.type.value}(${w.getByOffset("0")}.x)`:w.getByOffset("global_idx"))):g=`
            let outputIndices = ${m.offsetToIndices("global_idx * 4u")};
            let offsetA = ${_.broadcastedIndicesToOffset("outputIndices",m)};
            let offsetB = ${w.broadcastedIndicesToOffset("outputIndices",m)};
            ${m.setByOffset("global_idx",h(n||y?_.getByOffset("offsetA / 4u"):`${_.type.value}(${_.getByOffset("offsetA / 4u")}[offsetA % 4u])`,n||b?w.getByOffset("offsetB / 4u"):`${w.type.value}(${w.getByOffset("offsetB / 4u")}[offsetB % 4u])`))}
          `}else g=m.setByOffset("global_idx",h(_.getByOffset("global_idx"),w.getByOffset("global_idx")));else{if(!s)throw new Error("no necessary to use scalar implementation for element-wise binary op implementation.");let f=($,y,b="")=>{let x=`aData[indexA${y}][componentA${y}]`,v=`bData[indexB${y}][componentB${y}]`;return`
            let outputIndices${y} = ${m.offsetToIndices(`global_idx * 4u + ${y}u`)};
            let offsetA${y} = ${_.broadcastedIndicesToOffset(`outputIndices${y}`,m)};
            let offsetB${y} = ${w.broadcastedIndicesToOffset(`outputIndices${y}`,m)};
            let indexA${y} = offsetA${y} / 4u;
            let indexB${y} = offsetB${y} / 4u;
            let componentA${y} = offsetA${y} % 4u;
            let componentB${y} = offsetB${y} % 4u;
            ${$}[${y}] = ${b}(${c(x,v)});
          `};d===9?g=`
            var data = vec4<u32>(0);
            ${f("data",0,"u32")}
            ${f("data",1,"u32")}
            ${f("data",2,"u32")}
            ${f("data",3,"u32")}
            outputData[global_idx] = dot(vec4<u32>(0x1, 0x100, 0x10000, 0x1000000), vec4<u32>(data));`:g=`
            ${f("outputData[global_idx]",0)}
            ${f("outputData[global_idx]",1)}
            ${f("outputData[global_idx]",2)}
            ${f("outputData[global_idx]",3)}
          `}return`
        ${e.registerUniform("vec_size","u32").declareVariables(_,w,m)}

        ${p??""}

        ${e.mainStart()}
        ${e.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.vec_size")}
        ${g}
      }`},Vn=(e,t,i,a,r,s,n=i.dataType)=>{let o=i.dims.map(_=>Number(_)??1),u=a.dims.map(_=>Number(_)??1),l=!k.areEqual(o,u),d=o,p=k.size(o),c=!1,h=!1,m=[l];if(l){let _=$t.calcShape(o,u,!1);if(!_)throw new Error("Can't perform binary op on the given tensors");d=_.slice(),p=k.size(d);let w=k.size(o)===1,g=k.size(u)===1,f=o.length>0&&o[o.length-1]%4===0,$=u.length>0&&u[u.length-1]%4===0;m.push(w),m.push(g),m.push(f),m.push($);let y=1;for(let b=1;b<d.length;b++){let x=o[o.length-b],v=u[u.length-b];if(x===v)y*=x;else break}y%4===0?(h=!0,c=!0):(w||g||f||$)&&(c=!0)}else c=!0;return m.push(c),{name:e,shaderCache:{hint:t+m.map(_=>_.toString()).join("_"),inputDependencies:["rank","rank"]},getShaderSource:_=>qn(_,o,u,d,c,l,h,r,i.dataType,a.dataType,n,s),getRunData:()=>({outputs:[{dims:d,dataType:n}],dispatchGroup:{x:Math.ceil(p/64/4)},programUniforms:[{type:12,data:Math.ceil(k.size(d)/4)},...q(o,u,d)]})}},ke=(e,t,i,a,r,s)=>{e.compute(Vn(t,r??"",e.inputs[0],e.inputs[1],i,a,s))},rd=e=>{ke(e,"Add",(t,i)=>`${t}+${i}`)},nd=e=>{ke(e,"Div",(t,i)=>`${t}/${i}`)},sd=e=>{ke(e,"Equal",{scalar:(t,i)=>`u32(${t}==${i})`,vector:(t,i)=>`vec4<u32>(${t}==${i})`},void 0,void 0,9)},od=e=>{ke(e,"Mul",(t,i)=>`${t}*${i}`)},ud=e=>{let t=I("input",e.inputs[0].dataType,e.inputs[0].dims).type.value;ke(e,"Pow",{scalar:(i,a)=>`pow_custom(${i},${a})`,vector:(i,a)=>`pow_vector_custom(${i},${a})`},`
    fn pow_custom(a : ${t}, b : ${t}) -> ${t} {
      if (b == ${t}(0.0)) {
        return ${t}(1.0);
      } else if (a < ${t}(0.0) && f32(b) != floor(f32(b))) {
        return ${t}(pow(f32(a), f32(b))); // NaN
      }
      return select(sign(a), ${t}(1.0), round(f32(abs(b) % ${t}(2.0))) != 1.0) * ${t}(${t==="i32"?"round":""}(pow(f32(abs(a)), f32(b))));
    }
    fn pow_vector_custom(a : vec4<${t}>, b : vec4<${t}>) -> vec4<${t}> {
      // TODO: implement vectorized pow
      return vec4<${t}>(pow_custom(a.x, b.x), pow_custom(a.y, b.y), pow_custom(a.z, b.z), pow_custom(a.w, b.w));
    }
      `)},ld=e=>{ke(e,"Sub",(t,i)=>`${t}-${i}`)},dd=e=>{ke(e,"Greater",{scalar:(t,i)=>`u32(${t}>${i})`,vector:(t,i)=>`vec4<u32>(${t}>${i})`},void 0,void 0,9)},pd=e=>{ke(e,"Less",{scalar:(t,i)=>`u32(${t}<${i})`,vector:(t,i)=>`vec4<u32>(${t}<${i})`},void 0,void 0,9)},cd=e=>{ke(e,"GreaterOrEqual",{scalar:(t,i)=>`u32(${t}>=${i})`,vector:(t,i)=>`vec4<u32>(${t}>=${i})`},void 0,void 0,9)},hd=e=>{ke(e,"LessOrEqual",{scalar:(t,i)=>`u32(${t}<=${i})`,vector:(t,i)=>`vec4<u32>(${t}<=${i})`},void 0,void 0,9)}}),Ln,Wn,Gn,Hn,fd,md,ih=C(()=>{W(),G(),ae(),F(),Ln=(e,t)=>{if(!e||e.length<1)throw new Error("too few inputs");let i=0,a=e[i],r=a.dataType,s=a.dims.length;e.forEach((n,o)=>{if(o!==i){if(n.dataType!==r)throw new Error("input tensors should be one type");if(n.dims.length!==s)throw new Error("input tensors should have the same shape");n.dims.forEach((u,l)=>{if(l!==t&&u!==a.dims[l])throw new Error("non concat dimensions must match")})}})},Wn=(e,t)=>`
  fn calculateInputIndex(index: u32) -> u32 {
    let sizeInConcatAxis = array<u32, ${e}u>(${t});
    for (var i: u32 = 0u; i < ${e}; i += 1u ) {
      if (index < sizeInConcatAxis[i]) {
        return i;
      }
    }
    return ${e}u;
  }`,Gn=(e,t)=>{let i=e.length,a=[];for(let r=0;r<i;++r){let s=t.setByOffset("global_idx",e[r].getByIndices("indices"));i===1?a.push(s):r===0?a.push(`if (inputIndex == ${r}u) { ${s} }`):r===i-1?a.push(`else { ${s} }`):a.push(`else if (inputIndex == ${r}) { ${s} }`)}return a.join(`
`)},Hn=(e,t,i,a)=>{let r=k.size(i),s=new Array(e.length),n=new Array(e.length),o=0,u=[],l=[],d=[{type:12,data:r}];for(let _=0;_<e.length;++_)o+=e[_].dims[t],s[_]=o,l.push(e[_].dims.length),n[_]=I(`input${_}`,a,l[_]),u.push("rank"),d.push({type:12,data:s[_]});for(let _=0;_<e.length;++_)d.push(...q(e[_].dims));d.push(...q(i));let p=U("output",a,i.length),c=p.indicesGet("indices",t),h=Array.from(Array(s.length).keys()).map(_=>`uniforms.sizeInConcatAxis${_}`).join(","),m=_=>`

  ${(()=>{_.registerUniform("outputSize","u32");for(let w=0;w<e.length;w++)_.registerUniform(`sizeInConcatAxis${w}`,"u32");return _.declareVariables(...n,p)})()}

  ${Wn(s.length,h)}

  ${_.mainStart()}
    ${_.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}

    var indices = ${p.offsetToIndices("global_idx")};

    let inputIndex = calculateInputIndex(${c});
    if (inputIndex != 0u) {
      let sizeInConcatAxis = array<u32, ${s.length}u>(${h});
      ${c} -= sizeInConcatAxis[inputIndex - 1u];
    }

    ${Gn(n,p)}
  }`;return{name:"Concat",shaderCache:{hint:`${t}`,inputDependencies:u},getRunData:()=>({outputs:[{dims:i,dataType:a}],dispatchGroup:{x:Math.ceil(r/64)},programUniforms:d}),getShaderSource:m}},fd=(e,t)=>{let i=e.inputs,a=i[0].dims,r=k.normalizeAxis(t.axis,a.length);Ln(i,r);let s=a.slice();s[r]=i.reduce((o,u)=>o+(u.dims.length>r?u.dims[r]:0),0);let n=i.filter(o=>k.size(o.dims)>0);e.compute(Hn(n,r,s,i[0].dataType),{inputs:n})},md=e=>X({axis:e.axis})}),rt,nt,st,or,ut=C(()=>{W(),G(),rt=(e,t,i="f32")=>{switch(e.activation){case"Relu":return`value = max(value, ${t}(0.0));`;case"Sigmoid":return`value = (${t}(1.0) / (${t}(1.0) + exp(-value)));`;case"Clip":return`value = clamp(value, ${t}(${i}(uniforms.clip_min)), ${t}(${i}(uniforms.clip_max)));`;case"HardSigmoid":return`value = max(${t}(0.0), min(${t}(1.0), ${i}(uniforms.alpha) * value + ${i}(uniforms.beta)));`;case"LeakyRelu":return`value = select(${i}(uniforms.alpha) * value, value, value >= ${t}(0.0));`;case"Tanh":return`let e2x = exp(-2.0 * abs(value));
              value = sign(value) * (1.0 - e2x) / (1.0 + e2x);
        `;case"":return"";default:throw new Error(`Unsupported activation ${e.activation}`)}},nt=(e,t)=>{e.activation==="Clip"?t.push({type:1,data:e.clipMax},{type:1,data:e.clipMin}):e.activation==="HardSigmoid"?t.push({type:1,data:e.alpha},{type:1,data:e.beta}):e.activation==="LeakyRelu"&&t.push({type:1,data:e.alpha})},st=(e,t)=>{e.activation==="Clip"?t.push({name:"clip_max",type:"f32"},{name:"clip_min",type:"f32"}):e.activation==="HardSigmoid"?t.push({name:"alpha",type:"f32"},{name:"beta",type:"f32"}):e.activation==="LeakyRelu"&&t.push({name:"alpha",type:"f32"})},or=e=>{let t=e?.activation||"";if(t==="HardSigmoid"){let[i,a]=e?.activation_params||[.2,.5];return{activation:t,alpha:i,beta:a}}else if(t==="Clip"){let[i,a]=e?.activation_params||[Vu,Lu];return{activation:t,clipMax:a,clipMin:i}}else if(t==="LeakyRelu"){let[i]=e?.activation_params||[.01];return{activation:t,alpha:i}}return{activation:t}}}),de,gd,ur=C(()=>{de=(e,t)=>{switch(e){case 1:return t;case 2:return`vec2<${t}>`;case 3:return`vec3<${t}>`;case 4:return`vec4<${t}>`;default:throw new Error(`${e}-component is not supported.`)}},gd=e=>`
      ${e?"value = value + getBiasByOutputCoords(coords);":""}
      `}),_d,ah=C(()=>{_d=e=>`
fn getIndexFromCoords4D(coords : vec4<i32>, shape : vec4<i32>) -> i32 {
  return dot(coords, vec4<i32>(
      shape.y * shape.z * shape.w, shape.z * shape.w, shape.w, 1));
}
fn getOutputIndexFromCoords(coords : vec4<i32>) -> i32 {
  return dot(coords, vec4<i32>(
    i32(${e}.x), i32(${e}.y), i32(${e}.z), 1));
}
`}),qt,lr,dr=C(()=>{W(),G(),F(),ut(),qt=(e,t,i,a,r)=>{let s=a-i;return`
      ${Array.from({length:i}).map((n,o)=>`
      if (${N(t.shape,o,t.rank)} != 1) {
        ${t.indicesSet(e,o,N(r,o+s,a))}
      } else {
        ${t.indicesSet(e,o,0)}
      }`).join("")}
`},lr=(e,t,i,a,r=!1,s)=>{let n=e[0].dims,o=e[1].dims,u=n[n.length-2],l=o[o.length-1],d=n[n.length-1],p=ie(l),c=ie(d),h=ie(u),m=k.size(i)/p/h,_=e.length>2,w=a?a.slice(0,-2):i.slice(0,-2),g=[k.size(w),u,l],f=[{type:12,data:m},{type:12,data:u},{type:12,data:l},{type:12,data:d}];nt(t,f),f.push(...q(w,n,o)),_&&f.push(...q(e[2].dims)),f.push(...q(g));let $=y=>{let b=ar("batch_dims",e[0].dataType,w.length),x=I("a",e[0].dataType,n.length,c),v=I("b",e[1].dataType,o.length,p),S=U("output",e[0].dataType,g.length,p),T=se(S.type.tensor),O=rt(t,S.type.value,T),V=[x,v],P="";if(_){let E=r?p:1;V.push(I("bias",e[2].dataType,e[2].dims.length,E)),P=`${r?`value += bias[col / ${E}];`:`value += ${S.type.value}(bias[row + i]);`}`}let L=[{name:"output_size",type:"u32"},{name:"M",type:"u32"},{name:"N",type:"u32"},{name:"K",type:"u32"}];st(t,L);let M=()=>{let E=`var a_data: ${x.type.value};`;for(let B=0;B<c;B++)E+=`
              let b_data${B} = b[(b_offset + (k + ${B}) * uniforms.N + col) / ${p}];`;for(let B=0;B<h;B++){E+=`a_data = a[(a_offset + (row + ${B}) * uniforms.K + k) / ${c}];`;for(let R=0;R<c;R++)E+=`
            values[${B}] = fma(${v.type.value}(a_data${c===1?"":`[${R}]`}), b_data${R}, values[${B}]);
`}return E};return`
  ${y.registerUniforms(L).registerInternalVariables(b).declareVariables(...V,S)}
  ${y.mainStart()}
    ${y.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
    let col = (global_idx % (uniforms.N / ${p})) * ${p};
    var index1 = global_idx / (uniforms.N / ${p});
    let stride1 = uniforms.M / ${h};
    let row = (index1 % stride1) * ${h};
    let batch = index1 / stride1;

    ${i.length===2?"":`let batch_indices = ${b.offsetToIndices("batch")};`}

    var a_indices: ${x.type.indices};
    ${qt("a_indices",x,x.rank-2,b.rank,"batch_indices")}
    ${x.indicesSet("a_indices",x.rank-2,0)}
    ${x.indicesSet("a_indices",x.rank-1,0)}
    let a_offset = ${x.indicesToOffset("a_indices")};

    var b_indices: ${v.type.indices};
    ${qt("b_indices",v,v.rank-2,b.rank,"batch_indices")}
    ${v.indicesSet("b_indices",v.rank-2,0)}
    ${v.indicesSet("b_indices",v.rank-1,0)}
    let b_offset = ${v.indicesToOffset("b_indices")};
    var values: array<${S.type.value}, ${h}>;
    for (var k: u32 = 0u; k < uniforms.K; k = k + ${c}) {
      ${M()}
    }
    for (var i = 0u; i < ${h}u; i++) {
      var value = values[i];
      ${P}
      ${O}
      let cur_indices = ${S.type.indices}(batch, row + i, col);
      let offset = ${S.indicesToOffset("cur_indices")};
      ${S.setByOffset(`offset / ${p}`,"value")};
    }
  }
  `};return{name:"MatMulNaive",shaderCache:{hint:`${t.activation};${p};${c};${h};${r}`,inputDependencies:_?["rank","rank","rank"]:["rank","rank"]},getRunData:()=>({outputs:[{dims:s?s(i):i,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(m/64)},programUniforms:f}),getShaderSource:$}}}),Fn,Kn,Ra,Gi,jn,Ma,Zn,hi,pr=C(()=>{W(),G(),F(),ut(),dr(),ur(),Fn=(e,t)=>e?`
        mm_Asub[inputRow][inputCol] = mm_readA(batch,
          kStart + inputRow,
          globalRowStart / innerElementSize + inputCol${t?", batchIndices":""});
        `:`
        mm_Asub[inputRow][inputCol] = mm_readA(batch,
          globalRow + innerRow,
          kStart / innerElementSize + inputCol${t?", batchIndices":""});
        `,Kn=(e,t)=>e?`
        let ACached0 = mm_Asub[k * innerElementSize][localRow];
        let ACached1 = mm_Asub[k * innerElementSize + 1][localRow];
        let ACached2 = mm_Asub[k * innerElementSize + 2][localRow];
        ${t===3?"":"let ACached3 = mm_Asub[k * innerElementSize + 3][localRow];"}
        for (var i = 0; i < rowPerThread; i = i + 1) {
          acc[i] = BCached0 * ACached0[i] + acc[i];
          acc[i] = BCached1 * ACached1[i] + acc[i];
          acc[i] = BCached2 * ACached2[i] + acc[i];
          ${t===3?"":"acc[i] = BCached3 * ACached3[i] + acc[i];"}
        }`:`
        for (var i = 0; i < rowPerThread; i = i + 1) {
          let ACached = mm_Asub[tileRow + i][k];
          acc[i] = BCached0 * ACached.x + acc[i];
          acc[i] = BCached1 * ACached.y + acc[i];
          acc[i] = BCached2 * ACached.z + acc[i];
          ${t===3?"":"acc[i] = BCached3 * ACached.w + acc[i];"}
        }`,Ra=(e,t,i="f32",a,r=!1,s=32,n=!1,o=32)=>{let u=t[1]*e[1],l=t[0]*e[0],d=r?u:s,p=r?s:u,c=d/t[0],h=s/t[1];if(!((r&&c===4&&e[1]===4||!r&&(c===3||c===4))&&d%t[0]===0&&s%t[1]===0&&e[0]===4))throw new Error(`If transposeA ${r} is true, innerElementSize ${c} and workPerThread[1] ${e[1]} must be 4.
      Otherwise, innerElementSize ${c} must be 3 or 4.
  tileAWidth ${d} must be divisible by workgroupSize[0]${t[0]}. tileInner ${s} must be divisible by workgroupSize[1] ${t[1]}. colPerThread ${e[0]} must be 4.`);return`
var<workgroup> mm_Asub: array<array<vec${c}<${i}>, ${d/c}>, ${p}>;
var<workgroup> mm_Bsub: array<array<vec4<${i}>, ${l/e[0]}>, ${s}>;

const rowPerThread = ${e[1]};
const colPerThread = ${e[0]};
const innerElementSize = ${c};
const tileInner = ${s};

@compute @workgroup_size(${t[0]}, ${t[1]}, ${t[2]})
fn main(@builtin(local_invocation_id) localId : vec3<u32>,
        @builtin(global_invocation_id) globalId : vec3<u32>,
        @builtin(workgroup_id) workgroupId : vec3<u32>) {
  let localRow = i32(localId.y);
  let tileRow = localRow * rowPerThread;
  let tileCol = i32(localId.x);

  let globalRow =i32(globalId.y) * rowPerThread;
  let globalCol = i32(globalId.x);
  let batch = ${n?"0":"i32(globalId.z)"};
  ${a?`let batchIndices = ${a.offsetToIndices("u32(batch)")};`:""}
  let globalRowStart = i32(workgroupId.y) * ${u};

  let num_tiles = ${n?`${Math.ceil(o/s)}`:"(uniforms.dim_inner - 1) / tileInner + 1"};
  var kStart = ${n?`i32(globalId.z) * ${o}`:"0"};

  var acc: array<vec4<${i}>, rowPerThread>;

  // Loop over shared dimension.
  let tileRowB = localRow * ${h};
  for (var t = 0; t < num_tiles; t = t + 1) {
      // Load one tile of A into local memory.
      for (var innerRow = 0; innerRow < rowPerThread; innerRow = innerRow + 1) {
          let inputRow = tileRow + innerRow;
          let inputCol = tileCol;
          ${Fn(r,a)}
      }

      // Load one tile of B into local memory.
      for (var innerRow = 0; innerRow < ${h}; innerRow = innerRow + 1) {
          let inputRow = tileRowB + innerRow;
          let inputCol = tileCol;
          mm_Bsub[inputRow][inputCol] = mm_readB(batch, kStart + inputRow, globalCol${a?", batchIndices":""});
      }
      kStart = kStart + tileInner;
      workgroupBarrier();

      // Compute acc values for a single thread.
      for (var k = 0; k < tileInner / innerElementSize; k = k + 1) {
          let BCached0 = mm_Bsub[k * innerElementSize][tileCol];
          let BCached1 = mm_Bsub[k * innerElementSize + 1][tileCol];
          let BCached2 = mm_Bsub[k * innerElementSize + 2][tileCol];
          ${c===3?"":"let BCached3 = mm_Bsub[k * innerElementSize + 3][tileCol];"}

          ${Kn(r,c)}
      }

      workgroupBarrier();
  }

  for (var innerRow = 0; innerRow < rowPerThread; innerRow = innerRow + 1) {
      mm_write(batch, globalRow + innerRow, globalCol, acc[innerRow]);
  }
}`},Gi=(e,t)=>e?`
            mm_Asub[inputRow][inputCol] = mm_readA(batch,
              kStart + inputRow,
              globalRowStart + inputCol${t?", batchIndices":""});
            `:`
            mm_Asub[inputRow][inputCol] = mm_readA(batch,
              globalRowStart + inputRow,
              kStart + inputCol${t?", batchIndices":""});
            `,jn=e=>e?"let ACached = mm_Asub[k][tileRow + innerRow];":"let ACached = mm_Asub[tileRow + innerRow][k];",Ma=(e,t,i="f32",a,r=!1,s=32,n=!1,o=32,u=!1)=>{let l=e[1]*t[1],d=e[0]*t[0],p=r?l:s,c=r?s:l;if(!(c%t[1]===0&&p%t[0]===0&&s%t[1]===0))throw new Error(`tileAHight ${c} must be divisible by workgroupSize[1]${t[1]}, tileAWidth ${p} must be divisible by workgroupSize[0]${t[0]}, tileInner ${s} must be divisible by workgroupSize[1]${t[1]}`);let h=c/t[1],m=p/t[0],_=s/t[1],w=u?`
    let localRow = i32(localId.y);
    let localCol = i32(localId.x);
    let globalRowStart = i32(workgroupId.y) * ${l};
    let globalColStart = i32(workgroupId.x) * ${d};

    // Loop over shared dimension.
    for (var t = 0; t < num_tiles; t = t + 1) {
      // Load one tile of A into local memory.
      for (var inputRow = localRow; inputRow < ${c}; inputRow = inputRow + ${t[1]}) {
        for (var inputCol = localCol; inputCol < ${p}; inputCol = inputCol + ${t[0]}) {
          ${Gi(r,a)}
        }
      }
      // Load one tile of B into local memory.
      for (var inputRow = localRow; inputRow < ${s}; inputRow = inputRow + ${t[1]}) {
            for (var inputCol = localCol; inputCol < ${d}; inputCol = inputCol + ${t[0]}) {
          mm_Bsub[inputRow][inputCol] = mm_readB(batch,
            kStart + inputRow,
            globalColStart + inputCol${a?", batchIndices":""});
        }
      }
      kStart = kStart + tileInner;
      workgroupBarrier();

      // Compute acc values for a single thread.
      var BCached : array<${i}, colPerThread>;
      for (var k = 0; k < tileInner; k = k + 1) {
        for (var inner = 0; inner < colPerThread; inner = inner + 1) {
          BCached[inner] = mm_Bsub[k][localCol + inner * ${t[0]}];
        }
        for (var innerRow = 0; innerRow < rowPerThread; innerRow = innerRow + 1) {
          let ACached = ${r?`mm_Asub[k][localRow + innerRow * ${t[1]}];`:`mm_Asub[localRow + innerRow * ${t[1]}][k];`}
          for (var innerCol = 0; innerCol < colPerThread; innerCol = innerCol + 1) {
            acc[innerRow][innerCol] = acc[innerRow][innerCol] +
                ACached * BCached[innerCol];
          }
        }
      }
      workgroupBarrier();
    }
    for (var innerRow = 0; innerRow < rowPerThread; innerRow = innerRow + 1) {
      let gRow = globalRowStart + localRow + innerRow * ${t[1]};
      for (var innerCol = 0; innerCol < colPerThread; innerCol = innerCol + 1) {
        let gCol = globalColStart + localCol + innerCol * ${t[0]};
        mm_write(batch, gRow, gCol, acc[innerRow][innerCol]);
      }
    }
    `:`
let tileRow = i32(localId.y) * rowPerThread;
let tileCol = i32(localId.x) * colPerThread;

let globalRow = i32(globalId.y) * rowPerThread;
let globalCol = i32(globalId.x) * colPerThread;
let globalRowStart = i32(workgroupId.y) * ${l};

let tileRowA = i32(localId.y) * ${h};
let tileColA = i32(localId.x) * ${m};
let tileRowB = i32(localId.y) * ${_};
// Loop over shared dimension.
for (var t = 0; t < num_tiles; t = t + 1) {
  // Load one tile of A into local memory.
  for (var innerRow = 0; innerRow < ${h}; innerRow = innerRow + 1) {
    for (var innerCol = 0; innerCol < ${m}; innerCol = innerCol + 1) {
      let inputRow = tileRowA + innerRow;
      let inputCol = tileColA + innerCol;
      ${Gi(r,a)}
    }
  }

  // Load one tile of B into local memory.
  for (var innerRow = 0; innerRow < ${_}; innerRow = innerRow + 1) {
    for (var innerCol = 0; innerCol < colPerThread; innerCol = innerCol + 1) {
      let inputRow = tileRowB + innerRow;
      let inputCol = tileCol + innerCol;
      mm_Bsub[inputRow][inputCol] = mm_readB(batch,
        kStart + inputRow,
        globalCol + innerCol${a?", batchIndices":""});
    }
  }
  kStart = kStart + tileInner;
  workgroupBarrier();

  // Compute acc values for a single thread.
  var BCached : array<${i}, colPerThread>;
  for (var k = 0; k < tileInner; k = k + 1) {
    for (var inner = 0; inner < colPerThread; inner = inner + 1) {
      BCached[inner] = mm_Bsub[k][tileCol + inner];
    }

    for (var innerRow = 0; innerRow < rowPerThread; innerRow = innerRow + 1) {
      ${jn(r)}
      for (var innerCol = 0; innerCol < colPerThread; innerCol = innerCol + 1) {
        acc[innerRow][innerCol] = acc[innerRow][innerCol] + ACached * BCached[innerCol];
      }
    }
  }

  workgroupBarrier();
}

for (var innerRow = 0; innerRow < rowPerThread; innerRow = innerRow + 1) {
  for (var innerCol = 0; innerCol < colPerThread; innerCol = innerCol + 1) {
    mm_write(batch, globalRow + innerRow, globalCol + innerCol,
        acc[innerRow][innerCol]);
  }
}
`;return`
  var<workgroup> mm_Asub : array<array<${i}, ${p}>, ${c}>;
  var<workgroup> mm_Bsub : array<array<${i}, ${d}>, ${s}>;
  const rowPerThread = ${e[1]};
  const colPerThread = ${e[0]};
  const tileInner = ${s};

@compute @workgroup_size(${t[0]}, ${t[1]}, ${t[2]})
fn main(@builtin(local_invocation_id) localId : vec3<u32>,
        @builtin(global_invocation_id) globalId : vec3<u32>,
        @builtin(workgroup_id) workgroupId : vec3<u32>) {
    let batch = ${n?"0":"i32(globalId.z)"};
    ${a?`let batchIndices = ${a.offsetToIndices("u32(batch)")};`:""}
    let num_tiles = ${n?`${Math.ceil(o/s)}`:"(uniforms.dim_inner - 1) / tileInner + 1"};
    var kStart = ${n?`i32(globalId.z) * ${o}`:"0"};

    var acc : array<array<${i}, colPerThread>, rowPerThread>;
    ${w}
  }
`},Zn=(e,t,i,a,r=!1)=>{let[s,n,o,u]=a,l=se(a[0].type.tensor);return`
    fn mm_readA(batch: i32, row: i32, colIn: i32, batchIndices: ${s.type.indices}) -> ${de(e,l)} {
      var value = ${de(e,l)}(0.0);
      let col = colIn * ${e};
      if(row < uniforms.dim_a_outer && col < uniforms.dim_inner)
      {
        var aIndices: ${n.type.indices};
        ${qt("aIndices",n,n.rank-2,s.rank,"batchIndices")}
        ${n.indicesSet("aIndices",n.rank-2,"u32(row)")}
        ${n.indicesSet("aIndices",n.rank-1,"u32(colIn)")}
        value = ${n.getByIndices("aIndices")};
      }
      return value;
    }

    fn mm_readB(batch: i32, row: i32, colIn: i32, batchIndices: ${s.type.indices}) -> ${de(e,l)} {
      var value = ${de(e,l)}(0.0);
      let col = colIn * ${e};
      if(row < uniforms.dim_inner && col < uniforms.dim_b_outer)
      {
        var bIndices: ${o.type.indices};
        ${qt("bIndices",o,o.rank-2,s.rank,"batchIndices")}
        ${o.indicesSet("bIndices",o.rank-2,"u32(row)")}
        ${o.indicesSet("bIndices",o.rank-1,"u32(colIn)")}
        value = ${o.getByIndices("bIndices")};
      }
      return value;
    }

    fn mm_write(batch: i32, row: i32, colIn: i32, valueIn: ${de(e,l)}) {
      let col = colIn * ${e};
      if (row < uniforms.dim_a_outer && col < uniforms.dim_b_outer) {
        var value = valueIn;
        let coords = vec3<i32>(batch, row, colIn);
        ${t?`value = value + ${r?"bias[colIn]":`${de(e,l)}(bias[row])`};`:""}
        ${i}
        ${u.setByIndices("vec3<u32>(coords)","value")}
      }
    }
    `},hi=(e,t,i,a,r=!1,s)=>{let n=e[0].dims,o=e[1].dims,u=n.slice(0,-2),l=o.slice(0,-2),d=a?a.slice(0,-2):i.slice(0,-2),p=k.size(d),c=n[n.length-2],h=n[n.length-1],m=o[o.length-1],_=h%4===0&&m%4===0,w=c<=8?[4,1,1]:[4,4,1],g=[8,8,1],f=[Math.ceil(m/g[0]/w[0]),Math.ceil(c/g[1]/w[1]),Math.ceil(p/g[2]/w[2])],$=_?4:1,y=[...u,c,h/$],b=y.length,x=[...l,h,m/$],v=x.length,S=[p,c,m/$],T=[{type:6,data:c},{type:6,data:m},{type:6,data:h}];nt(t,T),T.push(...q(d,y,x));let O=["rank","rank"],V=e.length>2;V&&(T.push(...q(e[2].dims)),O.push("rank")),T.push(...q(S));let P=L=>{let M=d.length,E=ar("batchDims",e[0].dataType,M,1),B=se(e[0].dataType),R=I("a",e[0].dataType,b,$),K=I("b",e[1].dataType,v,$),D=U("result",e[0].dataType,S.length,$),j=[R,K];if(V){let oe=r?$:1;j.push(I("bias",e[2].dataType,e[2].dims.length,oe))}let z=[{name:"dim_a_outer",type:"i32"},{name:"dim_b_outer",type:"i32"},{name:"dim_inner",type:"i32"}];st(t,z);let A=se(D.type.tensor),H=rt(t,D.type.value,A),Y=Zn($,V,H,[E,R,K,D],r);return`
  ${L.registerUniforms(z).registerInternalVariables(E).declareVariables(...j,D)}
  ${Y}
  ${_?Ra(w,g,B,E):Ma(w,g,B,E)}
                   `};return{name:"MatMul",shaderCache:{hint:`${w};${t.activation};${_};${r}`,inputDependencies:O},getRunData:()=>({outputs:[{dims:s?s(i):i,dataType:e[0].dataType}],dispatchGroup:{x:f[0],y:f[1],z:f[2]},programUniforms:T}),getShaderSource:P}}}),Qn,yd,rh=C(()=>{W(),Pe(),F(),ut(),ur(),ah(),pr(),Qn=(e,t,i,a,r=!1,s,n=4,o=4,u=4,l="f32")=>{let d=T=>{switch(T){case 1:return"resData = x[xIndex];";case 3:return`resData = vec3<${l}>(x[xIndex], x[xIndex + 1], x[xIndex + 2]);`;case 4:return"resData = x[xIndex / 4];";default:throw new Error(`innerElementSize ${T} is not supported.`)}},p=T=>{switch(T){case 1:return"return w[row * i32(uniforms.w_shape[3]) + colIn];";case 4:return"return w[row * i32(uniforms.w_shape[3]) / 4 + colIn];";default:throw new Error(`innerElementSize ${T} is not supported.`)}},c=e?`
    let coord = vec4<i32>(batch, xRow, xCol, xCh);
    `:`
    let coord = vec4<i32>(batch, xCh, xRow, xCol);
    `,h=e?`
    let coords = vec4<i32>(
      batch,
      row / outWidth,
      row % outWidth,
      col);
    `:`
    let coords = vec4<i32>(
      batch,
      row,
      col / outWidth,
      col % outWidth);
    `,m=e?"i32(uniforms.x_shape[1])":"i32(uniforms.x_shape[2])",_=e?"i32(uniforms.x_shape[2])":"i32(uniforms.x_shape[3])",w=e?"row":"col",g=e?"col":"row",f=`
    let inChannels = i32(uniforms.w_shape[2]);
    let outWidth = ${e?"i32(uniforms.result_shape[2])":"i32(uniforms.result_shape[3])"};
    let outRow = ${w} / outWidth;
    let outCol = ${w} % outWidth;

    let WRow = ${g} / (i32(uniforms.w_shape[1]) * inChannels);
    let WCol = ${g} / inChannels % i32(uniforms.w_shape[1]);
    let xRow = outRow * uniforms.stride[0] + uniforms.dilation[0] * WRow - uniforms.pad[0];
    let xCol = outCol * uniforms.stride[1] + uniforms.dilation[1] * WCol - uniforms.pad[1];
    let xCh = ${g} % inChannels;
    var resData = ${de(n,l)}(0.0);
    // The bounds checking is always needed since we use it to pad zero for
    // the 'same' padding type.
    if (xRow >= 0 && xRow < ${m} && xCol >= 0 && xCol < ${_}) {
      ${c}
      let xIndex = getIndexFromCoords4D(coord, vec4<i32>(uniforms.x_shape));
      ${d(n)}
    }
    return resData;`,$=e?t&&a?`
    let col = colIn * ${n};
    ${f}`:`
    let col = colIn * ${n};
    if (row < uniforms.dim_a_outer && col < uniforms.dim_inner) {
      ${f}
    }
    return ${de(n,l)}(0.0);`:a&&i?`
    let col = colIn * ${n};
    ${f}`:`
    let col = colIn * ${n};
    if (row < uniforms.dim_inner && col < uniforms.dim_b_outer) {
      ${f}
    }
    return ${de(n,l)}(0.0);`,y=e?a&&i?p(o):`
    let col = colIn * ${o};
    if (row < uniforms.dim_inner && col < uniforms.dim_b_outer) {
      ${p(o)}
    }
    return ${de(o,l)}(0.0);`:`
    let col = colIn * ${o};
    if (row < uniforms.dim_inner && col < uniforms.dim_a_outer) {
      ${p(o)}
    }
    return ${de(o,l)}(0.0);`,b=de(u,l),x=de(e?n:o,l),v=de(e?o:n,l),S=rt(s,b,l);return`
    fn mm_readA(batch: i32, row : i32, colIn : i32) -> ${x} {
      ${e?$:y}
    }

    fn mm_readB(batch: i32, row : i32, colIn : i32) -> ${v} {
      ${e?y:$}
    }

    fn mm_write(batch: i32, row : i32, colIn : i32, valueIn : ${b}) {
      let col = colIn * ${u};
      if (row < uniforms.dim_a_outer && col < uniforms.dim_b_outer)
      {
      var value = valueIn;
      let outWidth = ${e?"i32(uniforms.result_shape[2])":"i32(uniforms.result_shape[3])"};
      ${h}
      ${gd(r)}
      ${S}
      setOutputAtCoords(coords[0], coords[1], coords[2], coords[3], value);
      }
    }`},yd=(e,t,i,a,r,s,n,o,u)=>{let l=t.format==="NHWC",d=l?e[0].dims[3]:e[0].dims[1],p=i[0],c=l?i[2]:i[3],h=l?i[1]:i[2],m=l?i[3]:i[1],_=l&&(d%4===0||d%3===0)&&m%4===0,w=l?m:c*h,g=l?c*h:m,f=[8,8,1],$=a<=8?[4,1,1]:[4,4,1],y=[Math.ceil(w/f[0]/$[0]),Math.ceil(g/f[1]/$[1]),Math.ceil(p/f[2]/$[2])];Z("verbose",()=>`[conv2d_mm_webgpu] dispatch = ${y}`);let b=_?l&&d%4!==0?3:4:1,x=f[1]*$[1],v=f[0]*$[0],S=Math.max(f[0]*b,f[1]),T=a%x===0,O=r%v===0,V=s%S===0,P=_?[b,4,4]:[1,1,1],L=[{type:6,data:a},{type:6,data:r},{type:6,data:s},{type:6,data:[t.pads[0],t.pads[1]]},{type:6,data:t.strides},{type:6,data:t.dilations}];nt(t,L),L.push(...q(e[0].dims,e[1].dims));let M=["rank","rank"];n&&(L.push(...q(e[2].dims)),M.push("rank")),L.push(...q(i));let E=B=>{let R=[{name:"dim_a_outer",type:"i32"},{name:"dim_b_outer",type:"i32"},{name:"dim_inner",type:"i32"},{name:"pad",type:"i32",length:2},{name:"stride",type:"i32",length:2},{name:"dilation",type:"i32",length:2}];st(t,R);let K=_?4:1,D=se(e[0].dataType),j=`
      fn setOutputAtIndex(flatIndex : i32, value : ${_?`vec4<${D}>`:D}) {
        result[flatIndex] = ${_?`vec4<${D}>`:D}(value);
      }
      fn setOutputAtCoords(d0 : i32, d1 : i32, d2 : i32, d3 : i32, value : ${_?`vec4<${D}>`:D}) {
        let flatIndex = getOutputIndexFromCoords(vec4<i32>(d0, d1, d2, d3));
        setOutputAtIndex(flatIndex ${_?"/ 4":""}, value);
      }`,z=I("x",e[0].dataType,e[0].dims.length,b===3?1:b),A=I("w",e[1].dataType,e[1].dims.length,K),H=[z,A],Y=U("result",e[0].dataType,i.length,K);if(n){let oe=I("bias",e[2].dataType,e[2].dims.length,K);H.push(oe),j+=`
        fn getBiasByOutputCoords(coords : vec4<i32>) -> ${_?`vec4<${D}>`:D} {
          return bias[coords.${l?"w":"y"}${_?"/ 4":""}];
        }`}return`
        ${_d("uniforms.result_strides")}
        //struct Uniforms { xShape : vec4<i32>, wShape : vec4<i32>, outShape : vec4<i32>,
        //  outShapeStrides: vec3<i32>, filterDims : vec2<i32>, pad : vec2<i32>, stride : vec2<i32>,
        //  dilation : vec2<i32>, dimAOuter : i32, dimBOuter : i32, dimInner : i32 };
        ${B.registerUniforms(R).declareVariables(...H,Y)}
        ${j}
        ${Qn(l,T,O,V,n,t,P[0],P[1],P[2],D)}
        ${_?Ra($,f,D,void 0,!l,S):Ma($,f,D,void 0,!l,S,!1,void 0,o)}`};return{name:"Conv2DMatMul",shaderCache:{hint:`${t.cacheKey};${b};${_};${T};${O};${V};${x};${v};${S}`,inputDependencies:M},getRunData:()=>({outputs:[{dims:u?u(i):i,dataType:e[0].dataType}],dispatchGroup:{x:y[0],y:y[1],z:y[2]},programUniforms:L}),getShaderSource:E}}}),Xn,Hi,zt,Yn,Fi,Jn,wd,$d,nh=C(()=>{W(),Pe(),G(),F(),ut(),ur(),Xn=e=>{let t=1;for(let i=0;i<e.length;i++)t*=e[i];return t},Hi=e=>typeof e=="number"?[e,e,e]:e,zt=(e,t)=>t<=1?e:e+(e-1)*(t-1),Yn=(e,t,i,a=1)=>{let r=zt(t,a);return Math.floor((e[0]*(i-1)-i+r)/2)},Fi=(e,t,i,a,r)=>{r==null&&(r=Yn(e,t[0],a[0]));let s=[0,0,0,i];for(let n=0;n<3;n++)e[n]+2*r>=t[n]&&(s[n]=Math.trunc((e[n]-t[n]+2*r)/a[n]+1));return s},Jn=(e,t,i,a,r,s,n,o,u,l)=>{let d,p,c,h;if(e==="VALID"&&(e=0),typeof e=="number"){d={top:e,bottom:e,left:e,right:e,front:e,back:e};let m=Fi([t,i,a,1],[o,u,l],1,[r,s,n],e);p=m[0],c=m[1],h=m[2]}else if(Array.isArray(e)){if(!e.every((_,w,g)=>_===g[0]))throw Error(`Unsupported padding parameter: ${e}`);d={top:e[0],bottom:e[1],left:e[2],right:e[3],front:e[4],back:e[5]};let m=Fi([t,i,a,1],[o,u,l],1,[r,s,n],e[0]);p=m[0],c=m[1],h=m[2]}else if(e==="SAME_UPPER"){p=Math.ceil(t/r),c=Math.ceil(i/s),h=Math.ceil(a/n);let m=(p-1)*r+o-t,_=(c-1)*s+u-i,w=(h-1)*n+l-a,g=Math.floor(m/2),f=m-g,$=Math.floor(_/2),y=_-$,b=Math.floor(w/2),x=w-b;d={top:$,bottom:y,left:b,right:x,front:g,back:f}}else throw Error(`Unknown padding parameter: ${e}`);return{padInfo:d,outDepth:p,outHeight:c,outWidth:h}},wd=(e,t,i,a,r,s=!1,n="channelsLast")=>{let o,u,l,d,p;if(n==="channelsLast")[o,u,l,d,p]=e;else if(n==="channelsFirst")[o,p,u,l,d]=e;else throw new Error(`Unknown dataFormat ${n}`);let[c,,h,m,_]=t,[w,g,f]=Hi(i),[$,y,b]=Hi(a),x=zt(h,$),v=zt(m,y),S=zt(_,b),{padInfo:T,outDepth:O,outHeight:V,outWidth:P}=Jn(r,u,l,d,w,g,f,x,v,S),L=s?c*p:c,M=[0,0,0,0,0];return n==="channelsFirst"?M=[o,L,O,V,P]:n==="channelsLast"&&(M=[o,O,V,P,L]),{batchSize:o,dataFormat:n,inDepth:u,inHeight:l,inWidth:d,inChannels:p,outDepth:O,outHeight:V,outWidth:P,outChannels:L,padInfo:T,strideDepth:w,strideHeight:g,strideWidth:f,filterDepth:h,filterHeight:m,filterWidth:_,effectiveFilterDepth:x,effectiveFilterHeight:v,effectiveFilterWidth:S,dilationDepth:$,dilationHeight:y,dilationWidth:b,inShape:e,outShape:M,filterShape:t}},$d=(e,t,i,a,r,s)=>{let n=s==="channelsLast";n?e[0].dims[3]:e[0].dims[1];let o=[64,1,1],u={x:i.map((w,g)=>g)},l=[Math.ceil(Xn(u.x.map(w=>i[w]))/o[0]),1,1];Z("verbose",()=>`[conv3d_naive_webgpu] dispatch = ${l}`);let d=1,p=k.size(i),c=[{type:12,data:p},{type:12,data:a},{type:12,data:r},{type:12,data:t.strides},{type:12,data:t.dilations}];nt(t,c),c.push(...q(e[0].dims,e[1].dims));let h=["rank","rank"],m=e.length===3;m&&(c.push(...q(e[2].dims)),h.push("rank")),c.push(...q(i));let _=w=>{let g=[{name:"output_size",type:"u32"},{name:"filter_dims",type:"u32",length:a.length},{name:"pads",type:"u32",length:r.length},{name:"strides",type:"u32",length:t.strides.length},{name:"dilations",type:"u32",length:t.dilations.length}];st(t,g);let f=1,$=se(e[0].dataType),y=I("x",e[0].dataType,e[0].dims.length,d),b=I("W",e[1].dataType,e[1].dims.length,f),x=[y,b],v=U("result",e[0].dataType,i.length,f),S="";if(m){let V=I("bias",e[2].dataType,e[2].dims.length,f);x.push(V),S+=`
        fn getBiasByOutputCoords(coords : array<u32, 5>) -> ${$} {
          return bias[${n?N("coords",4,5):N("coords",1,5)}];
        }`}let T=de(d,$),O=rt(t,T,$);return`
            ${S}
            fn getX(d0 : u32, d1 : u32, d2 : u32, d3 : u32, d4 : u32) -> f32 {
              let aIndices = array<u32, 5>(d0, d1, d2, d3, d4);
              return ${y.getByIndices("aIndices")};
            }
            fn getW(d0 : u32, d1 : u32, d2 : u32, d3 : u32, d4 : u32) -> f32 {
              let aIndices = array<u32, 5>(d0, d1, d2, d3, d4);
              return ${b.getByIndices("aIndices")};
            }
          ${w.registerUniforms(g).declareVariables(...x,v)}
          ${w.mainStart()}
          ${w.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
              let coords = ${v.offsetToIndices("global_idx")};
              let batch = ${N("coords",0,y.rank)};
              let d2 = ${n?N("coords",y.rank-1,y.rank):N("coords",1,y.rank)};
              let xFRCCorner = vec3<u32>(${n?N("coords",1,y.rank):N("coords",2,y.rank)},
              ${n?N("coords",2,y.rank):N("coords",3,y.rank)},
              ${n?N("coords",3,y.rank):N("coords",4,y.rank)}) * uniforms.strides - uniforms.pads;
              let xFCorner = xFRCCorner.x;
              let xRCorner = xFRCCorner.y;
              let xCCorner = xFRCCorner.z;
              let xShapeY = ${n?N("uniforms.x_shape",1,y.rank):N("uniforms.x_shape",2,y.rank)};
              let xShapeZ = ${n?N("uniforms.x_shape",2,y.rank):N("uniforms.x_shape",3,y.rank)};
              let xShapeW = ${n?N("uniforms.x_shape",3,y.rank):N("uniforms.x_shape",4,y.rank)};
              let xShapeU = ${n?N("uniforms.x_shape",4,y.rank):N("uniforms.x_shape",1,y.rank)};
              let inputDepthNearestVec4 = (xShapeU / 4) * 4;
              let inputDepthVec4Remainder = xShapeU % 4;

              var value = 0.0;
              for (var wF = 0u; wF < uniforms.filter_dims[0]; wF++) {
                let xF = xFCorner + wF * uniforms.dilations[0];
                if (xF < 0 || xF >= xShapeY) {
                  continue;
                }

                for (var wR = 0u; wR < uniforms.filter_dims[1]; wR++) {
                  let xR = xRCorner + wR * uniforms.dilations[1];
                  if (xR < 0 || xR >= xShapeZ) {
                    continue;
                  }

                  for (var wC = 0u; wC < uniforms.filter_dims[2]; wC++) {
                    let xC = xCCorner + wC * uniforms.dilations[2];
                    if (xC < 0 || xC >= xShapeW) {
                      continue;
                    }

                    for (var d1 = 0u; d1 < inputDepthNearestVec4; d1 += 4) {
                      ${n?`let xValues = vec4<f32>(
                               getX(batch, xF, xR, xC, d1),
                               getX(batch, xF, xR, xC, d1 + 1),
                               getX(batch, xF, xR, xC, d1 + 2),
                               getX(batch, xF, xR, xC, d1 + 3));
                            `:`let xValues = vec4<f32>(
                               getX(batch, d1, xF, xR, xC),
                               getX(batch, d1 + 1, xF, xR, xC),
                               getX(batch, d1 + 2, xF, xR, xC),
                               getX(batch, d1 + 3, xF, xR, xC));
                            `}
                            let wValues = vec4<f32>(
                              getW(d2, d1, wF, wR, wC),
                              getW(d2, d1 + 1, wF, wR, wC),
                              getW(d2, d1 + 2, wF, wR, wC),
                              getW(d2, d1 + 3, wF, wR, wC));
                      value += dot(xValues, wValues);
                    }
                    if (inputDepthVec4Remainder == 1) {
                        ${n?`value += getX(batch, xF, xR, xC, inputDepthNearestVec4)
                          * getW(d2, inputDepthNearestVec4, wF, wR, wC);`:`value += getX(batch, inputDepthNearestVec4, xF, xR, xC)
                          * getW(d2, inputDepthNearestVec4, wF, wR, wC);`}
                    } else if (inputDepthVec4Remainder == 2) {
                      ${n?`let xValues = vec2<f32>(
                        getX(batch, xF, xR, xC, inputDepthNearestVec4),
                        getX(batch, xF, xR, xC, inputDepthNearestVec4 + 1));
                      `:`let xValues = vec2<f32>(
                        getX(batch, inputDepthNearestVec4, xF, xR, xC),
                        getX(batch, inputDepthNearestVec4 + 1, xF, xR, xC));
                    `}
                    let wValues = vec2<f32>(
                      getW(d2, inputDepthNearestVec4, wF, wR, wC),
                      getW(d2, inputDepthNearestVec4 + 1, wF, wR, wC));
                      value += dot(xValues, wValues);
                    } else if (inputDepthVec4Remainder == 3) {
                      ${n?`let xValues = vec3<f32>(
                        getX(batch, xF, xR, xC, inputDepthNearestVec4),
                        getX(batch, xF, xR, xC, inputDepthNearestVec4 + 1),
                        getX(batch, xF, xR, xC, inputDepthNearestVec4 + 2));
                      `:`let xValues = vec3<f32>(
                        getX(batch, inputDepthNearestVec4, xF, xR, xC),
                        getX(batch, inputDepthNearestVec4 + 1, xF, xR, xC),
                        getX(batch, inputDepthNearestVec4 + 2, xF, xR, xC));
                    `}
                    let wValues = vec3<f32>(
                      getW(d2, inputDepthNearestVec4, wF, wR, wC),
                      getW(d2, inputDepthNearestVec4 + 1, wF, wR, wC),
                      getW(d2, inputDepthNearestVec4 + 2, wF, wR, wC));
                      value += dot(xValues, wValues);
                    }
                  }
                }
              }
              ${m?"value = value + getBiasByOutputCoords(coords)":""};
              ${O}
              result[global_idx] = f32(value);
          }`};return{name:"Conv3DNaive",shaderCache:{hint:`${t.cacheKey};${n};${d};${m}`,inputDependencies:h},getRunData:()=>({outputs:[{dims:i,dataType:e[0].dataType}],dispatchGroup:{x:l[0],y:l[1],z:l[2]},programUniforms:c}),getShaderSource:_}}}),bd,vd,sh=C(()=>{W(),G(),F(),ut(),bd=(e,t,i,a)=>{let r=e.length>2,s=r?"value += b[output_channel];":"",n=e[0].dims,o=e[1].dims,u=t.format==="NHWC",l=u?i[3]:i[1],d=l/t.group,p=u&&d>=4?ie(l):1,c=k.size(i)/p,h=[{type:12,data:c},{type:12,data:t.dilations},{type:12,data:[t.strides[0],t.strides[1]]},{type:12,data:[t.pads[0],t.pads[1]]},{type:12,data:d}];nt(t,h),h.push(...q(n,[o[0],o[1],o[2],o[3]/p]));let m=r?["rank","rank","rank"]:["rank","rank"];h.push(...q([i[0],i[1],i[2],i[3]/p]));let _=w=>{let g=U("output",e[0].dataType,i.length,p),f=se(g.type.tensor),$=rt(t,g.type.value,f),y=I("x",e[0].dataType,n.length),b=I("w",e[1].dataType,o.length,p),x=[y,b];r&&x.push(I("b",e[2].dataType,e[2].dims,p));let v=[{name:"output_size",type:"u32"},{name:"dilations",type:"u32",length:t.dilations.length},{name:"strides",type:"u32",length:2},{name:"pads",type:"u32",length:2},{name:"output_channels_per_group",type:"u32"}];st(t,v);let S=u?`
      for (var wHeight: u32 = 0u; wHeight < uniforms.w_shape[0]; wHeight++) {
        let xHeight = xRCCorner.x + wHeight * uniforms.dilations[0];

        if (xHeight < 0u || xHeight >= uniforms.x_shape[1]) {
          continue;
        }

        for (var wWidth: u32 = 0u; wWidth < uniforms.w_shape[1]; wWidth++) {
          let xWidth = xRCCorner.y + wWidth * uniforms.dilations[1];
          if (xWidth < 0u || xWidth >= uniforms.x_shape[2]) {
            continue;
          }

          for (var wInChannel: u32 = 0u; wInChannel < uniforms.w_shape[2]; wInChannel++) {
            let input_channel = in_channel_offset + wInChannel;
            let xVal = ${y.get("batch","xHeight","xWidth","input_channel")};
            let wVal = ${b.get("wHeight","wWidth","wInChannel","output_channel")};
            value += xVal * wVal;
          }
        }
      }
      `:`
      for (var wInChannel: u32 = 0u; wInChannel < uniforms.w_shape[1]; wInChannel++) {
        let input_channel = in_channel_offset + wInChannel;
        for (var wHeight: u32 = 0u; wHeight < uniforms.w_shape[2]; wHeight++) {
          let xHeight = xRCCorner.x + wHeight * uniforms.dilations[0];

          if (xHeight < 0u || xHeight >= uniforms.x_shape[2]) {
            continue;
          }

          for (var wWidth: u32 = 0u; wWidth < uniforms.w_shape[3]; wWidth++) {
            let xWidth = xRCCorner.y + wWidth * uniforms.dilations[1];
            if (xWidth < 0u || xWidth >= uniforms.x_shape[3]) {
              continue;
            }

            let xVal = ${y.get("batch","input_channel","xHeight","xWidth")};
            let wVal = ${b.get("output_channel","wInChannel","wHeight","wWidth")};
            value += xVal * wVal;
          }
        }
      }
      `;return`
  ${w.registerUniforms(v).declareVariables(...x,g)}

  ${w.mainStart()}
    ${w.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}

    let outputIndices = ${g.offsetToIndices("global_idx")};
    let batch: u32 = outputIndices[0];
    let output_channel: u32 = outputIndices[${u?3:1}];
    let xRCCorner: vec2<u32> = vec2<u32>(outputIndices[${u?1:2}], outputIndices[${u?2:3}]) * uniforms.strides - uniforms.pads;
    let group_id: u32 = output_channel * ${p} / uniforms.output_channels_per_group;
    var in_channel_offset = group_id * uniforms.w_shape[${u?2:1}];

    var value: ${g.type.value} = ${g.type.value}(0);
    ${S}
    ${s}
    ${$}
    ${g.setByOffset("global_idx","value")}
  }`};return{name:"GroupedConv",shaderCache:{hint:`${t.cacheKey}_${p}`,inputDependencies:m},getRunData:()=>({outputs:[{dims:a?a(i):i,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(c/64)},programUniforms:h}),getShaderSource:_}},vd=(e,t,i,a)=>{let r=e.length>2,s=ie(i[3]),n=ie(i[2]),o=k.size(i)/s/n,u=[e[0].dims[0],e[0].dims[1],e[0].dims[2],e[0].dims[3]/s],l=[e[1].dims[0],e[1].dims[1],e[1].dims[2],e[1].dims[3]/s],d=[i[0],i[1],i[2],i[3]/s],p=[{type:12,data:o},{type:6,data:[t.strides[0],t.strides[1]]},{type:6,data:[t.pads[0],t.pads[1]]}];nt(t,p),p.push(...q(u,l,d));let c=(n-1)*t.strides[1]+l[1],h=m=>{let _=U("output",e[0].dataType,d.length,s),w=se(_.type.tensor),g=rt(t,_.type.value,w),f=I("x",e[0].dataType,u.length,s),$=I("w",e[1].dataType,l.length,s),y=[f,$];r&&y.push(I("b",e[2].dataType,e[2].dims,s));let b=r?"value += b[output_channel];":"",x=[{name:"output_size",type:"u32"},{name:"strides",type:"i32",length:2},{name:"pads",type:"i32",length:2}];return st(t,x),`
  ${m.registerUniforms(x).declareVariables(...y,_)}
  ${m.mainStart()}
    ${m.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
    let width0 = uniforms.output_shape[3];
    let output_channel = global_idx % width0;
    var index1 = global_idx / width0;
    let width1 = uniforms.output_shape[2] / ${n}u;
    let col = (index1 % width1) * ${n}u;
    index1 = index1 / width1;
    let row = index1 % uniforms.output_shape[1];
    let batch = index1 / uniforms.output_shape[1];

    let x_corner = vec2<i32>(i32(row), i32(col)) * uniforms.strides - uniforms.pads;

    var x_vals: array<${f.type.value}, ${c}>;
    var values: array<${_.type.value}, ${n}>;
    let input_channel = output_channel;
    // Use constant instead of uniform can give better performance for w's height/width.
    for (var w_height: u32 = 0u; w_height < ${l[0]}; w_height++) {
      let x_height = x_corner.x + i32(w_height);
      if (x_height >= 0 && u32(x_height) < uniforms.x_shape[1]) {
        for (var i = 0; i < ${c}; i++) {
          let x_width = x_corner.y + i;
          if (x_width >= 0 && u32(x_width) < uniforms.x_shape[2]) {
            x_vals[i] = ${f.get("batch","u32(x_height)","u32(x_width)","input_channel")};
          } else {
            x_vals[i] = ${f.type.value}(0);
          }
        }
        for (var w_width: u32 = 0u; w_width < ${l[1]}; w_width++) {
          let w_val = ${$.get("w_height","w_width","0","output_channel")};
          for (var i = 0u; i < ${n}u; i++) {
            values[i] = fma(x_vals[i * u32(uniforms.strides[1]) + w_width], w_val, values[i]);
          }
        }
      }
    }

    for (var i = 0u; i < ${n}u; i++) {
      var value = values[i];
      ${b}
      ${g}
      ${_.set("batch","row","col + i","output_channel","value")};
    }
  }`};return{name:"GroupedConv-Vectorize",shaderCache:{hint:`${t.cacheKey};${s};${n};${c};${l[0]};${l[1]}`,inputDependencies:r?["rank","rank","type"]:["rank","rank"]},getRunData:()=>({outputs:[{dims:a?a(i):i,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(o/64)},programUniforms:p}),getShaderSource:h}}}),es,Xt,ts,Yt,Da,Ki,is,as,Ua,oh=C(()=>{G(),rh(),nh(),pr(),sh(),ut(),dr(),We(),es=(e,t,i,a,r,s)=>{let n=e[0],o=e.slice(s?1:2,s?3:4),u=o.length,l=t[0],d=t.slice(2).map((c,h)=>c+(c-1)*(i[h]-1)),p=o.map((c,h)=>c+a[h]+a[h+u]).map((c,h)=>Math.floor((c-d[h]+r[h])/r[h]));return p.splice(0,0,n),p.splice(s?3:1,0,l),p},Xt=[2,3,1,0],ts=(e,t)=>{if(!e||e.length!==2&&e.length!==3)throw new Error("Conv requires 2 or 3 inputs");if(e[0].dims.length>5)throw new Error("greater than 5D is not supported");if(e[0].dims.length!==e[1].dims.length)throw new Error("filter does not have same dimension as input");let i=e[0].dims[t.format==="NHWC"?e[0].dims.length-1:1],a=e[1].dims[1]*t.group;if(i!==a)throw new Error("FILTER_IN_CHANNEL should be equal to DATA_CHANNEL");if(e.length===3&&(e[2].dims.length!==1||e[1].dims[0]!==e[2].dims[0]))throw new Error("invalid bias");let r=e[0].dims.length-2;if(t.dilations.length!==r)throw new Error(`dilations should be ${r}D`);if(t.strides.length!==r)throw new Error(`strides should be ${r}D`);if(t.pads.length!==r*2)throw new Error(`pads should be ${r*2}D`);if(t.kernelShape.length!==0&&t.kernelShape.length!==e[1].dims.length-2)throw new Error("invalid kernel shape")},Yt=(e,t)=>{let i=e.kernelShape.slice();i.length<t[1].dims.length-2&&i.push(...Array(t[1].dims.length-2-i.length).fill(0));for(let s=2;s<t[1].dims.length;++s)i[s-2]===0&&(i[s-2]=t[1].dims[s]);let a=e.pads.slice();pi.adjustPadsBasedOnAutoPad(t[0].dims,e.strides,e.dilations,i,a,e.format==="NHWC",e.autoPad);let r=Object.assign({},e);return Object.assign(r,{kernelShape:i,pads:a}),r},Da=e=>{let t=or(e),i=e.format,a=["NOTSET","VALID","SAME_UPPER","SAME_LOWER"][e.auto_pad],r=e.dilations,s=e.group,n=e.kernel_shape,o=e.pads,u=e.strides,l=e.w_is_const();return{autoPad:a,format:i,dilations:r,group:s,kernelShape:n,pads:o,strides:u,wIsConst:l,...t,cacheKey:`${e.format};${t.activation};`}},Ki=(e,t,i,a)=>{let r=i.format==="NHWC",s=es(t[0].dims,t[1].dims,i.dilations,i.pads,i.strides,r);if(i.group!==1){let x=[t[0]];if(r){let v=e.kernelCustomData.wT??e.compute(ge(t[1],Xt),{inputs:[1],outputs:[i.wIsConst?-2:-1]})[0];i.wIsConst&&!e.kernelCustomData.wT&&(e.kernelCustomData.wT=v),x.push(v)}else x.push(t[1]);t.length===3&&x.push(t[2]),!e.adapterInfo.isArchitecture("ampere")&&r&&t[1].dims[0]===i.group&&t[1].dims[1]===1&&i.dilations[0]===1&&i.dilations[1]===1?e.compute(vd(x,i,s,a),{inputs:x}):e.compute(bd(x,i,s,a),{inputs:x});return}let n=t.length===3,o=t[0].dims[r?1:2],u=t[0].dims[r?2:3],l=t[0].dims[r?3:1],d=t[1].dims[2],p=t[1].dims[3],c=s[r?1:2],h=s[r?2:3],m=s[r?3:1],_=r&&d===o&&p===u&&i.pads[0]===0&&i.pads[1]===0;if(_||d===1&&p===1&&i.dilations[0]===1&&i.dilations[1]===1&&i.strides[0]===1&&i.strides[1]===1&&i.pads[0]===0&&i.pads[1]===0){let x=s[0],v,S,T,O=[];if(r){let L=e.kernelCustomData.wT??e.compute(ge(t[1],Xt),{inputs:[1],outputs:[i.wIsConst?-2:-1]})[0];if(i.wIsConst&&!e.kernelCustomData.wT&&(e.kernelCustomData.wT=L),_){let M=o*u*l;v=t[0].reshape([1,x,M]),S=L.reshape([1,M,m]),T=[1,x,m]}else v=t[0].reshape([x,o*u,l]),S=L.reshape([1,l,m]),T=[x,c*h,m];O.push(v),O.push(S)}else v=t[0].reshape([x,l,o*u]),S=t[1].reshape([1,m,l]),T=[x,m,c*h],O.push(S),O.push(v);n&&O.push(t[2]);let V=T[2],P=O[0].dims[O[0].dims.length-1];V<8&&P<8?e.compute(lr(O,i,s,T,r,a),{inputs:O}):e.compute(hi(O,i,s,T,r,a),{inputs:O});return}let w=!0,g=e.kernelCustomData.wT??e.compute(ge(t[1],Xt),{inputs:[1],outputs:[i.wIsConst?-2:-1]})[0];i.wIsConst&&!e.kernelCustomData.wT&&(e.kernelCustomData.wT=g);let f=[t[0],g];n&&f.push(t[2]);let $=r?c*h:m,y=r?m:c*h,b=d*p*l;e.compute(yd(f,i,s,$,y,b,n,w,a),{inputs:f})},is=(e,t)=>{let i=t.format==="NHWC",a=[e.inputs[0].reshape(i?[e.inputs[0].dims[0],1,e.inputs[0].dims[1],e.inputs[0].dims[2]]:[e.inputs[0].dims[0],e.inputs[0].dims[1],1,e.inputs[0].dims[2]]),e.inputs[1].reshape([e.inputs[1].dims[0],e.inputs[1].dims[1],1,e.inputs[1].dims[2]])];e.inputs.length===3&&a.push(e.inputs[2]);let r=[0,t.pads[0],0,t.pads[1]],s=[1].concat(t.strides),n=[1].concat(t.dilations),o=[1].concat(t.kernelShape),u=Yt({...t,pads:r,strides:s,dilations:n,kernelShape:o},a);Ki(e,a,u,l=>i?[l[0],l[2],l[3]]:[l[0],l[1],l[3]])},as=(e,t,i)=>{let a=i.format==="NHWC"?"channelsLast":"channelsFirst",r=Yt(i,t),s=i.autoPad==="NOTSET"?i.pads:i.autoPad,n=wd(t[0].dims,t[1].dims,i.strides,i.dilations,s,!1,a);e.compute($d(t,r,n.outShape,[n.filterDepth,n.filterHeight,n.filterWidth],[n.padInfo.front,n.padInfo.top,n.padInfo.left],a))},Ua=(e,t)=>{if(ts(e.inputs,t),e.inputs[0].dims.length===3)is(e,t);else if(e.inputs[0].dims.length===5)as(e,e.inputs,t);else{let i=Yt(t,e.inputs);Ki(e,e.inputs,i)}}}),xd,uh=C(()=>{W(),Pe(),G(),F(),xd=(e,t,i)=>{let a=e.length>2,r=t.outputShape,s=t.format==="NHWC",n=t.group,o=e[1].dims,u=o[2]/n,l=o[3],d=s?ie(u):1,p=s&&l===1&&u>=4,c=p?Math.floor(u/4)*4:Math.floor(u/d)*d,h=u-c,m=s?ie(l):1,_=s?l===1?d:m:1,w=k.size(r)/m,g=[Math.ceil(w/64),1,1];Z("verbose",()=>`[conv2d_backprop_webgpu] dispatch = ${g}`);let f=["rank","rank"],$=[t.strides[0],t.strides[1]],y=[t.kernelShape[s?1:2],t.kernelShape[s?2:3]],b=[t.dilations[0],t.dilations[1]],x=[y[0]+(t.dilations[0]<=1?0:(t.kernelShape[s?1:2]-1)*(t.dilations[0]-1)),y[1]+(t.dilations[1]<=1?0:(t.kernelShape[s?2:3]-1)*(t.dilations[1]-1))],v=[x[0]-1-Math.floor((t.pads[0]+t.pads[2])/2),x[1]-1-Math.floor((t.pads[1]+t.pads[3])/2)],S=[{type:12,data:w},{type:12,data:$},{type:12,data:y},{type:12,data:b},{type:12,data:x},{type:6,data:v},{type:12,data:c},{type:12,data:u},{type:12,data:l},...q(e[0].dims,e[1].dims)];a&&(S.push(...q(e[2].dims)),f.push("rank")),S.push(...q(r));let T=O=>{let V=[{name:"output_size",type:"u32"},{name:"strides",type:"u32",length:$.length},{name:"filter_dims",type:"u32",length:y.length},{name:"dilations",type:"u32",length:y.length},{name:"effective_filter_dims",type:"u32",length:x.length},{name:"pads",type:"i32",length:v.length},{name:"input_channels_per_group_int",type:"u32"},{name:"input_channels_per_group",type:"u32"},{name:"output_channels_per_group",type:"u32"}],P=se(e[0].dataType),L=s?1:2,M=s?2:3,E=s?3:1,B=I("W",e[1].dataType,e[1].dims.length,_),R=I("Dy",e[0].dataType,e[0].dims.length,d),K=[R,B];a&&K.push(I("bias",e[2].dataType,[r[E]].length,m));let D=U("result",e[0].dataType,r.length,m),j=()=>{let H="";if(p)d===4?H+=`
        let xValue = ${R.getByOffset("x_offset")};
        let wValue = ${B.getByOffset("w_offset")};
        dotProd = dotProd + dot(xValue, wValue);
        x_offset += 1u;
        w_offset += 1u;`:d===2?H+=`
          dotProd = dotProd + dot(vec4<${P}>(${R.getByOffset("x_offset")}, ${R.getByOffset("x_offset + 1u")}), vec4<${P}>(${B.getByOffset("w_offset")}, ${B.getByOffset("w_offset + 1u")}));
          x_offset += 2u;
          w_offset += 2u;`:d===1&&(H+=`
          dotProd = dotProd + dot(vec4<${P}>(${R.getByOffset("x_offset")}, ${R.getByOffset("x_offset + 1u")}, ${R.getByOffset("x_offset + 2u")}, ${R.getByOffset("x_offset + 3u")}), vec4<${P}>(${B.getByOffset("w_offset")}, ${B.getByOffset("w_offset + 1u")}, ${B.getByOffset("w_offset + 2u")}, ${B.getByOffset("w_offset + 3u")}));
          x_offset += 4u;
          w_offset += 4u;`);else if(H+=`
                  let xValue = ${s?R.getByOffset(`${R.indicesToOffset(`${R.type.indices}(batch, idyR, idyC, inputChannel)`)} / ${d}`):R.get("batch","inputChannel","idyR","idyC")};
        `,d===1)H+=`
          let w_offset = ${B.indicesToOffset(`${B.type.indices}(u32(wRPerm), u32(wCPerm), inputChannel, wOutChannel)`)};
          let wValue = ${B.getByOffset(`w_offset / ${_}`)};
          dotProd = dotProd + xValue * wValue;`;else for(let Y=0;Y<d;Y++)H+=`
            let wValue${Y} = ${B.getByOffset(`${B.indicesToOffset(`${B.type.indices}(u32(wRPerm), u32(wCPerm), inputChannel + ${Y}, wOutChannel)`)} / ${_}`)};
            dotProd = dotProd + xValue[${Y}] * wValue${Y};`;return H},z=()=>{if(h===0)return"";if(!p)throw new Error(`packInputAs4 ${p} is not true.`);let H="";if(d===1){H+="dotProd = dotProd";for(let Y=0;Y<h;Y++)H+=`
            + ${R.getByOffset(`x_offset + ${Y}`)} * ${B.getByOffset(`w_offset + ${Y}`)}`;H+=";"}else if(d===2){if(h!==2)throw new Error(`Invalid inputChannelsRemainder ${h}.`);H+=`
          let xValue = ${R.getByOffset("x_offset")};
          let wValue = ${B.getByOffset("w_offset")};
          dotProd = dotProd + dot(xValue, wValue);`}return H},A=`
            let outputIndices = ${D.offsetToIndices(`global_idx * ${m}`)};
            let batch = ${D.indicesGet("outputIndices",0)};
            let d1 = ${D.indicesGet("outputIndices",E)};
            let r = ${D.indicesGet("outputIndices",L)};
            let c = ${D.indicesGet("outputIndices",M)};
            let dyCorner = vec2<i32>(i32(r), i32(c)) - uniforms.pads;
            let dyRCorner = dyCorner.x;
            let dyCCorner = dyCorner.y;
            let groupId = d1 / uniforms.output_channels_per_group;
            let wOutChannel = d1 - groupId * uniforms.output_channels_per_group;
            // Convolve dy(?, ?, d2) with w(:, :, d1, d2) to compute dx(xR, xC, d1).
            // ? = to be determined. : = across all values in that axis.
            var dotProd = ${D.type.value}(0.0);
            var wR: u32 = 0;
            if (uniforms.dilations.x == 1) {
              // Minimum wR >= 0 that satisfies (dyRCorner + wR) % (uniforms.strides.x) == 0
              wR = u32(((dyRCorner + i32(uniforms.strides.x) - 1) / i32(uniforms.strides.x)) * i32(uniforms.strides.x) - dyRCorner);
            }
            for (; wR < uniforms.effective_filter_dims.x; wR = wR + 1) {
              if (wR % uniforms.dilations.x != 0) {
                continue;
              }
              let dyR = (${P}(dyRCorner) + ${P}(wR)) / ${P}(uniforms.strides[0]);
              let wRPerm = uniforms.filter_dims.x - 1 - wR / uniforms.dilations.x;
              if (dyR < 0.0 || dyR >= ${P}(uniforms.Dy_shape[${L}]) || fract(dyR) > 0.0 ||
                  wRPerm < 0) {
                continue;
              }
              let idyR: u32 = u32(dyR);
              var wC: u32 = 0;
              if (uniforms.dilations.y == 1) {
                // Minimum wC >= 0 that satisfies (dyCCorner + wC) % (uniforms.strides.y) == 0
                wC = u32(((dyCCorner + i32(uniforms.strides.y) - 1) / i32(uniforms.strides.y)) * i32(uniforms.strides.y) - dyCCorner);
              }
              for (; wC < uniforms.effective_filter_dims.y; wC = wC + 1) {
                if (wC % uniforms.dilations.y != 0) {
                  continue;
                }
                let dyC = (${P}(dyCCorner) + ${P}(wC)) / ${P}(uniforms.strides.y);
                let wCPerm = uniforms.filter_dims.y - 1 - wC / uniforms.dilations.y;
                if (dyC < 0.0 || dyC >= ${P}(uniforms.Dy_shape[${M}]) ||
                    fract(dyC) > 0.0 || wCPerm < 0) {
                  continue;
                }
                let idyC: u32 = u32(dyC);
                var inputChannel = groupId * uniforms.input_channels_per_group;
                ${p?`
                var x_offset = ${R.indicesToOffset(`${R.type.indices}(batch, idyR, idyC, inputChannel)`)} / ${d};
                var w_offset = ${B.indicesToOffset(`${B.type.indices}(wRPerm, wCPerm, inputChannel, wOutChannel)`)} / ${_};
                  `:""}
                for (var d2: u32 = 0; d2 < uniforms.input_channels_per_group_int; d2 = d2 + ${p?4:d}) {
                  ${j()}
                  inputChannel = inputChannel + ${p?4:d};
                }
                ${z()}
                wC = wC + uniforms.strides.y - 1;
              }
              wR = wR + uniforms.strides[0] - 1;
            }
            let value = dotProd${a?` + bias[d1 / ${m}]`:""};
            ${D.setByOffset("global_idx","value")};
          `;return`
    ${O.registerUniforms(V).declareVariables(...K,D)}
      ${O.mainStart()}
      ${O.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")};
    ${A}}`};return{name:"ConvTranspose2D",shaderCache:{hint:`${t.cacheKey};${d}${_}${m}${p}${h}`,inputDependencies:f},getRunData:()=>({dispatchGroup:{x:g[0],y:g[1],z:g[2]},outputs:[{dims:i?i(r):r,dataType:e[0].dataType}],programUniforms:S}),getShaderSource:T}}}),rs,ns,ss,ji,kd,os,Zi,us,Sd,lh=C(()=>{uh(),ut(),We(),rs=(e,t,i,a,r,s)=>(e-1)*t+i+(a-1)*r+1-s,ns=(e,t,i,a,r)=>{let s=Math.floor(e/2);t==="SAME_UPPER"?(i[a]=s,i[r]=e-s):t==="SAME_LOWER"&&(i[a]=e-s,i[r]=s)},ss=(e,t,i,a,r,s,n,o,u,l)=>{let d=e.length-2,p=l.length===0;u.length<d&&u.push(...Array(d-u.length).fill(0));let c=e[0],h=t[o?3:1]*r;for(let m=0,_=e.length-d-(o?1:0);m<d;++m,++_){let w=e[_],g=p?w*n[m]:l[m],f=rs(w,n[m],s[m],t[_],i[m],g);ns(f,a,s,m,m+d),p&&l.push(n[m]*(w-1)+u[m]+(t[_]-1)*i[m]+1-s[m]-s[m+d])}l.splice(0,0,c),l.splice(o?3:1,0,h)},ji=(e,t)=>{let i=e.kernelShape.slice();if(e.kernelShape.length===0||e.kernelShape.reduce((p,c)=>p*c,1)===0){i.length=0;for(let p=2;p<t[1].dims.length;++p)i.push(t[1].dims[p])}let a=e.format==="NHWC";i.splice(0,0,t[1].dims[0]),i.splice(a?3:1,0,t[1].dims[1]);let r=e.pads.slice(),s=e.outputShape.slice(),n=e.outputPadding.slice(),o=t[0].dims,u=e.dilations.slice();if(u.reduce((p,c)=>p+c,0)===0){let p=t[0].dims.length-2;u=new Array(p).fill(1)}let l=e.strides.slice();if(l.reduce((p,c)=>p+c,0)===0){let p=t[0].dims.length-2;l=new Array(p).fill(1)}ss(o,i,u,e.autoPad,e.group,r,l,a,n,s);let d=Object.assign({},e);return Object.assign(d,{kernelShape:i,pads:r,outputPadding:n,outputShape:s,dilations:u,strides:l}),d},kd=e=>{let t=or(e),i=e.format,a=["NOTSET","VALID","SAME_UPPER","SAME_LOWER"][typeof e.autoPad>"u"?0:e.autoPad],r=e.dilations,s=e.group,n=e.kernelShape,o=e.pads,u=e.strides,l=e.wIsConst(),d=e.outputPadding,p=e.outputShape;return{autoPad:a,format:i,dilations:r,group:s,kernelShape:n,outputPadding:d,outputShape:p,pads:o,strides:u,wIsConst:l,...t,cacheKey:`${e.format};${t.activation};`}},os=(e,t)=>{if(!e||e.length!==2&&e.length!==3)throw new Error("Conv requires 2 or 3 inputs");if(e[0].dims.length!==4&&e[0].dims.length!==3)throw new Error("currently only support 2-dimensional conv");if(e[0].dims.length!==e[1].dims.length)throw new Error("filter does not have same dimension as input");let i=e[0].dims[t.format==="NHWC"?e[0].dims.length-1:1],a=e[1].dims[0];if(i!==a)throw new Error("FILTER_IN_CHANNEL should be equal to DATA_CHANNEL");let r=e[1].dims[1]*t.group;if(e.length===3&&(e[2].dims.length!==1||e[2].dims[0]!==r))throw new Error("invalid bias");let s=e[0].dims.length-2;if(t.dilations.reduce((n,o)=>n+o,0)>0&&t.dilations.length!==s)throw new Error(`dilations should be ${s}D`);if(t.strides.reduce((n,o)=>n+o,0)>0&&t.strides.length!==s)throw new Error(`strides should be ${s}D`);if(t.pads.reduce((n,o)=>n+o,0)>0&&t.pads.length!==s*2)throw new Error(`pads should be ${s*2}D`);if(t.outputPadding.length!==s&&t.outputPadding.length!==0)throw new Error(`output_padding should be ${s}D`);if(t.kernelShape.reduce((n,o)=>n+o,0)>0&&t.kernelShape.length!==0&&t.kernelShape.length!==e[1].dims.length-2)throw new Error("invalid kernel shape");if(t.outputShape.length!==0&&t.outputShape.length!==e[0].dims.length-2)throw new Error("invalid output shape")},Zi=(e,t,i,a)=>{let r=e.kernelCustomData.wT??e.compute(ge(t[1],[2,3,0,1]),{inputs:[1],outputs:[i.wIsConst?-2:-1]})[0];i.wIsConst&&!e.kernelCustomData.wT&&(e.kernelCustomData.wT=r);let s=[t[0],r];t.length===3&&s.push(t[2]),e.compute(xd(s,i,a),{inputs:s})},us=(e,t)=>{let i=t.format==="NHWC",a=[e.inputs[0].reshape(i?[e.inputs[0].dims[0],1,e.inputs[0].dims[1],e.inputs[0].dims[2]]:[e.inputs[0].dims[0],e.inputs[0].dims[1],1,e.inputs[0].dims[2]]),e.inputs[1].reshape([e.inputs[1].dims[0],e.inputs[1].dims[1],1,e.inputs[1].dims[2]])];e.inputs.length===3&&a.push(e.inputs[2]);let r=t.kernelShape;(r.length===0||r[0]===0)&&(r=[e.inputs[1].dims[2]]);let s=t.dilations;(s.length===0||s[0]===0)&&(s=[1]);let n=t.strides;(n.length===0||n[0]===0)&&(n=[1]);let o=t.pads;o.length===0&&(o=[0,0]),o=[0,o[0],0,o[1]],n=[1].concat(n),s=[1].concat(s),r=[1].concat(r);let u=t.outputPadding;u=[0].concat(u);let l=ji({...t,pads:o,strides:n,dilations:s,kernelShape:r,outputPadding:u},a);Zi(e,a,l,d=>i?[d[0],d[2],d[3]]:[d[0],d[1],d[3]])},Sd=(e,t)=>{if(os(e.inputs,t),e.inputs[0].dims.length===3)us(e,t);else{let i=ji(t,e.inputs);Zi(e,e.inputs,i)}}}),ls,Id,Td,dh=C(()=>{W(),G(),ae(),F(),ls=(e,t,i,a)=>{let r=k.size(t),s=t.length,n=I("input",e,s),o=U("output",e,s),u=i.dataType===6?i.getInt32Array()[0]:Number(i.getBigInt64Array()[0]),l=k.normalizeAxis(u,s),d=p=>{let c=` i32(${n.indicesGet("inputIndices","uniforms.axis")}) `,h=N("uniforms.input_shape","uniforms.axis",s),m=a.reverse?c+(a.exclusive?" + 1":""):"0",_=a.reverse?h:c+(a.exclusive?"":" + 1");return`
                ${p.registerUniform("outputSize","u32").registerUniform("axis","u32").declareVariables(n,o)}
                ${p.mainStart()}
                  ${p.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
                  var inputIndices = ${o.offsetToIndices("global_idx")};
                  var sum = ${o.type.value}(0);
                  let first : i32 = ${m};
                  let last : i32 = ${_};
                  for (var i : i32 = first; i < last; i++) {
                    ${n.indicesSet("inputIndices","uniforms.axis","u32(i)")};
                    sum = sum + ${n.getByIndices("inputIndices")};
                  }
                  ${o.setByOffset("global_idx","sum")};
                }`};return{name:"CumSum",shaderCache:{hint:a.cacheKey,inputDependencies:["rank"]},getRunData:()=>({outputs:[{dims:t,dataType:e}],dispatchGroup:{x:Math.ceil(r/64)},programUniforms:[{type:12,data:r},{type:12,data:l},...q(t,t)]}),getShaderSource:d}},Id=(e,t)=>{let i=e.inputs[0].dims,a=e.inputs[0].dataType,r=e.inputs[1];e.compute(ls(a,i,r,t),{inputs:[0]})},Td=e=>{let t=e.exclusive===1,i=e.reverse===1;return X({exclusive:t,reverse:i})}}),ds,ps,cs,zd,Ed,ph=C(()=>{W(),G(),ae(),F(),ds=e=>{if(!e||e.length!==1)throw new Error("DepthToSpace requires 1 input.");if(e[0].dims.length!==4)throw new Error("DepthToSpace requires 4D input.")},ps=(e,t,i,a)=>{let r=[];r.push(`fn perm(i: ${a.type.indices}) -> ${i.type.indices} {
    var a: ${i.type.indices};`);for(let s=0;s<t;++s)r.push(i.indicesSet("a",e[s],`i[${s}]`));return r.push("return a;}"),r.join(`
`)},cs=(e,t)=>{let i,a,r,s,n,o,u=t.format==="NHWC",l=t.blocksize,d=t.mode==="DCR";u?([i,a,r,s]=e.dims,n=d?[i,a,r,l,l,s/l**2]:[i,a,r,s/l**2,l,l],o=d?[0,1,3,2,4,5]:[0,1,4,2,5,3]):([i,a,r,s]=[e.dims[0],e.dims[2],e.dims[3],e.dims[1]],n=d?[i,l,l,s/l**2,a,r]:[i,s/l**2,l,l,a,r],o=d?[0,3,4,1,5,2]:[0,1,4,2,5,3]);let p=e.reshape(n),c=p.dims.length,h=e.dataType,m=I("a",h,c),_=U("output",h,c),w=g=>`
  ${g.registerUniform("output_size","u32").declareVariables(m,_)}

  ${ps(o,c,m,_)}

  ${g.mainStart()}
    ${g.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}

    let indices = ${_.offsetToIndices("global_idx")};
    let aIndices = perm(indices);

    ${_.setByOffset("global_idx",m.getByIndices("aIndices"))}
  }`;return{name:"DepthToSpace",shaderCache:{hint:`${e.dims};${t.blocksize};${t.mode}`,inputDependencies:["rank"]},getRunData:g=>{let f=u?[i,a*l,r*l,s/l**2]:[i,s/l**2,a*l,r*l],$=k.size(f),y=p.dims,b=k.sortBasedOnPerm(y,o);return{outputs:[{dims:f,dataType:g[0].dataType}],dispatchGroup:{x:Math.ceil($/64)},programUniforms:[{type:12,data:$},...q(y,b)]}},getShaderSource:w}},zd=(e,t)=>{ds(e.inputs),e.compute(cs(e.inputs[0],t))},Ed=e=>X({blocksize:e.blocksize,mode:e.mode,format:e.format})}),Jt,Et,Qi,hs,fs,ms,gs,Xi,_s,Cd,Ad,ch=C(()=>{W(),G(),ae(),F(),Jt="[a-zA-Z]|\\.\\.\\.",Et="("+Jt+")+",Qi="^"+Et+"$",hs="("+Et+",)*"+Et,fs="^"+hs+"$",ms=class{constructor(e=-1){this.symbolToIndices=new Map,this.inputIndex=e}addSymbol(e,t){let i=this.symbolToIndices.get(e);i===void 0?i=[t]:i.push(t),this.symbolToIndices.set(e,i)}},gs=class{constructor(e,t){this.equation=t,this.hasEllipsis=!1,this.symbolToInfo=new Map,this.lhs=new Array,this.outputDims=[];let[i,a]=t.includes("->")?t.split("->",2):[t,""];if(!i.match(RegExp(fs)))throw new Error("Invalid LHS term");if(i.split(",").forEach((r,s)=>{let n=e[s].dims.slice();if(!r.match(RegExp(Qi)))throw new Error("Invalid LHS term");let o=this.processTerm(r,!0,n,s);this.lhs.push(o)}),a==="")a+=[...this.symbolToInfo.entries()].filter(([r,s])=>s.count===1||r==="...").map(([r])=>r).join("");else if(!a.match(RegExp(Et)))throw new Error("Invalid RHS");a.match(RegExp(Jt,"g"))?.forEach(r=>{if(r==="...")this.outputDims=this.outputDims.concat(this.ellipsisDims);else{let s=this.symbolToInfo.get(r);if(s===void 0)throw new Error("Invalid RHS symbol");this.outputDims.push(s.dimValue)}}),this.rhs=this.processTerm(a,!1,this.outputDims)}addSymbol(e,t,i){let a=this.symbolToInfo.get(e);if(a!==void 0){if(a.dimValue!==t&&a.count!==1)throw new Error("Dimension mismatch");a.count++,a.inputIndices.push(i)}else a={count:1,dimValue:t,inputIndices:[i]};this.symbolToInfo.set(e,a)}processTerm(e,t,i,a=-1){let r=i.length,s=!1,n=[],o=0;if(!e.match(RegExp(Qi))&&!t&&e!=="")throw new Error("Invalid LHS term");let u=e.match(RegExp(Jt,"g")),l=new ms(a);return u?.forEach((d,p)=>{if(d==="..."){if(s)throw new Error("Only one ellipsis is allowed per input term");s=!0;let c=r-u.length+1;if(c<0)throw new Error("Ellipsis out of bounds");if(n=i.slice(o,o+c),this.hasEllipsis){if(this.ellipsisDims.length!==n.length||this.ellipsisDims.toString()!==n.toString())throw new Error("Ellipsis dimensions mismatch")}else if(t)this.hasEllipsis=!0,this.ellipsisDims=n;else throw new Error("Ellipsis must be specified in the LHS");for(let h=0;h<n.length;h++){let m=String.fromCharCode(48+h);l.addSymbol(m,p+h),this.addSymbol(m,i[o++],a)}}else l.addSymbol(d,p+(this.hasEllipsis?this.ellipsisDims.length-1:0)),this.addSymbol(d,i[o++],a)}),l}},Xi=e=>e+"_max",_s=(e,t,i,a)=>{let r=e.map(l=>l.length).map((l,d)=>I(`input${d}`,t,l)),s=k.size(a),n=U("output",t,a.length),o=[...i.symbolToInfo.keys()].filter(l=>!i.rhs.symbolToIndices.has(l)),u=l=>{let d=[],p="var prod = 1.0;",c="var sum = 0.0;",h="sum += prod;",m=[],_=[],w=[],g=[],f=i.symbolToInfo.size===i.rhs.symbolToIndices.size;i.symbolToInfo.forEach((y,b)=>{if(i.rhs.symbolToIndices.has(b)){let x=i.rhs.symbolToIndices.get(b)?.[0];x!==void 0&&i.lhs.forEach((v,S)=>{if(y.inputIndices.includes(S)){let T=v.symbolToIndices.get(b);if(T===void 0)throw new Error("Invalid symbol error");T.forEach(O=>{d.push(`${r[S].indicesSet(`input${S}Indices`,O,n.indicesGet("outputIndices",x))}`)})}})}else i.lhs.forEach((x,v)=>{if(y.inputIndices.includes(v)){let S=x.symbolToIndices.get(b);if(S===void 0)throw new Error("Invalid symbol error");S.forEach(T=>{m.push(`${r[v].indicesSet(`input${v}Indices`,T,`${b}`)}`)}),g.push(`prod *= ${r[v].getByIndices(`input${v}Indices`)};`)}}),_.push(`for(var ${b}: u32 = 0; ${b} < uniforms.${Xi(b)}; ${b}++) {`),w.push("}")});let $=f?[...d,`let sum = ${r.map((y,b)=>y.getByIndices(`input${b}Indices`)).join(" * ")};`]:[...d,c,..._,...m,p,...g,h,...w];return`
            ${l.registerUniforms(o.map(y=>({name:`${Xi(y)}`,type:"u32"}))).registerUniform("outputSize","u32").declareVariables(...r,n)}

            ${l.mainStart()}
            ${l.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
            var outputIndices = ${n.offsetToIndices("global_idx")};
            ${r.map((y,b)=>`var input${b}Indices: ${r[b].type.indices};`).join(`
`)}
            ${$.join(`
`)};
            ${n.setByOffset("global_idx","sum")};
          }`};return{name:"Einsum",shaderCache:{hint:i.equation,inputDependencies:e.map(()=>"rank")},getRunData:()=>{let l=o.filter(p=>i.symbolToInfo.has(p)).map(p=>({type:12,data:i.symbolToInfo.get(p)?.dimValue||0}));l.push({type:12,data:s});let d=e.map((p,c)=>[...q(p)]).reduce((p,c)=>p.concat(c),l);return d.push(...q(a)),{outputs:[{dims:a,dataType:t}],dispatchGroup:{x:Math.ceil(s/64)},programUniforms:d}},getShaderSource:u}},Cd=(e,t)=>{let i=new gs(e.inputs,t.equation),a=i.outputDims,r=e.inputs.map((s,n)=>s.dims);e.compute(_s(r,e.inputs[0].dataType,i,a))},Ad=e=>{let t=e.equation.replace(/\s+/g,"");return X({equation:t})}}),ys,Yi,ws,$s,Od,hh=C(()=>{W(),G(),F(),ys=e=>{if(!e||e.length!==2)throw new Error("Expand requires 2 input.");let t=e[0].dims,i=Array.from(e[1].getBigInt64Array(),Number),a=i.length<t.length?0:i.length-t.length,r=t.length<i.length?0:t.length-i.length;for(;a<i.length&&r<t.length;++a,++r)if(i[a]!==t[r]&&i[a]!==1&&t[r]!==1)throw new Error("Expand requires shape to be broadcastable to input")},Yi=(e,t)=>{let i=e.length-t.length,a=[];for(let r=0;r<i;++r)a.push(e[r]);for(let r=0;r<t.length;++r)a.push(t[r]===1?e[r+i]:t[r]);return a},ws=(e,t)=>e.length>t.length?Yi(e,t):Yi(t,e),$s=e=>{let t=e[0].dims,i=Array.from(e[1].getBigInt64Array(),Number),a=ws(t,i),r=e[0].dataType,s=r===9||k.size(t)===1,n=r===9||t.length>0&&t[t.length-1]%4===0?4:1,o=s||a.length>0&&a[a.length-1]%4===0?4:1,u=Math.ceil(k.size(a)/o),l=p=>{let c=I("input",r,t.length,n),h=U("output",r,a.length,o),m;if(r===9){let _=(w,g,f="")=>`
          let outputIndices${g} = ${h.offsetToIndices(`outputOffset + ${g}u`)};
          let offset${g} = ${c.broadcastedIndicesToOffset(`outputIndices${g}`,h)};
          let index${g} = offset${g} / 4u;
          let component${g} = offset${g} % 4u;
          ${w}[${g}] = ${f}(${c.getByOffset(`index${g}`)}[component${g}]);
        `;m=`
        let outputOffset = global_idx * ${o};
        var data = vec4<u32>(0);
        ${_("data",0,"u32")}
        ${_("data",1,"u32")}
        ${_("data",2,"u32")}
        ${_("data",3,"u32")}
        ${h.setByOffset("global_idx","data")}
      }`}else m=`
        let outputIndices = ${h.offsetToIndices(`global_idx * ${o}`)};
        let inputOffset = ${c.broadcastedIndicesToOffset("outputIndices",h)};
        let data = ${h.type.value}(${c.getByOffset(`inputOffset / ${n}`)});
        ${h.setByOffset("global_idx","data")}
      }`;return`
    ${p.registerUniform("vec_size","u32").declareVariables(c,h)}
    ${p.mainStart()}
    ${p.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.vec_size")}
    ${m}`},d=[{type:12,data:u},...q(t,a)];return{name:"Expand",shaderCache:{hint:`${a.length};${n}${o}`,inputDependencies:["rank"]},getShaderSource:l,getRunData:()=>({outputs:[{dims:a,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(u/64)},programUniforms:d})}},Od=e=>{ys(e.inputs),e.compute($s(e.inputs),{inputs:[0]})}}),bs,Bd,fh=C(()=>{W(),G(),F(),sr(),bs=e=>{let t=e[0].dataType,i=k.size(e[0].dims),a=k.size(e[1].dims),r=a%4===0,s=n=>{let o=I("x",t,[1],4),u=I("bias",t,[1],4),l=U("y",t,[1],4),d=[{name:"output_vec_size",type:"u32"},{name:"bias_size",type:"u32"}],p=h=>`
      let bias${h}_offset: u32 = (global_idx * 4 + ${h}) % uniforms.bias_size;
      let bias${h} = ${u.getByOffset(`bias${h}_offset / 4`)}[bias${h}_offset % 4];`,c=r?`
      let bias = ${u.getByOffset("global_idx % (uniforms.bias_size / 4)")};`:`${p(0)}${p(1)}${p(2)}${p(3)}
      let bias = ${o.type.value}(bias0, bias1, bias2, bias3);`;return`${n.registerUniforms(d).declareVariables(o,u,l)}

    ${Oa(pe(t))}

    ${n.mainStart(bt)}
      ${n.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_vec_size")}

      let x = ${o.getByOffset("global_idx")};
      ${c}
      let x_in = x + bias;
      ${l.setByOffset("global_idx",Ba("x_in"))}
    }`};return{name:"FastGeluWithBias",shaderCache:{hint:`${r}`,inputDependencies:["type","type"]},getShaderSource:s,getRunData:n=>({outputs:[{dims:n[0].dims,dataType:n[0].dataType}],programUniforms:[{type:12,data:Math.ceil(i/4)},{type:12,data:a}],dispatchGroup:{x:Math.ceil(i/bt/4)}})}},Bd=e=>{e.inputs.length<2||k.size(e.inputs[1].dims)===0?Jl(e):e.compute(bs(e.inputs))}}),vs,xs,Rd,Md,mh=C(()=>{W(),G(),ae(),F(),vs=e=>{if(!e||e.length!==2)throw new Error("Gather requires 2 inputs.")},xs=(e,t)=>{let i=e[0].dims,a=e[1].dims,r=i.length,s=k.normalizeAxis(t.axis,r),n=i.slice(0);n.splice(s,1,...a);let o=i[s],u=e[0].dataType===9?4:1,l=Math.ceil(k.size(n)/u),d=[{type:12,data:l},{type:6,data:o},{type:12,data:s},...q(e[0].dims,e[1].dims,n)],p=c=>{let h=I("data",e[0].dataType,e[0].dims.length,u),m=I("inputIndices",e[1].dataType,e[1].dims.length),_=U("output",e[0].dataType,n.length,u),w=f=>{let $=a.length,y=`var indicesIndices${f}  = ${m.type.indices}(0);`;for(let b=0;b<$;b++)y+=`${$>1?`indicesIndices${f}[${b}]`:`indicesIndices${f}`} = ${n.length>1?`outputIndices${f}[uniforms.axis + ${b}]`:`outputIndices${f}`};`;y+=`
          var idx${f} = ${m.getByIndices(`indicesIndices${f}`)};
          if (idx${f} < 0) {
            idx${f} = idx${f} + uniforms.axisDimLimit;
          }
          var dataIndices${f} : ${h.type.indices};
        `;for(let b=0,x=0;b<r;b++)b===s?(y+=`${r>1?`dataIndices${f}[${b}]`:`dataIndices${f}`} = u32(idx${f});`,x+=$):(y+=`${r>1?`dataIndices${f}[${b}]`:`dataIndices${f}`} = ${n.length>1?`outputIndices${f}[${x}]`:`outputIndices${f}`};`,x++);return y},g;if(e[0].dataType===9){let f=($,y,b="")=>`
          let outputIndices${y} = ${_.offsetToIndices(`outputOffset + ${y}u`)};
          ${w(y)};
          let offset${y} = ${h.indicesToOffset(`dataIndices${y}`)};
          let index${y} = offset${y} / 4u;
          let component${y} = offset${y} % 4u;
          ${$}[${y}] = ${b}(${h.getByOffset(`index${y}`)}[component${y}]);
        `;g=`
        let outputOffset = global_idx * ${u};
        var value = vec4<u32>(0);
        ${f("value",0,"u32")}
        ${f("value",1,"u32")}
        ${f("value",2,"u32")}
        ${f("value",3,"u32")}
        ${_.setByOffset("global_idx","value")}
      `}else g=`
      let outputIndices = ${_.offsetToIndices("global_idx")};
      ${w("")};
      let value = ${h.getByIndices("dataIndices")};
      ${_.setByOffset("global_idx","value")};
      `;return`
      ${c.registerUniform("outputSize","u32").registerUniform("axisDimLimit","i32").registerUniform("axis","u32").declareVariables(h,m,_)}
      ${c.mainStart()}
        ${c.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
        ${g}
      }`};return{name:"Gather",shaderCache:{hint:t.cacheKey,inputDependencies:["rank","rank"]},getRunData:()=>({outputs:[{dims:n,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(l/64)},programUniforms:d}),getShaderSource:p}},Rd=e=>X({axis:e.axis}),Md=(e,t)=>{let i=e.inputs;vs(i),e.compute(xs(e.inputs,t))}}),ks,Dd,Ud,gh=C(()=>{W(),G(),F(),ks=(e,t,i,a,r,s,n,o,u)=>{let l=[{type:12,data:s},{type:12,data:a},{type:12,data:r},{type:12,data:i},{type:12,data:n},{type:12,data:o},{type:12,data:u}],d=[s];l.push(...q(t.dims,d));let p=c=>{let h=I("indices_data",t.dataType,t.dims.length),m=U("input_slice_offsets_data",12,1,1),_=[h,m],w=[{name:"output_size",type:"u32"},{name:"batch_dims",type:"u32"},{name:"input_dims",type:"u32",length:r.length},{name:"sizes_from_slice_dims_data",type:"u32",length:i.length},{name:"num_slices_per_batch",type:"u32"},{name:"input_batch_stride",type:"u32"},{name:"num_slice_dims",type:"u32"}];return`
  ${c.registerUniforms(w).declareVariables(..._)}
  ${c.mainStart()}
    ${c.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
    let batch_idx = global_idx / uniforms.num_slices_per_batch;
    let base_offset = batch_idx * uniforms.input_batch_stride;

    let slice_indices_base_offset = global_idx * uniforms.num_slice_dims;
    var relative_slice_offset = 0;
    for (var dim_idx = 0u; dim_idx < uniforms.num_slice_dims; dim_idx ++) {
      var index = i32(indices_data[dim_idx + slice_indices_base_offset].x);
      let input_dim_idx = uniforms.batch_dims + dim_idx;
      if (index < 0) {
        ${r.length===1?"index += i32(uniforms.input_dims);":"index += i32(uniforms.input_dims[input_dim_idx]);"}
      }
      ${i.length===1?"relative_slice_offset += index * i32(uniforms.sizes_from_slice_dims_data);":"relative_slice_offset += index * i32(uniforms.sizes_from_slice_dims_data[dim_idx]);"}
    }

    input_slice_offsets_data[global_idx] =  base_offset + u32(relative_slice_offset);
  }`};return e.compute({name:"computeSliceOffsets",shaderCache:{hint:`${r.length}_${i.length}`,inputDependencies:["rank"]},getRunData:()=>({outputs:[{dims:d,dataType:e.inputs[1].dataType}],dispatchGroup:{x:Math.ceil(s/64)},programUniforms:l}),getShaderSource:p},{inputs:[t],outputs:[-1]})[0]},Dd=(e,t)=>{let i=e.inputs,a=i[0].dims,r=i[0].dataType,s=i[1].dims,n=s[s.length-1],o=k.sizeToDimension(s,s.length-1),u=k.sizeFromDimension(a,t.batchDims+n),l=k.sizeToDimension(a,t.batchDims),d=k.sizeFromDimension(a,t.batchDims),p=o/l,c=new Array(n),h=u;for(let y=0;y<n;++y)c[n-1-y]=h,h*=a[t.batchDims+n-1-y];let m=ks(e,i[1],c,t.batchDims,a,o,p,d,n),_=t.batchDims+n;if(_>a.length)throw new Error("last dimension of indices must not be larger than rank of input tensor");let w=s.slice(0,-1).concat(a.slice(_)),g=k.size(w),f=[{type:12,data:g},{type:12,data:u},...q(i[0].dims,m.dims,w)],$=y=>{let b=I("data",i[0].dataType,i[0].dims.length),x=I("slice_offsets",12,m.dims.length),v=U("output",i[0].dataType,w.length);return`
          ${y.registerUniform("output_size","u32").registerUniform("slice_size","u32").declareVariables(b,x,v)}
            ${y.mainStart()}
            ${y.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
          let slice_offset = slice_offsets[global_idx / uniforms.slice_size];
          output[global_idx] = data[u32(slice_offset) + global_idx % uniforms.slice_size];
        }`};e.compute({name:"GatherND",shaderCache:{hint:t.cacheKey,inputDependencies:["rank","rank"]},getRunData:()=>({outputs:[{dims:w,dataType:r}],dispatchGroup:{x:Math.ceil(g/64)},programUniforms:f}),getShaderSource:$},{inputs:[i[0],m]})},Ud=e=>({batchDims:e.batch_dims,cacheKey:""})}),Ss,Is,Pd,Nd,_h=C(()=>{W(),G(),ae(),F(),Ss=(e,t)=>{if(e.length<3||e.length>4)throw new Error("GatherBlockQuantized requires 3 or 4 inputs.");let i=k.normalizeAxis(t.quantizeAxis,e[0].dims.length),a=t.blockSize,r=e[0],s=e[2],n=e.length===4?e[3]:void 0;if(s.dims.length!==r.dims.length||!r.dims.map((o,u)=>u===i?Math.ceil(o/a)===s.dims[u]:o===s.dims[u]).reduce((o,u)=>o&&u,!0))throw new Error("Scales must have the same rank as the input tensor and the dims should match except on gatherAxis.");if(n){if(n.dataType!==r.dataType)throw new Error("Zero point must have the same data type as the input tensor.");if(n.dims.length!==s.dims.length||!n.dims.map((o,u)=>o===s.dims[u]).reduce((o,u)=>o&&u,!0))throw new Error("Zero point must have the same rank as the input tensor and the dims should match except on quantizeAxis.")}},Is=(e,t)=>{let i=e[0].dims,a=e[1].dims,r=i.length,s=k.normalizeAxis(t.gatherAxis,r),n=k.normalizeAxis(t.quantizeAxis,r),o=i.slice(0);o.splice(s,1,...a);let u=k.size(o),l=e[2].dataType,d=e[0].dataType===22,p=[{type:12,data:u},{type:12,data:n},{type:12,data:s},{type:12,data:t.blockSize},...q(...e.map((h,m)=>h.dims),o)],c=h=>{let m=I("data",e[0].dataType,e[0].dims.length),_=I("inputIndices",e[1].dataType,e[1].dims.length),w=I("scales",e[2].dataType,e[2].dims.length),g=e.length>3?I("zeroPoint",e[3].dataType,e[3].dims.length):void 0,f=U("output",l,o.length),$=[m,_,w];g&&$.push(g);let y=[{name:"output_size",type:"u32"},{name:"quantize_axis",type:"u32"},{name:"gather_axis",type:"u32"},{name:"block_size",type:"u32"}];return`
        ${h.registerUniforms(y).declareVariables(...$,f)}
        ${h.mainStart()}
        let output_indices = ${f.offsetToIndices("global_idx")};
        var indices_indices = ${_.type.indices}(0);
        ${a.length>1?`
          for (var i: u32 = 0; i < ${a.length}; i++) {
            let index = ${f.indicesGet("output_indices","uniforms.gather_axis + i")};
            ${_.indicesSet("indices_indices","i","index")};
          }`:`indices_indices = ${f.indicesGet("output_indices","uniforms.gather_axis")};`};
        var data_indices = ${m.type.indices}(0);
        for (var i: u32 = 0; i < uniforms.gather_axis; i++) {
          let index = ${f.indicesGet("output_indices","i")};
          ${m.indicesSet("data_indices","i","index")};
        }
        var index_from_indices = ${_.getByIndices("indices_indices")};
        if (index_from_indices < 0) {
          index_from_indices += ${i[s]};
        }
        ${m.indicesSet("data_indices","uniforms.gather_axis","u32(index_from_indices)")};
        for (var i = uniforms.gather_axis + 1; i < ${o.length}; i++) {
          let index = ${f.indicesGet("output_indices",`i + ${a.length} - 1`)};
          ${m.indicesSet("data_indices","i","index")};
        }
        let data_offset = ${m.indicesToOffset("data_indices")};
        let data_index = data_offset % 8;
        // Convert 4-bit packed data to 8-bit packed data.
        let packed_4bit_quantized_data = ${m.getByOffset("data_offset / 8")};
        let packed_8bit_quantized_data = (packed_4bit_quantized_data >> (4 * (data_index % 2))) & 0x0f0f0f0f;
        let quantized_data_vec = ${d?"unpack4xI8":"unpack4xU8"}(u32(packed_8bit_quantized_data));
        let quantized_data = quantized_data_vec[data_index / 2];
        var scale_indices = data_indices;
        let quantize_axis_index = ${w.indicesGet("data_indices","uniforms.quantize_axis")} / uniforms.block_size;
        ${w.indicesSet("scale_indices","uniforms.quantize_axis","quantize_axis_index")};
        var scale = ${w.getByIndices("scale_indices")};
        ${g?`
              let zero_point_indices = scale_indices;
              let zero_point_offset = ${g.indicesToOffset("zero_point_indices")};
              let zero_point_index = zero_point_offset % 8;
              let packed_4bit_zero_points = ${g.getByOffset("zero_point_offset / 8")};
              let packed_8bit_zero_points = (packed_4bit_zero_points >> (4 * (zero_point_index % 2))) & 0x0f0f0f0f;
              let zero_point_vec = ${d?"unpack4xI8":"unpack4xU8"}(u32(packed_8bit_zero_points));
              let zero_point = zero_point_vec[zero_point_index / 2];`:"var zero_point = 0"};
        let dequantized_data = ${pe(l)}(quantized_data - zero_point) * scale;
        ${f.setByOffset("global_idx","dequantized_data")};
    }`};return{name:"GatherBlockQuantized",shaderCache:{hint:`${t.cacheKey};${e.filter((h,m)=>m!==1).map(h=>h.dims.join("_")).join(";")}`,inputDependencies:Array.from({length:e.length},(h,m)=>"rank")},getRunData:()=>({outputs:[{dims:o,dataType:l}],dispatchGroup:{x:Math.ceil(u/64)},programUniforms:p}),getShaderSource:c}},Pd=(e,t)=>{let i=e.inputs;Ss(i,t),e.compute(Is(e.inputs,t))},Nd=e=>X({blockSize:e.blockSize,gatherAxis:e.gatherAxis,quantizeAxis:e.quantizeAxis})}),Ts,zs,qd,Vd,yh=C(()=>{W(),G(),ae(),F(),Ts=e=>{if(!e||e.length!==2)throw new Error("GatherElements requires 2 inputs.");if(e[0].dims.length<1)throw new Error("GatherElements requires that the data input be rank >= 1.");if(e[0].dims.length!==e[1].dims.length)throw new Error(`GatherElements requires that the data input and
                     indices input tensors be of same rank.`)},zs=(e,t)=>{let i=e[0].dims,a=e[0].dataType,r=i.length,s=e[1].dims,n=e[1].dataType,o=k.normalizeAxis(t.axis,r),u=i[o],l=s.slice(0),d=k.size(l),p=I("input",a,r),c=I("indicesInput",n,s.length),h=U("output",a,l.length),m=[{type:12,data:d},{type:6,data:u},{type:12,data:o}];return m.push(...q(i,s,l)),{name:"GatherElements",shaderCache:{inputDependencies:["rank","rank"]},getRunData:()=>({outputs:[{dims:l,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(d/64)},programUniforms:m}),getShaderSource:_=>`
      ${_.registerUniform("outputSize","u32").registerUniform("axisDimLimit","i32").registerUniform("axis","u32").declareVariables(p,c,h)}
      ${_.mainStart()}
      ${_.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}

      let outputIndices = ${h.offsetToIndices("global_idx")};

      var idx = ${c.getByOffset("global_idx")};
      if (idx < 0) {
        idx = idx + uniforms.axisDimLimit;
      }
      var inputIndices = ${p.type.indices}(outputIndices);
      ${p.indicesSet("inputIndices","uniforms.axis","u32(idx)")};
      let value = ${p.getByIndices("inputIndices")};

      ${h.setByOffset("global_idx","value")};
  }`}},qd=e=>X({axis:e.axis}),Vd=(e,t)=>{let i=e.inputs;Ts(i),e.compute(zs(e.inputs,t))}}),Es,Cs,Ld,Wd,wh=C(()=>{W(),G(),F(),Es=e=>{if(!e)throw new Error("Input is missing");if(e.length<2||e.length>3)throw new Error("Invaid input number.");if(e.length===3&&e[2].dims.length>2)throw new Error("Invalid input shape of C");if(e[0].dataType!==e[1].dataType||e.length===3&&e[0].dataType!==e[2].dataType)throw new Error("Input types are mismatched")},Cs=(e,t)=>{let i=e[0].dims.slice(),a=e[1].dims.slice(),[r,s,n]=qu.getShapeOfGemmResult(i,t.transA,a,t.transB,e.length===3?e[2].dims:void 0),o=[r,s];if(!o)throw new Error("Can't use gemm on the given tensors");let u=16,l=Math.ceil(s/u),d=Math.ceil(r/u),p=!0,c=k.size(o),h=[{type:12,data:p?l:c},{type:12,data:r},{type:12,data:s},{type:12,data:n},{type:1,data:t.alpha},{type:1,data:t.beta}],m=["type","type"];e.length===3&&(h.push(...q(e[2].dims)),m.push("rank")),h.push(...q(o));let _=g=>{let f="";t.transA&&t.transB?f="value += a[k * uniforms.M + m] * b[n * uniforms.K + k];":t.transA&&!t.transB?f="value += a[k * uniforms.M + m] * b[k * uniforms.N + n];":!t.transA&&t.transB?f="value += a[m * uniforms.K + k] * b[n * uniforms.K + k];":!t.transA&&!t.transB&&(f="value += a[m * uniforms.K + k] * b[k * uniforms.N + n];");let $=t.alpha===1?"":"value *= uniforms.alpha;",y=I("a",e[0].dataType,e[0].dims),b=I("b",e[1].dataType,e[1].dims),x=y.type.value,v=null,S=[y,b];e.length===3&&(v=I("c",e[2].dataType,e[2].dims.length),S.push(v));let T=U("output",e[0].dataType,o.length);S.push(T);let O=[{name:"output_size",type:"u32"},{name:"M",type:"u32"},{name:"N",type:"u32"},{name:"K",type:"u32"},{name:"alpha",type:"f32"},{name:"beta",type:"f32"}];return`
  ${g.registerUniforms(O).declareVariables(...S)}

  ${g.mainStart()}
    ${g.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}

    let m = global_idx / uniforms.N;
    let n = global_idx % uniforms.N;

    var value = ${x}(0);
    for (var k: u32 = 0u; k < uniforms.K; k++) {
      ${f}
    }

    ${$}
    ${v!=null?`let cOffset = ${v.broadcastedIndicesToOffset("vec2(m, n)",T)}; value += ${x}(uniforms.beta) * ${v.getByOffset("cOffset")};`:""}
    output[global_idx] = value;
  }`},w=g=>{let f=I("a",e[0].dataType,e[0].dims),$=I("b",e[1].dataType,e[1].dims),y=null,b=[f,$];e.length===3&&(y=I("c",e[2].dataType,e[2].dims.length),b.push(y));let x=U("output",e[0].dataType,o.length);b.push(x);let v=[{name:"num_tile_n",type:"u32"},{name:"M",type:"u32"},{name:"N",type:"u32"},{name:"K",type:"u32"},{name:"alpha",type:"f32"},{name:"beta",type:"f32"}],S="",T="";t.transA&&t.transB?(T=`
      var col = tile_row_start + local_id.x;
      var row = k_start + local_id.y;
      if (col < uniforms.M && row < uniforms.K) {
        tile_a[local_id.y][local_id.x] = a[row * uniforms.M + col];
      } else {
        tile_a[local_id.y][local_id.x] = ${f.type.value}(0);
      }

      col = k_start + local_id.x;
      row = tile_col_start + local_id.y;
      if (col < uniforms.K && row < uniforms.N) {
        tile_b[local_id.y][local_id.x] = b[row * uniforms.K + col];
      } else {
        tile_b[local_id.y][local_id.x] = ${$.type.value}(0);
      }
      `,S="value += tile_a[k][local_id.y] * tile_b[local_id.x][k];"):t.transA&&!t.transB?(T=`
      var col = tile_row_start + local_id.x;
      var row = k_start + local_id.y;
      if (col < uniforms.M && row < uniforms.K) {
        tile_a[local_id.y][local_id.x] = a[row * uniforms.M + col];
      } else {
        tile_a[local_id.y][local_id.x] = ${f.type.value}(0);
      }

      col = tile_col_start + local_id.x;
      row = k_start + local_id.y;
      if (col < uniforms.N && row < uniforms.K) {
        tile_b[local_id.y][local_id.x] = b[row * uniforms.N + col];
      } else {
        tile_b[local_id.y][local_id.x] = ${$.type.value}(0);
      }
      `,S="value += tile_a[k][local_id.y] * tile_b[k][local_id.x];"):!t.transA&&t.transB?(T=`
      var col = k_start + local_id.x;
      var row = tile_row_start + local_id.y;
      if (col < uniforms.K && row < uniforms.M) {
        tile_a[local_id.y][local_id.x] = a[row * uniforms.K + col];
      } else {
        tile_a[local_id.y][local_id.x] = ${f.type.value}(0);
      }

      col = k_start + local_id.x;
      row = tile_col_start + local_id.y;
      if (col < uniforms.K && row < uniforms.N) {
        tile_b[local_id.y][local_id.x] = b[row * uniforms.K + col];
      } else {
        tile_b[local_id.y][local_id.x] = ${$.type.value}(0);
      }
      `,S="value += tile_a[local_id.y][k] * tile_b[local_id.x][k];"):!t.transA&&!t.transB&&(T=`
      var col = k_start + local_id.x;
      var row = tile_row_start + local_id.y;
      if (col < uniforms.K && row < uniforms.M) {
        tile_a[local_id.y][local_id.x] = a[row * uniforms.K + col];
      } else {
        tile_a[local_id.y][local_id.x] = ${f.type.value}(0);
      }

      col = tile_col_start + local_id.x;
      row = k_start + local_id.y;
      if (col < uniforms.N && row < uniforms.K) {
        tile_b[local_id.y][local_id.x] = b[row * uniforms.N + col];
      } else {
        tile_b[local_id.y][local_id.x] = ${$.type.value}(0);
      }
      `,S="value += tile_a[local_id.y][k] * tile_b[k][local_id.x];");let O=t.alpha===1?"":"value *= uniforms.alpha;";return`
  ${g.registerUniforms(v).declareVariables(...b)}
  var<workgroup> tile_a: array<array<${f.type.storage}, ${u}>, ${u}>;
  var<workgroup> tile_b: array<array<${$.type.storage}, ${u}>, ${u}>;
  ${g.mainStart([u,u,1])}
    let tile_col_start = (workgroup_index % uniforms.num_tile_n) * ${u};
    let tile_row_start = (workgroup_index / uniforms.num_tile_n) * ${u};
    let num_tiles = (uniforms.K - 1) / ${u} + 1;
    var k_start = 0u;
    var value = ${x.type.value}(0);
    for (var t: u32 = 0u; t < num_tiles; t++) {
      ${T}
      k_start = k_start + ${u};
      workgroupBarrier();

      for (var k: u32 = 0u; k < ${u}; k++) {
        ${S}
      }
      workgroupBarrier();
    }

    ${O}
    let m = tile_row_start + local_id.y;
    let n = tile_col_start + local_id.x;
    ${y!=null?`let cOffset = ${y.broadcastedIndicesToOffset("vec2(m, n)",x)}; value += ${x.type.value}(uniforms.beta) * ${y.getByOffset("cOffset")};`:""}
    if (m < uniforms.M && n < uniforms.N) {
      output[m * uniforms.N + n] = value;
    }
  }`};return p?{name:"GemmShared",shaderCache:{hint:`${t.cacheKey}`,inputDependencies:m},getRunData:()=>({outputs:[{dims:o,dataType:e[0].dataType}],dispatchGroup:{x:l*d},programUniforms:h}),getShaderSource:w}:{name:"Gemm",shaderCache:{hint:`${t.cacheKey}`,inputDependencies:m},getRunData:()=>({outputs:[{dims:o,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(c/64)},programUniforms:h}),getShaderSource:_}},Ld=e=>{let t=e.transA,i=e.transB,a=e.alpha,r=e.beta;return{transA:t,transB:i,alpha:a,beta:r,cacheKey:`${e.transA};${e.transB};${e.alpha===1}`}},Wd=(e,t)=>{Es(e.inputs),e.compute(Cs(e.inputs,t))}}),Ee,Re,He,Fe,As,Os,Bs,Rs,Ms,Ds,Us,Ps,Gd,Hd,$h=C(()=>{W(),G(),ae(),F(),[Ee,Re,He,Fe]=[0,1,2,3],As=e=>{if(e[0].dims.length!==4)throw new Error("only 4-D tensor is supported.");if(e[0].dims.length!==e[1].dims.length)throw new Error("input dimensions must be equal to grid dimensions");if(e[0].dims.length-2!==e[1].dims[e[1].dims.length-1])throw new Error(`last dimension of grid must be equal to ${e[0].dims.length-2}`);if(e[0].dims[0]!==e[1].dims[0])throw new Error("grid batch size must match input batch size")},Os=`
  fn gs_get_cubic_coeffs(x: f32) -> vec4<f32> {
    let cubic_alpha = -0.75f;
    let x_abs = abs(x);
    var coeffs: vec4<f32>;
    coeffs[0] = (((cubic_alpha * (x_abs + 1) - 5 * cubic_alpha) * (x_abs + 1) + 8 * cubic_alpha) * (x_abs + 1) - 4 * cubic_alpha);
    coeffs[1] = (((cubic_alpha + 2) * x_abs - (cubic_alpha + 3)) * x_abs * x_abs + 1);
    coeffs[2] = (((cubic_alpha + 2) * (1 - x_abs) - (cubic_alpha + 3)) * (1 - x_abs) * (1 - x_abs) + 1);
    coeffs[3] = (((cubic_alpha * (2 - x_abs) - 5 * cubic_alpha) * (2 - x_abs) + 8 * cubic_alpha) * (2 - x_abs) - 4 * cubic_alpha);
    return coeffs;
  }
`,Bs=e=>`
  fn gs_bicubic_interpolate(p: mat4x4<${e}>, x: f32, y: f32) -> ${e} {
    var v: vec4<f32>;
    var coeffs = gs_get_cubic_coeffs(x);
    for (var i = 0; i < 4; i++) {
      v[i] = coeffs[0] * p[i][0] + coeffs[1] * p[i][1] + coeffs[2] * p[i][2] + coeffs[3] * p[i][3];
    }
    coeffs = gs_get_cubic_coeffs(y);
    let pixel = ${e}(coeffs[0] * v[0] + coeffs[1] * v[1] + coeffs[2] * v[2] + coeffs[3] * v[3]);
    return pixel;
  }
`,Rs=e=>`
  fn gs_denormalize(n: f32, length: i32) -> f32 {
    ${e.alignCorners===0?`
    // alignCorners: false => [-1, 1] to [-0.5, length - 0.5]
    return ((n + 1.0) * f32(length) - 1.0) / 2.0;
    `:`
    // alignCorners: true => [-1, 1] to [0, length - 1]
    return (n + 1.0) / 2.0 * (f32(length - 1));
    `}
  }
`,Ms=e=>`
  ${e.paddingMode==="reflection"?`
      fn gs_reflect(x: i32, x_min: f32, x_max: f32) -> u32 {
        var dx = 0.0;
        var fx = f32(x);
        let range = x_max - x_min;
        if (fx < x_min) {
          dx = x_min - fx;
          let n = u32(dx / range);
          let r = dx - f32(n) * range;
          if (n % 2 == 0) {
            fx = x_min + r;
          } else {
            fx = x_max - r;
          }
        } else if (fx > x_max) {
          dx = fx - x_max;
          let n = u32(dx / range);
          let r = dx - f32(n) * range;
          if (n % 2 == 0) {
            fx = x_max - r;
          } else {
            fx = x_min + r;
          }
        }
        return u32(fx);
      }`:""}
`,Ds=(e,t,i)=>`
  fn pixel_at_grid(r: i32, c: i32, H: i32, W: i32, batch: u32, channel: u32, border: vec4<f32>) -> ${t} {
     var pixel = ${t}(0);
     var indices = vec4<u32>(0);
     indices[${Ee}] = batch;
     indices[${Re}] = channel;`+(()=>{switch(i.paddingMode){case"zeros":return`
          if (r >= 0 && r < H && c >=0 && c < W) {
            indices[${He}] = u32(r);
            indices[${Fe}] = u32(c);
          } else {
            return ${t}(0);
          }
        `;case"border":return`
          indices[${He}] = u32(clamp(r, 0, H - 1));
          indices[${Fe}] = u32(clamp(c, 0, W - 1));
        `;case"reflection":return`
          indices[${He}] = gs_reflect(r, border[1], border[3]);
          indices[${Fe}] = gs_reflect(c, border[0], border[2]);
        `;default:throw new Error(`padding mode ${i.paddingMode} is not supported`)}})()+`
    return ${e.getByIndices("indices")};
  }
`,Us=(e,t,i)=>(()=>{switch(i.mode){case"nearest":return`
          let result = pixel_at_grid(i32(round(y)), i32(round(x)), H_in, W_in, indices[${Ee}], indices[${Re}], border);
        `;case"bilinear":return`
          let x1 = i32(floor(x));
          let y1 = i32(floor(y));
          let x2 = x1 + 1;
          let y2 = y1 + 1;

          let p11 = pixel_at_grid(y1, x1, H_in, W_in, indices[${Ee}], indices[${Re}], border);
          let p12 = pixel_at_grid(y1, x2, H_in, W_in, indices[${Ee}], indices[${Re}], border);
          let p21 = pixel_at_grid(y2, x1, H_in, W_in, indices[${Ee}], indices[${Re}], border);
          let p22 = pixel_at_grid(y2, x2, H_in, W_in, indices[${Ee}], indices[${Re}], border);

          let dx2 = ${t}(f32(x2) - x);
          let dx1 = ${t}(x - f32(x1));
          let dy2 = ${t}(f32(y2) - y);
          let dy1 = ${t}(y - f32(y1));
          let result = dy2 * (dx2 * p11 + dx1 * p12) + dy1 * (dx2 * p21 + dx1 * p22);
        `;case"bicubic":return`
          let x0 = i32(floor(x)) - 1;
          let y0 = i32(floor(y)) - 1;
          var p: mat4x4<${t}>;
          for (var h = 0; h < 4; h++) {
            for (var w = 0; w < 4; w++) {
              p[h][w] = pixel_at_grid(h + y0, w + x0, H_in, W_in, indices[${Ee}], indices[${Re}], border);
            }
          }

          let dx = x - f32(x0 + 1);
          let dy = y - f32(y0 + 1);
          let result = gs_bicubic_interpolate(p, dx, dy);
        `;default:throw new Error(`mode ${i.mode} is not supported`)}})()+`${e.setByOffset("global_idx","result")}`,Ps=(e,t)=>{let i=I("x",e[0].dataType,e[0].dims.length),a=[e[1].dims[0],e[1].dims[1],e[1].dims[2]],r=I("grid",e[1].dataType,a.length,2),s=[e[0].dims[0],e[0].dims[1],e[1].dims[1],e[1].dims[2]];t.format==="NHWC"&&(s=[e[0].dims[0],e[1].dims[1],e[1].dims[2],e[0].dims[3]],[Ee,Re,He,Fe]=[0,3,1,2]);let n=U("output",e[0].dataType,s.length),o=i.type.value,u=k.size(s),l=[{type:12,data:u},...q(e[0].dims,a,s)],d=p=>`
  ${p.registerUniform("output_size","u32").declareVariables(i,r,n)}
  ${Os}
  ${Bs(o)}
  ${Rs(t)}
  ${Ms(t)}
  ${Ds(i,o,t)}

  ${p.mainStart()}
    ${p.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
      let H_in = i32(uniforms.x_shape[${He}]);
      let W_in = i32(uniforms.x_shape[${Fe}]);

      ${t.alignCorners===0?`
      let x_min = -0.5;
      let x_max = f32(W_in) - 0.5;
      let y_min = -0.5;
      let y_max = f32(H_in) - 0.5;
      `:`
      let x_min = 0.0;
      let x_max = f32(W_in) - 1.0;
      let y_min = 0.0;
      let y_max = f32(H_in) - 1.0;
      `};
      let border = vec4<f32>(x_min, y_min, x_max, y_max);

      let indices = ${n.offsetToIndices("global_idx")};
      var grid_indices = vec3<u32>(indices[${Ee}], indices[${He}], indices[${Fe}]);
      let nxy = ${r.getByIndices("grid_indices")};
      var x = gs_denormalize(f32(nxy[0]), W_in);
      var y = gs_denormalize(f32(nxy[1]), H_in);

      ${Us(n,o,t)}
  }`;return{name:"GridSample",shaderCache:{hint:`${t.cacheKey}`,inputDependencies:["type","type"]},getRunData:p=>{let c=k.size(s);return{outputs:[{dims:s,dataType:p[0].dataType}],dispatchGroup:{x:Math.ceil(c/64)},programUniforms:l}},getShaderSource:d}},Gd=(e,t)=>{As(e.inputs),e.compute(Ps(e.inputs,t))},Hd=e=>X({alignCorners:e.align_corners,mode:e.mode,paddingMode:e.padding_mode,format:e.format})}),ce,Ns,Fd,Ji,qs,Pt,Kd,jd=C(()=>{W(),G(),ae(),ir(),nr(),F(),We(),ce=(e,t)=>e.length>t&&e[t].dims.length>0?e[t]:void 0,Ns=(e,t)=>{let i=e[0],a=ce(e,1),r=ce(e,2),s=ce(e,3),n=ce(e,4),o=ce(e,5),u=ce(e,6),l=ce(e,7);if(i.dims.length!==3&&i.dims.length!==5)throw new Error("Input query is expected to have 3 or 5 dimensions");let d=i.dims[0],p=i.dims[1],c=i.dims.length===3?i.dims[2]:t.numHeads*i.dims[4],h=p,m=0,_=0,w=Math.floor(c/t.numHeads);if(u&&l&&k.size(u.dims)&&k.size(l.dims)){if(u.dims.length!==4)throw new Error('Input "past_key" is expected to have 4 dimensions');if(u.dims[0]!==d||u.dims[1]!==t.numHeads||u.dims[3]!==w)throw new Error('Input "past_key" shape (batch_size, num_heads, past_sequence_length, head_size)');if(l.dims[0]!==d||l.dims[1]!==t.numHeads||l.dims[3]!==w)throw new Error('Input "past_value" shape (batch_size, num_heads, past_sequence_length, head_size)');if(u.dims[2]!==l.dims[2])throw new Error('Input "past_key" and "past_value" shall have same dim 2 (past_sequence_length)');if(l.dims.length!==4)throw new Error('Input "past_value" is expected to have 4 dimensions');m=u.dims[2],_=u.dims[2]}else if(u&&k.size(u.dims)||l&&k.size(l.dims))throw new Error('Input "past_key" and "past_value" shall be both present or both absent');let g;if(a&&k.size(a.dims)>0){if(i.dims.length!==3)throw new Error('Input "query" is expected to have 3 dimensions when key is given');if(a.dims.length<3||a.dims.length>5)throw new Error('Input "key" is expected to have 3, 4, or 5 dimensions');if(i.dims[0]!==a.dims[0])throw new Error('Input "query" and "key" shall have same dim 0 (batch size)');if(a.dims.length===3){if(a.dims[2]!==i.dims[2])throw new Error('Input "query" and "key" shall have same dim 2 (hidden_size)');g=2,h=a.dims[1]}else if(a.dims.length===5){if(a.dims[2]!==t.numHeads||a.dims[3]!==2||a.dims[4]!==w)throw new Error('Expect "key" shape (batch_size, kv_sequence_length, num_heads, 2, head_size) for packed kv');if(r)throw new Error('Expect "value" be none when "key" has packed kv format.');g=5,h=a.dims[1]}else{if(a.dims[1]!==t.numHeads||a.dims[3]!==w)throw new Error('Expect "key" shape (batch_size, num_heads, kv_sequence_length, head_size) for past_key');g=0,h=a.dims[2]}}else{if(i.dims.length!==5)throw new Error('Input "query" is expected to have 5 dimensions when key is empty');if(i.dims[2]!==t.numHeads||i.dims[3]!==3)throw new Error('Expect "query" shape (batch_size, kv_sequence_length, num_heads, 3, head_size) for packed kv');g=3}if(s&&k.size(s.dims)>0){if(s.dims.length!==1)throw new Error('Input "bias" is expected to have 1 dimension');if(a&&a.dims.length===5&&a.dims[3]===2)throw new Error("bias is not allowed for packed kv.")}let f=m+h,$=0;if(n&&k.size(n.dims)>0){$=8;let v=n.dims;throw v.length===1?v[0]===d?$=1:v[0]===3*d+2&&($=3):v.length===2&&v[0]===d&&v[1]===f&&($=5),$===8?new Error('Input "key_padding_mask" shape shall be (batch_size) or (batch_size, total_sequence_length)'):new Error("Mask not supported")}let y=!1,b=c;if(r&&k.size(r.dims)>0){if(r.dims.length!==3&&r.dims.length!==4)throw new Error('Input "value" is expected to have 3 or 4 dimensions');if(i.dims[0]!==r.dims[0])throw new Error('Input "query" and "value" shall have same dim 0 (batch_size)');if(r.dims.length===3){if(h!==r.dims[1])throw new Error('Input "key" and "value" shall have the same dim 1 (kv_sequence_length)');b=r.dims[2]}else{if(h!==r.dims[2])throw new Error('Input "key" and "value" shall have the same dim 2 (kv_sequence_length)');b=r.dims[1]*r.dims[3],y=!0}}let x=!1;if(n&&k.size(n.dims)>0)throw new Error("Key padding mask is not supported");if(o&&k.size(o.dims)>0){if(o.dims.length!==4)throw new Error('Input "attention_bias" is expected to have 4 dimensions');if(o.dims[0]!==d||o.dims[1]!==t.numHeads||o.dims[2]!==p||o.dims[3]!==f)throw new Error('Expect "attention_bias" shape (batch_size, num_heads, sequence_length, total_sequence_length)')}return{batchSize:d,sequenceLength:p,pastSequenceLength:m,kvSequenceLength:h,totalSequenceLength:f,maxSequenceLength:_,inputHiddenSize:0,hiddenSize:c,vHiddenSize:b,headSize:w,vHeadSize:Math.floor(b/t.numHeads),numHeads:t.numHeads,isUnidirectional:!1,pastPresentShareBuffer:!1,maskFilterValue:t.maskFilterValue,maskType:$,scale:t.scale,broadcastResPosBias:x,passPastInKv:y,qkvFormat:g}},Fd=e=>X({...e}),Ji=X({perm:[0,2,1,3]}),qs=(e,t,i,a,r,s,n)=>{let o=[a,r,s],u=k.size(o),l=[{type:12,data:u},{type:12,data:n},{type:12,data:s}],d=p=>{let c=U("qkv_with_bias",t.dataType,o),h=I("qkv",t.dataType,o),m=I("bias",i.dataType,o),_=[{name:"output_size",type:"u32"},{name:"bias_offset",type:"u32"},{name:"hidden_size",type:"u32"}];return`
  ${p.registerUniforms(_).declareVariables(h,m,c)}
  ${p.mainStart()}
    ${p.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
    let bias_offset_idx = (global_idx % uniforms.hidden_size) + uniforms.bias_offset;

    qkv_with_bias[global_idx] = qkv[global_idx] + bias[bias_offset_idx];
  }`};return e.compute({name:"MultiHeadAttentionAddBias",shaderCache:{inputDependencies:["type","type"]},getRunData:()=>({outputs:[{dims:o,dataType:t.dataType,gpuDataType:0}],dispatchGroup:{x:Math.ceil(u/64)},programUniforms:l}),getShaderSource:d},{inputs:[t,i],outputs:[-1]})[0]},Pt=(e,t,i,a,r,s,n,o)=>{let u=s;if(n&&k.size(n.dims)>0){if(a===1)throw new Error("AddBiasReshape is not implemented. Please export your model with packed QKV or KV");return u=qs(e,s,n,t,a,i*r,o),u=u.reshape([t,a,i,r]),i===1||a===1?u:e.compute(ge(u,Ji.perm),{inputs:[u],outputs:[-1]})[0]}else return s.dims.length===3&&(u=s.reshape([t,a,i,r])),i===1||a===1?u:e.compute(ge(u,Ji.perm),{inputs:[u],outputs:[-1]})[0]},Kd=(e,t)=>{let i=Ns(e.inputs,t),a=e.inputs[0],r=ce(e.inputs,1),s=ce(e.inputs,2),n=ce(e.inputs,3),o=ce(e.inputs,4),u=ce(e.inputs,5),l=ce(e.inputs,6),d=ce(e.inputs,7);if(a.dims.length===5)throw new Error("Packed QKV is not implemented");if(r?.dims.length===5)throw new Error("Packed KV is not implemented");let p=r&&s&&r.dims.length===4&&s.dims.length===4,c=Pt(e,i.batchSize,i.numHeads,i.sequenceLength,i.headSize,a,n,0);if(p)return Lt(e,c,r,s,o,void 0,l,d,u,i);if(!r||!s)throw new Error("key and value must be provided");let h=Pt(e,i.batchSize,i.numHeads,i.kvSequenceLength,i.headSize,r,n,i.hiddenSize),m=Pt(e,i.batchSize,i.numHeads,i.kvSequenceLength,i.vHeadSize,s,n,2*i.hiddenSize);Lt(e,c,h,m,o,void 0,l,d,u,i)}}),Vs,Ls,Ws,Gs,Pa,Zd,Qd,Xd=C(()=>{W(),G(),ae(),F(),Vs=e=>{if(!e||e.length<1)throw new Error("too few inputs")},Ls=(e,t)=>{let i=[],a=t.numOutputs;return e[1].dims[0]>0&&(e[1].getBigInt64Array().forEach(r=>i.push(Number(r))),a=i.length),X({numOutputs:a,axis:t.axis,splitSizes:i})},Ws=e=>`
fn calculateOutputIndex(index: u32) -> u32 {
    for (var i: u32 = 0u; i < ${e}u; i += 1u ) {
    if (index < ${N("uniforms.size_in_split_axis","i",e)}) {
        return i;
    }
    }
    return ${e}u;
}`,Gs=e=>{let t=e.length,i=[];for(let a=0;a<t;++a){let r=e[a].setByIndices("indices","input[global_idx]");t===1?i.push(r):a===0?i.push(`if (output_number == ${a}u) { ${r} }`):a===t-1?i.push(`else { ${r} }`):i.push(`else if (output_number == ${a}) { ${r} }`)}return`
      fn writeBufferData(output_number: u32, indices: ${e[0].type.indices}, global_idx: u32) {
        ${i.join(`
`)}
      }`},Pa=(e,t)=>{let i=e[0].dims,a=k.size(i),r=e[0].dataType,s=k.normalizeAxis(t.axis,i.length),n=new Array(t.numOutputs),o=I("input",r,i.length),u=new Array(t.numOutputs),l=[],d=[],p=0,c=[{type:12,data:a}];for(let m=0;m<t.numOutputs;m++){p+=t.splitSizes[m],u[m]=p;let _=i.slice();_[s]=t.splitSizes[m],d.push(_),n[m]=U(`output${m}`,r,_.length),l.push({dims:d[m],dataType:e[0].dataType})}c.push({type:12,data:u},...q(i,...d));let h=m=>`
  ${m.registerUniform("input_size","u32").registerUniform("size_in_split_axis","u32",u.length).declareVariables(o,...n)}
  ${Ws(u.length)}
  ${Gs(n)}

  ${m.mainStart()}
    ${m.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.input_size")}

    var indices = ${o.offsetToIndices("global_idx")};
    var index = ${o.indicesGet("indices",s)};
    let output_number = calculateOutputIndex(index);
    if (output_number != 0) {
      index -= ${N("uniforms.size_in_split_axis","output_number - 1u",u.length)};
      ${o.indicesSet("indices",s,"index")};
    }
    writeBufferData(output_number, indices, global_idx);
  }`;return{name:"Split",shaderCache:{hint:t.cacheKey,inputDependencies:["rank"]},getShaderSource:h,getRunData:()=>({outputs:l,dispatchGroup:{x:Math.ceil(a/64)},programUniforms:c})}},Zd=(e,t)=>{Vs(e.inputs);let i=e.inputs.length===1?t:Ls(e.inputs,t);e.compute(Pa(e.inputs,i),{inputs:[0]})},Qd=e=>{let t=e.axis,i=e.splitSizes,a=e.numOutputs<0?i.length:e.numOutputs;if(a!==i.length)throw new Error("numOutputs and splitSizes length must be equal");return X({axis:t,numOutputs:a,splitSizes:i})}}),Hs,fi,Yd,Jd=C(()=>{W(),G(),ae(),F(),Hs=(e,t)=>{let[i,a,r,s]=e,{numHeads:n,rotaryEmbeddingDim:o}=t;if(i.dims.length!==3&&i.dims.length!==4)throw new Error(`Input 'x' is expected to have 3 or 4 dimensions, got ${i.dims.length}`);if(!k.areEqual(a.dims,[])&&!k.areEqual(a.dims,[1])&&a.dims.length!==2)throw new Error(`Input 'position_ids' is expected to have 0, 1, or 2 dimensions, got ${a.dims.length}`);if(r.dims.length!==2)throw new Error(`Input 'cos_cache' is expected to have 2 dimensions, got ${r.dims.length}`);if(s.dims.length!==2)throw new Error(`Input 'sin_cache' is expected to have 2 dimensions, got ${s.dims.length}`);if(!k.areEqual(r.dims,s.dims))throw new Error("Inputs 'cos_cache' and 'sin_cache' are expected to have the same shape");if(o>0&&n===0)throw new Error("num_heads must be provided if rotary_embedding_dim is specified");let u=i.dims[0],l=i.dims[i.dims.length-2],d=r.dims[0],p=k.sizeFromDimension(i.dims,1)/l,c=o===0?r.dims[1]*2:p/n;if(o>c)throw new Error("rotary_embedding_dim must be less than or equal to head_size");if(a.dims.length===2){if(u!==a.dims[0])throw new Error(`Input 'position_ids' dimension 0 should be of size batch_size, got ${a.dims[0]}`);if(l!==a.dims[1])throw new Error(`Input 'position_ids' dimension 1 should be of size sequence_length, got ${a.dims[1]}`)}if(c/2!==r.dims[1]&&o/2!==r.dims[1])throw new Error(`Input 'cos_cache' dimension 1 should be same as head_size / 2 or rotary_embedding_dim / 2, got ${r.dims[1]}`);if(l>d)throw new Error("Updating cos_cache and sin_cache in RotaryEmbedding is not currently supported")},fi=(e,t)=>{let{interleaved:i,numHeads:a,rotaryEmbeddingDim:r,scale:s}=t,n=e[0].dims[0],o=k.sizeFromDimension(e[0].dims,1),u=e[0].dims[e[0].dims.length-2],l=o/u,d=e[2].dims[1],p=r===0?d*2:l/a,c=new Array(n,u,l/p,p-d),h=k.computeStrides(c),m=[{type:1,data:s},{type:12,data:c},{type:12,data:h},...e[0].dims.length===3?new Array({type:12,data:[o,l,p,1]}):[],...e[0].dims.length===4?new Array({type:12,data:[o,p,u*p,1]}):[],...q(e[0].dims,e[1].dims,e[2].dims,e[3].dims,e[0].dims)],_=w=>{let g=I("input",e[0].dataType,e[0].dims.length),f=I("position_ids",e[1].dataType,e[1].dims.length),$=I("cos_cache",e[2].dataType,e[2].dims.length),y=I("sin_cache",e[3].dataType,e[3].dims.length),b=U("output",e[0].dataType,e[0].dims.length);return w.registerUniforms([{name:"scale",type:"f32"},{name:"global_shape",type:"u32",length:c.length},{name:"global_strides",type:"u32",length:h.length},{name:"input_output_strides",type:"u32",length:h.length}]),`
        ${w.declareVariables(g,f,$,y,b)}

        ${w.mainStart(bt)}
          let half_rotary_emb_dim = uniforms.${$.name}_shape[1];
          let bsnh = global_idx / uniforms.global_strides % uniforms.global_shape;
          let size = uniforms.global_shape[0] * uniforms.global_strides[0];
          ${w.guardAgainstOutOfBoundsWorkgroupSizes("size")}

          if (bsnh[3] < half_rotary_emb_dim) {
            let position_ids_idx =
                ${f.broadcastedIndicesToOffset("bsnh.xy",U("",f.type.tensor,2))};
            let position_id =
                u32(${f.getByOffset("position_ids_idx")}) + select(0, bsnh[1], position_ids_idx == 0);
            let i = dot(bsnh, uniforms.input_output_strides) + select(0, bsnh[3], ${i});
            let j = i + select(half_rotary_emb_dim, 1, ${i});
            let re = ${g.getByOffset("i")} * ${$.get("position_id","bsnh[3]")} -
                ${g.getByOffset("j")} * ${y.get("position_id","bsnh[3]")};
            ${b.setByOffset("i","re")}
            let im = ${g.getByOffset("i")} * ${y.get("position_id","bsnh[3]")} +
                ${g.getByOffset("j")} * ${$.get("position_id","bsnh[3]")};
            ${b.setByOffset("j","im")}
          } else {
            let k = dot(bsnh, uniforms.input_output_strides) + half_rotary_emb_dim;
            ${b.setByOffset("k",g.getByOffset("k"))}
          }
        }`};return{name:"RotaryEmbedding",shaderCache:{hint:X({interleaved:i}).cacheKey,inputDependencies:["rank","rank","rank","rank"]},getShaderSource:_,getRunData:()=>({outputs:[{dims:e[0].dims,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(k.size(c)/bt)},programUniforms:m})}},Yd=(e,t)=>{Hs(e.inputs,t),e.compute(fi(e.inputs,t))}}),Fs,Ks,ea,js,ep,bh=C(()=>{ae(),W(),nr(),jd(),Xd(),We(),Jd(),F(),Fs=(e,t)=>{if(t.doRotary&&e.length<=7)throw new Error("cos_cache and sin_cache inputs are required if do_rotary is specified");let i=e[0],a=e[1],r=e[2],s=e[3],n=e[4];if(t.doRotary!==0&&e.length<=7)throw new Error("cos_cast and sin_cache are expected if do_rotary attribute is non-zero");if(t.localWindowSize!==-1)throw new Error("Local attention is not supported");if(t.softcap!==0)throw new Error("Softcap is not supported");if(t.rotaryInterleaved!==0)throw new Error("Rotary interleaved is not supported");if(t.smoothSoftmax)throw new Error("Smooth softmax is not supported");if(i.dims.length!==3&&i.dims.length!==5)throw new Error("Input query is expected to have 3 or 5 dimensions");let o=!1,u=i.dims[0],l=i.dims[1],d=i.dims.length===3?o?i.dims[2]/3:i.dims[2]:t.numHeads*i.dims[4],p=l,c=0,h=!a||a.dims.length===0,m=Math.floor(h?d/(t.numHeads+2*t.kvNumHeads):d/t.numHeads);h&&(d=m*t.numHeads);let _=s&&s.dims.length!==0,w=n&&n.dims.length!==0;if(_&&s.dims.length===4&&s.dims[0]===u&&s.dims[1]!==t.kvNumHeads&&s.dims[2]===t.kvNumHeads&&s.dims[3]===m)throw new Error("BSNH pastKey/pastValue is not supported");if(_&&w){if(s.dims.length!==4)throw new Error('Input "past_key" is expected to have 4 dimensions');if(n.dims.length!==4)throw new Error('Input "past_value" is expected to have 4 dimensions');c=s.dims[2]}else if(_||w)throw new Error('Input "past_key" and "past_value" shall be both present or both absent');let g=1;if(a&&a.dims.length>0){if(i.dims.length!==3)throw new Error('Input "query" is expected to have 3 dimensions when key is given');if(a.dims.length<3||a.dims.length>5)throw new Error('Input "key" is expected to have 3, 4, or 5 dimensions');if(i.dims[0]!==a.dims[0])throw new Error('Input "query" and "key" shall have same dim 0 (batch size)');if(a.dims.length===3){if(i.dims[2]%a.dims[2]!==0)throw new Error('Dimension 2 of "query" should be a multiple of "key"');p=a.dims[1]}else if(a.dims.length===5){if(a.dims[2]!==t.numHeads||a.dims[3]!==2||a.dims[4]!==m)throw new Error('Expect "key" shape (batch_size, kv_sequence_length, num_heads, 2, head_size) for packed kv');if(r)throw new Error('Expect "value" be none when "key" has packed kv format.');p=a.dims[1]}else{if(a.dims[1]!==t.numHeads||a.dims[3]!==m)throw new Error('Expect "key" shape (batch_size, num_heads, kv_sequence_length, head_size) for past_key');p=a.dims[2]}}else{if(i.dims.length!==3&&i.dims.length!==5)throw new Error('Input "query" is expected to have 3 or 5 dimensions when key is empty');if(i.dims.length===5&&(i.dims[2]!==t.numHeads||i.dims[3]!==3))throw new Error('Expect "query" shape (batch_size, kv_sequence_length, num_heads, 3, head_size) for packed kv');g=3}let f=0,$=!1,y=t.kvNumHeads?m*t.kvNumHeads:d;if(r&&r.dims.length>0){if(r.dims.length!==3&&r.dims.length!==4)throw new Error('Input "value" is expected to have 3 or 4 dimensions');if(i.dims[0]!==r.dims[0])throw new Error('Input "query" and "value" shall have same dim 0 (batch_size)');if(r.dims.length===3){if(p!==r.dims[1])throw new Error('Input "key" and "value" shall have the same dim 1 (kv_sequence_length)');y=r.dims[2]}else{if(p!==r.dims[2])throw new Error('Input "past_key" and "past_value" shall have the same dim 2 (kv_sequence_length)');y=r.dims[1]*r.dims[3],$=!0}}let b=e.length>4?e[5]:void 0;if(b&&b.dims.length!==1&&b.dims[0]!==u)throw new Error('Input "seqlens" is expected to have 1 dimension and the same dim 0 as batch_size');return{batchSize:u,sequenceLength:l,pastSequenceLength:c,kvSequenceLength:p,totalSequenceLength:-1,maxSequenceLength:-1,inputHiddenSize:0,hiddenSize:d,vHiddenSize:y,headSize:m,vHeadSize:Math.floor(y/t.kvNumHeads),numHeads:t.numHeads,kvNumHeads:t.kvNumHeads,nReps:t.numHeads/t.kvNumHeads,pastPresentShareBuffer:!1,maskType:f,scale:t.scale,broadcastResPosBias:!1,passPastInKv:$,qkvFormat:g}},Ks=X({perm:[0,2,1,3]}),ea=(e,t,i)=>{let a=t,r=i.kvNumHeads;return t.dims.length===3&&i.kvSequenceLength!==0&&(a=t.reshape([i.batchSize,i.kvSequenceLength,r,i.headSize]),a=e.compute(ge(a,Ks.perm),{inputs:[a],outputs:[-1]})[0]),a},js=(e,t,i,a)=>{let r=7,s=["type","type"],n=[e*t],o=e*t,u=[{type:12,data:o},{type:12,data:t},{type:12,data:e}],l=d=>{let p=I("seq_lens",i.dataType,i.dims),c=I("total_seq_lens",a.dataType,a.dims),h=U("pos_ids",r,n),m=[{name:"output_size",type:"u32"},{name:"sequence_length",type:"u32"},{name:"batch_size",type:"u32"}];return`
  ${d.registerUniforms(m).declareVariables(p,c,h)}
  ${d.mainStart()}
    ${d.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
    let total_sequence_length = u32(${c.getByOffset("0")});
    let is_subsequent_prompt = uniforms.sequence_length > 1 && uniforms.sequence_length != total_sequence_length;
    let is_first_prompt = !is_subsequent_prompt && uniforms.sequence_length == total_sequence_length;
    let batch_idx = global_idx / uniforms.sequence_length;
    let sequence_idx = i32(global_idx % uniforms.sequence_length);
    var pos_id: i32 = 0;
    let seqlen = ${p.getByOffset("batch_idx")};
    let total_seqlen = seqlen + 1;
    if (is_first_prompt) {
      if (sequence_idx < total_seqlen) {
        pos_id = sequence_idx;
      } else {
        pos_id = 1;
      }
      ${h.setByOffset("global_idx","pos_id")}
    } else if (is_subsequent_prompt) {
      let past_seqlen = total_seqlen - i32(uniforms.sequence_length);
      if (past_seqlen + sequence_idx < total_seqlen) {
        pos_id = past_seqlen + sequence_idx;
      } else {
        pos_id = 1;
      }
      ${h.setByOffset("global_idx","pos_id")}
    } else if (global_idx < uniforms.batch_size) {
      ${h.setByOffset("global_idx","seqlen")}
    };
  }
  `};return{name:"GeneratePositionIds",shaderCache:{hint:`${e};${t}`,inputDependencies:s},getRunData:()=>({outputs:[{dims:n,dataType:r}],dispatchGroup:{x:Math.ceil(o/64)},programUniforms:u}),getShaderSource:l}},ep=(e,t)=>{let i=Fs(e.inputs,t);if(e.inputs[0].dims.length===5)throw new Error("Packed QKV is not implemented");if(e.inputs[1]?.dims.length===5)throw new Error("Packed KV is not implemented");let a=e.inputs[0],r=e.inputs[1]&&e.inputs[1].dims.length>0?e.inputs[1]:void 0,s=e.inputs[2]&&e.inputs[2].dims.length>0?e.inputs[2]:void 0,n=e.inputs[3]&&e.inputs[3].dims.length!==0?e.inputs[3]:void 0,o=e.inputs[4]&&e.inputs[4].dims.length!==0?e.inputs[4]:void 0,u=e.inputs.length>4?e.inputs[5]:void 0,l=e.inputs.length>5?e.inputs[6]:void 0,d=i.kvNumHeads?i.kvNumHeads:i.numHeads,p=X({axis:2,numOutputs:3,splitSizes:[i.numHeads*i.headSize,d*i.headSize,d*i.headSize]}),[c,h,m]=!r&&!s?e.compute(Pa([a],p),{inputs:[a],outputs:[-1,-1,-1]}):[a,r,s],_,w;if(t.doRotary){let y=e.compute(js(i.batchSize,i.sequenceLength,u,l),{inputs:[u,l],outputs:[-1]})[0],b=e.inputs[7],x=e.inputs[8],v=X({interleaved:t.rotaryInterleaved!==0,numHeads:i.numHeads,rotaryEmbeddingDim:0,scale:t.scale}),S=[c,y,b,x],T=[-1];_=e.compute(fi(S,v),{inputs:S,outputs:T})[0],S.splice(0,1,h);let O=X({interleaved:t.rotaryInterleaved!==0,numHeads:i.kvNumHeads,rotaryEmbeddingDim:0,scale:t.scale});w=e.compute(fi(S,O),{inputs:S,outputs:T})[0]}let g=Pt(e,i.batchSize,i.numHeads,i.sequenceLength,i.headSize,t.doRotary?_:c,void 0,0),f=ea(e,t.doRotary?w:h,i),$=ea(e,m,i);Lt(e,g,f,$,void 0,void 0,n,o,void 0,i,u,l)}}),ta,Zs,Qs,tp,vh=C(()=>{W(),G(),We(),F(),ta=(e,t,i,a,r,s,n,o)=>{let u=ie(s),l=u===1?"f32":`vec${u}f`,d=u===1?"vec2f":`mat2x${u}f`,p=r*n,c=64;p===1&&(c=256);let h=[r,n,s/u],m=[r,n,2],_=["rank","type","type"],w=[];w.push(...q(h,m));let g=f=>{let $=I("x",t.dataType,3,u),y=I("scale",i.dataType,i.dims),b=I("bias",a.dataType,a.dims),x=U("output",1,3,2),v=[$,y,b,x];return`
  var<workgroup> workgroup_shared : array<${d}, ${c}>;
  const workgroup_size = ${c}u;
  ${f.declareVariables(...v)}
  ${f.mainStart(c)}
    let batch = workgroup_index / uniforms.x_shape[1];
    let channel = workgroup_index % uniforms.x_shape[1];
    let hight = uniforms.x_shape[2];
    // initialize workgroup memory
    var sum = ${l}(0);
    var squared_sum = ${l}(0);
    for (var h = local_idx; h < hight; h += workgroup_size) {
      let value = ${l}(${$.get("batch","channel","h")});
      sum += value;
      squared_sum += value * value;
    }
    workgroup_shared[local_idx] = ${d}(sum, squared_sum);
    workgroupBarrier();

    for (var currSize = workgroup_size >> 1;  currSize > 0; currSize = currSize >> 1) {
      if (local_idx < currSize) {
        workgroup_shared[local_idx] = workgroup_shared[local_idx] + workgroup_shared[local_idx + currSize];
      }
      workgroupBarrier();
    }
    if (local_idx == 0) {
      let sum_final = ${Le("workgroup_shared[0][0]",u)} / f32(hight * ${u});
      let squared_sum_final = ${Le("workgroup_shared[0][1]",u)} / f32(hight * ${u});

      let inv_std_dev = inverseSqrt(squared_sum_final - sum_final * sum_final + f32(${o}));
      let channel_scale = inv_std_dev * f32(scale[channel]);
      let channel_shift = f32(bias[channel]) - sum_final * channel_scale;
      output[workgroup_index] = vec2f(channel_scale, channel_shift);
    }
  }`};return e.compute({name:"InstanceNormComputeChannelScaleShift",shaderCache:{hint:`${u};${o};${c}`,inputDependencies:_},getRunData:()=>({outputs:[{dims:m,dataType:1}],dispatchGroup:{x:p},programUniforms:w}),getShaderSource:g},{inputs:[t,i,a],outputs:[-1]})[0]},Zs=(e,t,i)=>{let a=t[0].dims,r=a,s=2,n=a[0],o=a[1],u=k.sizeFromDimension(a,s),l=ie(u),d=k.size(r)/l,p=ta(e,t[0],t[1],t[2],n,u,o,i.epsilon),c=[n,o,u/l],h=[n,o],m=["type","none"],_=w=>{let g=I("x",t[0].dataType,c.length,l),f=I("scale_shift",1,h.length,2),$=U("output",t[0].dataType,c.length,l),y=[g,f,$];return`
  ${w.registerUniform("output_size","u32").declareVariables(...y)}
  ${w.mainStart()}
  ${w.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
      let outputIndices = ${$.offsetToIndices("global_idx")};
      let batch = outputIndices[0];
      let channel = outputIndices[1];
      let scale_shift = ${f.getByIndices("vec2<u32>(batch, channel)")};
      let value = ${g.getByOffset("global_idx")} * ${$.type.value}(scale_shift.x) + ${$.type.value}(scale_shift.y);
      ${$.setByOffset("global_idx","value")};
  }`};e.compute({name:"InstanceNormalization",shaderCache:{hint:`${l}`,inputDependencies:m},getRunData:()=>({outputs:[{dims:r,dataType:t[0].dataType}],dispatchGroup:{x:Math.ceil(d/64)},programUniforms:[{type:12,data:d},...q(c,h,c)]}),getShaderSource:_},{inputs:[t[0],p]})},Qs=(e,t,i)=>{let a=t[0].dims,r=a,s=a[0],n=a[a.length-1],o=k.sizeFromDimension(a,1)/n,u=ie(n),l=k.size(r)/u,d=[{type:12,data:o},{type:12,data:Math.floor(n/u)}],p=["type","type"],c=!1,h=[0,a.length-1];for(let g=0;g<a.length-2;g++)c=c||a[g+1]!==1,h.push(g+1);c=c&&a[a.length-1]!==1;let m=c?e.compute(ge(e.inputs[0],h),{inputs:[e.inputs[0]],outputs:[-1]})[0]:e.inputs[0].reshape(Array.from({length:a.length},(g,f)=>a[h[f]])),_=ta(e,m,t[1],t[2],s,o,n,i.epsilon),w=g=>{let f=se(t[0].dataType),$=u===1?"vec2f":`mat${u}x2f`,y=v=>{let S=v===0?"x":"y",T=u===1?"f32":`vec${u}f`;switch(u){case 1:return`${f}(${T}(scale.${S}))`;case 2:return`vec2<${f}>(${T}(scale[0].${S}, scale[1].${S}))`;case 4:return`vec4<${f}>(${T}(scale[0].${S}, scale[1].${S}, scale[2].${S}, scale[3].${S}))`;default:throw new Error(`Not supported compoents ${u}`)}},b=I("input",t[0].dataType,t[0].dims,u),x=U("output",t[0].dataType,r,u);return`
  @group(0) @binding(0) var<storage, read> input : array<${b.type.storage}>;
  @group(0) @binding(1) var<storage, read> scale_input : array<${$}>;
  @group(0) @binding(2) var<storage, read_write> output : array<${x.type.storage}>;
  struct Uniforms {H: u32, C : u32};
  @group(0) @binding(3) var<uniform> uniforms: Uniforms;

  ${g.mainStart()}
    let current_image_number = global_idx / (uniforms.C * uniforms.H);
    let current_channel_number = global_idx % uniforms.C;

    let scale_offset = current_image_number * uniforms.C + current_channel_number;
    let scale = scale_input[scale_offset];
    output[global_idx] = fma(input[global_idx], ${y(0)}, ${y(1)});
  }`};e.compute({name:"InstanceNormalizationNHWC",shaderCache:{hint:`${u}`,inputDependencies:p},getRunData:()=>({outputs:[{dims:r,dataType:t[0].dataType}],dispatchGroup:{x:Math.ceil(l/64)},programUniforms:d}),getShaderSource:w},{inputs:[t[0],_]})},tp=(e,t)=>{t.format==="NHWC"?Qs(e,e.inputs,t):Zs(e,e.inputs,t)}}),Xs,Ys,ip,xh=C(()=>{W(),G(),F(),Xs=e=>{if(!e||e.length<2)throw new Error("layerNorm requires at least 2 inputs.")},Ys=(e,t,i)=>{let a=t.simplified,r=e[0].dims,s=e[1],n=!a&&e[2],o=r,u=k.normalizeAxis(t.axis,r.length),l=k.sizeToDimension(r,u),d=k.sizeFromDimension(r,u),p=k.size(s.dims),c=n?k.size(n.dims):0;if(p!==d||n&&c!==d)throw new Error(`Size of X.shape()[axis:] == ${d}.
       Size of scale and bias (if provided) must match this.
       Got scale size of ${p} and bias size of ${c}`);let h=[];for(let b=0;b<r.length;++b)b<u?h.push(r[b]):h.push(1);let m=ie(d),_=["type","type"],w=[{type:12,data:l},{type:1,data:d},{type:12,data:Math.floor(d/m)},{type:1,data:t.epsilon}];n&&_.push("type");let g=i>1,f=i>2,$=b=>{let x=se(e[0].dataType),v=[I("x",e[0].dataType,e[0].dims,m),I("scale",s.dataType,s.dims,m)];n&&v.push(I("bias",n.dataType,n.dims,m)),v.push(U("output",e[0].dataType,o,m)),g&&v.push(U("mean_data_output",1,h)),f&&v.push(U("inv_std_output",1,h));let S=[{name:"norm_count",type:"u32"},{name:"norm_size",type:"f32"},{name:"norm_size_vectorized",type:"u32"},{name:"epsilon",type:"f32"}];return`
  ${b.registerUniforms(S).declareVariables(...v)}
  ${b.mainStart()}
    ${b.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.norm_count")}
    let offset = global_idx * uniforms.norm_size_vectorized;
    var mean_vector = ${Ea("f32",m)};
    var mean_square_vector = ${Ea("f32",m)};

    for (var h: u32 = 0u; h < uniforms.norm_size_vectorized; h++) {
      let value = ${mt(x,m,"x[h + offset]")};
      mean_vector += value;
      mean_square_vector += value * value;
    }
    let mean = ${Le("mean_vector",m)} / uniforms.norm_size;
    let inv_std_dev = inverseSqrt(${Le("mean_square_vector",m)} / uniforms.norm_size ${a?"":"- mean * mean"} + uniforms.epsilon);

    for (var j: u32 = 0; j < uniforms.norm_size_vectorized; j++) {
      let f32input = ${mt(x,m,"x[j + offset]")};
      let f32scale = ${mt(x,m,"scale[j]")};
      output[j + offset] = ${v[0].type.value}((f32input ${a?"":"- mean"}) * inv_std_dev * f32scale
        ${n?`+ ${mt(x,m,"bias[j]")}`:""}
      );
    }

    ${g?"mean_data_output[global_idx] = mean":""};
    ${f?"inv_std_output[global_idx] = inv_std_dev":""};
  }`},y=[{dims:o,dataType:e[0].dataType}];return g&&y.push({dims:h,dataType:1}),f&&y.push({dims:h,dataType:1}),{name:"LayerNormalization",shaderCache:{hint:`${m};${i};${a}`,inputDependencies:_},getRunData:()=>({outputs:y,dispatchGroup:{x:Math.ceil(l/64)},programUniforms:w}),getShaderSource:$}},ip=(e,t)=>{Xs(e.inputs),e.compute(Ys(e.inputs,t,e.outputCount))}}),Js,ap,kh=C(()=>{G(),dr(),pr(),Js=e=>{if(!e||e.length!==2)throw new Error("MatMul requires 2 inputs.");if(e[0].dims[e[0].dims.length-1]!==e[1].dims[e[1].dims.length-2])throw new Error("shared dimension does not match.")},ap=e=>{Js(e.inputs);let t=$t.calcShape(e.inputs[0].dims,e.inputs[1].dims,!0);if(!t)throw new Error("Can't use matmul on the given tensors");let i=t[t.length-1],a=e.inputs[0].dims[e.inputs[0].dims.length-1];if(i<8&&a<8)e.compute(lr(e.inputs,{activation:""},t));else{let r=t[t.length-2],s=k.size(e.inputs[0].dims.slice(0,-2)),n=k.size(e.inputs[1].dims.slice(0,-2));if(s!==1&&r===1&&n===1){let o=e.inputs[0].reshape([1,s,a]),u=e.inputs[1].reshape([1,a,i]),l=[1,s,i],d=[o,u];e.compute(hi(d,{activation:""},t,l),{inputs:d})}else e.compute(hi(e.inputs,{activation:""},t))}}}),eo,to,io,rp,np,Sh=C(()=>{W(),G(),ae(),F(),eo=(e,t)=>{if(e.length<3||e.length>4)throw new Error("MatMulNBits requires 3 or 4 inputs");let i=e[0],a=i.dims.length;if(i.dims[a-1]!==t.k)throw new Error("The last dim of input shape does not match the k value");let r=Math.floor((t.k+t.blockSize-1)/t.blockSize),s=t.blockSize/8*t.bits,n=e[1];if(!k.areEqual(n.dims,[t.n,r,s]))throw new Error("The second inputs must be 3D tensor with shape N X nBlocksPerCol X blobSize");let o=e[2].dims;if(k.size(o)!==t.n*r)throw new Error("scales input size error.");if(e.length===4){let u=e[3].dims,l=t.n*(t.bits===8?r:Math.floor((r*t.bits+7)/8));if(k.size(u)!==l)throw new Error("zeroPoints input size error.")}},to=(e,t)=>{let i=e[0].dims,a=i.length,r=i[a-2],s=t.k,n=t.n,o=i.slice(0,a-2),u=k.size(o),l=e[1].dims[2]/4,d=e[0].dataType,p=ie(t.k),c=ie(l),h=ie(n),m=o.concat([r,n]),_=r>1&&n/h%2===0?2:1,w=k.size(m)/h/_,g=64,f=[],$=[u,r,s/p],y=k.convertShape(e[1].dims).slice();y.splice(-1,1,l/c),f.push(...q($)),f.push(...q(y)),f.push(...q(e[2].dims)),e.length===4&&f.push(...q(k.convertShape(e[3].dims)));let b=[u,r,n/h];f.push(...q(b));let x=v=>{let S=$.length,T=I("a",e[0].dataType,S,p),O=I("b",12,y.length,c),V=I("scales",e[2].dataType,e[2].dims.length),P=[T,O,V],L=e.length===4?I("zero_points",12,e[3].dims.length):void 0;L&&P.push(L);let M=b.length,E=U("output",e[0].dataType,M,h),B=se(e[0].dataType),R=(()=>{switch(p){case 1:return`array<${B}, 8>`;case 2:return`mat4x2<${B}>`;case 4:return`mat2x4<${B}>`;default:throw new Error(`${p}-component is not supported.`)}})(),K=()=>{let z=`
          // reuse a data
            var input_offset = ${T.indicesToOffset(`${T.type.indices}(batch, row, word_offset)`)};
            var a_data: ${R};
            for (var j: u32 = 0; j < ${8/p}; j++) {
              a_data[j] = ${T.getByOffset("input_offset")};
              input_offset++;
            }
          `;for(let A=0;A<h*_;A++)z+=`
            b_value = ${c===1?`b${A}_data`:`b${A}_data[i]`};
            b_value_lower = unpack4xU8(b_value & b_mask);
            b_value_upper = unpack4xU8((b_value >> 4) & b_mask);
            b_quantized_values = ${R}(${Array.from({length:4},(H,Y)=>`${B}(b_value_lower[${Y}]), ${B}(b_value_upper[${Y}])`).join(", ")});
            b_dequantized_values = ${p===1?`${R}(${Array.from({length:8},(H,Y)=>`(b_quantized_values[${Y}] - ${L?`zero_point${A}`:"zero_point"}) * scale${A}`).join(", ")});`:`(b_quantized_values - ${R}(${Array(8).fill(`${L?`zero_point${A}`:"zero_point"}`).join(",")})) * scale${A};`};
            workgroup_shared[local_id.x * ${_} + ${Math.floor(A/h)}]${h>1?`[${A%h}]`:""} += ${Array.from({length:8/p},(H,Y)=>`${p===1?`a_data[${Y}] * b_dequantized_values[${Y}]`:`dot(a_data[${Y}], b_dequantized_values[${Y}])`}`).join(" + ")};
          `;return z},D=()=>{let z=`
            var col_index = col * ${h};
            ${L?`
            let zero_point_bytes_per_col = (nBlocksPerCol + 1) / 2;
            var zero_point_byte_count: u32;
            var zero_point_word_index: u32;
            var zero_point_byte_offset: u32;
            let zero_point_nibble_offset: u32 = block & 0x1u;
            var zero_point_bits_offset: u32;
            var zero_point_word: u32;`:`
            // The default zero point is 8 for unsigned 4-bit quantization.
            let zero_point = ${B}(8);`}
            `;for(let A=0;A<h*_;A++)z+=`
            let scale${A} = ${V.getByOffset("col_index * nBlocksPerCol + block")};
            ${L?`
            zero_point_byte_count = col_index * zero_point_bytes_per_col + (block >> 0x1u);
            zero_point_word_index = zero_point_byte_count >> 0x2u;
            zero_point_byte_offset = zero_point_byte_count & 0x3u;
            zero_point_bits_offset = (zero_point_byte_offset << 3) + (zero_point_nibble_offset << 2);
            zero_point_word = ${L.getByOffset("zero_point_word_index")} >> zero_point_bits_offset;
            let zero_point${A} = ${B}((zero_point_word) & 0xFu);`:""}
            col_index += 1;`;return z},j=()=>{let z=`col_index = col * ${h};`;for(let A=0;A<h*_;A++)z+=`
            let b${A}_data = ${O.getByIndices(`${O.type.indices}(col_index, block, word)`)};
            col_index += 1;`;return z+=`
            var b_value: u32;
            let b_mask: u32 = 0x0F0F0F0Fu;
            var b_value_lower: vec4<u32>;
            var b_value_upper: vec4<u32>;
            var b_quantized_values: ${R};
            var b_dequantized_values: ${R};`,z};return`
        var<workgroup> workgroup_shared: array<${E.type.value}, ${_*g}>;
        ${v.declareVariables(...P,E)}
        ${v.mainStart([g,1,1])}
          let output_indices = ${E.offsetToIndices(`(global_idx / ${g}) * ${_}`)};
          let col = output_indices[2];
          let row = output_indices[1];
          let batch = output_indices[0];
          let nBlocksPerCol = uniforms.b_shape[1];

          for (var block = local_id.x; block < nBlocksPerCol; block += ${g}) {
            //process one block
            var word_offset: u32 = block * ${t.blockSize/p};
            ${D()}
            for (var word: u32 = 0; word < ${l}; word += ${c}) {
              ${j()}
              for (var i: u32 = 0; i < ${c}; i++) {
                ${K()}
                word_offset += ${8/p};
              }
            }
          }
          workgroupBarrier();

          if (local_id.x < ${_}) {
            var output_value: ${E.type.value} = ${E.type.value}(0);
            var workgroup_shared_offset: u32 = local_id.x;
            for (var b: u32 = 0u; b < ${g}u; b++) {
              output_value += workgroup_shared[workgroup_shared_offset];
              workgroup_shared_offset += ${_};
            }
            ${E.setByIndices(`${E.type.indices}(batch, row, col + local_id.x)`,"output_value")};
          }
        }`};return{name:"MatMulNBits",shaderCache:{hint:`${t.blockSize};${t.bits};${p};${c};${h};${_};${g}`,inputDependencies:Array(e.length).fill("rank")},getRunData:()=>({outputs:[{dims:m,dataType:d}],dispatchGroup:{x:w},programUniforms:f}),getShaderSource:x}},io=(e,t)=>{let i=e[0].dims,a=i.length,r=i[a-2],s=t.k,n=t.n,o=i.slice(0,a-2),u=k.size(o),l=e[1].dims[2]/4,d=e[0].dataType,p=ie(t.k),c=ie(l),h=o.concat([r,n]),m=128,_=n%8===0?8:n%4===0?4:1,w=m/_,g=w*c*8,f=g/p,$=g/t.blockSize,y=k.size(h)/_,b=[],x=[u,r,s/p],v=k.convertShape(e[1].dims).slice();v.splice(-1,1,l/c),b.push(...q(x)),b.push(...q(v)),b.push(...q(e[2].dims)),e.length===4&&b.push(...q(k.convertShape(e[3].dims)));let S=[u,r,n];b.push(...q(S));let T=O=>{let V=x.length,P=I("a",e[0].dataType,V,p),L=I("b",12,v.length,c),M=I("scales",e[2].dataType,e[2].dims.length),E=[P,L,M],B=e.length===4?I("zero_points",12,e[3].dims.length):void 0;B&&E.push(B);let R=S.length,K=U("output",e[0].dataType,R),D=se(e[0].dataType),j=()=>{switch(p){case 1:return`
          let a_data0 = vec4<${D}>(sub_a[word_offset], sub_a[word_offset + 1], sub_a[word_offset + 2], sub_a[word_offset + 3]);
          let a_data1 = vec4<${D}>(sub_a[word_offset + 4], sub_a[word_offset + 5], sub_a[word_offset + 6], sub_a[word_offset + 7]);`;case 2:return`
          let a_data0 = vec4<${D}>(sub_a[word_offset], sub_a[word_offset + 1]);
          let a_data1 = vec4<${D}>(sub_a[word_offset + 2], sub_a[word_offset + 3]);`;case 4:return`
          let a_data0 = sub_a[word_offset];
          let a_data1 = sub_a[word_offset + 1];`;default:throw new Error(`${p}-component is not supported.`)}};return`
        var<workgroup> sub_a: array<${P.type.value}, ${f}>;
        var<workgroup> inter_results: array<array<${K.type.value}, ${w}>, ${_}>;
        ${O.declareVariables(...E,K)}
        ${O.mainStart([w,_,1])}
          let output_indices = ${K.offsetToIndices(`workgroup_index * ${_}`)};
          let col = output_indices[2];
          let row = output_indices[1];
          let batch = output_indices[0];
          let n_blocks_per_col = uniforms.b_shape[1];
          let num_tiles =  (n_blocks_per_col - 1) / ${$} + 1;

          // Loop over shared dimension.
          for (var tile: u32 = 0; tile < num_tiles; tile += 1) {
            let a_col_start = tile * ${f};
            // load one tile A data into shared memory.
            for (var a_offset = local_idx; a_offset < ${f}; a_offset += ${m})
            {
              let a_col = a_col_start + a_offset;
              if (a_col < uniforms.a_shape[2])
              {
                sub_a[a_offset] = ${P.getByIndices(`${P.type.indices}(batch, row, a_col)`)};
              } else {
                sub_a[a_offset] = ${P.type.value}(0);
              }
            }
            workgroupBarrier();

            // each thread process one block
            let b_row = col + local_id.y;
            let block = tile * ${$} + local_id.x;
            ${B?`
            let zero_point_bytes_per_col = (n_blocks_per_col + 1) / 2;
            let zero_point_byte_count = b_row * zero_point_bytes_per_col + (block >> 0x1u);
            let zero_point_word_index = zero_point_byte_count >> 0x2u;
            let zero_point_byte_offset = zero_point_byte_count & 0x3u;
            let zero_point_nibble_offset: u32 = block & 0x1u;
            let zero_point_bits_offset = (zero_point_byte_offset << 3) + (zero_point_nibble_offset << 2);
            let zero_point_word = ${B.getByOffset("zero_point_word_index")} >> zero_point_bits_offset;
            let zero_point = ${D}((zero_point_word) & 0xFu);`:`
            // The default zero point is 8 for unsigned 4-bit quantization.
            let zero_point = ${D}(8);`}
            let scale = ${M.getByOffset("b_row * n_blocks_per_col + block")};
            let b_data = ${L.getByIndices(`${L.type.indices}(b_row, block, 0)`)};
            var word_offset = local_id.x * ${t.blockSize/p};
            for (var i: u32 = 0; i < ${c}; i++) {
              ${j()}
              let b_value = ${c===1?"b_data":"b_data[i]"};
              let b_value_lower = unpack4xU8(b_value & 0x0F0F0F0Fu);
              let b_value_upper = unpack4xU8((b_value >> 4) & 0x0F0F0F0Fu);
              let b_quantized_values = mat2x4<${D}>(${Array.from({length:4},(z,A)=>`${D}(b_value_lower[${A}]), ${D}(b_value_upper[${A}])`).join(", ")});
              let b_dequantized_values = (b_quantized_values - mat2x4<${D}>(${Array(8).fill("zero_point").join(",")})) * scale;
              inter_results[local_id.y][local_id.x] += ${Array.from({length:2},(z,A)=>`${`dot(a_data${A}, b_dequantized_values[${A}])`}`).join(" + ")};
              word_offset += ${8/p};
            }
            workgroupBarrier();
          }

          if (local_idx < ${_}) {
            var output_value: ${K.type.value} = ${K.type.value}(0);
            for (var b = 0u; b < ${w}; b++) {
              output_value += inter_results[local_idx][b];
            }
            if (col + local_idx < uniforms.output_shape[2])
            {
              ${K.setByIndices(`${K.type.indices}(batch, row, col + local_idx)`,"output_value")}
            }
          }
        }`};return{name:"BlockwiseMatMulNBits32",shaderCache:{hint:`${t.blockSize};${p};${c};${w};${_}`,inputDependencies:Array(e.length).fill("rank")},getRunData:()=>({outputs:[{dims:h,dataType:d}],dispatchGroup:{x:y},programUniforms:b}),getShaderSource:T}},rp=(e,t)=>{eo(e.inputs,t),t.blockSize===32&&e.adapterInfo.isVendor("intel")&&e.adapterInfo.isArchitecture("gen-12lp")?e.compute(io(e.inputs,t)):e.compute(to(e.inputs,t))},np=e=>X(e)}),ao,ro,no,so,oo,uo,lo,po,sp,Ih=C(()=>{W(),G(),F(),ao=e=>{if(!e||e.length<1)throw new Error("Too few inputs");if(e[0].dataType!==1&&e[0].dataType!==10)throw new Error("Input type must be float or float16.");if(e.length>=2){let t=e[0].dims.length*2===e[1].dims[0];if(e.length===4&&(t=e[3].dims[0]*2===e[1].dims[0]),!t)throw new Error("The pads should be a 1D tensor of shape [2 * input_rank] or [2 * num_axes].")}},ro=(e,t,i)=>{let a="";for(let r=t-1;r>=0;--r)a+=`
            k = i32(${e.indicesGet("indices",r)}) - ${N("uniforms.pads",r,i)};
            if (k < 0) {
              break;
            }
            if (k >= i32(${N("uniforms.x_shape",r,t)})) {
              break;
            }
            offset += k * i32(${N("uniforms.x_strides",r,t)});
        `;return`
          value = ${e.type.value}(uniforms.constant_value);
          for (var i = 0; i < 1; i++) {
            var offset = 0;
            var k = 0;
            ${a}
            value = x[offset];
          }
      `},no=(e,t,i)=>{let a="";for(let r=t-1;r>=0;--r)a+=`
                k = i32(${e.indicesGet("indices",r)}) - ${N("uniforms.pads",r,i)};
                if (k < 0) {
                  k = -k;
                }
                {
                  let _2n_1 = 2 * (i32(${N("uniforms.x_shape",r,t)}) - 1);
                  k = k % _2n_1;
                  if(k >= i32(${N("uniforms.x_shape",r,t)})) {
                    k = _2n_1 - k;
                  }
                }
                offset += k * i32(${N("uniforms.x_strides",r,t)});
            `;return`
              var offset = 0;
              var k = 0;
              ${a}
              value = x[offset];
          `},so=(e,t,i)=>{let a="";for(let r=t-1;r>=0;--r)a+=`
                k = i32(${e.indicesGet("indices",r)}) - ${N("uniforms.pads",r,i)};
                if (k < 0) {
                  k = 0;
                }
                if (k >= i32(${N("uniforms.x_shape",r,t)})) {
                  k = i32(${N("uniforms.x_shape",r,t)}) - 1;
                }
                offset += k * i32(${N("uniforms.x_strides",r,t)});
            `;return`
              var offset = 0;
              var k = 0;
              ${a}
              value = x[offset];
          `},oo=(e,t,i)=>{let a="";for(let r=t-1;r>=0;--r)a+=`
                k = i32(${e.indicesGet("indices",r)}) - ${N("uniforms.pads",r,i)};
                if (k < 0)  {
                  k += i32(${N("uniforms.x_shape",r,t)}]);
                }
                if (k >= i32(${N("uniforms.x_shape",r,t)})) {
                  k -= i32(${N("uniforms.x_shape",r,t)});
                }
                offset += k * i32(${N("uniforms.x_strides",r,t)});
            `;return`
              var offset = 0;
              var k = 0;
              ${a}
              value = x[offset];
          `},uo=(e,t,i)=>{switch(i.mode){case 0:return ro(e,t,i.pads.length);case 1:return no(e,t,i.pads.length);case 2:return so(e,t,i.pads.length);case 3:return oo(e,t,i.pads.length);default:throw new Error("Invalid mode")}},lo=(e,t)=>{let i=k.padShape(e[0].dims.slice(),t.pads),a=e[0].dims,r=k.size(i),s=[{type:12,data:r},{type:6,data:t.pads}],n=e.length>=3&&e[2].data;t.mode===0&&s.push({type:n?e[2].dataType:1,data:t.value}),s.push(...q(e[0].dims,i));let o=["rank"],u=l=>{let d=U("output",e[0].dataType,i.length),p=I("x",e[0].dataType,a.length),c=p.type.value,h=uo(d,a.length,t),m=[{name:"output_size",type:"u32"},{name:"pads",type:"i32",length:t.pads.length}];return t.mode===0&&m.push({name:"constant_value",type:n?c:"f32"}),`
            ${l.registerUniforms(m).declareVariables(p,d)}
            ${l.mainStart()}
            ${l.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}

            let indices = ${d.offsetToIndices("global_idx")};

            var value = ${c}(0);
            ${h}
            output[global_idx] = value;
        }`};return{name:"Pad",shaderCache:{hint:`${t.mode}${n}`,inputDependencies:o},getRunData:()=>({outputs:[{dims:i,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(k.size(i)/64)},programUniforms:s}),getShaderSource:u}},po=(e,t)=>{if(e.length>1){let i=e[1].getBigInt64Array(),a=e.length>=3&&e[2].data?e[2].dataType===10?e[2].getUint16Array()[0]:e[2].getFloat32Array()[0]:0,r=e[0].dims.length,s=new Int32Array(2*r).fill(0);if(e.length>=4){let o=e[3].getBigInt64Array();for(let u=0;u<o.length;u++)s[Number(o[u])]=Number(i[u]),s[Number(o[u])+r]=Number(i[u+o.length])}else i.forEach((o,u)=>s[Number(u)]=Number(o));let n=[];return s.forEach(o=>n.push(o)),{mode:t.mode,value:a,pads:n}}else return t},sp=(e,t)=>{ao(e.inputs);let i=po(e.inputs,t);e.compute(lo(e.inputs,i),{inputs:[0]})}}),Ct,ia,aa,ra,na,co,ho,sa,oa,op,up,ua,lp,dp,la,pp,cp,hp,fp,Th=C(()=>{we(),W(),G(),F(),Ct=e=>{if(ee.webgpu.validateInputContent&&(!e||e.length!==1))throw new Error("Pool ops requires 1 input.")},ia=(e,t,i)=>{let a=t.format==="NHWC",r=e.dims.slice();a&&r.splice(1,0,r.pop());let s=Object.hasOwnProperty.call(t,"dilations"),n=t.kernelShape.slice(),o=t.strides.slice(),u=s?t.dilations.slice():[],l=t.pads.slice();pi.adjustPoolAttributes(i,r,n,o,u,l);let d=pi.computePoolOutputShape(i,r,o,u,n,l,t.autoPad),p=Object.assign({},t);s?Object.assign(p,{kernelShape:n,strides:o,pads:l,dilations:u,cacheKey:t.cacheKey}):Object.assign(p,{kernelShape:n,strides:o,pads:l,cacheKey:t.cacheKey});let c=d.slice();return c.push(c.splice(1,1)[0]),[p,a?c:d]},aa=(e,t)=>{let i=t.format==="NHWC",a=k.size(e),r=k.size(t.kernelShape),s=[{type:12,data:a},{type:12,data:r}],n=[{name:"outputSize",type:"u32"},{name:"kernelSize",type:"u32"}];if(t.kernelShape.length<=2){let o=t.kernelShape[t.kernelShape.length-1],u=t.strides[t.strides.length-1],l=t.pads[t.pads.length/2-1],d=t.pads[t.pads.length-1],p=!!(l+d);s.push({type:12,data:o},{type:12,data:u},{type:12,data:l},{type:12,data:d}),n.push({name:"kw",type:"u32"},{name:"sw",type:"u32"},{name:"pwStart",type:"u32"},{name:"pwEnd",type:"u32"});let c=!1;if(t.kernelShape.length===2){let h=t.kernelShape[t.kernelShape.length-2],m=t.strides[t.strides.length-2],_=t.pads[t.pads.length/2-2],w=t.pads[t.pads.length-2];c=!!(_+w),s.push({type:12,data:h},{type:12,data:m},{type:12,data:_},{type:12,data:w}),n.push({name:"kh",type:"u32"},{name:"sh",type:"u32"},{name:"phStart",type:"u32"},{name:"phEnd",type:"u32"})}return[s,n,!0,p,c]}else{if(i)throw new Error("Pooling with kernelShape.length > 2 is not supported for NHWC format.");let o=k.computeStrides(t.kernelShape);s.push({type:12,data:o},{type:12,data:t.pads},{type:12,data:t.strides}),n.push({name:"kernelStrides",type:"u32",length:o.length},{name:"pads",type:"u32",length:t.pads.length},{name:"strides",type:"u32",length:t.strides.length});let u=t.pads.reduce((l,d)=>l+d);return[s,n,!!u,!1,!1]}},ra=(e,t,i,a,r,s,n,o,u,l,d,p)=>{let c=r.format==="NHWC",h=t.type.value,m=U("output",t.type.tensor,a);if(r.kernelShape.length<=2){let _="",w="",g="",f=i-(c?2:1);if(d?_=`
                for (var i: u32 = 0u; i < uniforms.kw; i++) {
                  xIndices[${f}] = indices[${f}] * uniforms.sw - uniforms.pwStart + i;
                  if (xIndices[${f}] < 0 || xIndices[${f}]
                      >= uniforms.x_shape[${f}]) {
                    pad++;
                    continue;
                  }
                  let x_val = x[${t.indicesToOffset("xIndices")}];
                  ${s}
                }`:_=`
                for (var i: u32 = 0u; i < uniforms.kw; i++) {
                  xIndices[${f}] = indices[${f}] * uniforms.sw - uniforms.pwStart + i;
                  let x_val = x[${t.indicesToOffset("xIndices")}];
                  ${s}
                }`,r.kernelShape.length===2){let $=i-(c?3:2);p?w=`
                for (var j: u32 = 0u; j < uniforms.kh; j++) {
                  xIndices[${$}] = indices[${$}] * uniforms.sh - uniforms.phStart + j;
                  if (xIndices[${$}] < 0 || xIndices[${$}] >= uniforms.x_shape[${$}]) {
                    pad += i32(uniforms.kw);
                    continue;
                  }
              `:w=`
                for (var j: u32 = 0u; j < uniforms.kh; j++) {
                  xIndices[${$}] = indices[${$}] * uniforms.sh - uniforms.phStart + j;
                `,g=`
              }
            `}return`
            ${e.registerUniforms(u).declareVariables(t,m)}

            ${e.mainStart()}
              ${e.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}

              let indices = ${m.offsetToIndices("global_idx")};
              var xIndices = ${m.offsetToIndices("global_idx")};

              var value = ${h}(${o});
              var pad = 0;
              ${w}
              ${_}
              ${g}
              ${n}

              output[global_idx] = value;
            }`}else{if(c)throw new Error("Pooling with kernelShape.length > 2 is not supported for NHWC format.");let _=r.kernelShape.length,w=r.pads.length,g="";return l?g=`
                if (xIndices[j] >= uniforms.x_shape[j]) {
                  pad++;
                  isPad = true;
                  break;
                }
              }
              if (!isPad) {
                let x_val = x[${t.indicesToOffset("xIndices")}];
                ${s}
              }`:g=`
              }
              let x_val = x[${t.indicesToOffset("xIndices")}];
              ${s}
            `,`
            ${e.registerUniforms(u).declareVariables(t,m)}

            ${e.mainStart()}
              ${e.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
              let indices = ${m.offsetToIndices("global_idx")};
              var xIndices = ${m.offsetToIndices("global_idx")};

              var offsets: array<u32, ${_}>;

              var value = ${h}(${o});
              var pad = 0;
              var isPad = false;

              for (var i: u32 = 0u; i < uniforms.kernelSize; i++) {
                var offset = i;
                for (var j = 0u; j < ${_-1}u; j++) {
                  offsets[j] = offset / ${N("uniforms.kernelStrides","j",_)};
                  offset -= offsets[j] * ${N("uniforms.kernelStrides","j",_)};
                }
                offsets[${_-1}] = offset;

                isPad = false;
                for (var j = ${i-_}u; j < ${i}u; j++) {
                  xIndices[j] = indices[j] * ${N("uniforms.strides",`j - ${i-_}u`,_)}
                    + offsets[j - ${i-_}u] - ${N("uniforms.pads","j - 2u",w)};
                  ${g}
              }
              ${n}

              output[global_idx] = value;
            }`}},na=e=>`${e.format};${e.ceilMode};${e.autoPad};${e.kernelShape.length}`,co=e=>`${na(e)};${e.countIncludePad}`,ho=e=>`${na(e)};${e.storageOrder};${e.dilations}`,sa=e=>({format:e.format,autoPad:["NOTSET","VALID","SAME_UPPER","SAME_LOWER"][e.auto_pad],ceilMode:e.ceil_mode,kernelShape:e.kernel_shape,strides:e.strides,pads:e.pads}),oa=(e,t,i,a)=>{let[r,s]=ia(t,a,i),n=I("x",t.dataType,t.dims.length),o=n.type.value,u="value += x_val;",l="";r.countIncludePad?l+=`value /= ${o}(uniforms.kernelSize);`:l+=`value /= ${o}(i32(uniforms.kernelSize) - pad);`;let[d,p,c,h,m]=aa(s,r);d.push(...q(t.dims,s));let _=["rank"];return{name:e,shaderCache:{hint:`${a.cacheKey};${c};${h};${m}`,inputDependencies:_},getRunData:()=>({outputs:[{dims:s,dataType:t.dataType}],dispatchGroup:{x:Math.ceil(k.size(s)/64)},programUniforms:d}),getShaderSource:w=>ra(w,n,t.dims.length,s.length,r,u,l,0,p,c,h,m)}},op=e=>{let t=e.count_include_pad!==0,i=sa(e);if(i.ceilMode!==0)throw new Error("using ceil() in shape computation is not yet supported for AveragePool");let a={countIncludePad:t,...i,cacheKey:""};return{...a,cacheKey:co(a)}},up=(e,t)=>{Ct(e.inputs),e.compute(oa("AveragePool",e.inputs[0],!1,t))},ua={autoPad:"",ceilMode:0,countIncludePad:!1,kernelShape:[],strides:[],pads:[],storageOrder:0,dilations:[]},lp=e=>{let t=e.format;return{format:t,...ua,cacheKey:t}},dp=(e,t)=>{Ct(e.inputs),e.compute(oa("GlobalAveragePool",e.inputs[0],!0,t))},la=(e,t,i,a)=>{let[r,s]=ia(t,a,i),n=`
      value = max(x_val, value);
    `,o="",u=I("x",t.dataType,t.dims.length),l=["rank"],[d,p,c,h,m]=aa(s,r);return d.push(...q(t.dims,s)),{name:e,shaderCache:{hint:`${a.cacheKey};${c};${h};${m}`,inputDependencies:l},getRunData:()=>({outputs:[{dims:s,dataType:t.dataType}],dispatchGroup:{x:Math.ceil(k.size(s)/64)},programUniforms:d}),getShaderSource:_=>ra(_,u,t.dims.length,s.length,r,n,o,t.dataType===10?-65504:-1e5,p,c,h,m)}},pp=(e,t)=>{Ct(e.inputs),e.compute(la("MaxPool",e.inputs[0],!1,t))},cp=e=>{let t=e.storage_order,i=e.dilations,a=sa(e);if(t!==0)throw new Error("column major storage order is not yet supported for MaxPool");if(a.ceilMode!==0)throw new Error("using ceil() in shape computation is not yet supported for MaxPool");let r={storageOrder:t,dilations:i,...a,cacheKey:""};return{...r,cacheKey:ho(r)}},hp=e=>{let t=e.format;return{format:t,...ua,cacheKey:t}},fp=(e,t)=>{Ct(e.inputs),e.compute(la("GlobalMaxPool",e.inputs[0],!0,t))}}),fo,mo,mp,gp,zh=C(()=>{W(),G(),ae(),F(),fo=(e,t)=>{if(e.length<2||e.length>3)throw new Error("DequantizeLinear requires 2 or 3 inputs.");if(e.length===3&&e[1].dims===e[2].dims)throw new Error("x-scale and x-zero-point must have the same shape.");if(e.length===3&&e[0].dataType!==e[2].dataType)throw new Error("x and x-zero-point must have the same data type.");if(e[0].dataType===6&&e.length>2)throw new Error("In the case of dequantizing int32 there is no zero point.");if(e[1].dims.length!==0&&e[1].dims.length!==1&&e[1].dims.length!==e[0].dims.length)throw new Error("scale input must be a scalar, a 1D tensor, or have the same rank as the input tensor.");if(e.length>2){if(e[0].dataType!==e[2].dataType)throw new Error("x and x-zero-point must have the same data type.");if(e[1].dims.length!==e[2].dims.length)throw new Error("scale and zero-point inputs must have the same rank.");if(!e[1].dims.map((i,a)=>i===e[2].dims[a]).reduce((i,a)=>i&&a,!0))throw new Error("scale and zero-point inputs must have the same shape.")}if(t.blockSize>0){if(e[1].dims.length===0||e[1].dims.length===1&&e[1].dims[0]===1)throw new Error("blockSize must be set only for block quantization.");if(!e[1].dims.map((r,s)=>s===t.axis||r===e[0].dims[s]).reduce((r,s)=>r&&s,!0))throw new Error("For block qunatization, scale input shape to match the input shape except for the axis");if(e[1].dims.length!==e[0].dims.length)throw new Error("For block qunatization the scale input rank must be the same as the x rank.");let i=e[0].dims[t.axis],a=e[1].dims[t.axis];if(t.blockSize<Math.ceil(i/a)||t.blockSize>Math.ceil(i/(a-1)-1))throw new Error("blockSize must be with in the range [ceil(dI / Si), ceil(dI / (Si - 1) - 1)].")}},mo=(e,t)=>{let i=k.normalizeAxis(t.axis,e[0].dims.length),a=e[0].dataType,r=a===3,s=e[0].dims,n=e[1].dataType,o=k.size(s),u=a===3||a===2,l=u?[Math.ceil(k.size(e[0].dims)/4)]:e[0].dims,d=e[1].dims,p=e.length>2?e[2]:void 0,c=p?u?[Math.ceil(k.size(p.dims)/4)]:p.dims:void 0,h=d.length===0||d.length===1&&d[0]===1,m=h===!1&&d.length===1,_=ie(o),w=h&&(!u||_===4),g=w?_:1,f=w&&!u?_:1,$=I("input",u?12:a,l.length,f),y=I("scale",n,d.length),b=p?I("zero_point",u?12:a,c.length):void 0,x=U("output",n,s.length,g),v=[$,y];b&&v.push(b);let S=[l,d];p&&S.push(c);let T=[{type:12,data:o/g},{type:12,data:i},{type:12,data:t.blockSize},...q(...S,s)],O=V=>{let P=[{name:"output_size",type:"u32"},{name:"axis",type:"u32"},{name:"block_size",type:"u32"}];return`
      ${V.registerUniforms(P).declareVariables(...v,x)}
      ${V.mainStart()}
          ${V.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
          let output_indices = ${x.offsetToIndices("global_idx")};

          // Set input x
          ${u?`
            let input = ${$.getByOffset("global_idx / 4")};
            let x_vec = ${r?"unpack4xI8(input)":"unpack4xU8(input)"};
            let x_value = ${g===1?"x_vec[global_idx % 4]":"x_vec"};`:`let x_value = ${$.getByOffset("global_idx")};`};

          // Set scale input
          ${h?`let scale_value= ${y.getByOffset("0")}`:m?`
            let scale_index = ${x.indicesGet("output_indices","uniforms.axis")};
            let scale_value= ${y.getByOffset("scale_index")};`:`
            var scale_indices: ${y.type.indices} = output_indices;
            let index = ${y.indicesGet("scale_indices","uniforms.axis")} / uniforms.block_size;
            ${y.indicesSet("scale_indices","uniforms.axis","index")};
            let scale_value= ${y.getByIndices("scale_indices")};`};

          // Set zero-point input
          ${b?h?u?`
                let zero_point_input = ${b.getByOffset("0")};
                let zero_point_vec =  ${r?"unpack4xI8(zero_point_input)":"unpack4xU8(zero_point_input)"};
                let zero_point_value= zero_point_vec[0]`:`let zero_point_value = ${b.getByOffset("0")}`:m?u?`
                let zero_point_index = ${x.indicesGet("output_indices","uniforms.axis")};
                let zero_point_input = ${b.getByOffset("zero_point_index / 4")};
                let zero_point_vec =  ${r?"unpack4xI8(zero_point_input)":"unpack4xU8(zero_point_input)"};
                let zero_point_value = zero_point_vec[zero_point_index % 4]`:`
                let zero_point_index = ${x.indicesGet("output_indices","uniforms.axis")};
                let zero_point_value = ${b.getByOffset("zero_point_index")};`:u?`
                let zero_point_offset = ${y.indicesToOffset("scale_indices")};
                let zero_point_input = ${b.getByOffset("zero_point_offset / 4")};
                let zero_point_vec = ${r?"unpack4xI8(zero_point_input)":"unpack4xU8(zero_point_input)"};
                let zero_point_value = zero_point_vec[zero_point_offset % 4];`:`let zero_point_value = ${b.getByIndices("scale_indices")};`:`let zero_point_value = ${u?r?"i32":"u32":$.type.value}(0);`};
      // Compute and write output
      ${x.setByOffset("global_idx",`${x.type.value}(x_value - zero_point_value) * scale_value`)};
      }`};return{name:"DequantizeLinear",shaderCache:{hint:t.cacheKey,inputDependencies:b?["rank","rank","rank"]:["rank","rank"]},getShaderSource:O,getRunData:()=>({outputs:[{dims:s,dataType:n}],dispatchGroup:{x:Math.ceil(o/g/64),y:1,z:1},programUniforms:T})}},mp=(e,t)=>{fo(e.inputs,t),e.compute(mo(e.inputs,t))},gp=e=>X({axis:e.axis,blockSize:e.blockSize})}),go,_o,_p,Eh=C(()=>{we(),W(),F(),go=(e,t,i)=>{let a=e===t,r=e<t&&i<0,s=e>t&&i>0;if(a||r||s)throw new Error("Range these inputs' contents are invalid.")},_o=(e,t,i,a)=>{let r=Math.abs(Math.ceil((t-e)/i)),s=[r],n=r,o=[{type:12,data:n},{type:a,data:e},{type:a,data:i},...q(s)],u=l=>{let d=U("output",a,s.length),p=d.type.value,c=[{name:"outputSize",type:"u32"},{name:"start",type:p},{name:"delta",type:p}];return`
        ${l.registerUniforms(c).declareVariables(d)}
        ${l.mainStart()}
        ${l.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
        output[global_idx] = uniforms.start + ${p}(global_idx) * uniforms.delta;
      }`};return{name:"Range",shaderCache:{hint:`${a}`},getShaderSource:u,getRunData:()=>({outputs:[{dims:s,dataType:a}],dispatchGroup:{x:Math.ceil(n/64)},programUniforms:o})}},_p=e=>{let t=0,i=0,a=0;e.inputs[0].dataType===6?(t=e.inputs[0].getInt32Array()[0],i=e.inputs[1].getInt32Array()[0],a=e.inputs[2].getInt32Array()[0]):e.inputs[0].dataType===1&&(t=e.inputs[0].getFloat32Array()[0],i=e.inputs[1].getFloat32Array()[0],a=e.inputs[2].getFloat32Array()[0]),ee.webgpu.validateInputContent&&go(t,i,a),e.compute(_o(t,i,a,e.inputs[0].dataType),{inputs:[]})}}),yo,wo,yp,wp,Ch=C(()=>{W(),G(),ae(),F(),yo=(e,t,i,a)=>{if(e!=="none"&&a!=="i32"&&a!=="u32"&&a!=="f32")throw new Error(`Input ${a} is not supported with reduction ${e}.`);let r=`{
                var oldValue = 0;
                loop {
                  let newValueF32 =`,s=`;
                  let newValue = bitcast<i32>(newValueF32);
                  let res = atomicCompareExchangeWeak(&${t}, oldValue, newValue);
                  if res.exchanged {
                    break;
                  }
                  oldValue = res.old_value;
                }
              }`;switch(e){case"none":return`${t}=${i};`;case"add":return a==="i32"||a==="u32"?`atomicAdd(&${t}, bitcast<${a}>(${i}));`:`
              ${r}bitcast<${a}>(oldValue) + (${i})${s}`;case"max":return a==="i32"||a==="u32"?`atomicMax(&${t}, bitcast<${a}>(${i}));`:`
                ${r}max(bitcast<f32>(oldValue), (${i}))${s}`;case"min":return a==="i32"||a==="u32"?`atomicMin(&${t}, bitcast<${a}>(${i}));`:`${r}min(bitcast<${a}>(oldValue), (${i}))${s}`;case"mul":return`${r}(bitcast<${a}>(oldValue) * (${i}))${s}`;default:throw new Error(`Reduction ${e} is not supported.`)}},wo=(e,t)=>{let i=e[0].dims,a=e[1].dims,r=i,s=1,n=Math.ceil(k.sizeToDimension(a,a.length-1)/s),o=a[a.length-1],u=k.sizeFromDimension(i,o),l=[{type:12,data:n},{type:12,data:o},{type:12,data:u},...q(e[1].dims,e[2].dims,r)],d=p=>{let c=I("indices",e[1].dataType,e[1].dims.length),h=I("updates",e[2].dataType,e[2].dims.length,s),m=t.reduction!=="none"&&t.reduction!==""?Ku("output",e[0].dataType,r.length):U("output",e[0].dataType,r.length,s);return`
      ${p.registerUniform("output_size","u32").registerUniform("last_index_dimension","u32").registerUniform("num_updates_elements","u32").declareVariables(c,h,m)}
      ${p.mainStart()}
        ${p.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
  var data_offset = 0u;
  let indices_start = uniforms.last_index_dimension * global_idx;
  let indices_end = indices_start + uniforms.last_index_dimension;
  for (var i = indices_start; i < indices_end; i++) {
    var index = i32(indices[i].x);
    ${e[0].dims.length===1?`
    let element_count_dim = uniforms.output_strides;
    let dim_value = uniforms.output_shape;`:`
    let element_count_dim = uniforms.output_strides[i - indices_start];
    let dim_value = uniforms.output_shape[i - indices_start];`}
    if (index >= 0) {
      if (index >= i32(dim_value)) {
        index = i32(dim_value - 1);
      }
    } else {
      if (index < -i32(dim_value)) {
        index = 0;
      } else {
        index += i32(dim_value);
      }
    }
    data_offset += u32((u32(index) * element_count_dim));
  }

  for (var i = 0u; i < uniforms.num_updates_elements; i++) {
    let value = updates[uniforms.num_updates_elements * global_idx + i];
    ${yo(t.reduction,"output[data_offset + i]","value",m.type.value)}
  }

      }`};return{name:"ScatterND",shaderCache:{hint:`${t.cacheKey}_${t.reduction}`,inputDependencies:["rank","rank"]},getRunData:()=>({outputs:[{dims:r,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(n/64)},programUniforms:l}),getShaderSource:d}},yp=e=>X({reduction:e.reduction}),wp=(e,t)=>{e.compute(wo(e.inputs,t),{inputs:[e.inputs[1],e.inputs[2]],outputs:[]})}}),$o,bo,vo,da,xo,ko,So,Io,To,zo,Eo,Co,pa,Ao,Oo,Bo,Ro,Mo,$p,bp,Ah=C(()=>{W(),G(),ae(),F(),$o=(e,t)=>{if(e.every(i=>i>0||(()=>{throw new Error("Resize requires scales input values to be positive")})),e.length>0){if(t.mode==="linear"){if(!(e.length===2||e.length===3||e.length===4&&e[0]===1&&e[1]===1||e.length===4&&e[0]===1&&e[3]===1||e.length===5&&e[0]===1&&e[1]===1))throw new Error(`For linear mode, Resize requires scales to be 2D, 3D, 4D with either two outermost or one innermost and
            one outermost scale values equal to 1, or 5D with two outermost scale values equal to 1`)}else if(t.mode==="cubic"&&!(e.length===2||e.length===4&&e[0]===1&&e[1]===1||e.length===4&&e[0]===1&&e[3]===1))throw new Error("Resize requires scales input size to be 2 or 4 for cubic mode")}},bo=(e,t,i)=>{t.every(r=>r>=0&&r<i||(()=>{throw new Error("Resize requires axes input values to be positive and less than rank")}));let a=new Array(i).fill(1);return t.forEach((r,s)=>a[r]=e[s]),a},vo=(e,t,i,a,r,s)=>{let[n,o,u]=i>10?[1,2,3]:[-1,e.length>1?1:-1,-1],l=e[0].dims.length;if(n>0&&e.length>n&&e[n].dims.length>0)e[n].getFloat32Array().forEach(d=>s.push(d));else if(t.coordinateTransformMode==="tf_crop_and_resize")throw new Error("Resize requires RoI input to be specified when coordinateTransformMode is tfCropAndResize");if(o>0&&e.length>o&&e[o].dims.length===1&&e[o].dims[0]>0){if(e[o].getFloat32Array().forEach(d=>a.push(d)),a.length!==0&&a.length!==l&&i>=18&&a.length!==t.axes.length)throw new Error("Resize requires scales input size to be same as input rank or axes size for opset 18 and up");$o(a,t),t.axes.length>0&&bo(a,t.axes,l).forEach((d,p)=>a[p]=d)}if(u>0&&e.length>u&&e[u].dims.length===1&&e[u].dims[0]>0&&(e[u].getBigInt64Array().forEach(d=>r.push(Number(d))),r.length!==0&&r.length!==l&&i>=18&&r.length!==t.axes.length))throw new Error("Resize requires sizes input size to be same as input rank or axes size for opset 18 and up");if(t.axes.length>0){if(a.length!==0&&a.length!==t.axes.length)throw new Error('Resize requires "scales" input size to be of axes rank when axes attributes is specified');if(r.length!==0&&r.length!==t.axes.length)throw new Error('Resize requires "sizes" input size to be of rank axes rank when axes attributes is specified')}if(typeof a<"u"&&typeof r<"u"&&a.length>0&&r.length>l)throw new Error("Resize requires only of scales or sizes to be specified")},da=(e,t,i,a)=>`
  // The whole part and the fractional part are calculated separately due to inaccuracy of floating
  // point division. As an example, f32(21) / f32(7) may evaluate to 2.99... instead of 3, causing an
  // offset-by-one error later in floor().
  let big = (${e}) * (${t});
  let whole = ${a}(big / (${i}));
  let fract = ${a}(big % (${i})) / ${a}(${i});
  return whole + fract;
`,xo=(e,t)=>`fn getOriginalCoordinateFromResizedCoordinate(xResized: u32, xScale: f32, lengthResized: u32,
     lengthOriginal: u32, roiStart: f32, roiEnd: f32) -> ${t} { `+(()=>{switch(e){case"asymmetric":return`
          if (xScale < 1.0 || floor(xScale) != xScale) {
            return ${t}(xResized) / ${t}(xScale);
          } else {
            ${da("xResized","lengthOriginal","lengthResized",t)}
          }
        `;case"pytorch_half_pixel":return`if (lengthResized > 1) {
                    return (${t}(xResized) + 0.5) / ${t}(xScale) - 0.5;
                  } else {
                    return 0.0;
                  }`;case"tf_half_pixel_for_nn":return`return (${t}(xResized) + 0.5) / ${t}(xScale);`;case"align_corners":return`if (lengthResized == 1) {
                    return 0.0;
                  } else {
                    ${da("xResized","lengthOriginal - 1","lengthResized - 1",t)}
                  }`;case"tf_crop_and_resize":return`if (lengthResized > 1) {
                    return ${t}(roiStart) * ${t}(lengthOriginal - 1) +
                        (${t}(xResized) * ${t}(roiEnd - roiStart) * ${t}(lengthOriginal - 1)) /
                        ${t}(lengthResized - 1);
                  } else {
                    return 0.5 * ${t}(roiStart + roiEnd) * ${t}(lengthOriginal - 1);
                  }`;case"half_pixel_symmetric":return`const outputWidth = ${t}xScale * ${t}(lengthResized);
                  const adjustment = ${t}(lengthResized) / outputWidth;
                  const center = ${t}(lengthOriginal) / 2;
                  const offset = center * (1 - adjustment);
                  return offset + ((${t}(xResized) + 0.5) / ${t}(xScale)) - 0.5;`;case"half_pixel":return`return ((${t}(xResized) + 0.5) / ${t}(xScale)) - 0.5;`;default:throw new Error(`Coordinate transform mode ${e} is not supported`)}})()+"}",ko=(e,t,i)=>`fn getNearestPixelFromOriginal(xOriginal: ${i}, isDownSample: bool) -> ${i} {`+(()=>{switch(e){case"round_prefer_ceil":return"if (fract(xOriginal) == 0.5) {             return ceil(xOriginal);           } else {             return round(xOriginal);           }";case"floor":return"return floor(xOriginal);";case"ceil":return"return ceil(xOriginal);";case"round_prefer_floor":return"if (fract(xOriginal) == 0.5) {                     return floor(xOriginal);                   } else {                     return round(xOriginal);                   }";default:if(t<11)return"if (isDownSample)                     {                       return ceil(xOriginal);                     } else {                       return xOriginal;                     }";throw new Error(`Nearest mode ${e} is not supported`)}})()+"}",So=(e,t,i)=>{let a=new Array(i).fill(0).concat(new Array(i).fill(1)),r=e.length===0?a:e.slice();return t.length>0?(t.forEach((s,n)=>{a[s]=r[n],a[n+i]=r[t.length+n]}),a):r},Io=(e,t,i,a)=>{let r=[];if(i.length>0)if(a.length>0){if(e.forEach(s=>r.push(s)),Math.max(...a)>e.length)throw new Error("axes is out of bound");a.forEach((s,n)=>r[s]=i[n])}else i.forEach(s=>r.push(s));else{if(t.length===0)throw new Error("Resize requires either scales or sizes.");r=e.map((s,n)=>Math.round(s*t[n]))}return r},To=(e,t,i)=>{let a=(()=>{switch(i.keepAspectRatioPolicy){case"not_larger":return i.axes.length>0?Math.min(...i.axes.map(s=>t[s]),Number.MAX_VALUE):Math.min(...t,Number.MAX_VALUE);case"not_smaller":return i.axes.length>0?Math.max(...i.axes.map(s=>t[s]),Number.MIN_VALUE):Math.max(...t,Number.MIN_VALUE);default:throw new Error(`Keep aspect ratio policy ${i.keepAspectRatioPolicy} is not supported`)}})();t.fill(1,0,t.length);let r=e.slice();return i.axes.length>0?(i.axes.forEach(s=>t[s]=a),i.axes.forEach(s=>r[s]=Math.round(e[s]*t[s]))):(t.fill(a,0,t.length),r.forEach((s,n)=>r[n]=Math.round(s*t[n]))),r},zo=(e,t,i,a,r)=>`
    fn calculateOriginalIndicesFromOutputIndices(output_indices: ${e.type.indices}) -> array<${e.type.value}, ${i.length}> {
      var original_indices: array<${e.type.value}, ${i.length}>;
      for (var i:u32 = 0; i < ${i.length}; i++) {
        var output_index = ${e.indicesGet("output_indices","i")};
        var scale = ${N("uniforms.scales","i",a)};
        var roi_low = ${N("uniforms.roi","i",r)};
        var roi_hi = ${N("uniforms.roi",`i + ${t.length}`,r)};
        if (scale == 1.0) {
          original_indices[i] = ${e.type.value}(output_index);
        } else {
          var input_shape_i = ${N("uniforms.input_shape","i",t.length)};
          var output_shape_i = ${N("uniforms.output_shape","i",i.length)};
          original_indices[i] = getOriginalCoordinateFromResizedCoordinate(output_index, scale, output_shape_i,
                                                                           input_shape_i, roi_low, roi_hi);
        }
      }
      return original_indices;
    }`,Eo=(e,t,i,a,r,s,n)=>`
    fn calculateInputIndicesFromOutputIndices(output_indices: ${t.type.indices}) -> ${e.type.indices} {
      var input_indices: ${e.type.indices};
      for (var i:u32 = 0; i < ${a.length}; i++) {
        var output_index = ${t.indicesGet("output_indices","i")};
        var input_index: u32;
        var scale = ${N("uniforms.scales","i",r)};
        if (scale == 1.0) {
          input_index = output_index;
        } else {
          var roi_low = ${N("uniforms.roi","i",s)};
          var roi_hi = ${N("uniforms.roi",`i + ${i.length}`,s)};
          var input_shape_i = ${N("uniforms.input_shape","i",i.length)};
          var output_shape_i = ${N("uniforms.output_shape","i",a.length)};
          var original_idx = getOriginalCoordinateFromResizedCoordinate(output_index, scale, output_shape_i,
                                                                        input_shape_i, roi_low, roi_hi);
          if (!${n} || (original_idx >= 0 && original_idx < ${t.type.value}(input_shape_i))) {
            if (original_idx < 0) {
              input_index = 0;
            } else if (original_idx > ${t.type.value}(input_shape_i - 1)) {
              input_index = input_shape_i - 1;
            } else {
              input_index = u32(getNearestPixelFromOriginal(original_idx, scale < 1));
            }
          } else {
            input_index = u32(original_idx);
          }
        }
        ${e.indicesSet("input_indices","i","input_index")}
      }
      return input_indices;
    }`,Co=(e,t)=>`
    fn checkInputIndices(input_indices: ${e.type.indices}) -> bool {
      for (var i:u32 = 0; i < ${t.length}; i++) {
        var input_index = ${e.indicesGet("input_indices","i")};
        if (input_index < 0 || input_index >= ${N("uniforms.input_shape","i",t.length)}) {
          return false;
        }
      }
      return true;
    }`,pa=(e,t,i,a)=>e.rank>a?`
    ${e.indicesSet("input_indices",t,"channel")};
    ${e.indicesSet("input_indices",i,"batch")};
`:"",Ao=(e,t,i,a,r)=>{let[s,n,o,u]=i.length===2?[-1,0,1,-1]:[0,2,3,1],l=e.type.value;return`
    fn getInputValue(batch: u32, channel: u32, row: u32, col: u32) -> ${l} {
      var input_indices: ${e.type.indices};
      ${e.indicesSet("input_indices",n,`max(0, min(row, ${i[n]} - 1))`)};
      ${e.indicesSet("input_indices",o,`max(0, min(col, ${i[o]} - 1))`)};
      ${pa(e,u,s,2)}
      return ${e.getByIndices("input_indices")};
    }

    fn bilinearInterpolation(output_indices: ${t.type.indices}) -> ${l} {
      var originalIndices = calculateOriginalIndicesFromOutputIndices(output_indices);
      var row:${l} = originalIndices[${n}];
      var col:${l} = originalIndices[${o}];
      ${a?`if (row < 0 || row > (${i[n]} - 1) || col < 0 || col > (${i[o]} - 1)) {
        return ${r};
      }`:""};
      row = max(0, min(row, ${i[n]} - 1));
      col = max(0, min(col, ${i[o]} - 1));
      var row1: u32 = u32(row);
      var col1: u32 = u32(col);
      var row2: u32 = u32(row + 1);
      var col2: u32 = u32(col + 1);
      var channel: u32 = ${i.length>2?`u32(originalIndices[${u}])`:"0"};
      var batch: u32 =  ${i.length>2?`u32(originalIndices[${s}])`:"0"};
      var x11: ${l} = getInputValue(batch, channel, row1, col1);
      var x12: ${l} = getInputValue(batch, channel, row1, col2);
      var x21: ${l} = getInputValue(batch, channel, row2, col1);
      var x22: ${l} = getInputValue(batch, channel, row2, col2);
      var dx1: ${l} = abs(row - ${l}(row1));
      var dx2: ${l} = abs(${l}(row2) - row);
      var dy1: ${l} = abs(col - ${l}(col1));
      var dy2: ${l} = abs(${l}(col2) - col);
      if (row1 == row2) {
        dx1 = 0.5;
        dx2 = 0.5;
      }
      if (col1 == col2) {
        dy1 = 0.5;
        dy2 = 0.5;
      }
      return (x11 * dx2 * dy2 + x12 * dx2 * dy1 + x21 * dx1 * dy2 + x22 * dx1 * dy1);
    }`},Oo=(e,t,i,a,r,s,n,o,u,l)=>{let d=i.length===2,[p,c]=d?[0,1]:[2,3],h=e.type.value,m=_=>{let w=_===p?"row":"col";return`
      fn ${w}CubicInterpolation(input_indices: ${e.type.indices}, output_indices: ${t.type.indices}) -> ${h} {
        var output_index = ${t.indicesGet("output_indices",_)};
        var originalIdx: ${h} = getOriginalCoordinateFromResizedCoordinate(output_index, ${r[_]},
        ${a[_]}, ${i[_]}, ${s[_]}, ${s[_]} + ${i.length});
        var fractOriginalIdx: ${h} = originalIdx - floor(originalIdx);
        var coefs = getCubicInterpolationCoefs(fractOriginalIdx);

        if (${o} && (originalIdx < 0 || originalIdx > (${i[_]} - 1))) {
          return ${u};
        }
        var data: array<${h}, 4> = array<${h}, 4>(0.0, 0.0, 0.0, 0.0);
        for (var i: i32 = -1; i < 3; i++) {
          var ${w}: ${h} = originalIdx + ${h}(i);
          if (${w} < 0 || ${w} >= ${i[_]}) {
            ${l?`coefs[i + 1] = 0.0;
                        continue;`:o?`return ${u};`:`${w} = max(0, min(${w}, ${i[_]} - 1));`};
          }
        var input_indices_copy: ${e.type.indices} = input_indices;
          ${e.indicesSet("input_indices_copy",_,`u32(${w})`)};
          data[i + 1] = ${_===p?e.getByIndices("input_indices_copy"):"rowCubicInterpolation(input_indices_copy, output_indices)"};
        }
        return cubicInterpolation1D(data, coefs);
      }`};return`
    ${m(p)};
    ${m(c)};
  fn getCubicInterpolationCoefs(s: ${h}) -> array<${h}, 4> {
    var absS = abs(s);
    var coeffs: array<${h}, 4> = array<${h}, 4>(0.0, 0.0, 0.0, 0.0);
    var oneMinusAbsS: ${h} = 1.0 - absS;
    var twoMinusAbsS: ${h} = 2.0 - absS;
    var onePlusAbsS: ${h} = 1.0 + absS;
    coeffs[0] = ((${n} * onePlusAbsS - 5 * ${n}) * onePlusAbsS + 8 * ${n}) * onePlusAbsS - 4 * ${n};
    coeffs[1] = ((${n} + 2) * absS - (${n} + 3)) * absS * absS + 1;
    coeffs[2] = ((${n} + 2) * oneMinusAbsS - (${n} + 3)) * oneMinusAbsS * oneMinusAbsS + 1;
    coeffs[3] = ((${n} * twoMinusAbsS - 5 * ${n}) * twoMinusAbsS + 8 * ${n}) * twoMinusAbsS - 4 * ${n};
    return coeffs;
  }

  fn cubicInterpolation1D(x: array<${h}, 4>, coefs: array<${h}, 4>) -> ${h} {
    var coefsSum: ${h} = coefs[0] + coefs[1] + coefs[2] + coefs[3];
    return (x[0] * coefs[0] + x[1] * coefs[1]+ x[2] * coefs[2]+ x[3] * coefs[3]) / coefsSum;
  }

  fn bicubicInterpolation(output_indices: ${t.type.indices}) -> ${h} {
    var input_indices: ${e.type.indices} = output_indices;
    return colCubicInterpolation(input_indices, output_indices);
  }
    `},Bo=(e,t,i,a,r)=>{let[s,n,o,u,l]=i.length===3?[-1,0,1,2,-1]:[0,2,3,4,1],d=e.type.value;return`
    fn getInputValue(batch: u32, channel: u32, depth:u32, height: u32, width: u32) -> ${d} {
      var input_indices: ${e.type.indices};
      ${e.indicesSet("input_indices",n,`max(0, min(depth, ${i[n]} - 1))`)};
      ${e.indicesSet("input_indices",o,`max(0, min(height, ${i[o]} - 1))`)};
      ${e.indicesSet("input_indices",u,`max(0, min(width, ${i[u]} - 1))`)};
      ${pa(e,l,s,3)}
      return ${e.getByIndices("input_indices")};
    }

    fn trilinearInterpolation(output_indices: ${t.type.indices}) -> ${d} {
      var originalIndices = calculateOriginalIndicesFromOutputIndices(output_indices);
      var depth:${d} = originalIndices[${n}];
      var height:${d} = originalIndices[${o}];
      var width:${d} = originalIndices[${u}];
      ${a?`if (depth < 0 || depth > (${i[n]} - 1) || height < 0 || height > (${i[o]} - 1) || width < 0 || (width > ${i[u]} - 1)) {
      return ${r};
        }`:""};

    depth = max(0, min(depth, ${i[n]} - 1));
      height = max(0, min(height, ${i[o]} - 1));
      width = max(0, min(width, ${i[u]} - 1));
      var depth1: u32 = u32(depth);
      var height1: u32 = u32(height);
      var width1: u32 = u32(width);
      var depth2: u32 = u32(depth + 1);
      var height2: u32 = u32(height + 1);
      var width2: u32 = u32(width + 1);
      var channel: u32 = ${i.length>3?`u32(originalIndices[${l}])`:"0"};
      var batch: u32 =  ${i.length>3?`u32(originalIndices[${s}])`:"0"};

      var x111: ${d} = getInputValue(batch, channel, depth1, height1, width1);
      var x112: ${d} = getInputValue(batch, channel, depth1, height1, width2);
      var x121: ${d} = getInputValue(batch, channel, depth1, height2, width1);
      var x122: ${d} = getInputValue(batch, channel, depth1, height2, width2);
      var x211: ${d} = getInputValue(batch, channel, depth2, height1, width1);
      var x212: ${d} = getInputValue(batch, channel, depth2, height1, width2);
      var x221: ${d} = getInputValue(batch, channel, depth2, height2, width1);
      var x222: ${d} = getInputValue(batch, channel, depth2, height2, width2);
      var dx1: ${d} = abs(depth - ${d}(depth1));
      var dx2: ${d} = abs(${d}(depth2) - depth);
      var dy1: ${d} = abs(height - ${d}(height1));
      var dy2: ${d} = abs(${d}(height2) - height);
      var dz1: ${d} = abs(width - ${d}(width1));
      var dz2: ${d} = abs(${d}(width2) - width);
      if (depth1 == depth2) {
        dx1 = 0.5;
        dx2 = 0.5;
      }
      if (height1 == height2) {
        dy1 = 0.5;
        dy2 = 0.5;
      }
      if (width1 == width2) {
        dz1 = 0.5;
        dz2 = 0.5;
      }
      return (x111 * dx2 * dy2 * dz2 + x112 * dx2 * dy2 * dz1 + x121 * dx2 * dy1 *dz2 + x122 * dx2 * dy1 * dz1 +
              x211 * dx1 * dy2 * dz2 + x212 * dx1 * dy2 * dz1 + x221 * dx1 * dy1 *dz2 + x222 * dx1 * dy1 * dz1);
    }`},Ro=(e,t,i,a,r,s)=>{let n=e.dims,o=So(s,t.axes,n.length),u=Io(n,a,r,t.axes),l=a.slice();a.length===0&&(l=n.map((f,$)=>f===0?1:u[$]/f),t.keepAspectRatioPolicy!=="stretch"&&(u=To(n,l,t)));let d=U("output",e.dataType,u.length),p=I("input",e.dataType,n.length),c=k.size(u),h=n.length===u.length&&n.every((f,$)=>f===u[$]),m=t.coordinateTransformMode==="tf_crop_and_resize",_=t.extrapolationValue,w=p.type.value,g=f=>`
      ${h?"":`
      ${xo(t.coordinateTransformMode,w)};
      ${(()=>{switch(t.mode){case"nearest":return`
              ${Co(p,n)};
              ${ko(t.nearestMode,i,w)};
              ${Eo(p,d,n,u,l.length,o.length,m)};
              `;case"linear":return`
              ${zo(d,n,u,l.length,o.length)};
              ${(()=>{if(n.length===2||n.length===4)return`${Ao(p,d,n,m,_)}`;if(n.length===3||n.length===5)return`${Bo(p,d,n,m,_)}`;throw Error("Linear mode only supports input dims 2, 3, 4 and 5 are supported in linear mode.")})()};
            `;case"cubic":return`
            ${(()=>{if(n.length===2||n.length===4)return`${Oo(p,d,n,u,l,o,t.cubicCoeffA,m,t.extrapolationValue,t.excludeOutside)}`;throw Error("Cubic mode only supports input dims 2 and 4 are supported in linear mode.")})()};
            `;default:throw Error("Invalid resize mode")}})()};
      `}
      ${f.registerUniform("output_size","u32").registerUniform("scales","f32",l.length).registerUniform("roi","f32",o.length).declareVariables(p,d)}
      ${f.mainStart()}
        ${f.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
        ${h?"output[global_idx] = input[global_idx];":`
        let output_indices = ${d.offsetToIndices("global_idx")};
        var input_indices: ${p.type.indices};
        ${(()=>{switch(t.mode){case"nearest":return`input_indices = calculateInputIndicesFromOutputIndices(output_indices);
                if (checkInputIndices(input_indices)) {
                  output[global_idx] = ${p.getByIndices("input_indices")};
                } else {
                  output[global_idx] = ${t.extrapolationValue};
                }`;case"linear":return`output[global_idx] = ${n.length===2||n.length===4?"bilinearInterpolation":"trilinearInterpolation"}(output_indices);`;case"cubic":return"output[global_idx] = bicubicInterpolation(output_indices);";default:throw Error(`Unsupported resize mode: ${t.mode}`)}})()};
`}
      }`;return{name:"Resize",shaderCache:{hint:`${t.cacheKey}|${i}|${l.length>0?t.mode==="cubic"?l:l.length:""}|${r.length>0?r:""}|${o.length>0?o:""}|${h}|${t.mode==="nearest"?n.length:n}`,inputDependencies:["rank"]},getShaderSource:g,getRunData:()=>({outputs:[{dims:u,dataType:e.dataType}],dispatchGroup:{x:Math.ceil(c/64)},programUniforms:[{type:12,data:c},{type:1,data:l},{type:1,data:o},...q(n,u)]})}},Mo=e=>{let t=e.customDataBuffer;return new Uint32Array(t,t.byteOffset,1)[0]},$p=(e,t)=>{let i=[],a=[],r=[],s=Mo(e);if(t.antialias!==0)throw Error("Only default value (0) for Antialias attribute is supported");vo(e.inputs,t,s,i,a,r),e.compute(Ro(e.inputs[0],t,s,i,a,r),{inputs:[0]})},bp=e=>{let t=e.antialias,i=e.axes,a=e.coordinateTransformMode,r=e.cubicCoeffA,s=e.excludeOutside!==0,n=e.extrapolationValue,o=e.keepAspectRatioPolicy,u=e.mode,l=e.nearestMode===""?"simple":e.nearestMode;return X({antialias:t,axes:i,coordinateTransformMode:a,cubicCoeffA:r,excludeOutside:s,extrapolationValue:n,keepAspectRatioPolicy:o,mode:u,nearestMode:l})}}),Do,Uo,vp,Oh=C(()=>{W(),G(),F(),Do=e=>{if(!e||e.length<3)throw new Error("layerNorm requires at least 3 inputs.");let t=e[0],i=e[1],a=e[2];if(t.dataType!==i.dataType||t.dataType!==a.dataType)throw new Error("All inputs must have the same data type");if(t.dims.length!==3&&t.dims.length!==2)throw new Error("Input must be 2D or 3D");if(i.dims.length!==3&&i.dims.length!==2)throw new Error("Skip must be 2D or 3D");let r=t.dims[t.dims.length-1],s=t.dims[t.dims.length-2];if(i.dims[i.dims.length-1]!==r)throw new Error("Skip must have the same hidden size as input");if(i.dims[i.dims.length-2]!==s)throw new Error("Skip must have the same sequence length as input");if(a.dims.length!==1)throw new Error("Gamma must be 1D");if(a.dims[a.dims.length-1]!==r)throw new Error("Gamma must have the same hidden size as input");if(e.length>3){let n=e[3];if(n.dims.length!==1)throw new Error("Beta must be 1D");if(n.dims[n.dims.length-1]!==r)throw new Error("Beta must have the same hidden size as input")}if(e.length>4){let n=e[4];if(n.dims.length!==1)throw new Error("Bias must be 1D");if(n.dims[n.dims.length-1]!==r)throw new Error("Bias must have the same hidden size as input")}},Uo=(e,t,i,a)=>{let r=t.simplified,s=e[0].dims,n=k.size(s),o=s,u=n,l=s.slice(-1)[0],d=a?s.slice(0,-1).concat(1):[],p=!r&&e.length>3,c=e.length>4,h=a&&i>1,m=a&&i>2,_=i>3,w=64,g=ie(l),f=[{type:12,data:u},{type:12,data:g},{type:12,data:l},{type:1,data:t.epsilon}],$=b=>{let x=[{name:"output_size",type:"u32"},{name:"components",type:"u32"},{name:"hidden_size",type:"u32"},{name:"epsilon",type:"f32"}],v=[I("x",e[0].dataType,e[0].dims,g),I("skip",e[1].dataType,e[1].dims,g),I("gamma",e[2].dataType,e[2].dims,g)];p&&v.push(I("beta",e[3].dataType,e[3].dims,g)),c&&v.push(I("bias",e[4].dataType,e[4].dims,g)),v.push(U("output",e[0].dataType,o,g)),h&&v.push(U("mean_output",1,d)),m&&v.push(U("inv_std_output",1,d)),_&&v.push(U("input_skip_bias_sum",e[0].dataType,o,g));let S=se(e[0].dataType),T=se(1,g);return`

      ${b.registerUniforms(x).declareVariables(...v)}
      var<workgroup> sum_shared : array<${T}, ${w}>;
      var<workgroup> sum_squared_shared : array<${T}, ${w}>;

      ${b.mainStart([w,1,1])}
        let ix = local_id.x;
        let iy = global_id.x / ${w};

        let hidden_size_vectorized: u32 = uniforms.hidden_size / uniforms.components;
        var stride = hidden_size_vectorized / ${w};
        let offset = ix * stride + iy * hidden_size_vectorized;
        let offset1d = stride * ix;
        if (ix == ${w-1}) {
          stride = hidden_size_vectorized - stride * ix;
        }
        for (var i: u32 = 0; i < stride; i++) {
          let skip_value = skip[offset + i];
          let bias_value = ${c?"bias[offset1d + i]":S+"(0.0)"};
          let input_value = x[offset + i];
          let value = input_value + skip_value + bias_value;
          ${_?"input_skip_bias_sum[offset + i] = value;":""}
          output[offset + i] = value;
          let f32_value = ${mt(S,g,"value")};
          sum_shared[ix] += f32_value;
          sum_squared_shared[ix] += f32_value * f32_value;
        }
        workgroupBarrier();

        var reduce_size : u32 = ${w};
        for (var curr_size = reduce_size >> 1;  curr_size > 0; curr_size = reduce_size >> 1) {
          reduce_size = curr_size + (reduce_size & 1);
          if (ix < curr_size) {
            sum_shared[ix] += sum_shared[ix + reduce_size];
            sum_squared_shared[ix] += sum_squared_shared[ix + reduce_size];
          }
          workgroupBarrier();
        }

        let sum = sum_shared[0];
        let square_sum = sum_squared_shared[0];
        let mean = ${Le("sum",g)} / f32(uniforms.hidden_size);
        let inv_std_dev = inverseSqrt(${Le("square_sum",g)} / f32(uniforms.hidden_size) ${r?"":"- mean * mean"} + uniforms.epsilon);
        ${h?"mean_output[global_idx] = mean;":""}
        ${m?"inv_std_output[global_idx] = inv_std_dev;":""}

        for (var i: u32 = 0; i < stride; i++) {
          output[offset + i] = (output[offset + i] ${r?"":`- ${S}(mean)`}) *
            ${S}(inv_std_dev) * gamma[offset1d + i]
            ${p?"+ beta[offset1d + i]":""};
        }
      }`},y=[{dims:o,dataType:e[0].dataType}];return i>1&&y.push({dims:d,dataType:1}),i>2&&y.push({dims:d,dataType:1}),i>3&&y.push({dims:s,dataType:e[0].dataType}),{name:"SkipLayerNormalization",shaderCache:{hint:`${g};${h};${m};${_}`,inputDependencies:e.map((b,x)=>"type")},getShaderSource:$,getRunData:()=>({outputs:y,dispatchGroup:{x:Math.ceil(u/l)},programUniforms:f})}},vp=(e,t)=>{Do(e.inputs);let i=[0];e.outputCount>1&&i.push(-3),e.outputCount>2&&i.push(-3),e.outputCount>3&&i.push(3),e.compute(Uo(e.inputs,t,e.outputCount,!1),{outputs:i})}}),Po,At,No,ca,qo,Vo,xp,kp,Bh=C(()=>{W(),G(),ae(),F(),Po=(e,t)=>{if(!e||e.length<1)throw new Error("too few inputs");if(t.axes.length!==0){if(t.axes.length!==t.starts.length||t.axes.length!==t.ends.length)throw new Error("axes, starts and ends must have the same length")}else if(t.starts.length!==t.ends.length)throw new Error("starts and ends must have the same length");e.slice(1).forEach((i,a)=>{if(e[a+1].dataType!==6&&e[a+1].dataType!==7)throw new Error(`Input ${a} must be an array of int32 or int64`)})},At=(e,t)=>{let i=[];if(e.length>t)if(e[t].dataType===7)e[t].getBigInt64Array().forEach(a=>i.push(Number(a)));else if(e[t].dataType===6)e[t].getInt32Array().forEach(a=>i.push(Number(a)));else throw new Error(`Input ${t} must be an array of int32 or int64`);return i},No=(e,t)=>{if(e.length>1){let i=At(e,1),a=At(e,2),r=At(e,3);return r.length===0&&(r=[...Array(e[0].dims.length).keys()]),X({starts:i,ends:a,axes:r})}else return t},ca=(e,t,i,a,r)=>{let s=e;return e<0&&(s+=i[a[t]]),r[t]<0?Math.max(0,Math.min(s,i[a[t]]-1)):Math.max(0,Math.min(s,i[a[t]]))},qo=(e,t,i)=>`fn calculateInputIndices(output_indices: ${t.type.indices}) -> ${e.type.indices} {
          var input_indices: ${e.type.indices};
          var carry = 0u;
          for (var i = ${i.length-1}; i >= 0; i--) {
            let input_shape_i = ${N("uniforms.input_shape","i",i.length)};
            let steps_i = ${N("uniforms.steps","i",i.length)};
            let signs_i = ${N("uniforms.signs","i",i.length)};
            let starts_i = ${N("uniforms.starts","i",i.length)};
            var output_index = ${t.indicesGet("output_indices","i")};
            var input_index = output_index * steps_i + starts_i + carry;
            carry = input_index / input_shape_i;
            input_index = input_index % input_shape_i;
            if (signs_i < 0) {
              input_index = input_shape_i - input_index - 1u + starts_i;
            }
            ${e.indicesSet("input_indices","i","input_index")};
          }
          return input_indices;
      }`,Vo=(e,t)=>{let i=e[0].dims,a=k.size(i),r=t.axes.length>0?k.normalizeAxes(t.axes,i.length):[...Array(i.length).keys()],s=At(e,4);s.forEach(g=>g!==0||(()=>{throw new Error("step cannot be 0")})),s.length===0&&(s=Array(r.length).fill(1));let n=t.starts.map((g,f)=>ca(g,f,i,r,s)),o=t.ends.map((g,f)=>ca(g,f,i,r,s));if(r.length!==n.length||r.length!==o.length)throw new Error("start, ends and axes should have the same number of elements");if(r.length!==i.length)for(let g=0;g<i.length;++g)r.includes(g)||(n.splice(g,0,0),o.splice(g,0,i[g]),s.splice(g,0,1));let u=s.map(g=>Math.sign(g));s.forEach((g,f,$)=>{if(g<0){let y=(o[f]-n[f])/g,b=n[f],x=b+y*s[f];n[f]=x,o[f]=b,$[f]=-g}});let l=i.slice(0);r.forEach((g,f)=>{l[g]=Math.ceil((o[g]-n[g])/s[g])});let d={dims:l,dataType:e[0].dataType},p=U("output",e[0].dataType,l.length),c=I("input",e[0].dataType,e[0].dims.length),h=k.size(l),m=[{name:"outputSize",type:"u32"},{name:"starts",type:"u32",length:n.length},{name:"signs",type:"i32",length:u.length},{name:"steps",type:"u32",length:s.length}],_=[{type:12,data:h},{type:12,data:n},{type:6,data:u},{type:12,data:s},...q(e[0].dims,l)],w=g=>`
      ${g.registerUniforms(m).declareVariables(c,p)}
        ${qo(c,p,i)}
        ${g.mainStart()}
          ${g.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
          let output_indices = ${p.offsetToIndices("global_idx")};
          let input_indices = calculateInputIndices(output_indices);
          ${p.setByOffset("global_idx",c.getByIndices("input_indices"))}
      }`;return{name:"Slice",shaderCache:{hint:`${u.length}_${n.length}_${s.length}`,inputDependencies:["rank"]},getShaderSource:w,getRunData:()=>({outputs:[d],dispatchGroup:{x:Math.ceil(a/64)},programUniforms:_})}},xp=(e,t)=>{Po(e.inputs,t);let i=No(e.inputs,t);e.compute(Vo(e.inputs,i),{inputs:[0]})},kp=e=>{let t=e.starts,i=e.ends,a=e.axes;return X({starts:t,ends:i,axes:a})}}),Lo,Wo,Sp,Ip,Rh=C(()=>{W(),G(),ae(),We(),F(),Lo=e=>{if(!e||e.length!==1)throw new Error("Softmax op requires 1 input.")},Wo=(e,t)=>{let i=e.inputs[0],a=i.dims,r=k.size(a),s=a.length,n=k.normalizeAxis(t.axis,s),o=n<a.length-1,u,l=[];o?(l=Array.from({length:s},(v,S)=>S),l[n]=s-1,l[s-1]=n,u=e.compute(ge(i,l),{inputs:[i],outputs:[-1]})[0]):u=i;let d=u.dims,p=d[s-1],c=r/p,h=ie(p),m=p/h,_=64;c===1&&(_=256);let w=(v,S)=>S===4?`max(max(${v}.x, ${v}.y), max(${v}.z, ${v}.w))`:S===2?`max(${v}.x, ${v}.y)`:S===3?`max(max(${v}.x, ${v}.y), ${v}.z)`:v,g=I("x",u.dataType,u.dims,h),f=U("result",u.dataType,u.dims,h),$=g.type.value,y=se(u.dataType)==="f32"?`var threadMax = ${$}(-3.402823e+38f);`:`var threadMax = ${$}(-65504.0h);`,b=v=>`
      var<workgroup> rowMaxShared : ${$};
      var<workgroup> rowSumShared : ${$};
      var<workgroup> threadShared : array<${$}, ${_}>;

      fn getValue(row: i32, col: i32, row_stride: i32) -> ${$} {
        let index = row * row_stride + col;
        return x[index];
      }

      fn setValue(row: i32, col: i32, row_stride: i32, value: ${$}) {
        let index = row * row_stride + col;
        result[index] = value;
      }
      ${v.registerUniform("packedCols","i32").declareVariables(g,f)}
      ${v.mainStart(_)}
        let gindex = i32(global_idx);
        let lindex = i32(local_idx);
        const wg = ${_};
        let row = gindex / wg;
        let cols = uniforms.packedCols;
        let row_stride : i32 = uniforms.packedCols;

        // find the rows max
        ${y}
        for (var col = lindex; col < cols; col += wg) {
          let value = getValue(row, col, row_stride);
          threadMax = max(threadMax, value);
        }
        if (lindex < cols) {
          threadShared[lindex] = threadMax;
        }
        workgroupBarrier();

        var reduceSize = min(cols, wg);
        for (var currSize = reduceSize >> 1;  currSize > 0; currSize = reduceSize >> 1) {
          reduceSize = currSize + (reduceSize & 1);
          if (lindex < currSize) {
            threadShared[lindex] = max(threadShared[lindex], threadShared[lindex + reduceSize]);
          }
          workgroupBarrier();
        }
        if (lindex == 0) {
          rowMaxShared = ${$}(${w("threadShared[0]",h)});
        }
        workgroupBarrier();

        // find the rows sum
        var threadSum = ${$}(0.0);
        for (var col = lindex; col < cols; col += wg) {
          let subExp = exp(getValue(row, col, row_stride) - rowMaxShared);
          threadSum += subExp;
        }
        threadShared[lindex] = threadSum;
        workgroupBarrier();

        for (var currSize = wg >> 1;  currSize > 0; currSize = currSize >> 1) {
          if (lindex < currSize) {
            threadShared[lindex] = threadShared[lindex] + threadShared[lindex + currSize];
          }
          workgroupBarrier();
        }
        if (lindex == 0) {
          rowSumShared = ${$}(${Le("threadShared[0]",h)});
        }
        workgroupBarrier();

        // calculate final value for each element in the row
        for (var col = lindex; col < cols; col += wg) {
          var value = exp(getValue(row, col, row_stride) - rowMaxShared) / rowSumShared;
          // max operation protects against NaN since all values should be >=0
          value = max(value, ${$}(0.0));
          setValue(row, col, row_stride, value);
        }
      }`,x=e.compute({name:"Softmax",shaderCache:{hint:`${h};${_}`,inputDependencies:["type"]},getRunData:()=>({outputs:[{dims:d,dataType:u.dataType}],dispatchGroup:{x:c},programUniforms:[{type:6,data:m}]}),getShaderSource:b},{inputs:[u],outputs:[o?-1:0]})[0];o&&e.compute(ge(x,l),{inputs:[x]})},Sp=(e,t)=>{Lo(e.inputs),Wo(e,t)},Ip=e=>X({axis:e.axis})}),ha,Go,Ho,Fo,Tp,Mh=C(()=>{W(),G(),F(),ha=e=>Array.from(e.getBigInt64Array(),Number),Go=e=>{if(!e||e.length!==2)throw new Error("Tile requires 2 inputs.");if(e[0].dataType!==1&&e[0].dataType!==10&&e[0].dataType!==6&&e[0].dataType!==12)throw new Error("Tile only support float, float16, int32, and uint32 data types");if(e[1].dataType!==7)throw new Error("Tile `repeats` input should be of int64 data type");if(e[1].dims.length!==1)throw new Error("Tile `repeats` input should be 1-D");if(ha(e[1]).length!==e[0].dims.length)throw new Error("Tile `repeats` input should have same number of elements as rank of input data tensor")},Ho=(e,t)=>{let i=[];for(let a=0;a<e.length;++a)i.push(e[a]*t[a]);return i},Fo=(e,t)=>{let i=e[0].dims,a=t??ha(e[1]),r=Ho(i,a),s=k.size(r),n=e[0].dataType,o=I("input",n,i.length),u=U("output",n,r.length),l=d=>`
      const inputShape = ${o.indices(...i)};
      ${d.registerUniform("output_size","u32").declareVariables(o,u)}
      ${d.mainStart()}
      ${d.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
      let output_indices = ${u.offsetToIndices("global_idx")};
      var input_indices: ${o.type.indices};
      for (var i = 0; i < ${i.length}; i++) {
        let input_dim_i = ${o.indicesGet("uniforms.input_shape","i")};
        let input_dim_value = ${u.indicesGet("output_indices","i")}  % input_dim_i;

        ${o.indicesSet("input_indices","i","input_dim_value")}
      }
      ${u.setByOffset("global_idx",o.getByIndices("input_indices"))}
    }`;return{name:"Tile",shaderCache:{hint:`${a}`,inputDependencies:["rank"]},getRunData:()=>({outputs:[{dims:r,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(s/64)},programUniforms:[{type:12,data:s},...q(e[0].dims,r)]}),getShaderSource:l}},Tp=e=>{Go(e.inputs),e.compute(Fo(e.inputs),{inputs:[0]})}}),Ko,jo,zp,Dh=C(()=>{W(),G(),F(),Ko=(e,t,i,a,r)=>{let s=U("output_data",r,i.length,4),n=I("a_data",t[1].dataType,t[1].dims.length,4),o=I("b_data",t[2].dataType,t[2].dims.length,4),u=I("c_data",t[0].dataType,t[0].dims.length,4),l,d=(p,c,h)=>`select(${c}, ${p}, ${h})`;if(!a)l=s.setByOffset("global_idx",d(n.getByOffset("global_idx"),o.getByOffset("global_idx"),u.getByOffset("global_idx")));else{let p=(c,h,m="")=>{let _=`a_data[index_a${h}][component_a${h}]`,w=`b_data[index_b${h}][component_b${h}]`,g=`bool(c_data[index_c${h}] & (0xffu << (component_c${h} * 8)))`;return`
            let output_indices${h} = ${s.offsetToIndices(`global_idx * 4u + ${h}u`)};
            let offset_a${h} = ${n.broadcastedIndicesToOffset(`output_indices${h}`,s)};
            let offset_b${h} = ${o.broadcastedIndicesToOffset(`output_indices${h}`,s)};
            let offset_c${h} = ${u.broadcastedIndicesToOffset(`output_indices${h}`,s)};
            let index_a${h} = offset_a${h} / 4u;
            let index_b${h} = offset_b${h} / 4u;
            let index_c${h} = offset_c${h} / 4u;
            let component_a${h} = offset_a${h} % 4u;
            let component_b${h} = offset_b${h} % 4u;
            let component_c${h} = offset_c${h} % 4u;
            ${c}[${h}] = ${m}(${d(_,w,g)});
          `};r===9?l=`
            var data = vec4<u32>(0);
            ${p("data",0,"u32")}
            ${p("data",1,"u32")}
            ${p("data",2,"u32")}
            ${p("data",3,"u32")}
            output_data[global_idx] = dot(vec4<u32>(0x1, 0x100, 0x10000, 0x1000000), vec4<u32>(data));`:l=`
            ${p("output_data[global_idx]",0)}
            ${p("output_data[global_idx]",1)}
            ${p("output_data[global_idx]",2)}
            ${p("output_data[global_idx]",3)}
          `}return`
        ${e.registerUniform("vec_size","u32").declareVariables(u,n,o,s)}
        ${e.mainStart()}
        ${e.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.vec_size")}
        ${l}
      }`},jo=e=>{let t=e[1].dims,i=e[2].dims,a=e[0].dims,r=e[1].dataType,s=!(k.areEqual(t,i)&&k.areEqual(i,a)),n=t,o=k.size(t);if(s){let l=$t.calcShape($t.calcShape(t,i,!1),a,!1);if(!l)throw new Error("Can't perform where op on the given tensors");n=l,o=k.size(n)}let u=Math.ceil(o/4);return{name:"Where",shaderCache:{inputDependencies:["rank","rank","rank"]},getShaderSource:l=>Ko(l,e,n,s,r),getRunData:()=>({outputs:[{dims:n,dataType:r}],dispatchGroup:{x:Math.ceil(o/64/4)},programUniforms:[{type:12,data:u},...q(a,t,i,n)]})}},zp=e=>{e.compute(jo(e.inputs))}}),Ep,Uh=C(()=>{Xc(),nr(),Yc(),Jc(),eh(),th(),ih(),oh(),lh(),dh(),ph(),ch(),hh(),fh(),mh(),gh(),_h(),yh(),wh(),$h(),bh(),vh(),xh(),kh(),Sh(),jd(),Ih(),Th(),zh(),Eh(),Ch(),rr(),Ah(),Jd(),Oh(),Bh(),Rh(),Xd(),Mh(),We(),sr(),Dh(),Ep=new Map([["Abs",[vl]],["Acos",[xl]],["Acosh",[kl]],["Add",[rd]],["ArgMax",[yl,Aa]],["ArgMin",[_l,Aa]],["Asin",[Sl]],["Asinh",[Il]],["Atan",[Tl]],["Atanh",[zl]],["Attention",[wl]],["AveragePool",[up,op]],["BatchNormalization",[$l]],["BiasAdd",[bl]],["BiasSplitGelu",[ad]],["Cast",[Cl,El]],["Ceil",[Ol]],["Clip",[Al]],["Concat",[fd,md]],["Conv",[Ua,Da]],["ConvTranspose",[Sd,kd]],["Cos",[Bl]],["Cosh",[Rl]],["CumSum",[Id,Td]],["DepthToSpace",[zd,Ed]],["DequantizeLinear",[mp,gp]],["Div",[nd]],["Einsum",[Cd,Ad]],["Elu",[Ml,Ut]],["Equal",[sd]],["Erf",[Dl]],["Exp",[Ul]],["Expand",[Od]],["FastGelu",[Bd]],["Floor",[Pl]],["FusedConv",[Ua,Da]],["Gather",[Md,Rd]],["GatherElements",[Vd,qd]],["GatherBlockQuantized",[Pd,Nd]],["GatherND",[Dd,Ud]],["Gelu",[Nl]],["Gemm",[Wd,Ld]],["GlobalAveragePool",[dp,lp]],["GlobalMaxPool",[fp,hp]],["Greater",[dd]],["GreaterOrEqual",[cd]],["GridSample",[Gd,Hd]],["GroupQueryAttention",[ep]],["HardSigmoid",[Kl,Fl]],["InstanceNormalization",[tp]],["LayerNormalization",[ip]],["LeakyRelu",[ql,Ut]],["Less",[pd]],["LessOrEqual",[hd]],["Log",[td]],["MatMul",[ap]],["MatMulNBits",[rp,np]],["MaxPool",[pp,cp]],["Mul",[od]],["MultiHeadAttention",[Kd,Fd]],["Neg",[Ll]],["Not",[Vl]],["Pad",[sp]],["Pow",[ud]],["QuickGelu",[id,Ut]],["Range",[_p]],["Reciprocal",[Wl]],["ReduceMin",[cl]],["ReduceMean",[ol]],["ReduceMax",[pl]],["ReduceSum",[fl]],["ReduceProd",[hl]],["ReduceL1",[ul]],["ReduceL2",[ll]],["ReduceLogSum",[gl]],["ReduceLogSumExp",[dl]],["ReduceSumSquare",[ml]],["Relu",[Gl]],["Resize",[$p,bp]],["RotaryEmbedding",[Yd]],["ScatterND",[wp,yp]],["Sigmoid",[Hl]],["Sin",[jl]],["Sinh",[Zl]],["Slice",[xp,kp]],["SkipLayerNormalization",[vp]],["Split",[Zd,Qd]],["Sqrt",[Ql]],["Softmax",[Sp,Ip]],["Sub",[ld]],["Tan",[Xl]],["Tanh",[Yl]],["ThresholdedRelu",[ed,Ut]],["Tile",[Tp]],["Transpose",[Zu,Qu]],["Where",[zp]]])}),Cp,Ph=C(()=>{we(),Pe(),F(),Cp=class{constructor(e){this.backend=e,this.repo=new Map,this.attributesBound=!1}getArtifact(e){return this.repo.get(e)}setArtifact(e,t){this.repo.set(e,t)}run(e,t,i,a,r){Oe(e.programInfo.name);let s=this.backend.device,n=this.backend.getComputePassEncoder();this.backend.writeTimestamp(this.backend.pendingDispatchNumber*2);let o=[];for(let l of t)o.push({binding:o.length,resource:{buffer:l.buffer}});for(let l of i)o.push({binding:o.length,resource:{buffer:l.buffer}});r&&o.push({binding:o.length,resource:r});let u=s.createBindGroup({layout:e.computePipeline.getBindGroupLayout(0),entries:o,label:e.programInfo.name});if(this.backend.sessionStatus==="capturing"){let l={kernelId:this.backend.currentKernelId,computePipeline:e.computePipeline,bindGroup:u,dispatchGroup:a};this.backend.capturedCommandList.get(this.backend.currentSessionId).push(l)}n.setPipeline(e.computePipeline),n.setBindGroup(0,u),n.dispatchWorkgroups(...a),this.backend.writeTimestamp(this.backend.pendingDispatchNumber*2+1),this.backend.pendingDispatchNumber++,(this.backend.pendingDispatchNumber>=this.backend.maxDispatchNumber||this.backend.queryType==="at-passes")&&this.backend.endComputePass(),this.backend.pendingDispatchNumber>=this.backend.maxDispatchNumber&&this.backend.flush(),Te(e.programInfo.name)}dispose(){}build(e,t){Oe(e.name);let i=this.backend.device,a=[];[{feature:"shader-f16",extension:"f16"},{feature:"subgroups",extension:"subgroups"}].forEach(l=>{i.features.has(l.feature)&&a.push(`enable ${l.extension};`)});let r=ju(t,this.backend.device.limits),s=e.getShaderSource(r),n=`${a.join(`
`)}
${r.additionalImplementations}
${s}`,o=i.createShaderModule({code:n,label:e.name});Z("verbose",()=>`[WebGPU] ${e.name} shader code: ${n}`);let u=i.createComputePipeline({compute:{module:o,entryPoint:"main"},layout:"auto",label:e.name});return Te(e.name),{programInfo:e,computePipeline:u,uniformVariablesInfo:r.variablesInfo}}normalizeDispatchGroupSize(e){let t=typeof e=="number"?e:e.x,i=typeof e=="number"?1:e.y||1,a=typeof e=="number"?1:e.z||1,r=this.backend.device.limits.maxComputeWorkgroupsPerDimension;if(t<=r&&i<=r&&a<=r)return[t,i,a];let s=t*i*a,n=Math.ceil(Math.sqrt(s));if(n>r){if(n=Math.ceil(Math.cbrt(s)),n>r)throw new Error("Total dispatch size exceeds WebGPU maximum.");return[n,n,n]}else return[n,n,1]}}}),Ap={};Wt(Ap,{WebGpuBackend:()=>Op});var Zo,Qo,Xo,Op,Nh=C(()=>{we(),W(),Pe(),Wu(),Zc(),Uh(),Ph(),Zo=(e,t)=>{if(t.length!==e.length)throw new Error(`inputDependencies length ${t.length} is not equal to inputTensors length ${e.length}.`);let i=[];for(let a=0;a<e.length;++a){let r=e[a].dataType;switch(t[a]){case"none":{i.push("");break}case"type":{i.push(`${r}`);break}case"rank":{let s=e[a].dims.length;i.push(`${r};${s}`);break}case"dims":{let s=e[a].dims.join(",");i.push(`${r};${s}`);break}default:throw new Error(`unsupported input dependency: ${t[a]}`)}}return i.join("|")},Qo=(e,t,i)=>{let a=e.name;return e.shaderCache?.hint&&(a+="["+e.shaderCache.hint+"]"),a+=":"+i+`:${Zo(t,e.shaderCache?.inputDependencies??new Array(t.length).fill("dims"))}`,a},Xo=class{constructor(e){e&&(this.architecture=e.architecture,this.vendor=e.vendor)}isArchitecture(e){return this.architecture===e}isVendor(e){return this.vendor===e}},Op=class{constructor(){this.currentSessionId=null,this.currentKernelId=null,this.commandEncoder=null,this.computePassEncoder=null,this.maxDispatchNumber=16,this.pendingDispatchNumber=0,this.pendingKernels=[],this.pendingQueries=new Map,this.sessionStatus="default",this.capturedCommandList=new Map,this.capturedPendingKernels=new Map,this.sessionExternalDataMapping=new Map}get currentKernelCustomData(){if(this.currentKernelId===null)throw new Error("currentKernelCustomData(): currentKernelId is null. (should not happen)");let e=this.kernelCustomData.get(this.currentKernelId);return e||(e={},this.kernelCustomData.set(this.currentKernelId,e)),e}async initialize(e,t){this.env=e;let i=[],a={requiredLimits:{maxComputeWorkgroupStorageSize:t.limits.maxComputeWorkgroupStorageSize,maxComputeWorkgroupsPerDimension:t.limits.maxComputeWorkgroupsPerDimension,maxStorageBufferBindingSize:t.limits.maxStorageBufferBindingSize,maxBufferSize:t.limits.maxBufferSize,maxComputeInvocationsPerWorkgroup:t.limits.maxComputeInvocationsPerWorkgroup,maxComputeWorkgroupSizeX:t.limits.maxComputeWorkgroupSizeX,maxComputeWorkgroupSizeY:t.limits.maxComputeWorkgroupSizeY,maxComputeWorkgroupSizeZ:t.limits.maxComputeWorkgroupSizeZ},requiredFeatures:i},r=s=>t.features.has(s)&&i.push(s)&&!0;r("chromium-experimental-timestamp-query-inside-passes")||r("timestamp-query"),r("shader-f16"),r("subgroups"),this.device=await t.requestDevice(a),this.adapterInfo=new Xo(t.info||await t.requestAdapterInfo()),this.gpuDataManager=Fu(this),this.programManager=new Cp(this),this.kernels=new Map,this.kernelPersistentData=new Map,this.kernelCustomData=new Map,er(e.logLevel,!!e.debug),this.device.onuncapturederror=s=>{s.error instanceof GPUValidationError&&console.error(`An uncaught WebGPU validation error was raised: ${s.error.message}`)},Object.defineProperty(this.env.webgpu,"device",{value:this.device,writable:!1,enumerable:!0,configurable:!1}),Object.defineProperty(this.env.webgpu,"adapter",{value:t,writable:!1,enumerable:!0,configurable:!1}),this.setQueryType()}dispose(){typeof this.querySet<"u"&&this.querySet.destroy(),this.gpuDataManager.dispose()}getCommandEncoder(){return this.commandEncoder||(this.commandEncoder=this.device.createCommandEncoder()),this.commandEncoder}getComputePassEncoder(){if(!this.computePassEncoder){let e=this.getCommandEncoder(),t={};this.queryType==="at-passes"&&(t.timestampWrites={querySet:this.querySet,beginningOfPassWriteIndex:this.pendingDispatchNumber*2,endOfPassWriteIndex:this.pendingDispatchNumber*2+1}),this.computePassEncoder=e.beginComputePass(t)}return this.computePassEncoder}endComputePass(){this.computePassEncoder&&(this.computePassEncoder.end(),this.computePassEncoder=null)}flush(){if(!this.commandEncoder)return;Oe(),this.endComputePass();let e;this.queryType!=="none"&&(this.commandEncoder.resolveQuerySet(this.querySet,0,this.pendingDispatchNumber*2,this.queryResolveBuffer,0),e=this.device.createBuffer({size:this.pendingDispatchNumber*2*8,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),this.pendingQueries.set(e,this.pendingKernels),this.pendingKernels=[],this.commandEncoder.copyBufferToBuffer(this.queryResolveBuffer,0,e,0,this.pendingDispatchNumber*2*8)),this.device.queue.submit([this.commandEncoder.finish()]),this.gpuDataManager.refreshPendingBuffers(),this.commandEncoder=null,this.pendingDispatchNumber=0,this.queryType!=="none"&&e.mapAsync(GPUMapMode.READ).then(()=>{let t=new BigUint64Array(e.getMappedRange()),i=this.pendingQueries.get(e);for(let a=0;a<t.length/2;a++){let r=i[a],s=r.kernelId,n=this.kernels.get(s),o=n.kernelType,u=n.kernelName,l=r.programName,d=r.inputTensorViews,p=r.outputTensorViews,c=t[a*2],h=t[a*2+1];typeof this.queryTimeBase>"u"&&(this.queryTimeBase=c);let m=Number(c-this.queryTimeBase),_=Number(h-this.queryTimeBase);if(!Number.isSafeInteger(m)||!Number.isSafeInteger(_))throw new RangeError("incorrect timestamp range");if(this.env.webgpu.profiling?.ondata)this.env.webgpu.profiling.ondata({version:1,inputsMetadata:d.map(w=>({dims:w.dims,dataType:De(w.dataType)})),outputsMetadata:p.map(w=>({dims:w.dims,dataType:De(w.dataType)})),kernelId:s,kernelType:o,kernelName:u,programName:l,startTime:m,endTime:_});else{let w="";d.forEach((f,$)=>{w+=`input[${$}]: [${f.dims}] | ${De(f.dataType)}, `});let g="";p.forEach((f,$)=>{g+=`output[${$}]: [${f.dims}] | ${De(f.dataType)}, `}),console.log(`[profiling] kernel "${s}|${o}|${u}|${l}" ${w}${g}start time: ${m} ns, execution time: ${_-m} ns`)}ui("GPU",`${l}::${c}::${h}`)}e.unmap(),this.pendingQueries.delete(e)}),Te()}run(e,t,i,a,r,s){Oe(e.name);let n=[];for(let f=0;f<t.length;++f){let $=t[f].data;if($===0)continue;let y=this.gpuDataManager.get($);if(!y)throw new Error(`no GPU data for input: ${$}`);n.push(y)}let{outputs:o,dispatchGroup:u,programUniforms:l}=e.getRunData(t),d=i.length===0?o.map((f,$)=>$):i;if(d.length!==o.length)throw new Error(`Output size ${d.length} must be equal to ${o.length}.`);let p=[],c=[];for(let f=0;f<o.length;++f){if(!Number.isInteger(d[f])||d[f]<-3||d[f]>=s)throw new Error(`Invalid output index: ${d[f]}`);if(d[f]===-3)continue;let $=d[f]===-1,y=d[f]===-2,b=$||y?r(o[f].dataType,o[f].dims):a(d[f],o[f].dataType,o[f].dims);if(p.push(b),b.data===0)continue;let x=this.gpuDataManager.get(b.data);if(!x)throw new Error(`no GPU data for output: ${b.data}`);if($&&this.temporaryData.push(x),y){let v=this.kernelPersistentData.get(this.currentKernelId);v||(v=[],this.kernelPersistentData.set(this.currentKernelId,v)),v.push(x)}c.push(x)}if(n.length!==t.length||c.length!==p.length){if(c.length===0)return Te(e.name),p;throw new Error(`Program ${e.name} has zero-sized tensor(s) in inputs or outputs. This is not supported now.`)}let h;if(l){let f=0,$=[];l.forEach(v=>{let S=typeof v.data=="number"?[v.data]:v.data;if(S.length===0)return;let T=v.type===10?2:4,O,V;v.type===10?(V=S.length>4?16:S.length>2?8:S.length*T,O=S.length>4?16:T*S.length):(V=S.length<=2?S.length*T:16,O=16),f=Math.ceil(f/V)*V,$.push(f);let P=v.type===10?8:4;f+=S.length>4?Math.ceil(S.length/P)*O:S.length*T});let y=16;f=Math.ceil(f/y)*y;let b=new ArrayBuffer(f);l.forEach((v,S)=>{let T=$[S],O=typeof v.data=="number"?[v.data]:v.data;if(v.type===6)new Int32Array(b,T,O.length).set(O);else if(v.type===12)new Uint32Array(b,T,O.length).set(O);else if(v.type===10)new Uint16Array(b,T,O.length).set(O);else if(v.type===1)new Float32Array(b,T,O.length).set(O);else throw new Error(`Unsupported uniform type: ${De(v.type)}`)});let x=this.gpuDataManager.create(f,GPUBufferUsage.COPY_DST|GPUBufferUsage.UNIFORM);this.device.queue.writeBuffer(x.buffer,0,b,0,f),this.gpuDataManager.release(x.id),h={offset:0,size:f,buffer:x.buffer}}let m=this.programManager.normalizeDispatchGroupSize(u),_=m[1]===1&&m[2]===1,w=Qo(e,t,_),g=this.programManager.getArtifact(w);if(g||(g=this.programManager.build(e,m),this.programManager.setArtifact(w,g),Z("info",()=>`[artifact] key: ${w}, programName: ${e.name}`)),l&&g.uniformVariablesInfo){if(l.length!==g.uniformVariablesInfo.length)throw new Error(`Uniform variables count mismatch: expect ${g.uniformVariablesInfo.length}, got ${l.length} in program "${g.programInfo.name}".`);for(let f=0;f<l.length;f++){let $=l[f],y=$.type,b=typeof $.data=="number"?1:$.data.length,[x,v]=g.uniformVariablesInfo[f];if(y!==x||b!==v)throw new Error(`Uniform variable ${f} mismatch: expect type ${x} with size ${v}, got type ${y} with size ${b} in program "${g.programInfo.name}".`)}}if(Z("info",()=>`[ProgramManager] run "${e.name}" (key=${w}) with ${m[0]}x${m[1]}x${m[2]}`),this.queryType!=="none"||this.sessionStatus==="capturing"){let f={kernelId:this.currentKernelId,programName:g.programInfo.name,inputTensorViews:t,outputTensorViews:p};this.pendingKernels.push(f),this.sessionStatus==="capturing"&&this.capturedPendingKernels.get(this.currentSessionId).push(f)}return this.programManager.run(g,n,c,m,h),Te(e.name),p}upload(e,t){this.gpuDataManager.upload(e,t)}memcpy(e,t){this.gpuDataManager.memcpy(e,t)}async download(e,t){await this.gpuDataManager.download(e,t)}alloc(e){return this.gpuDataManager.create(e).id}free(e){return this.gpuDataManager.release(e)}createKernel(e,t,i,a){let r=Ep.get(e);if(!r)throw new Error(`kernel not implemented: ${e}`);let s={kernelType:e,kernelName:a,kernelEntry:r[0],attributes:[r[1],i]};this.kernels.set(t,s)}releaseKernel(e){let t=this.kernelPersistentData.get(e);if(t){for(let i of t)this.gpuDataManager.release(i.id);this.kernelPersistentData.delete(e)}this.kernelCustomData.delete(e),this.kernels.delete(e)}computeKernel(e,t,i){let a=this.kernels.get(e);if(!a)throw new Error(`kernel not created: ${e}`);let r=a.kernelType,s=a.kernelName,n=a.kernelEntry,o=a.attributes;if(this.currentKernelId!==null)throw new Error(`kernel "[${r}] ${s}" is not allowed to be called recursively`);this.currentKernelId=e,o[0]&&(o[1]=o[0](o[1]),o[0]=void 0),Z("info",()=>`[WebGPU] Start to run kernel "[${r}] ${s}"...`);let u=this.env.debug;this.temporaryData=[];try{return u&&this.device.pushErrorScope("validation"),n(t,o[1]),0}catch(l){return i.push(Promise.resolve(`[WebGPU] Kernel "[${r}] ${s}" failed. ${l}`)),1}finally{u&&i.push(this.device.popErrorScope().then(l=>l?`GPU validation error for kernel "[${r}] ${s}": ${l.message}`:null));for(let l of this.temporaryData)this.gpuDataManager.release(l.id);this.temporaryData=[],this.currentKernelId=null}}registerBuffer(e,t,i,a){let r=this.sessionExternalDataMapping.get(e);r||(r=new Map,this.sessionExternalDataMapping.set(e,r));let s=r.get(t),n=this.gpuDataManager.registerExternalBuffer(i,a,s);return r.set(t,[n,i]),n}unregisterBuffers(e){let t=this.sessionExternalDataMapping.get(e);t&&(t.forEach(i=>this.gpuDataManager.unregisterExternalBuffer(i[0])),this.sessionExternalDataMapping.delete(e))}getBuffer(e){let t=this.gpuDataManager.get(e);if(!t)throw new Error(`no GPU data for buffer: ${e}`);return t.buffer}createDownloader(e,t,i){return async()=>{let a=await za(this,e,t);return tr(a.buffer,i)}}writeTimestamp(e){this.queryType==="inside-passes"&&this.computePassEncoder.writeTimestamp(this.querySet,e)}setQueryType(){this.queryType="none",(this.env.webgpu.profiling?.mode==="default"||(typeof this.env.trace>"u"?this.env.wasm.trace:this.env.trace))&&(this.device.features.has("chromium-experimental-timestamp-query-inside-passes")?this.queryType="inside-passes":this.device.features.has("timestamp-query")&&(this.queryType="at-passes"),this.queryType!=="none"&&typeof this.querySet>"u"&&(this.querySet=this.device.createQuerySet({type:"timestamp",count:this.maxDispatchNumber*2}),this.queryResolveBuffer=this.device.createBuffer({size:this.maxDispatchNumber*2*8,usage:GPUBufferUsage.COPY_SRC|GPUBufferUsage.QUERY_RESOLVE})))}captureBegin(){Z("info","captureBegin"),this.capturedCommandList.get(this.currentSessionId)||this.capturedCommandList.set(this.currentSessionId,[]),this.capturedPendingKernels.get(this.currentSessionId)||this.capturedPendingKernels.set(this.currentSessionId,[]),this.flush(),this.sessionStatus="capturing"}captureEnd(){Z("info","captureEnd"),this.flush(),this.sessionStatus="default"}replay(){Z("info","replay"),this.sessionStatus="replaying";let e=this.capturedCommandList.get(this.currentSessionId),t=this.capturedPendingKernels.get(this.currentSessionId),i=e.length;this.pendingKernels=[];for(let a=0;a<i;a++){let r=this.getComputePassEncoder(),s=e[a];this.writeTimestamp(this.pendingDispatchNumber*2),r.setPipeline(s.computePipeline),r.setBindGroup(0,s.bindGroup),r.dispatchWorkgroups(...s.dispatchGroup),this.writeTimestamp(this.pendingDispatchNumber*2+1),this.pendingDispatchNumber++,this.queryType!=="none"&&this.pendingKernels.push(t[a]),(this.pendingDispatchNumber>=this.maxDispatchNumber||this.queryType==="at-passes")&&this.endComputePass(),this.pendingDispatchNumber>=this.maxDispatchNumber&&this.flush()}this.flush(),this.sessionStatus="default"}onCreateSession(){this.gpuDataManager.onCreateSession()}onReleaseSession(e){this.unregisterBuffers(e),this.capturedCommandList.has(e)&&this.capturedCommandList.delete(e),this.capturedPendingKernels.has(e)&&this.capturedPendingKernels.delete(e),this.gpuDataManager.onReleaseSession(e)}onRunStart(e){this.currentSessionId=e,this.setQueryType()}}}),Bp={};Wt(Bp,{init:()=>Rp});var ei,Yo,Rp,qh=C(()=>{W(),Pe(),G(),jc(),ei=class Mp{constructor(t,i,a,r){this.module=t,this.dataType=i,this.data=a,this.dims=r}getFloat32Array(){if(this.dataType!==1)throw new Error("Invalid data type");let t=k.size(this.dims);return t===0?new Float32Array:new Float32Array(this.module.HEAP8.buffer,this.data,t)}getBigInt64Array(){if(this.dataType!==7)throw new Error("Invalid data type");let t=k.size(this.dims);return t===0?new BigInt64Array:new BigInt64Array(this.module.HEAP8.buffer,this.data,t)}getInt32Array(){if(this.dataType!==6)throw new Error("Invalid data type");let t=k.size(this.dims);return t===0?new Int32Array:new Int32Array(this.module.HEAP8.buffer,this.data,t)}getUint16Array(){if(this.dataType!==10&&this.dataType!==4)throw new Error("Invalid data type");let t=k.size(this.dims);return t===0?new Uint16Array:new Uint16Array(this.module.HEAP8.buffer,this.data,t)}reshape(t){if(k.size(t)!==k.size(this.dims))throw new Error("Invalid new shape");return new Mp(this.module,this.dataType,this.data,t)}},Yo=class{constructor(e,t,i){this.module=e,this.backend=t,this.customDataOffset=0,this.customDataSize=0,this.adapterInfo=t.adapterInfo;let a=e.PTR_SIZE,r=i/e.PTR_SIZE,s=a===4?"i32":"i64";this.opKernelContext=Number(e.getValue(a*r++,s));let n=Number(e.getValue(a*r++,s));this.outputCount=Number(e.getValue(a*r++,s)),this.customDataOffset=Number(e.getValue(a*r++,"*")),this.customDataSize=Number(e.getValue(a*r++,s));let o=[];for(let u=0;u<n;u++){let l=Number(e.getValue(a*r++,s)),d=Number(e.getValue(a*r++,"*")),p=Number(e.getValue(a*r++,s)),c=[];for(let h=0;h<p;h++)c.push(Number(e.getValue(a*r++,s)));o.push(new ei(e,l,d,c))}this.inputs=o}get kernelCustomData(){return this.backend.currentKernelCustomData}get customDataBuffer(){return this.module.HEAPU8.subarray(this.customDataOffset,this.customDataOffset+this.customDataSize)}compute(e,t){let i=t?.inputs?.map(n=>typeof n=="number"?this.inputs[n]:n)??this.inputs,a=t?.outputs??[],r=(n,o,u)=>new ei(this.module,o,this.output(n,u),u),s=(n,o)=>{let u=Xe(n,o);if(!u)throw new Error(`Unsupported data type: ${n}`);let l=u>0?this.backend.gpuDataManager.create(u).id:0;return new ei(this.module,n,l,o)};return this.backend.run(e,i,a,r,s,this.outputCount)}output(e,t){let i=this.module.stackSave();try{let a=this.module.PTR_SIZE,r=a===4?"i32":"i64",s=this.module.stackAlloc((1+t.length)*a);this.module.setValue(s,t.length,r);for(let n=0;n<t.length;n++)this.module.setValue(s+a*(n+1),t[n],r);return this.module._JsepOutput(this.opKernelContext,e,s)}catch(a){throw new Error(`Failed to generate kernel's output[${e}] with dims [${t}]. If you are running with pre-allocated output, please make sure the output type/dims are correct. Error: ${a}`)}finally{this.module.stackRestore(i)}}},Rp=async(e,t,i,a)=>{let r=t.jsepInit;if(!r)throw new Error("Failed to initialize JSEP. The WebAssembly module is not built with JSEP support.");if(e==="webgpu"){let s=(Nh(),yi(Ap)).WebGpuBackend,n=new s;await n.initialize(i,a),r("webgpu",[n,o=>n.alloc(Number(o)),o=>n.free(o),(o,u,l,d=!1)=>{if(d)Z("verbose",()=>`[WebGPU] jsepCopyGpuToGpu: src=${Number(o)}, dst=${Number(u)}, size=${Number(l)}`),n.memcpy(Number(o),Number(u));else{Z("verbose",()=>`[WebGPU] jsepCopyCpuToGpu: dataOffset=${Number(o)}, gpuDataId=${Number(u)}, size=${Number(l)}`);let p=t.HEAPU8.subarray(Number(o>>>0),Number(o>>>0)+Number(l));n.upload(Number(u),p)}},async(o,u,l)=>{Z("verbose",()=>`[WebGPU] jsepCopyGpuToCpu: gpuDataId=${o}, dataOffset=${u}, size=${l}`),await n.download(Number(o),()=>t.HEAPU8.subarray(Number(u)>>>0,Number(u+l)>>>0))},(o,u,l)=>n.createKernel(o,Number(u),l,t.UTF8ToString(t._JsepGetNodeName(Number(u)))),o=>n.releaseKernel(o),(o,u,l,d)=>{Z("verbose",()=>`[WebGPU] jsepRun: sessionHandle=${l}, kernel=${o}, contextDataOffset=${u}`);let p=new Yo(t,n,Number(u));return n.computeKernel(Number(o),p,d)},()=>n.captureBegin(),()=>n.captureEnd(),()=>n.replay()])}else{let s=new Hu(i);r("webnn",[s,()=>s.reserveTensorId(),n=>s.releaseTensorId(n),async(n,o,u,l,d)=>s.ensureTensor(n,o,u,l,d),(n,o)=>{s.uploadTensor(n,o)},async(n,o)=>s.downloadTensor(n,o),(n,o)=>s.registerMLContext(n,o),!!i.trace])}}}),Jo,cr,hr,qe,eu,fa,mi,fr,mr,ma,gr,_r,yr,Dp=C(()=>{we(),Hc(),Fc(),W(),ot(),Qa(),Nu(),Jo=(e,t)=>{te()._OrtInit(e,t)!==0&&J("Can't initialize onnxruntime.")},cr=async e=>{Jo(e.wasm.numThreads,di(e.logLevel))},hr=async(e,t)=>{te().asyncInit?.();let i=e.webgpu.adapter;if(t==="webgpu"){if(typeof navigator>"u"||!navigator.gpu)throw new Error("WebGPU is not supported in current environment");if(i){if(typeof i.limits!="object"||typeof i.features!="object"||typeof i.requestDevice!="function")throw new Error("Invalid GPU adapter set in `env.webgpu.adapter`. It must be a GPUAdapter object.")}else{let a=e.webgpu.powerPreference;if(a!==void 0&&a!=="low-power"&&a!=="high-performance")throw new Error(`Invalid powerPreference setting: "${a}"`);let r=e.webgpu.forceFallbackAdapter;if(r!==void 0&&typeof r!="boolean")throw new Error(`Invalid forceFallbackAdapter setting: "${r}"`);if(i=await navigator.gpu.requestAdapter({powerPreference:a,forceFallbackAdapter:r}),!i)throw new Error('Failed to get GPU adapter. You may need to enable flag "--enable-unsafe-webgpu" if you are using Chrome.')}}if(t==="webnn"&&(typeof navigator>"u"||!navigator.ml))throw new Error("WebNN is not supported in current environment");{let a=(qh(),yi(Bp)).init;t==="webgpu"&&await a("webgpu",te(),e,i),t==="webnn"&&await a("webnn",te(),e)}},qe=new Map,eu=e=>{let t=te(),i=t.stackSave();try{let a=t.PTR_SIZE,r=t.stackAlloc(2*a);t._OrtGetInputOutputCount(e,r,r+a)!==0&&J("Can't get session input/output count.");let s=a===4?"i32":"i64";return[Number(t.getValue(r,s)),Number(t.getValue(r+a,s))]}finally{t.stackRestore(i)}},fa=(e,t)=>{let i=te(),a=i.stackSave(),r=0;try{let s=i.PTR_SIZE,n=i.stackAlloc(2*s);i._OrtGetInputOutputMetadata(e,t,n,n+s)!==0&&J("Can't get session input/output metadata.");let o=Number(i.getValue(n,"*"));r=Number(i.getValue(n+s,"*"));let u=i.HEAP32[r/4];if(u===0)return[o,0];let l=i.HEAPU32[r/4+1],d=[];for(let p=0;p<l;p++){let c=Number(i.getValue(r+8+p*s,"*"));d.push(c!==0?i.UTF8ToString(c):Number(i.getValue(r+8+(p+l)*s,"*")))}return[o,u,d]}finally{i.stackRestore(a),r!==0&&i._OrtFree(r)}},mi=e=>{let t=te(),i=t._malloc(e.byteLength);if(i===0)throw new Error(`Can't create a session. failed to allocate a buffer of size ${e.byteLength}.`);return t.HEAPU8.set(e,i),[i,e.byteLength]},fr=async(e,t)=>{let i,a,r=te();Array.isArray(e)?[i,a]=e:e.buffer===r.HEAPU8.buffer?[i,a]=[e.byteOffset,e.byteLength]:[i,a]=mi(e);let s=0,n=0,o=0,u=[],l=[],d=[];try{if([n,u]=await Pu(t),t?.externalData&&r.mountExternalData){let y=[];for(let b of t.externalData){let x=typeof b=="string"?b:b.path;y.push(Ja(typeof b=="string"?b:b.data).then(v=>{r.mountExternalData(x,v)}))}await Promise.all(y)}for(let y of t?.executionProviders??[])if((typeof y=="string"?y:y.name)==="webnn"){if(r.shouldTransferToMLTensor=!1,typeof y!="string"){let b=y,x=b?.context,v=b?.gpuDevice,S=b?.deviceType,T=b?.powerPreference;x?r.currentContext=x:v?r.currentContext=await r.webnnCreateMLContext(v):r.currentContext=await r.webnnCreateMLContext({deviceType:S,powerPreference:T})}else r.currentContext=await r.webnnCreateMLContext();break}s=await r._OrtCreateSession(i,a,n),r.webgpuOnCreateSession?.(s),s===0&&J("Can't create a session."),r.jsepOnCreateSession?.(),r.currentContext&&(r.webnnRegisterMLContext(s,r.currentContext),r.currentContext=void 0,r.shouldTransferToMLTensor=!0);let[p,c]=eu(s),h=!!t?.enableGraphCapture,m=[],_=[],w=[],g=[],f=[];for(let y=0;y<p;y++){let[b,x,v]=fa(s,y);b===0&&J("Can't get an input name."),l.push(b);let S=r.UTF8ToString(b);m.push(S),w.push(x===0?{name:S,isTensor:!1}:{name:S,isTensor:!0,type:De(x),shape:v})}for(let y=0;y<c;y++){let[b,x,v]=fa(s,y+p);b===0&&J("Can't get an output name."),d.push(b);let S=r.UTF8ToString(b);_.push(S),g.push(x===0?{name:S,isTensor:!1}:{name:S,isTensor:!0,type:De(x),shape:v});{if(h&&t?.preferredOutputLocation===void 0){f.push("gpu-buffer");continue}let T=typeof t?.preferredOutputLocation=="string"?t.preferredOutputLocation:t?.preferredOutputLocation?.[S]??"cpu",O=r.webnnIsGraphOutput;if(T==="cpu"&&O&&O(s,S)){f.push("ml-tensor-cpu-output");continue}if(T!=="cpu"&&T!=="cpu-pinned"&&T!=="gpu-buffer"&&T!=="ml-tensor")throw new Error(`Not supported preferred output location: ${T}.`);if(h&&T!=="gpu-buffer")throw new Error(`Not supported preferred output location: ${T}. Only 'gpu-buffer' location is supported when enableGraphCapture is true.`);f.push(T)}}let $=null;return f.some(y=>y==="gpu-buffer"||y==="ml-tensor"||y==="ml-tensor-cpu-output")&&(o=r._OrtCreateBinding(s),o===0&&J("Can't create IO binding."),$={handle:o,outputPreferredLocations:f,outputPreferredLocationsEncoded:f.map(y=>y==="ml-tensor-cpu-output"?"ml-tensor":y).map(y=>Ia(y))}),qe.set(s,[s,l,d,$,h,!1]),[s,m,_,w,g]}catch(p){throw l.forEach(c=>r._OrtFree(c)),d.forEach(c=>r._OrtFree(c)),o!==0&&r._OrtReleaseBinding(o)!==0&&J("Can't release IO binding."),s!==0&&r._OrtReleaseSession(s)!==0&&J("Can't release session."),p}finally{r._free(i),n!==0&&r._OrtReleaseSessionOptions(n)!==0&&J("Can't release session options."),u.forEach(p=>r._free(p)),r.unmountExternalData?.()}},mr=e=>{let t=te(),i=qe.get(e);if(!i)throw new Error(`cannot release session. invalid session id: ${e}`);let[a,r,s,n,o]=i;n&&(o&&t._OrtClearBoundOutputs(n.handle)!==0&&J("Can't clear bound outputs."),t._OrtReleaseBinding(n.handle)!==0&&J("Can't release IO binding.")),t.jsepOnReleaseSession?.(e),t.webnnOnReleaseSession?.(e),t.webgpuOnReleaseSession?.(e),r.forEach(u=>t._OrtFree(u)),s.forEach(u=>t._OrtFree(u)),t._OrtReleaseSession(a)!==0&&J("Can't release session."),qe.delete(e)},ma=async(e,t,i,a,r,s,n=!1)=>{if(!e){t.push(0);return}let o=te(),u=o.PTR_SIZE,l=e[0],d=e[1],p=e[3],c=p,h,m;if(l==="string"&&(p==="gpu-buffer"||p==="ml-tensor"))throw new Error("String tensor is not supported on GPU.");if(n&&p!=="gpu-buffer")throw new Error(`External buffer must be provided for input/output index ${s} when enableGraphCapture is true.`);if(p==="gpu-buffer"){let g=e[2].gpuBuffer;m=Xe(Qe(l),d);{let f=o.jsepRegisterBuffer;if(!f)throw new Error('Tensor location "gpu-buffer" is not supported without using WebGPU.');h=f(a,s,g,m)}}else if(p==="ml-tensor"){let g=e[2].mlTensor;m=Xe(Qe(l),d);let f=o.webnnRegisterMLTensor;if(!f)throw new Error('Tensor location "ml-tensor" is not supported without using WebNN.');h=f(a,g,Qe(l),d)}else{let g=e[2];if(Array.isArray(g)){m=u*g.length,h=o._malloc(m),i.push(h);for(let f=0;f<g.length;f++){if(typeof g[f]!="string")throw new TypeError(`tensor data at index ${f} is not a string`);o.setValue(h+f*u,Ie(g[f],i),"*")}}else{let f=o.webnnIsGraphInput,$=o.webnnIsGraphOutput;if(l!=="string"&&f&&$){let y=o.UTF8ToString(r);if(f(a,y)||$(a,y)){let b=Qe(l);m=Xe(b,d),c="ml-tensor";let x=o.webnnCreateTemporaryTensor,v=o.webnnUploadTensor;if(!x||!v)throw new Error('Tensor location "ml-tensor" is not supported without using WebNN.');let S=await x(a,b,d);v(S,new Uint8Array(g.buffer,g.byteOffset,g.byteLength)),h=S}else m=g.byteLength,h=o._malloc(m),i.push(h),o.HEAPU8.set(new Uint8Array(g.buffer,g.byteOffset,m),h)}else m=g.byteLength,h=o._malloc(m),i.push(h),o.HEAPU8.set(new Uint8Array(g.buffer,g.byteOffset,m),h)}}let _=o.stackSave(),w=o.stackAlloc(4*d.length);try{d.forEach((f,$)=>o.setValue(w+$*u,f,u===4?"i32":"i64"));let g=o._OrtCreateTensor(Qe(l),h,m,w,d.length,Ia(c));g===0&&J(`Can't create tensor for input/output. session=${a}, index=${s}.`),t.push(g)}finally{o.stackRestore(_)}},gr=async(e,t,i,a,r,s)=>{let n=te(),o=n.PTR_SIZE,u=qe.get(e);if(!u)throw new Error(`cannot run inference. invalid session id: ${e}`);let l=u[0],d=u[1],p=u[2],c=u[3],h=u[4],m=u[5],_=t.length,w=a.length,g=0,f=[],$=[],y=[],b=[],x=n.stackSave(),v=n.stackAlloc(_*o),S=n.stackAlloc(_*o),T=n.stackAlloc(w*o),O=n.stackAlloc(w*o);try{[g,f]=Uu(s),it("wasm prepareInputOutputTensor");for(let M=0;M<_;M++)await ma(i[M],$,b,e,d[t[M]],t[M],h);for(let M=0;M<w;M++)await ma(r[M],y,b,e,p[a[M]],_+a[M],h);at("wasm prepareInputOutputTensor");for(let M=0;M<_;M++)n.setValue(v+M*o,$[M],"*"),n.setValue(S+M*o,d[t[M]],"*");for(let M=0;M<w;M++)n.setValue(T+M*o,y[M],"*"),n.setValue(O+M*o,p[a[M]],"*");if(c&&!m){let{handle:M,outputPreferredLocations:E,outputPreferredLocationsEncoded:B}=c;if(d.length!==_)throw new Error(`input count from feeds (${_}) is expected to be always equal to model's input count (${d.length}).`);it("wasm bindInputsOutputs");for(let R=0;R<_;R++){let K=t[R];await n._OrtBindInput(M,d[K],$[R])!==0&&J(`Can't bind input[${R}] for session=${e}.`)}for(let R=0;R<w;R++){let K=a[R];r[R]?.[3]?n._OrtBindOutput(M,p[K],y[R],0)!==0&&J(`Can't bind pre-allocated output[${R}] for session=${e}.`):n._OrtBindOutput(M,p[K],0,B[K])!==0&&J(`Can't bind output[${R}] to ${E[R]} for session=${e}.`)}at("wasm bindInputsOutputs"),qe.set(e,[l,d,p,c,h,!0])}n.jsepOnRunStart?.(l),n.webnnOnRunStart?.(l);let V;c?V=await n._OrtRunWithBinding(l,c.handle,w,T,g):V=await n._OrtRun(l,S,v,_,O,w,T,g),V!==0&&J("failed to call OrtRun().");let P=[],L=[];it("wasm ProcessOutputTensor");for(let M=0;M<w;M++){let E=Number(n.getValue(T+M*o,"*"));if(E===y[M]){P.push(r[M]);continue}let B=n.stackSave(),R=n.stackAlloc(4*o),K=!1,D,j=0;try{n._OrtGetTensorData(E,R,R+o,R+2*o,R+3*o)!==0&&J(`Can't access output tensor data on index ${M}.`);let z=o===4?"i32":"i64",A=Number(n.getValue(R,z));j=n.getValue(R+o,"*");let H=n.getValue(R+o*2,"*"),Y=Number(n.getValue(R+o*3,z)),oe=[];for(let ue=0;ue<Y;ue++)oe.push(Number(n.getValue(H+ue*o,z)));n._OrtFree(H)!==0&&J("Can't free memory for tensor dims.");let ze=oe.reduce((ue,re)=>ue*re,1);D=De(A);let vt=c?.outputPreferredLocations[a[M]];if(D==="string"){if(vt==="gpu-buffer"||vt==="ml-tensor")throw new Error("String tensor is not supported on GPU.");let ue=[];for(let re=0;re<ze;re++){let Be=n.getValue(j+re*o,"*"),Zp=n.getValue(j+(re+1)*o,"*"),Qp=re===ze-1?void 0:Zp-Be;ue.push(n.UTF8ToString(Be,Qp))}P.push([D,oe,ue,"cpu"])}else if(vt==="gpu-buffer"&&ze>0){let ue=n.jsepGetBuffer;if(!ue)throw new Error('preferredLocation "gpu-buffer" is not supported without using WebGPU.');let re=ue(j),Be=Xe(A,ze);if(Be===void 0||!Xa(D))throw new Error(`Unsupported data type: ${D}`);K=!0,P.push([D,oe,{gpuBuffer:re,download:n.jsepCreateDownloader(re,Be,D),dispose:()=>{n._OrtReleaseTensor(E)!==0&&J("Can't release tensor.")}},"gpu-buffer"])}else if(vt==="ml-tensor"&&ze>0){let ue=n.webnnEnsureTensor,re=n.webnnIsGraphInputOutputTypeSupported;if(!ue||!re)throw new Error('preferredLocation "ml-tensor" is not supported without using WebNN.');if(Xe(A,ze)===void 0||!Ya(D))throw new Error(`Unsupported data type: ${D}`);if(!re(e,D,!1))throw new Error(`preferredLocation "ml-tensor" for ${D} output is not supported by current WebNN Context.`);let Be=await ue(e,j,A,oe,!1);K=!0,P.push([D,oe,{mlTensor:Be,download:n.webnnCreateMLTensorDownloader(j,D),dispose:()=>{n.webnnReleaseTensorId(j),n._OrtReleaseTensor(E)}},"ml-tensor"])}else if(vt==="ml-tensor-cpu-output"&&ze>0){let ue=n.webnnCreateMLTensorDownloader(j,D)(),re=P.length;K=!0,L.push((async()=>{let Be=[re,await ue];return n.webnnReleaseTensorId(j),n._OrtReleaseTensor(E),Be})()),P.push([D,oe,[],"cpu"])}else{let ue=wi(D),re=new ue(ze);new Uint8Array(re.buffer,re.byteOffset,re.byteLength).set(n.HEAPU8.subarray(j,j+re.byteLength)),P.push([D,oe,re,"cpu"])}}finally{n.stackRestore(B),D==="string"&&j&&n._free(j),K||n._OrtReleaseTensor(E)}}c&&!h&&(n._OrtClearBoundOutputs(c.handle)!==0&&J("Can't clear bound outputs."),qe.set(e,[l,d,p,c,h,!1]));for(let[M,E]of await Promise.all(L))P[M][2]=E;return at("wasm ProcessOutputTensor"),P}finally{n.webnnOnRunEnd?.(l),n.stackRestore(x),$.forEach(V=>n._OrtReleaseTensor(V)),y.forEach(V=>n._OrtReleaseTensor(V)),b.forEach(V=>n._free(V)),g!==0&&n._OrtReleaseRunOptions(g),f.forEach(V=>n._free(V))}},_r=e=>{let t=te(),i=qe.get(e);if(!i)throw new Error("invalid session id");let a=i[0],r=t._OrtEndProfiling(a);r===0&&J("Can't get an profile file name."),t._OrtFree(r)},yr=e=>{let t=[];for(let i of e){let a=i[2];!Array.isArray(a)&&"buffer"in a&&t.push(a.buffer)}return t}}),Ve,_e,dt,Ot,Bt,ti,ga,ii,Ke,je,tu,Up,Pp,Np,qp,Vp,Lp,Wp,Gp=C(()=>{we(),Dp(),ot(),ja(),Ve=()=>!!ee.wasm.proxy&&typeof document<"u",dt=!1,Ot=!1,Bt=!1,ii=new Map,Ke=(e,t)=>{let i=ii.get(e);i?i.push(t):ii.set(e,[t])},je=()=>{if(dt||!Ot||Bt||!_e)throw new Error("worker not ready")},tu=e=>{switch(e.data.type){case"init-wasm":dt=!1,e.data.err?(Bt=!0,ga[1](e.data.err)):(Ot=!0,ga[0]()),ti&&(URL.revokeObjectURL(ti),ti=void 0);break;case"init-ep":case"copy-from":case"create":case"release":case"run":case"end-profiling":{let t=ii.get(e.data.type);e.data.err?t.shift()[1](e.data.err):t.shift()[0](e.data.out);break}}},Up=async()=>{if(!Ot){if(dt)throw new Error("multiple calls to 'initWasm()' detected.");if(Bt)throw new Error("previous call to 'initWasm()' failed.");if(dt=!0,Ve())return new Promise((e,t)=>{_e?.terminate(),Mu().then(([i,a])=>{try{_e=a,_e.onerror=s=>t(s),_e.onmessage=tu,ga=[e,t];let r={type:"init-wasm",in:ee};if(!r.in.wasm.wasmPaths&&i){let s=Ka();s&&(r.in.wasm.wasmPaths=s)}_e.postMessage(r),ti=i}catch(r){t(r)}},t)});try{await Za(ee.wasm),await cr(ee),Ot=!0}catch(e){throw Bt=!0,e}finally{dt=!1}}},Pp=async e=>{if(Ve())return je(),new Promise((t,i)=>{Ke("init-ep",[t,i]);let a={type:"init-ep",in:{epName:e,env:ee}};_e.postMessage(a)});await hr(ee,e)},Np=async e=>Ve()?(je(),new Promise((t,i)=>{Ke("copy-from",[t,i]);let a={type:"copy-from",in:{buffer:e}};_e.postMessage(a,[e.buffer])})):mi(e),qp=async(e,t)=>{if(Ve()){if(t?.preferredOutputLocation)throw new Error('session option "preferredOutputLocation" is not supported for proxy.');return je(),new Promise((i,a)=>{Ke("create",[i,a]);let r={type:"create",in:{model:e,options:{...t}}},s=[];e instanceof Uint8Array&&s.push(e.buffer),_e.postMessage(r,s)})}else return fr(e,t)},Vp=async e=>{if(Ve())return je(),new Promise((t,i)=>{Ke("release",[t,i]);let a={type:"release",in:e};_e.postMessage(a)});mr(e)},Lp=async(e,t,i,a,r,s)=>{if(Ve()){if(i.some(n=>n[3]!=="cpu"))throw new Error("input tensor on GPU is not supported for proxy.");if(r.some(n=>n))throw new Error("pre-allocated output tensor is not supported for proxy.");return je(),new Promise((n,o)=>{Ke("run",[n,o]);let u=i,l={type:"run",in:{sessionId:e,inputIndices:t,inputs:u,outputIndices:a,options:s}};_e.postMessage(l,yr(u))})}else return gr(e,t,i,a,r,s)},Wp=async e=>{if(Ve())return je(),new Promise((t,i)=>{Ke("end-profiling",[t,i]);let a={type:"end-profiling",in:e};_e.postMessage(a)});_r(e)}}),_a,iu,Hp,Vh=C(()=>{we(),Gp(),W(),Fa(),Nu(),_a=(e,t)=>{switch(e.location){case"cpu":return[e.type,e.dims,e.data,"cpu"];case"gpu-buffer":return[e.type,e.dims,{gpuBuffer:e.gpuBuffer},"gpu-buffer"];case"ml-tensor":return[e.type,e.dims,{mlTensor:e.mlTensor},"ml-tensor"];default:throw new Error(`invalid data location: ${e.location} for ${t()}`)}},iu=e=>{switch(e[3]){case"cpu":return new me(e[0],e[2],e[1]);case"gpu-buffer":{let t=e[0];if(!Xa(t))throw new Error(`not supported data type: ${t} for deserializing GPU tensor`);let{gpuBuffer:i,download:a,dispose:r}=e[2];return me.fromGpuBuffer(i,{dataType:t,dims:e[1],download:a,dispose:r})}case"ml-tensor":{let t=e[0];if(!Ya(t))throw new Error(`not supported data type: ${t} for deserializing MLTensor tensor`);let{mlTensor:i,download:a,dispose:r}=e[2];return me.fromMLTensor(i,{dataType:t,dims:e[1],download:a,dispose:r})}default:throw new Error(`invalid data location: ${e[3]}`)}},Hp=class{async fetchModelAndCopyToWasmMemory(e){return Np(await Ja(e))}async loadModel(e,t){Oe();let i;typeof e=="string"?i=await this.fetchModelAndCopyToWasmMemory(e):i=e,[this.sessionId,this.inputNames,this.outputNames,this.inputMetadata,this.outputMetadata]=await qp(i,t),Te()}async dispose(){return Vp(this.sessionId)}async run(e,t,i){Oe();let a=[],r=[];Object.entries(e).forEach(p=>{let c=p[0],h=p[1],m=this.inputNames.indexOf(c);if(m===-1)throw new Error(`invalid input '${c}'`);a.push(h),r.push(m)});let s=[],n=[];Object.entries(t).forEach(p=>{let c=p[0],h=p[1],m=this.outputNames.indexOf(c);if(m===-1)throw new Error(`invalid output '${c}'`);s.push(h),n.push(m)});let o=a.map((p,c)=>_a(p,()=>`input "${this.inputNames[r[c]]}"`)),u=s.map((p,c)=>p?_a(p,()=>`output "${this.outputNames[n[c]]}"`):null),l=await Lp(this.sessionId,r,o,n,u,i),d={};for(let p=0;p<l.length;p++)d[this.outputNames[n[p]]]=s[p]??iu(l[p]);return Te(),d}startProfiling(){}endProfiling(){Wp(this.sessionId)}}}),Fp={};Wt(Fp,{OnnxruntimeWebAssemblyBackend:()=>qa,initializeFlags:()=>Na,wasmBackend:()=>Kp});var Na,qa,Kp,Lh=C(()=>{we(),Gp(),Vh(),Na=()=>{(typeof ee.wasm.initTimeout!="number"||ee.wasm.initTimeout<0)&&(ee.wasm.initTimeout=0);let e=ee.wasm.simd;if(typeof e!="boolean"&&e!==void 0&&e!=="fixed"&&e!=="relaxed"&&(console.warn(`Property "env.wasm.simd" is set to unknown value "${e}". Reset it to \`false\` and ignore SIMD feature checking.`),ee.wasm.simd=!1),typeof ee.wasm.proxy!="boolean"&&(ee.wasm.proxy=!1),typeof ee.wasm.trace!="boolean"&&(ee.wasm.trace=!1),typeof ee.wasm.numThreads!="number"||!Number.isInteger(ee.wasm.numThreads)||ee.wasm.numThreads<=0)if(typeof self<"u"&&!self.crossOriginIsolated)ee.wasm.numThreads=1;else{let t=typeof navigator>"u"?zc("node:os").cpus().length:navigator.hardwareConcurrency;ee.wasm.numThreads=Math.min(4,Math.ceil((t||1)/2))}},qa=class{async init(e){Na(),await Up(),await Pp(e)}async createInferenceSessionHandler(e,t){let i=new Hp;return await i.loadModel(e,t),i}},Kp=new qa});we();we();we();var Wh="1.23.2";{let e=(Lh(),yi(Fp)).wasmBackend;ft("webgpu",e,5),ft("webnn",e,5),ft("cpu",e,10),ft("wasm",e,10)}Object.defineProperty(ee.versions,"web",{value:Wh,enumerable:!0});const au=400,jp=40,gi=100;function Gh(e,t,i,a){for(let r=0;r<t.length&&i+r<e.length;r++){const s=i&&r<a?pu((r+1)/(a+1)):1;e[i+r]=e[i+r]*(1-s)+t[r]*s}}function*ru(e){for(let t=0;t<e;t+=au-jp){const i=Math.min(au,e-t);if(yield{pos:t,count:i,start:t-gi,n:i+2*gi},t+i>=e)break}}const ne=7680,Me=3072,Ce=256,oi=1024,ai=oi*(Ce-1),_i=Float64Array.from({length:ne},(e,t)=>Math.cos(2*Math.PI*t/ne)),nu=_i.map((e,t)=>Math.sin(2*Math.PI*t/ne)),ya=_i.map(e=>(1-e)/2),Hh=new Xp(512);function su(e,t,i=!1){const a=new Float64Array(2*ne),r=a.subarray(0,1024),s=new Float64Array(1024);for(let n=0;n<15;n++){for(let o=0;o<512;o++){const u=2*(o*15+n);s[o*2]=e[u],s[o*2+1]=(i?-1:1)*e[u+1]}Hh.transform(a.subarray(n*r.length,(n+1)*r.length),s)}for(let n=0;n<(i?ne:Me);n++){let o=0,u=0;for(let l=0;l<15;l++){const d=2*(512*l+n%512),p=l*n%ne;o+=a[d]*_i[p]+a[d+1]*nu[p],u+=a[d+1]*_i[p]-a[d]*nu[p]}t[n*2]=i?o/ne:o,t[n*2+1]=i?-u/ne:u}}async function Fh(e,t,i){const a=e[0].length,r=[e[0],e[1]??e[0]],s=r.map(()=>new Float32Array(a)),n=ai-ne,o=14112,u=n-o,l=new Float64Array(ai+ne);for(let c=0;c<Ce;c++)for(let h=0;h<ne;h++)l[c*oi+h]+=ya[h]**2;let d=new Float64Array(ne*2),p=d.slice();for(let c=0;c<a;c+=u){const h=new Float32Array(4*Me*Ce);for(let _=0;_<2;_++)for(let w=0;w<Ce;w++){for(let g=0;g<ne;g++){let f=Math.abs(w*oi+g-ne/2);f>=ai&&(f=2*ai-f-2),d[g*2]=(r[_][c-ne/2+f]??0)*ya[g],d[g*2+1]=0}su(d,p);for(let g=0;g<Me;g++){const f=(2*_*Me+g)*Ce+w;h[f]=p[g*2],h[f+Me*Ce]=p[g*2+1]}}const m=$a(await t(h,[1,4,Me,Ce]));if(m.length!==h.length)throw Error("MDX");for(let _=0;_<2;_++){const w=new Float64Array(l.length);for(let g=0;g<Ce;g++){d.fill(0);for(let f=0;f<Me;f++){let $=(2*_*Me+f)*Ce+g;d[2*f]=m[$],d[2*f+1]=m[$+Me*Ce],f&&(d[2*(ne-f)]=d[2*f],d[2*(ne-f)+1]=-d[2*f+1])}su(d,p,!0);for(let f=0;f<ne;f++)w[g*oi+f]+=p[2*f]*ya[f]}for(let g=0;g<n&&g+c<a;g++){const f=c?pu((g+1)/(o+1)):1;s[_][g+c]=s[_][g+c]*(1-f)+w[g+ne]/l[g+ne]*1.009*f}}if(i(Math.min(1,(c+n)/a)),c+n>=a)break}return{voices:s,back:r.map((c,h)=>$a(c.map((m,_)=>m-s[h][_])))}}const Ue=(e,t)=>new me("float32",e,t),et=(e,t=[e.length])=>new me("int64",BigInt64Array.from(e,i=>BigInt(i)),t);async function $i(e,t){let i={};try{const a={};for(const s of e.inputNames){if(!t[s])throw Error("INPUT · "+s);a[s]=t[s]}i=await e.run(a);const r=i[e.outputNames[0]];if(r.type!=="float32")throw Error("FLOAT32");return{data:$a((await r.getData()).slice()),dims:r.dims}}finally{for(const a of new Set([...Object.values(t),...Object.values(i)]))a.dispose()}}let ou,Va="";const wa=globalThis.navigator?.deviceMemory??4,uu=new mc(wa<4?0:2,(wa<4?0:wa<8?240:384)*1024*1024),Rt=new fc,La=new WeakMap,gt=globalThis.crossOriginIsolated?Math.min(navigator.hardwareConcurrency||1,4):1;async function Kh(){ee.wasm.wasmPaths=Va,ee.wasm.numThreads=gt,ee.wasm.wasmBinary=await sc(Va,"wasm")}async function Vt(e,t,i,a,r){const s=r.hashes[e];if(!s)throw Error("UNAUTHORIZED · "+e);await(ou??=Kh().catch(n=>{throw ou=void 0,n})),t&&Rt.lost&&i("backend",0,"WebGPU → WASM · DEVICE LOST");for(const n of t&&!Rt.lost?["webgpu","wasm"]:["wasm"]){const o=n==="webgpu"?"WebGPU":"WASM SIMD × "+gt,u=[e,s,n,gt].join(":");try{return await uu.use(u,r.sizes?.[e]??180*1024*1024,async()=>{const l=await fu(e,r),d=await kc(e,l);return Ha.create(d,{executionProviders:[n],graphOptimizationLevel:"all"})},async l=>{if(La.set(l,n==="webgpu"?"WebGPU/f32":hu(gt)),n==="webgpu"){const d=await ee.webgpu.device;return Rt.checked(d,()=>(i("backend",0,o),a(l)))}return i("backend",0,o),await a(l)})}catch(l){if(l?.name==="AbortError")throw l;if(n==="webgpu")Rt.note(l),Rt.lost&&await uu.clear(),i("backend",0,"WebGPU → WASM · "+e+" · "+String(l).slice(0,90));else{const d=String(l).slice(0,185);throw Object.hasOwn(va,e)?Error("PUBLISHER RVC INFERENCE · "+e+" · "+d):Error(e+" · "+d)}}}throw Error(e)}function ht(e,t,i){const a=new Float32Array(i);return a.set(e.subarray(Math.max(0,t),Math.min(e.length,t+i)),Math.max(0,-t)),a}async function jh(e,t,i){const a=Math.ceil(t.length/160),r=new Float32Array(a),s=r.slice();for(let n=0;n<a;n+=1e3){const o=Math.min(1e3,a-n),u=ht(t,(n-100)*160,(o+200)*160),l=e.inputNames[0]==="waveform",d=l?u:lc(u),p=await $i(e,{[e.inputNames[0]]:Ue(d,l?[1,u.length]:[1,128,d.length/128]),threshold:Ue(Float32Array.of(.03),[1]),sr:et([16e3]),sample_rate:et([16e3])}),c=dc(p.data,p.dims,o+200);r.set(c.f0.subarray(100,o+100),n),s.set(c.conf.subarray(100,o+100),n),i("pitch",(n+o)/a)}return pc(r,s)}async function Zh(e,t,i){const a=e.inputNames[0],r=e.inputMetadata?.[0];let s=r?.isTensor&&r.shape.length===3?[1,1,t.length]:[1,t.length];const{data:n,dims:o}=await $i(e,{[a]:Ue(t,s),padding_mask:new me("bool",new Uint8Array(t.length),[1,t.length]),output_layer:et([i===768?12:9])});if(o.length!==3||!o.includes(i))throw Error("HuBERT DIM");return o[2]===i?n:n.map((u,l)=>n[l%i*o[2]+Math.floor(l/i)])}function lu(e,t){let i=Math.imul(e^t,73244475);return i=Math.imul(i^i>>>16,73244475),(((i^i>>>16)>>>0)+.5)/4294967296}function du(e,t){return Math.sqrt(-2*Math.log(lu(e,t)))*Math.cos(2*Math.PI*lu(e,t+90433))}function Qh(e,t,i,a,r,s,n){const o=a.length,u=s.rate/100,l={phone:Ue(e,[1,o,t])};if(n.includes("phone_lengths")&&(l.phone_lengths=et([o])),n.includes("sid")&&(l.sid=et([0])),n.includes("ds")&&(l.ds=et([0])),n.includes("pitch")){const d=Math.log1p(.07142857142857142),p=Math.log1p(1100/700)-d,c=a.map(h=>Math.max(1,Math.min(255,Math.round(1+254*(Math.log1p(h/700)-d)/p))));l.pitch=et(c,[1,o])}if(n.includes("nsff0")||n.includes("pitchf")){const d=Ue(a,[1,o]);n.includes("nsff0")&&(l.nsff0=d),n.includes("pitchf")&&(l.pitchf=d)}if(n.includes("rnd")){const d=new Float32Array(o*192);for(let p=0;p<192;p++)for(let c=0;c<o;c++)d[p*o+c]=du(c+i,1009+p)*s.noise;l.rnd=Ue(d,[1,192,o])}if(n.includes("source_noise")||n.includes("source_excitation")){const d=new Float32Array(o*u),p=[1,d.length,1];for(let c=0;c<d.length;c++)d[c]=du(i*u+c,74417);if(n.includes("source_noise")&&(l.source_noise=Ue(d,p)),n.includes("source_excitation")){const c=l.source_noise?new Float32Array(d.length):d;for(let h=0;h<o;h++){const m=r[i+h]??0,_=a[h];for(let w=0;w<u;w++){const g=h*u+w,f=d[g],$=m+_*(w+1)/s.rate;c[g]=_?.1*Math.sin(2*Math.PI*($%1))+.003*f:f/30}}l.source_excitation=Ue(c,p)}}return l}async function Xh(e,t,i,a,r,s,n,o,u,l){const d=rc(await fu(ri(a),o)),p=d.d,c=nc(i,r),h=new Float64Array(i.length+1);if(u.steps?.length){const g=u.steps;if(!g.every(f=>Number.isFinite(f)&&Math.abs(f)<=14))throw Error("PITCH CURVE");for(let f=0;f<i.length;f++){const $=g[Math.max(0,Math.min(g.length-1,f-u.offset))];c.f0[f]&&$&&(c.f0[f]=Math.min(1600,Math.max(30,c.f0[f]*2**($/12))))}}for(let g=0;g<i.length;g++)h[g+1]=(h[g]+c.f0[g]/100)%1;const m=a.rate/100;if(p!==(a.encoder==="hubert-v1.onnx"?256:768))throw Error("PPRI DIM");const _=async(g,f,$)=>{const y=ht(e,f*160,$*160+320);n("features",0,a.encoder);const b=()=>Zh(g,y,p);return s?b():Ye("hubert",[La.get(g),16e3,await ye(y),a.encoder,o.hashes[a.encoder],p],b,()=>n("resume",0,"HuBERT · "+f))};l&&!l.size&&await Vt(a.encoder,s,n,async g=>{for(const{pos:f,start:$,n:y}of ru(i.length))l.set(f,await _(g,$,y))},o);const w=g=>Vt(cu(a),s,n,async f=>{if(!a.id.startsWith("local-")&&!f.inputNames.includes("source_excitation"))throw Error("explicit-source-v1");const $=new Float32Array(t.length);for(const{pos:y,count:b,start:x,n:v}of ru(i.length)){const S=l?.get(y)??await _(g,x,v);if(S.length/p<Math.floor(v/2)-1)throw Error("HuBERT LENGTH");const T=async()=>{const M=new Float32Array(v*p);for(let E=0;E<v;E+=2){const B=Math.min(S.length-p,E/2*p),R=S.subarray(B,B+p),K=uc(R,d);for(let D=E;D<Math.min(E+2,v);D++){const j=Math.max(0,Math.min(i.length-1,x+D)),z=c.index[j]*(i[j]||c.protect[j]>=.5?1:c.protect[j]);for(let A=0;A<p;A++)M[D*p+A]=R[A]+z*(K[A]-R[A])}}return M},O=s?await T():await Ye("retrieval",[o.hashes[ri(a)],o.hashes[a.encoder],p,v,x,await ye(S),await ye(ht(c.index,x,v)),await ye(ht(c.protect,x,v)),await ye(ht(i,x,v))],T,()=>n("resume",0,"PPRI · "+x)),V=ht(c.f0,x,v),P=async()=>(await $i(f,Qh(O,p,x,V,h,a,f.inputNames))).data,L=s?await P():await Ye("window",[La.get(f),a.id,a.hash,o.hashes[ri(a)],o.hashes[a.encoder],o.hashes[ba],v,p,x,a.rate,a.noise,await ye(O),await ye(V),await ye(h.subarray(Math.max(0,x),Math.min(h.length,x+v)))],P,()=>n("resume",0,"RVC · "+x));if(L.length!==v*m)throw Error("RVC LENGTH · "+L.length+" / "+v*m);if(Gh($,L.subarray(gi*m,(gi+b)*m),y*m,jp*m),n("rvc",(y+b)/i.length,a.en),y+b>=i.length)break}if(!$.some(y=>y))throw Error("SILENT");return oc(t,$,a.rate,r.rmsMixRate)},o);return l?w():Vt(a.encoder,s,n,w,o)}async function ef(e,t){const{input:i,mode:a,voices:r,controls:s,gpu:n,access:o}=e;if(!o)throw Error("RIGHTS REQUIRED");let u="",l=!1;const d=t;t=(E,B,R,...K)=>{E==="backend"&&R&&((R.includes("→")||n&&R.startsWith("WASM"))&&(l=!0),u=l?"WASM fallback / mixed":R),d(E,B,R,...K)},Va=e.root,await Yp(o,e.allowedModelDownloads??[],t);const p=i.channels[0].length/i.rate,c=await Jp(i),h=hu(gt),m=E=>{t("resume",0,E),u||(u="WASM SIMD × "+gt)};let _=wr(i),w=i.rate,g=[];if(a){const E=async()=>{const R=i.channels.map(D=>lt(D,i.rate,44100)),K=await Vt(bi,n,t,D=>Fh(R,async(j,z)=>(await $i(D,{[D.inputNames[0]]:Ue(j,z)})).data,j=>t("uvr",j)),o);return[wr({channels:K.voices}),...K.back]},B=n?await E():await Ye("separation",[c,h,o.hashes[bi],44100],E,()=>{m("MDX"),t("uvr",1)});_=B[0],g=B.slice(1),w=44100}const f=await ye(_),$=()=>Promise.resolve(lt(tc([ic(_)],w)[0],w,16e3,Math.round(p*16e3))),y=await Ye("vocal16",[f,w,i.rate,i.channels[0].length,"preprocess-f32"],$);t("pitch",0);const b=[h,o.hashes[ba],16e3,await ye(y)],x=()=>Vt(ba,n,t,E=>jh(E,y,t),o),v=n?await x():await Ye("f0",b,x,()=>{m("RMVPE"),t("pitch",1)});if(e.doctor){const E=cc(i),B=$r(v,r[0],!!a||E.isSong,e.scene,e.overrides);return{...E,medianF0Hz:B.source,recommendation:B,tips:hc(E,B.controls.pitch,B.reliable)}}if(e.auto)return ec(v,r[0].center,r[0].index,!!a);const S=Math.max(...r.map(E=>E.rate)),T=new Map,O=new Map,V=new Map,P=p<=12.001&&(e.audition||e.schedule==="buffer");for(const E of r){t("rvc",0,E.en),P&&!V.has(E.encoder)&&V.set(E.encoder,new Map);const B=e.automatic?$r(v,E,!!a,e.scene,e.overrides).controls:s;O.set(E.id,B);const R=async()=>{const D=lt(_,w,E.rate,Math.round(p*E.rate)),j=await Xh(y,D,v,E,B,n,t,o,{steps:e.pitchSteps,offset:e.pitchOffset??0},V.get(E.encoder));return t("master",0,E.en),ac([j],E.rate,[D])[0]},K=n?await R():await Ye("vocal-result",[c,f,b,await ye(v),a,B,E.id,E.rate,E.encoder,E.noise,o.hashes[cu(E)],o.hashes[ri(E)],o.hashes[E.encoder],o.hashes[bi],e.pitchSteps?e.pitchOffset??0:0,e.pitchSteps?await ye(e.pitchSteps):null],R,()=>{m("Native RVC"),t("rvc",1,E.en)});T.set(E.id,e.audition||E.rate===S?K:lt(K,E.rate,S,Math.round(S*p)))}const L=E=>({rate:E,back:g.map(B=>lt(B,w,E,Math.round(E*p))),reference:i.channels.map(B=>i.rate===E?B:lt(B,i.rate,E,Math.round(E*p)))}),M=new Map;for(const E of new Set(e.audition?r.map(B=>B.rate):[S]))M.set(E,L(E));return{tracks:T,settings:O,...M.get(S),stems:M,provider:u}}export{ef as infer};
