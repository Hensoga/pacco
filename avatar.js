/* Pacco 3D v2: robot asistente de IA flotante (cabeza oscura brillante, ojos de luz, boca de barras que bailan al hablar).
   Usa THREE (r128). Globals que lee: talking, pulse (los pone say() al hablar). */
let talking=false,pulse=0;
const AV=(function(){
  const box=document.getElementById("av");
  const api={gesture(){},listen(){}};
  const fallback=()=>{box.innerHTML='<div style="font-size:96px;text-align:center;padding-top:50px">🤖</div>';return api};
  if(!window.THREE)return fallback();
  let renderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true})}catch(e){return fallback()}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  box.appendChild(renderer.domElement);
  const el=renderer.domElement;
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(32,1.5,0.1,50);
  camera.position.set(0,0.5,6.4);camera.lookAt(0,-0.05,0);
  scene.add(new THREE.HemisphereLight(0xbfd4ff,0x1a1630,0.9));
  const d1=new THREE.DirectionalLight(0xffffff,1.1);d1.position.set(3,5,6);scene.add(d1);
  const d2=new THREE.DirectionalLight(0x35e0ff,0.8);d2.position.set(-5,1,-2);scene.add(d2);

  const R=1.2,CY=0x45e6ff;
  const shell=new THREE.MeshStandardMaterial({color:0x171a26,roughness:0.22,metalness:0.55});
  const glow=new THREE.MeshBasicMaterial({color:CY});
  const glowW=new THREE.MeshBasicMaterial({color:0xffffff});

  const root=new THREE.Group(),rig=new THREE.Group(),head=new THREE.Group();
  scene.add(root);root.add(rig);rig.add(head);
  const skull=new THREE.Mesh(new THREE.SphereGeometry(R,48,32),shell);skull.scale.set(1,0.92,0.95);head.add(skull);
  /* visor: elipsoide oscuro al frente de la cabeza */
  const VA=0.86*R,VB=0.56*R,VC=0.5*R,VCY=0.02*R,VCZ=0.62*R;
  const visor=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),new THREE.MeshStandardMaterial({color:0x05060c,roughness:0.1,metalness:0.3}));
  visor.scale.set(VA,VB,VC);visor.position.set(0,VCY,VCZ);head.add(visor);
  /* orejas / auriculares */
  [-1,1].forEach(sx=>{
    const ear=new THREE.Mesh(new THREE.CylinderGeometry(0.24,0.24,0.2,24),shell);ear.rotation.z=Math.PI/2;ear.position.set(sx*R*1.0,0,0);head.add(ear);
    const lt=new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.13,0.215,24),glow);lt.rotation.z=Math.PI/2;lt.position.set(sx*R*1.0,0,0);head.add(lt);
  });
  /* antena */
  const ant=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.025,0.3,8),shell);ant.position.set(0,R*0.92+0.12,0);head.add(ant);
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.075,16,12),glow);bulb.position.set(0,R*0.92+0.3,0);head.add(bulb);

  function onVisor(x,y,k){
    const q=1-(x/VA)*(x/VA)-((y-VCY)/VB)*((y-VCY)/VB);
    const z=VCZ+VC*Math.sqrt(Math.max(0.01,q));
    const n=new THREE.Vector3(x/(VA*VA),(y-VCY)/(VB*VB),(z-VCZ)/(VC*VC)).normalize();
    return {p:new THREE.Vector3(x,y,z).addScaledVector(n,k||0.012),n};
  }
  function place(g,o){g.position.copy(o.p);g.lookAt(o.p.clone().add(o.n))}
  /* Ojos */
  function makeEye(sx){
    const g=new THREE.Group();place(g,onVisor(sx*0.4*R,0.1*R));
    const inner=new THREE.Group();g.add(inner);
    const e=new THREE.Mesh(new THREE.CircleGeometry(0.17,32),glow);e.scale.set(0.95,1.35,1);inner.add(e);
    const hl=new THREE.Mesh(new THREE.CircleGeometry(0.045,16),glowW);hl.position.set(0.05,0.12,0.004);inner.add(hl);
    const arc=new THREE.Mesh(new THREE.TorusGeometry(0.15,0.035,8,24,Math.PI),glow);arc.visible=false;g.add(arc);
    head.add(g);
    return {inner,arc,sx};
  }
  const eyeL=makeEye(-1),eyeR=makeEye(1);

  /* Boca: 7 barras de luz */
  const NB=7,bars=[];
  for(let i=0;i<NB;i++){
    const u=(i-(NB-1)/2)/((NB-1)/2);
    const g=new THREE.Group();place(g,onVisor(u*0.42*R,(-0.3+0.1*u*u)*R));
    const m=new THREE.Mesh(new THREE.BoxGeometry(0.075,1,0.03),glow);g.add(m);
    head.add(g);
    bars.push({m,u,i});
  }

  /* Halo */
  const halo=new THREE.Mesh(new THREE.TorusGeometry(R*1.5,0.016,8,96),new THREE.MeshBasicMaterial({color:CY,transparent:true,opacity:0.55}));
  halo.rotation.x=Math.PI/2.15;rig.add(halo);
  const halo2=new THREE.Mesh(new THREE.TorusGeometry(R*1.72,0.01,8,96),new THREE.MeshBasicMaterial({color:0x8a7bff,transparent:true,opacity:0.35}));
  halo2.rotation.x=Math.PI/1.85;halo2.rotation.y=0.5;rig.add(halo2);

  /* Resplandor y sombra */
  function radial(c0,c1){const cv=document.createElement("canvas");cv.width=cv.height=128;const cx=cv.getContext("2d"),gr=cx.createRadialGradient(64,64,2,64,64,62);gr.addColorStop(0,c0);gr.addColorStop(1,c1);cx.fillStyle=gr;cx.fillRect(0,0,128,128);return new THREE.CanvasTexture(cv)}
  const aura=new THREE.Sprite(new THREE.SpriteMaterial({map:radial("rgba(69,230,255,.45)","rgba(69,230,255,0)"),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  aura.scale.set(6,6,1);aura.position.z=-1.6;root.add(aura);
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(3.2,3.2),new THREE.MeshBasicMaterial({map:radial("rgba(0,0,0,.5)","rgba(0,0,0,0)"),transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;shadow.position.y=-2.05;scene.add(shadow);

  /* Estado */
  const S={mb:0,blinkT:0,nextBlink:1.5,lx:0,ly:0,tx:0,ty:0,nextLook:2,gest:null,spin:null,
    yaw:0,pitch:0,drag:null,lastDrag:0,ptr:null,listening:false,smile:1};
  const wrap=a=>((a+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;
  const DUR={nod:700,shake:800,hop:900,happy:900,sad:1200,wink:600,spin:1000,think:1600};
  function gesture(n){
    if(!DUR[n])return;
    S.gest={n,t0:performance.now(),d:DUR[n]};
    if(n==="spin")S.spin={t0:performance.now()};
  }

  /* Arrastrar para girar */
  el.addEventListener("pointerdown",e=>{
    S.drag={x:e.clientX,y:e.clientY,yaw:S.yaw,pitch:S.pitch,moved:0};
    try{el.setPointerCapture(e.pointerId)}catch(_){}
    S.lastDrag=performance.now();
  });
  el.addEventListener("pointermove",e=>{
    const r=el.getBoundingClientRect();
    S.ptr={x:((e.clientX-r.left)/r.width-0.5)*2,y:-((e.clientY-r.top)/r.height-0.5)*2,t:performance.now()};
    if(S.drag){
      const dx=e.clientX-S.drag.x,dy=e.clientY-S.drag.y;
      S.drag.moved=Math.max(S.drag.moved,Math.abs(dx)+Math.abs(dy));
      S.yaw=S.drag.yaw+dx*0.012;
      S.pitch=Math.max(-0.9,Math.min(0.9,S.drag.pitch+dy*0.01));
      S.lastDrag=performance.now();
    }
  });
  const up=()=>{
    if(!S.drag)return;
    if(S.drag.moved<6)gesture(["wink","hop","nod","spin"][Math.floor(Math.random()*4)]);
    S.drag=null;S.lastDrag=performance.now();S.yaw=wrap(S.yaw);
  };
  el.addEventListener("pointerup",up);el.addEventListener("pointercancel",up);

  /* Tamaño */
  function resize(){
    const w=Math.max(200,box.clientWidth),h=Math.max(160,box.clientHeight);
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  resize();
  if(window.ResizeObserver)new ResizeObserver(resize).observe(box);else window.addEventListener("resize",resize);

  /* Animación */
  let last=performance.now();
  function frame(now){
    requestAnimationFrame(frame);
    const dt=Math.min(0.05,(now-last)/1000);last=now;
    const t=now/1000;
    let hop=0,nod=0,shk=0,tilt=0,happy=false,sad=0,wink=0,think=false;
    const g=S.gest;
    if(g){
      const p=(now-g.t0)/g.d;
      if(p>=1)S.gest=null;else{
        switch(g.n){
          case"nod":nod=Math.sin(p*Math.PI*4)*0.28*(1-p*0.3);break;
          case"shake":shk=Math.sin(p*Math.PI*4)*0.5*(1-p*0.3);break;
          case"hop":case"happy":hop=Math.sin(p*Math.PI)*0.7;tilt=Math.sin(p*Math.PI*2)*0.18;happy=true;break;
          case"sad":nod=Math.sin(Math.min(p*1.5,1)*Math.PI/2)*0.35*(p<0.8?1:(1-p)*5);sad=1;shk=Math.sin(p*Math.PI*6)*0.15;break;
          case"wink":wink=Math.sin(p*Math.PI);break;
          case"think":tilt=0.28*Math.sin(Math.min(p*3,1)*Math.PI/2)*(p<0.85?1:(1-p)/0.15);think=true;break;
        }
      }
    }
    if(S.listening){tilt+=0.12;}
    /* Parpadeo */
    S.nextBlink-=dt;
    if(S.nextBlink<=0&&S.blinkT<=0){S.blinkT=0.16;S.nextBlink=2+Math.random()*3.5}
    let blink=0;
    if(S.blinkT>0){S.blinkT-=dt;const x=Math.max(0,S.blinkT)/0.16;blink=Math.max(0,1-Math.abs(2*x-1))}
    /* Mirada */
    S.nextLook-=dt;
    if(S.nextLook<=0){S.tx=(Math.random()-0.5)*1.6;S.ty=(Math.random()-0.5)*0.5-0.1;S.nextLook=1.5+Math.random()*2.5}
    let tx=S.tx,ty=S.ty;
    if(S.ptr&&now-S.ptr.t<3000){tx=S.ptr.x;ty=S.ptr.y}
    if(think){tx=0.9;ty=0.8}
    if(S.listening){tx=0;ty=0}
    S.lx+=(tx-S.lx)*Math.min(1,dt*8);S.ly+=(ty-S.ly)*Math.min(1,dt*8);
    /* Ojos */
    const oL=happy?0:1-Math.max(blink,0),oR=happy?0:1-Math.max(blink,wink);
    const big=S.listening?1.12:1;
    for(const e of [eyeL,eyeR]){
      const o=e===eyeL?oL:oR;
      e.inner.visible=o>=0.2;
      e.inner.scale.set(big,Math.max(0.05,o)*big,1);
      e.inner.position.set(S.lx*0.05,S.ly*0.04,0);
      e.inner.rotation.z=-e.sx*0.28*sad;
      e.arc.visible=o<0.2;e.arc.rotation.z=0;
    }
    /* Boca de barras */
    const talk=talking?1:0;
    S.mb+=(talk-S.mb)*Math.min(1,dt*10);
    for(const b of bars){
      const wave=Math.abs(Math.sin(now*0.016+b.i*1.7))*(0.55+0.45*Math.abs(Math.sin(now*0.0043+b.i*0.9)));
      const idle=0.07+0.02*Math.sin(t*2+b.i);
      let h=idle+(0.06+0.34*wave+pulse*0.1)*S.mb*(1-0.35*Math.abs(b.u));
      if(happy)h=Math.max(h,0.1+0.1*(1-Math.abs(b.u)));
      b.m.scale.y=h;
    }
    pulse*=Math.pow(0.9,dt*60);
    /* Antena y halos */
    bulb.scale.setScalar(1+0.35*Math.sin(t*4)+(talking?0.3:0));
    const spin=S.listening||think?2.2:0.5;
    halo.rotation.z+=dt*spin;halo2.rotation.z-=dt*spin*0.7;
    halo.material.opacity=0.4+0.25*(talking?1:0)+(S.listening?0.2:0);
    aura.material.opacity=0.8+0.2*Math.sin(t*2)+(talking?0.2:0);
    /* Cabeza y flotación */
    head.rotation.set(nod+(talking?Math.sin(now*0.006)*0.04:0),shk+Math.sin(t*0.9)*0.08,tilt);
    const fl=Math.sin(t*1.7)*0.14;
    root.position.y=fl+hop;
    shadow.scale.setScalar(1-(fl+hop)*0.25);
    /* Giro libre */
    if(!S.drag&&now-S.lastDrag>2500){S.yaw*=1-Math.min(1,dt*2.5);S.pitch*=1-Math.min(1,dt*2.5)}
    let spinA=0;
    if(S.spin){const p=(now-S.spin.t0)/1000;if(p>=1)S.spin=null;else spinA=(1-Math.cos(p*Math.PI))/2*Math.PI*2}
    rig.rotation.y=S.yaw+spinA;rig.rotation.x=S.pitch;
    renderer.render(scene,camera);
  }
  requestAnimationFrame(frame);

  api.gesture=gesture;
  api.listen=v=>{S.listening=!!v};
  return api;
})();
function mood(k){AV.gesture(k)}
