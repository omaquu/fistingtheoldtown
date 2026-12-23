import * as T from 'three';import frames from './art/fighters.json';import {zones,laneObjects,hint} from './zones.mjs';import {patchFX} from './patchfx.mjs';import {makeStreet,routeOpen,gateX,groundOffset} from './street.mjs';import {combos} from './sim.mjs';
const W=640,H=360, tilt=.36, c=Math.cos(tilt),sn=Math.sin(tilt),clamp=(x,l=0,h=1)=>Math.max(l,Math.min(x,h)),{sin,cos,PI}=Math;
const vertex=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const rand=`float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}`;
const wet=`uniform sampler2D bg,bg2,mirror;uniform float pan,roadX;uniform float clock,inside,club,refl,lights,pulse;uniform vec2 point;uniform vec4 shadows[24];uniform vec3 tint; varying vec2 v;
${rand}
void main(){vec2 p=vec2(v.x,1.-v.y)*vec2(640.,360.);vec2 groundPx=gl_FragCoord.xy;groundPx=vec2(groundPx.x+roadX,360.-groundPx.y);float t=clock;float bx=inside<.5?v.x:v.x+pan-sin(pan*3.14159)*.006*(1.-smoothstep(0.,200.,p.y));float seam=smoothstep(.983,1.017,bx);vec3 col=mix(texture2D(bg,vec2(bx,v.y)).rgb,texture2D(bg2,vec2(bx-1.,v.y)).rgb,seam)*tint;
 float hot=smoothstep(.57,1.,max(col.r,col.g));float flutter=sin(t*5.+floor(groundPx.x/85.))*.035+sin(t*13.)*.013;
 col+=hot*col*(flutter+.052)*lights;
 if(club>.5){for(int i=0;i<2;i++){float k=float(i)*2.-1.;float d=(p.x-320.-k*(66.+(p.y-76.)*sin(t*1.7)*.9))/max(10.,(p.y-30.)*.24);col+=mix(vec3(.03,.72,1.),vec3(.95,.07,.45),float(i))*exp(-d*d)*smoothstep(68.,100.,p.y)*(1.-smoothstep(195.,314.,p.y))*.28*lights;}}
 if(p.y>198.){float depth=p.y-198.;float grain=hash(floor(groundPx*vec2(.24,1.)));
 vec2 a=groundPx*vec2(1.,2.8);vec2 cell=floor(a/48.);float phase=fract(hash(cell)*43.+t*1.7);vec2 q=mod(a,48.)-24.+(vec2(hash(cell),hash(cell+3.))-.5)*16.;float r=length(q);float ring=(1.-smoothstep(.2,1.4,abs(r-14.*phase)))*(1.-phase)*(1.-inside);
 float ripple=(sin(p.y*2.+t*3.+sin(groundPx.x*.1))*.42+grain-.5)*(1.-inside*.76)+ring*2.;
 vec2 uv=v+vec2(ripple*2./640.,ripple/360.);vec4 m=texture2D(mirror,vec2(uv.x,1.-uv.y));
 float fresnel=.04+.96*pow(1.-clamp(.19+depth*.0015+ripple*.08,.05,.85),5.);
 float f=(.34+fresnel*.87+grain*.1)*(1.-inside*.49)*refl;
 if(inside<.5){float y=193.-depth*.89+ripple*4.;vec2 q=vec2(uv.x,1.-y/360.);vec3 skyline=texture2D(bg,q).rgb;vec3 glow=texture2D(bg,q+vec2(.003,.012)).rgb;float w=.24+.29*grain+.21*abs(sin(depth*.11+sin(groundPx.x*.044)));col=mix(col,skyline*.84,refl*w*.66);col+=refl*max(vec3(0.),(skyline+glow)*.5-.35)*(.44+.54*grain);}
 col=mix(col,m.rgb*vec3(.76,.88,1.),f*m.a); col+=ring*vec3(.26,.39,.45);
 vec3 N=normalize(vec3(.12*(grain-.5),1.,ripple*.17));vec3 V=normalize(vec3(0.,.36,1.));
 for(int i=0;i<3;i++){float x=i==0?148.:i==1?503.:point.x;if(i!=2)x=mod((inside<.5?(i==0?7.:327.):x)-pan*640.+640.,640.);vec3 L=vec3(x-p.x,i==2?56.:118.,i==2?(point.y-p.y)*2.8:-depth*2.8);float a2=dot(L,L);float spec=pow(max(0.,dot(N,normalize(normalize(L)+V))),32.);col+=lights*(i==0?vec3(1.,.51,.1):i==1?vec3(.17,.57,1.):vec3(1.,.64,.15))*(spec+.06)*(i==2?pulse*20000.:26000.)/(a2+1400.);}
 float shade=1.;for(int i=0;i<24;i++){vec4 s=shadows[i];if(s.z<=0.)break;vec2 d=(p-s.xy)/vec2(s.z,s.z*.24);shade*=1.-s.w*max(0.,1.-dot(d,d));}col*=max(.15,shade);}
 vec2 d=(p-point)/54.;col+=vec3(1.,.53,.1)*pulse*lights*.42/(1.+dot(d,d)*2.);
 gl_FragColor=vec4(col,1.);}`;
const bodyVS=`uniform float depthSwing,layerBias; varying vec2 v;varying vec3 wp;varying vec3 n;void main(){v=uv;wp=(modelMatrix*vec4(position,1.)).xyz;wp.z+=depthSwing*max(position.x+21.,0.)*.86;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);gl_Position.z-=layerBias*gl_Position.w;}`;
const bodyFS=`uniform sampler2D tex;uniform float flash,lights,inside,pulse,clock,hue;uniform vec2 point;varying vec2 v;varying vec3 wp,n;
void main(){vec4 sampleC=texture2D(tex,v);if(sampleC.a<.5)discard;vec3 rgb=sampleC.rgb;vec3 base=pow(rgb,vec3(2.2));
vec3 key=vec3(148.,142.,100.)-wp;vec3 fill=vec3(495.,156.,-30.)-wp;
vec3 N=normalize(n);float ndl=dot(N,normalize(key));float band=.68+.22*step(.05,ndl)+.18*step(.48,ndl);float edge=pow(1.-abs(N.z),2.);
vec3 glow=vec3(1.,.55,.18)*34000./(dot(key,key)+27000.)+vec3(.15,.64,1.)*36000./(dot(fill,fill)+24000.);
vec2 delta=point-vec2(wp.x,201.+wp.z*.352-wp.y*.936);glow+=vec3(1.,.55,.19)*pulse*2.4/(1.+dot(delta,delta)/3600.);
vec3 lit=base*(vec3(.82,.88,1.03)*band+glow*.84)+glow*edge*.135+base*inside*vec3(.11,.03,0.);
rgb=mix(rgb,pow(max(lit,vec3(0.)),vec3(1./2.2)),lights);rgb=mix(rgb,rgb.bgr,hue*step(rgb.r,rgb.b));gl_FragColor=vec4(mix(rgb,vec3(1.,.93,.7),flash),1.);}`;
const post=`uniform sampler2D scene;uniform float clock,vhs,crt;varying vec2 v;${rand}
void main(){vec2 uv=v;float y=floor(uv.y*360.);float noise=hash(vec2(y,floor(clock*24.)));float line=1.-smoothstep(.0,.018,abs(fract(clock*.13)-uv.y));uv.x+=vhs*(noise-.5)*(.0009+.009*line);vec3 col=texture2D(scene,uv).rgb;
if(vhs>0.){col.r=mix(col.r,texture2D(scene,uv+vec2(.0016,0.)).r,.32);col.b=mix(col.b,texture2D(scene,uv-vec2(.0016,0.)).b,.32);col+=.026*(noise-.5)+line*.04;}
vec3 glow=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.7854;vec2 off=vec2(cos(a),sin(a))*vec2(.004,.007);glow+=max(vec3(0.),texture2D(scene,uv+off).rgb-.63);}
col+=glow*.058;col*=1.-.28*dot(uv-.5,uv-.5);col*=1.+crt*(.03+.089*cos(gl_FragCoord.y*3.141593+1.57));gl_FragColor=vec4(col,1.);}`;
// One solid per horizontal pixel run. The bevel normal field follows the silhouette.
function bake(image){const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);const data=ctx.getImageData(0,0,image.width,image.height).data;
return frames.map(([x,y,w,h])=>{let pos=[],norm=[],uv=[],index=[];const mask=(i,j)=>i<0||j<0||i>=w||j>=h?0:data[4*((y+j)*image.width+x+i)+3]/255;
function vert(i,j,k,u,b){pos.push(i-w/2,h-j,k);uv.push((x+u)/image.width,1-(y+b)/image.height);let dx=0,dy=0;for(let r=1;r<=5;r++){dx+=mask(i-r,j)-mask(i+r,j);dy+=mask(i,j+r)-mask(i,j-r)}norm.push(dx*.23,dy*.23,1)}
for(let j=0;j<h;j++){for(let i=0;i<w;){if(!mask(i,j)){i++;continue}let l=i++;while(i<w&&mask(i,j)&&i-l<5)i++;let off=pos.length/3;for(let k of [0,-1.7]){vert(l,j,k,l,j);vert(i,j,k,i,j);vert(i,j+1,k,i,j+1);vert(l,j+1,k,l,j+1)}for(let f of [0,2,1,0,3,2,0,1,4,4,1,5,3,7,2,7,6,2])index.push(off+f)}}
const g=new T.BufferGeometry();for(let [n,arr,len] of [['position',pos,3],['uv',uv,2],['normal',norm,3]])g.setAttribute(n,new T.Float32BufferAttribute(arr,len));g.setIndex(index);return g})}
export async function makeWorld(canvas,hud,opt){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,preserveDrawingBuffer:true});renderer.setSize(1280,720,false);renderer.info.autoReset=false;
 const tex=async p=>{let t=await new T.TextureLoader().loadAsync(ASSETS[p]);t.minFilter=t.magFilter=T.NearestFilter;t.generateMipmaps=false;return t};
 const [atlas,...plates]=await Promise.all(['fighters.png','street.webp','horizon.webp','houses.png','bar.webp','place2.webp','place3.webp','zone0.webp','zone1.webp','zone2.webp','zone3.webp'].map(tex));const geo=bake(atlas.image);const road=await tex('cobbles.png'),street=makeStreet(T,[plates[1].image,plates[2].image,road.image],atlas.image,frames);const zone=zones(T,plates,street({distance:0,bonus:false,visited:false,room:0}).image);
 const faces=await Promise.all([0,1].map(async i=>(await tex(i+'.png')).image));
 const actors=new T.Scene(),eye=new T.OrthographicCamera(-320,320,180,-180,1,3000),below=eye.clone();
 const target=()=>new T.WebGLRenderTarget(W,H,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});const mirror=target(),frame=target();
 const U=value=>({value}),shared={clock:U(0),inside:U(0),lights:U(1),point:U(new T.Vector2()),pulse:U(0)},shadows=Array.from({length:24},()=>new T.Vector4(0,0,0,0));
 function screen(shader,uniforms){const sc=new T.Scene(),mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({vertexShader:vertex,fragmentShader:shader,depthTest:false,depthWrite:false,uniforms}));mesh.frustumCulled=false;sc.add(mesh);return sc}
 const ground={...shared,roadX:U(0),pan:U(0),mirror:U(mirror.texture),bg:U(plates[0]),bg2:U(plates[1]),refl:U(1),club:U(0),tint:U(new T.Vector3(1,1,1)),shadows:U(shadows)};const backdrop=screen(wet,ground),tube={scene:U(frame.texture),clock:shared.clock,crt:U(1),vhs:U(0)},monitor=screen(post,tube);
 const chips=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({roughness:.48,metalness:.1}),160),chip=new T.Object3D(),color=new T.Color(),keyLight=new T.DirectionalLight('#ffdeae',2.45);keyLight.position.set(-80,210,160);chips.frustumCulled=false;actors.add(chips,keyLight,new T.HemisphereLight('#b7e5ff','#5b3e50',1.45));const pool=[];let count=0,shadowN=0;
 function put(idx,x,z,y,dir,sc=1,angle=0,stretch=1,flash=0,hue=0){let obj=pool[count++];if(!obj){const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...shared,tex:U(atlas),depthSwing:U(0),layerBias:U(0),flash:U(0),hue:U(0)},vertexShader:bodyVS,fragmentShader:bodyFS});obj=new T.Mesh(geo[idx],m);pool.push(obj);actors.add(obj)}obj.visible=true;obj.geometry=geo[idx];obj.position.set(Math.round(x),Math.round(y)/c,Math.round(z)/sn);obj.scale.set(dir*sc,sc*stretch/c,1);obj.rotation.set(0,0,angle);obj.material.uniforms.depthSwing.value=0;obj.material.uniforms.layerBias.value=count*.000006;obj.material.uniforms.flash.value=flash;obj.material.uniforms.hue.value=hue;return obj}
 function shadow(x,z,w,a=.69){if(shadowN<24)shadows[shadowN++].set(x,201+z,w,a)}
 const ctx=hud.getContext('2d');ctx.imageSmoothingEnabled=false;const pix=patchFX(ctx,opt);
 function text(str,x,y,size,color='#ffdc6b',align='center',rot=0){ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.rotate(rot);ctx.textAlign=align;ctx.font=`${size}px Arcade,monospace`;ctx.strokeStyle='#090817';ctx.lineWidth=size>22?4:3;ctx.lineJoin='round';ctx.strokeText(str,0,0);ctx.fillStyle=color;ctx.fillText(str,0,0);ctx.restore()}
 function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(Math.floor(x),Math.floor(y),Math.floor(w),Math.floor(h))}
 let bonus=false,camX=0,fx=[],last=-1,shake=0,started=0,previous=null,slide=0,oldImg=document.createElement('canvas');oldImg.width=W;oldImg.height=H;
 function event(e){let {kind:k,x=320,z=60,y=45,dir=1}=e;let impact=['hit','heavy','hurt','ko','alarm','crash','glass','shatter'].includes(k);if(impact){shake=Math.min(1,shake+(k==='hit'?.34:.64));shared.point.value.set(x,201+z-(y||49));shared.pulse.value=opt.calm?.25:1;
 fx.push({kind:'pop',x,z,y:y||54,t:0,life:.45,text:({heavy:'THWACK!',ko:'K.O.!',alarm:'BEEP!',hit:'POW!',hurt:'',glass:'KRÄKS!',crash:'CRASH!',shatter:'KLING!'})[k]});}
 let bits=k==='hat'?1:impact?(k==='crash'?28:12):0;
 for(let j=0;j<bits;j++)fx.push({kind:k,x,z,y:k==='hat'?92:y||38,dx:k==='hat'?-dir*75:(Math.random()-.5)*305,dy:80+Math.random()*165,dz:Math.random()*70-35,t:0,life:k==='hat'?2.4:impact?.79:.4,spin:Math.random()*15,cap:j===0&&k==='alarm'});
 }
 function draw(s,dt,events=[]){const t=s.time;let room=s.room; if(last!==room||t<previous||s.bonus!==bonus){if(last>=0&&t>=previous&&(s.stage||s.bonus!==bonus)){oldImg.getContext('2d').drawImage(canvas,0,0,W,H);slide=.42}else slide=0;last=room;bonus=s.bonus;started=t;pix.reset();fx=[];shake=0}previous=t;let newX=s.distance||0,panNow=newX-camX;for(let o of fx)o.x-=newX-camX;camX=newX;ground.roadX.value=groundOffset(s);ground.pan.value=s.stage?(s.scroll||0)/640:(ground.roadX.value%640)/640;events.forEach(e=>{event(e);pix.add(e.kind==='land'&&!s.stage&&e.y===0?{...e,kind:'splash'}:e)});shared.clock.value=t;shared.inside.value=s.stage;shared.lights.value=+opt.lights;shared.pulse.value=Math.max(0,shared.pulse.value-dt*4.8);ground.refl.value=+opt.reflections;tube.crt.value=+opt.crt;tube.vhs.value=Number(!!opt.vhs);
 const tile=w=>s.stage?(room===s.rooms-1?5:3+((room+w-1)%2)):(room+w-1)%3;let bg=tile(s.wave);ground.bg.value=s.stage?plates[bg]:street(s);ground.bg2.value=s.stage?plates[tile(s.wave+1)]:ground.bg.value;
 const staticPlaza=s.room===2&&!s.bonus&&s.wave>=2;
 const staticZone=staticPlaza||s.room===3||(s.room===4&&s.car?.phase!=='drive');
 if(s.room===2&&!s.bonus){
  if(s.wave===1&&!s.travel){ground.bg.value=ground.bg2.value=street(s)}
  else if(s.wave===1&&s.travel){street(s);ground.bg.value=ground.bg2.value=zone(s);ground.roadX.value=Math.round(s.scroll||0);ground.pan.value=(ground.roadX.value%640)/640}
  else{ground.bg.value=ground.bg2.value=zone(s);ground.roadX.value=0;ground.pan.value=0;panNow=0}
 }else if(s.route){
  ground.bg.value=ground.bg2.value=zone(s);ground.refl.value=+(opt.reflections&&s.room!==1);
  if(s.room===1){shared.inside.value=1;ground.pan.value=0;ground.roadX.value=0;panNow=0}
  else if(s.room===3){ground.roadX.value=0;ground.pan.value=0;panNow=0}
  else if(s.room===4&&s.car){ground.roadX.value=Math.round(s.car.dist||0);ground.pan.value=(ground.roadX.value%640)/640;if(s.car.phase!=='drive')panNow=0}
 }
 if(staticZone&&s.room!==4){ground.roadX.value=0;ground.pan.value=0;panNow=0}
 ground.club.value=+(bg===5);ground.tint.value.set(...[[1,1,1],[.89,.94,1.08],[1.09,.92,.91],[1,.89,1.08]][Math.floor(room/3)%4]);
 shake=Math.max(0,shake-dt*3.6);const power=opt.calm?0:shake*shake;let cx=320+Math.round(power*5*sin(t*92)),cy=21+Math.round(power*3*sin(t*126));
 for(const [cam,sign] of [[eye,1],[below,-1]]){cam.position.set(cx,sign*(cy/c+sn*1150),c*1150);cam.rotation.x=-sign*tilt}
 // The lower camera produces an upside-down image relative to the floor.
 count=shadowN=0;for(const v of shadows)v.z=0;ctx.clearRect(0,0,W,H);
 for(let p of s.props){if(p.x>755||p.x< -120||p.hp<=0&&p.kind!=='car')continue;let car=p.kind==='car';const damage=p.hp===0?3:p.hp<=48?2:p.hp<96?1:0;put(car?(damage?60+damage+3*(room%2):34+room%2):({table:36,chair:37,barrel:57,crate:58})[p.kind],p.x,p.z,0,1,car?.92:1,p.rock||0,1,p.flash>0?.16:0);shadow(p.x,p.z,car?97:p.kind==='table'?53:25);if(car&&p.flash>0){shared.point.value.set(p.x+55,201+p.z-36);shared.pulse.value=.55+.45*sin(t*31)}}
 for(const q of s.loot||[]){put(52,q.x,q.z,4+sin(t*4)*2,1,.9);shadow(q.x,q.z,21);text('LEKA  '+(s.players.length===2&&!opt.network?'E/U':'E'),q.x,150+q.z,14,'#ffe46a')}
 laneObjects(s,put,shadow);
 if(!s.bonus)for(let q of s.packs||[]){if(q.used)continue;const x=q.x,y=201+q.z+Math.round(sin(t*4)*2);rect(x-10,y-18,20,19,'#1b2434');rect(x-8,y-16,16,15,'#eff7ff');rect(x-7,y-14,14,2,'#e55573');text('+25 HP',x,y-22,13,'#6df3cb');text('+',x,y-1,14,'#de2556');if(s.players.some(p=>Math.abs(p.x-x)<48&&Math.abs(p.z-q.z)<32))text('KOKAIINI',x,y-35,12,'#fff')}
 for(let d of s.dogs||[]){put(d.wait?87:Math.sin(d.age*.65)>0?83:79,d.x,d.z+3,d.y,d.dir,1.17);shadow(d.x,d.z,35);text('SPUKE',d.x,127+d.z-d.y,15,'#ffcb55')}
 for(const e of s.roofEnemies||[]){
  const ex=e.rx-(s.roofCam||0);if(ex<-120||ex>760)continue;
  const active=e.pose==='punch',walk=e.pose==='walk',stride=sin(t*17+ex*.02);
  const idx=161+(active?2:walk&&stride>-.4?1:0);
  const ang=(e.pose==='wind'?.18:e.pose==='hurt'?.29:e.pose==='down'?1.35:walk?stride*.06:0)*e.dir;
  put(idx,ex,e.z,e.y+(walk?Math.abs(stride)*3:0),e.dir,1,ang,e.pose==='wind'?.92:1,e.flash>0?.7:0);
  shadow(ex,e.z,34,.62);
  const top=201+e.z-e.y-102;
  if(e.hp>0){
   if(e.pose==='wind')text('! PIIKKI !',ex,top-6,17,'#68ff72');
   else text('PIIKKINISTI',ex,top-4,11,'#8dff96');
   if(e.hp<e.max){rect(ex-16,top-16,32,4,'#140c20');rect(ex-15,top-15,30*e.hp/e.max,2,'#55ff6a')}
  }
 }
 for(let a of [...s.players,...s.enemies]){let {x,z,y,dir,kind:k,pose:p,phase:f}=a;let pl=k==='stick'||k==='fist',boss=k==='cam'||k==='dj'||k==='autoboss';if((s.car&&(s.car.on||s.car.phase==='crash'||s.car.phase==='failed'))||a.lives===0&&a.hp<=0&&pl)continue;let active=p==='punch'||p==='kick',kick=p==='kick',walk=p==='walk'||p==='enter'||p==='jump',stride=sin(t*17+x*.019),attack=active&&f>.12&&f<.83;
 if(p==='enter'&&a.entry!=='side'){let windowEntry=a.entry==='window';let px=a.originX??(windowEntry?477:148);const glow=ctx.createRadialGradient(px,155,2,px,155,68);glow.addColorStop(0,windowEntry?'#8beeffaa':'#ffb83c99');glow.addColorStop(1,'#ffb65400');ctx.globalAlpha=1-f;rect(px-68,87,136,136,glow);ctx.globalAlpha=1;y=windowEntry?y*(1-f*.22):y*.05;}
 let idx=pl?(k==='fist'?8:a.hat?0:4)+(attack?kick?3:2:walk&&stride>-.4?1:0):16+['mob','hockey','chef','waiter','dj','cam'].indexOf(k)+(attack?12:walk&&stride>-.4?6:0);
 if(['guard','skater','dealer'].includes(k))idx=76+['guard','skater','dealer'].indexOf(k)+(attack?8:walk&&stride>-.4?4:0);
 if(k==='granny')idx=152+(attack?2:walk&&stride>-.4?1:0);
 if(k==='autoboss')idx=158+(attack?2:walk&&stride>-.4?1:0);
 if(k==='fist'){if(kick&&a.air)idx=13;else if(p==='hurt')idx=14;else if(p==='dodge')idx=15;else if(p==='punch'&&f<=.12)idx=12}
 const spinning=a.move==='whirlwind'&&a.age>=6&&a.age<=48;const row=k==='fist'?48:a.hat?40:44;
 if(pl&&attack){let moveFrame={cross:0,uppercut:1,round:2,mallet:3}[a.move];if(moveFrame!==undefined)idx=row+moveFrame}
 const armed=67+(row-40)/4*3;if(spinning)idx=a.hammer>0?armed+2:row+2;else if(pl&&a.hammer>0&&!attack)idx=armed+(walk&&stride>-.4?1:0);
 const suit=k==='fist'?0:a.hat?1:2;let sideMove=false;
 if(pl&&active){let m=a.move;if(m==='jab'&&suit===0)m='left';if(['left','cross','rightboot','boot'].includes(m)&&f<.83){const right=m==='cross'||m==='rightboot',near=(dir===1)===right;idx=104+suit*16+(dir<0?8:0)+(kick?4:0)+(near?0:2)+(a.age>=(kick?7:4)&&f<.71?1:0);sideMove=true}
 if(m==='dive'&&attack)idx=88+4*suit;if(m==='flip'&&attack)idx=89+4*suit;if(m==='sweep'&&attack)idx=91+4*suit;}
 const size=(boss?1.19:1)*(.953+z*.00083)*(p==='enter'&&a.entry!=='side'?.53+.47*f:1);let angle=(p==='wind'?.16:p==='hurt'?.29:p==='down'?1.39:p==='dodge'?-.36:active?.11*cos(f*PI*2):walk?stride*.057:.012*sin(t*3))*dir;
 const shift=spinning?0:attack?(a.move==='uppercut'?9:kick?21:pl?17:15):0;let lift=walk?Math.abs(stride)*3:0;if(a.roof&&a.y>=47)lift+=9;let scaleY=p==='wind'?.91:p==='dodge'?.74:1+.014*sin(t*5+x*.009);
 if(a.move==='flip'&&attack){angle=dir*(f-.47)*PI*2.9;lift+=Math.sin(f*PI)*64+42*(1-Math.cos(angle))}
 if(a.move==='dive'&&attack){lift+=25;angle=dir*.04}if(sideMove){angle=0;scaleY=1}
 shadow(x,z,38*size,.73-y*.004);const pawn=put(idx,x+dir*(sideMove?(idx%2?kick?19:10:0):shift)+(a.move==='flip'&&attack?41*sin(angle):0),z,y+lift,dir,size,angle,scaleY,a.flash>0?(opt.calm?.21:.73):a.inv>0?.11+.095*sin(t*30):0,!pl&&!boss&&room>2&&Number(a.id)%3===1?.58:0);
 if(pl)pawn.material.uniforms.layerBias.value+=.00055+s.players.indexOf(a)*.00008;
 if(spinning){let turn=(a.age-6)*PI*2/14,dx=dir*cos(turn),dz=sin(turn);
 // Screen-space rotation keeps the silhouette legible through the edge-on pose.
 pawn.scale.x=dir*Math.sign(cos(turn))*size*(.52+.48*Math.abs(dx));pawn.position.x+=Math.sign(dx)*22*Math.abs(pawn.scale.x);pawn.material.uniforms.depthSwing.value=dz;pawn.rotation.z=dx*.055;pawn.position.y+=3*cos(2*turn);
 ctx.save();ctx.translate(x,201+z-y-54);ctx.scale(dir,.29);for(let j=0;j<12;j++){ctx.lineWidth=7-j*.42;ctx.strokeStyle=`rgba(255,${240-9*j},99,${(opt.calm?.32:.93)*(1-j/12)})`;ctx.beginPath();ctx.arc(0,0,85,turn-(j+1)*.34,turn-j*.34);ctx.stroke()}ctx.restore();}
 if(sideMove&&idx%2===1&&opt.hud!==false&&s.players.length===1)text(({left:'VASEN',cross:'OIKEA',rightboot:'OIKEA',boot:'VASEN',jab:'VASEN'})[a.move],x,201+z-y-111,12,(['rightboot','cross'].includes(a.move)?'#ff8d70':'#7ee3ff'));
 if(!pl&&k==='hockey'&&p==='idle'){ctx.strokeStyle='#c69165';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x-dir*24,201+z-y-60);ctx.lineTo(x+dir*46,201+z-y-8);ctx.lineTo(x+dir*61,201+z-y-8);ctx.stroke()}
 let top=201+z-y-frames[idx][3]*size*scaleY;
 if(pl&&a.roof)shadow(x,z-60,24,.33);if(pl&&s.players.length===2)text('P'+(s.players.indexOf(a)+1),x,top-5,13,a===s.players[0]?'#ffcd54':'#5ffbed');
 if(!pl&&a.hp>0){if(p==='wind'||p==='enter')text('!',x,top-5,23,'#ff553b');else if(a.hp<a.max&&!boss){rect(x-15,top-6,30,4,'#140c20');rect(x-14,top-5,28*a.hp/a.max,2,'#ff5949')}}}
 for(let a of s.shots){if(a.kind==='card'){ctx.save();ctx.translate(a.x,201+a.z-a.y);ctx.rotate(t*12);rect(-6,-9,12,18,'#fff0c2');rect(-3,-3,6,6,'#fa2744');ctx.restore();continue}put(39,a.x,a.z,a.y,1,a.kind==='disc'?1.42:1,t*13);shadow(a.x,a.z,14)}
 chips.count=0;fx=fx.filter(o=>o.t<o.life);for(const o of fx){o.t+=dt;let k=o.kind;if(k==='pop')continue;o.x+=o.dx*dt;o.z+=o.dz*dt;o.dy-=660*dt;o.y+=o.dy*dt;if(o.y<0){o.y=0;o.dy*=-.39;o.dx*=.6;o.dz*=.6;o.spin*=.58}if(k==='hat')put(38,o.x,o.z,o.y,1,1.14,o.spin*o.t);else if(o.cap)put(39,o.x,o.z,o.y,1,.86,o.t*o.spin);else if(chips.count<160){let wood=k==='shatter'&&o.spin<8;chip.position.set(o.x,o.y/c,o.z/sn);chip.rotation.set(o.t*7,o.spin*o.t,o.spin+o.t*9);chip.scale.set(wood?13:5,wood?3:2,3);chip.updateMatrix();chips.setMatrixAt(chips.count,chip.matrix);chips.setColorAt(chips.count++,color.set(wood?'#cb7e38':k==='crash'?'#aacadd':k==='glass'?'#9ae4ff':k==='shatter'?'#fff':o.t<.15?'#fff77a':'#ffa435'))}}
 chips.instanceMatrix.needsUpdate=true;if(chips.instanceColor)chips.instanceColor.needsUpdate=true;for(let i=count;i<pool.length;i++)pool[i].visible=false;
 renderer.info.reset();renderer.autoClear=false;renderer.setClearColor(0,0);renderer.setRenderTarget(mirror);renderer.clear();if(opt.reflections)renderer.render(actors,below);renderer.setRenderTarget(frame);renderer.clear();renderer.render(backdrop,eye);renderer.render(actors,eye);renderer.setRenderTarget(null);renderer.render(monitor,eye);
 if(s.car&&((s.car.phase==='crash'&&s.car.crashed)||s.car.phase==='fight')){
  for(const sx of [s.car.x+56,s.car.bossCarX-56]){
   for(let j=0;j<4;j++){const ph=(t*1.2+j*.25)%1;ctx.fillStyle=`rgba(190,205,220,${(1-ph)*.38})`;ctx.beginPath();ctx.arc(sx+Math.sin(t*4+j)*7,201+s.car.z-38-ph*44,6+ph*11,0,PI*2);ctx.fill()}
  }
 }
 if(!s.stage&&s.room!==1){ctx.lineWidth=1;ctx.beginPath();for(let i=0;i<355;i++){let x=(i*173.6+Math.floor(t*28))%650-10,y=(i*31.21+t*(245+17*(i%9)))%378-16;ctx.moveTo(x,y);ctx.lineTo(x+1,y+4+i%8)}ctx.strokeStyle='#afddff49';ctx.stroke()}
 pix.draw(dt,panNow,!s.stage&&s.room!==1,ground.roadX.value,t);
 for(const o of fx)if(o.kind==='pop'){const x=o.x,y=201+o.z-o.y;if(o.t<.18){ctx.fillStyle='#ffcb3b';ctx.beginPath();for(let j=0;j<20;j++){let r=(j%2?7:22)*(1-o.t*4);ctx.lineTo(x+cos(j*PI/10)*r,y+sin(j*PI/10)*r)}ctx.fill();rect(x-4,y-4,9,9,'#fffbe0')}if(o.text)text(o.text,clamp(x,50,585),y-23-o.t*63,23,'#ffcf53','center',-.19)}
 if(s.players.some(p=>p.poison>0)){rect(0,0,640,360,'#2cff5822');text('HUI! PIIKKI OSUI!',320,104,22,'#7eff8b')}
 if(slide>0){slide-=dt;let off=Math.round(640*(1-(slide/.42)**2));ctx.drawImage(oldImg,-off,0)}
 if(opt.hud===false)return;
 for(let [i,p] of s.players.entries()){let x=i?463:11,ink=i?'#5cffe3':'#ffce57';rect(x-2,8,168,41,'#080d20df');rect(x,10,37,37,ink);if(opt.faces)ctx.drawImage(faces[+(p.kind==='fist'||!p.hat)],x+1,11,35,35);else text('P'+(i+1),x+18,36,23,ink);text('P'+(i+1)+'  POTTUKOIRA',x+41,22,16,ink,'left');rect(x+41,25,121,9,'#fff3cb');rect(x+42,26,119,7,'#941d33');rect(x+42,26,119*clamp(p.hp/p.max),7,ink);rect(x+42,26,119*clamp(p.hp/p.max),2,'#fffee0');text('×'+p.lives+'    '+String(p.score).padStart(7,'0'),x+42,46,15,'#fff0c8','left');rect(x,51,110,6,'#07101b');rect(x+1,52,108*(p.gauge||0)/100,4,p.gauge>=100?'#ffb03d':'#62ffe9');text(p.gauge>=100?'SPUKE '+(i&&!opt.network?'J+L':'F+H'):'SPUKE',x+114,58,12,p.gauge>=100?'#ffbc53':'#76ecec','left');if(p.reward>0)text(p.label,x+77,103,17,'#ffff94');if(p.hammer>0)text('LEKA x'+p.hammer+(p.specialCD>0?'  ...':'  '+(i&&!opt.network?'J+K':'F+G')),x+2,83,15,'#71ffe6','left');if(p.combo>1)text(p.combo+' HITS',x+45,73,19,ink,'left',-.08)}
 text(s.title.toUpperCase(),320,22,18,'#fff4d1');text(`${room+1}/${s.rooms}   •   ${Math.round((s.distance||0)/52)} m`,320,37,13,'#6bf1e8');
 hint(s,text,rect,opt);if(routeOpen(s)){let x=gateX(s);text('KUJA',x,111,19,'#7cffe1');text(s.players.length===2&&!opt.network?'E / U':'E',x,130,17);text('▼',x,145+3*sin(t*6),12)}
 if(s.bonusClear)text('BONUS +2500   •   PALAA '+(s.players.length===2&&!opt.network?'E / U':'E'),320,91,24,'#65ffe3');
 const bosses=s.enemies.filter(a=>['dj','cam','autoboss'].includes(a.kind));
 let b=0;for(let e of bosses){const x=bosses.length===1?214:179+b++*151,w=bosses.length===1?212:132;rect(x,342,w,9,'#19152a');rect(x+2,344,(w-4)*clamp(e.hp/e.max),5,'#ff396e');text(e.kind==='dj'?'DJ KAIKU':e.kind==='autoboss'?'AUTOBOSSI':'LINSSI-LASSE',x+w/2,339,14,'#fff')}
 // Live 3-button combo helper HUD at bottom of screen
 if((!s.route||s.car?.phase==='fight')&&!s.end&&!s.bonusClear){
  const pi=s.players.findIndex(a=>a.hp&&(a.seq||a.lastComboTTL));
  const p=pi>=0?s.players[pi]:s.players[0];
  const isP2=pi===1&&!opt.network;
  const km=isP2?{F:'J',G:'K',H:'L'}:{F:'F',G:'G',H:'H'};
  const by=bosses.length?288:316;
  if(p&&p.lastComboTTL>0){
   const label=isP2?p.lastCombo.replace(/\bF\b/g,'J').replace(/\bG\b/g,'K').replace(/\bH\b/g,'L'):p.lastCombo;
   rect(136,by,368,32,'#140d22e6');rect(136,by,368,2,'#ffda58');rect(136,by+30,368,2,'#ffda58');
   text('★  '+label+'  ★',320,by+22,19,'#ffe878');
  }else if(p&&p.seq){
   rect(34,by,572,36,'#070f22e8');rect(34,by,572,2,'#61f5ff');
   rect(34,by+34,Math.round(572*clamp((p.link||0)/64)),2,'#ffcb54');
   // Pressed sequence keycaps on left
   let kx=46;
   for(let ch of p.seq){
    rect(kx,by+7,22,20,'#ffcb54');rect(kx+1,by+8,20,18,'#24162c');
    text(km[ch],kx+11,by+22,15,'#ffdf78');kx+=27;
   }
   text('▶',kx+6,by+22,14,'#61f5ff');kx+=18;
   // Branching next-button combo options on right
   const opts=['H','G','F'];
   const slotW=Math.floor((598-kx)/3);
   opts.forEach((nk,oi)=>{
    const ox=kx+oi*slotW,entry=combos[p.seq+nk];
    if(!entry)return;
    const accent=nk==='H'?'#ffda58':nk==='G'?'#68fff0':'#ffd8b8';
    rect(ox,by+7,20,20,accent);rect(ox+1,by+8,18,18,'#0c162b');
    text(km[nk],ox+10,by+22,14,accent);
    text(entry.name+(p.seq.length===1&&nk===p.seq?' +':''),ox+25,by+22,13,accent,'left');
   });
  }else if(!bosses.length){
   rect(86,334,468,20,'#060c1cc8');
   text('[F] LYÖNTI   [G] POTKU   [H] RASKAS   •   KOMBO ESIM: G → G → H  PYÖRREISKU',320,349,13,'#b6d8f0');
  }
 }
 if((s.go||s.travel)&&sin(t*9)>-.55)text('GO >>',573,127,33);if(t-started<1.05&&!s.route&&!s.end&&!s.bonusClear)text('ACT 1  /  '+s.title.toUpperCase(),320,96,29);
 }
 return {draw,renderer,pix,reset(){last=-1;previous=null}}}