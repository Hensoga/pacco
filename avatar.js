/* test */
let a=1;
/* Pacco 3D: Pac-Man flotante con mandíbulas, ojos que parpadean, cejas y gestos.
   Usa THREE (r128). Variables globales que lee: talking, pulse (las pone say() al hablar). */
let talking=false,pulse=0;
const AV=(function(){
  const box=document.getElementById("av");
  const api={gesture(){},listen(){}};
  const fallback=()=>{box.innerHTML='<div style="font-size:96px;text-align:center;padding-top:50px">🟡</div>';return api};
  if(!window.THREE)return fallback();
  let renderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true})}catch(e){return fallback()}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  box.appendChild(renderer.domElement);
  const el=renderer.domElement;
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(32,1.5,0.1,50);
  camera.position.set(0,0.9,6.2);camera.lookAt(0,-0.05,0);
  scene.add(new THREE.HemisphereLight(0xffffff,0x4a3f7a,0.95));
  const d1=new THREE.DirectionalLight(0xffffff,0.95);d1.position.set(3,5,6);scene.add(d1);
  const d2=new THREE.DirectionalLight(0x9db4ff,0.4);d2.position.set(-4,1,-3);scene.add(d2);

  const R=1.25;
  const yellow=new THREE.MeshStandardMaterial({color:0xffd21f,roughness:0.38,metalness:0});
  const inner=new THREE.MeshStandardMaterial({color:0x8a2340,roughness:0.85,side:THREE.DoubleSide});
  const white=new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.2});
  const black=new THREE.MeshStandardMaterial({color:0x14141e,roughness:0.3});
  const pink=new THREE.MeshStandardMaterial({color:0xff7f9f,roughness:0.6});

  const root=new THREE.Group(),rig=new THREE.Group(),head=new THREE.Group();
  scene.add(root);root.add(rig);rig.add(head);
  const upper=new THREE.Group(),lower=new THREE.Group();head.add(upper,lower);
  upper.add(new THREE.Mesh(new THREE.SphereGeometry(R,48,24,0,Math.PI*2,0,Math.PI/2),yellow));
  lower.add(new THREE.Mesh(new THREE.SphereGeometry(R,48,24,0,Math.PI*2,Math.PI/2,Math.PI/2),yellow));
  const capU=new THREE.Mesh(new THREE.CircleGeometry(R*0.999,48),inner);capU.rotation.x=Math.PI/2;upper.add(capU);
  const capL=new THREE.Mesh(new THREE.CircleGeometry(R*0.999,48),inner);capL.rotation.x=-Math.PI/2;lower.add(capL);
  const tongue=new THREE.Mesh(new THREE.SphereGeometry(0.5,24,12),pink);
  tongue.scale.set(1,0.28,0.9);tongue.position.set(0,0.05,0.5);lower.add(tongue);

  /* Ojos */
  function makeEye(sx){
    const x=sx*0.36*R,y=0.42*R,z=Math.sqrt(Math.max(0,R*R-x*x-y*y));
    const g=new THREE.Group();g.position.set(x*0.99,y*0.99,z*0.99);
    g.lookAt(new THREE.Vector3(x*3,y*3,z*3));
    const open=new THREE.Group();g.add(open);
    const w=new THREE.Mesh(new THREE.SphereGeometry(0.21,24,16),white);w.scale.set(1,1.1,0.55);open.add(w);
    const p=new THREE.Group();open.add(p);
    const pu=new THREE.Mesh(new THREE.SphereGeometry(0.105,16,12),black);pu.scale.set(1,1,0.5);pu.position.z=0.07;p.add(pu);
    const hl=new THREE.Mesh(new THREE.SphereGeometry(0.04,8,8),white);hl.position.set(0.04,0.045,0.12);p.add(hl);
    const arc=new THREE.Mesh(new THREE.TorusGeometry(0.17,0.028,8,20,Math.PI),black);arc.visible=false;g.add(arc);
    upper.add(g);
    return {open,p,arc};
  }
  const eyeL=makeEye(-1),eyeR=makeEye(1);

  /* Cejas */
  function makeBrow(sx){
    const x=sx*0.36*R,y=0.42*R+0.34,z=Math.sqrt(Math.max(0,R*R-x*x-y*y));
    const g=new THREE.Group();g.position.set(x*1.01,y*1.01,z*1.01);
    g.lookAt(new THREE.Vector3(x*3,y*3,z*3));
    const tilt=new THREE.Group();g.add(tilt);
    const m=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,0.28,10),black);m.rotation.z=Math.PI/2;tilt.add(m);
    upper.add(g);
    return {tilt,sx};
  }
  const browL=makeBrow(-1),browR=makeBrow(1);

  /* Mejillas */
  [-1,1].forEach(sx=>{
    const x=sx*0.74*R,y=-0.02*R,z=Math.sqrt(Math.max(0,R*R-x*x-y*y));
    const c=new THREE.Mesh(new THREE.SphereGeometry(0.17,16,12),new THREE.MeshBasicMaterial({color:0xff6f91,transparent:true,opacity:0.55}));
    c.scale.set(1,0.65,0.3);c.position.set(x*0.995,y,z*0.995);c.lookAt(new THREE.Vector3(x*3,y*3,z*3));head.add(c);
  });

  /* Sombra */
  const cv=document.createElement("canvas");cv.width=cv.height=128;
  const cx=cv.getContext("2d"),gr=cx.createRadialGradient(64,64,4,64,64,60);
  gr.addColorStop(0,"rgba(0,0,0,.5)");gr.addColorStop(1,"rgba(0,0,0,0)");cx.fillStyle=gr;cx.fillRect(0,0,128,128);
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(3.4,3.4),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;shadow.position.y=-1.95;scene.add(shadow);

  /* Estado */
  const S={mouth:0.3,blinkT:0,nextBlink:1.5,lx:0,ly:0,tx:0,ty:0,nextLook:2,gest:null,spin:null,
    yaw:0,pitch:0,drag:null,lastDrag:0,ptr:null,listening:false};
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
    if(S.listening){tilt+=0.14;}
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
    /* Boca */
    let target=0.3;
    if(talking)target=0.07+0.5*Math.abs(Math.sin(now*0.014))*(0.6+0.4*Math.abs(Math.sin(now*0.0037)))+pulse*0.12;
    else if(happy)target=0.42;
    pulse*=Math.pow(0.9,dt*60);
    S.mouth+=(target-S.mouth)*Math.min(1,dt*18);
    upper.rotation.x=-S.mouth;lower.rotation.x=S.mouth*0.9;
    tongue.position.y=0.05+S.mouth*0.1;
    /* Ojos */
    const oL=happy?0:1-Math.max(blink,0),oR=happy?0:1-Math.max(blink,wink);
    for(const [e,o] of [[eyeL,oL],[eyeR,oR]]){
      e.open.visible=o>=0.2;e.open.scale.y=Math.max(0.05,o);
      e.arc.visible=o<0.2;e.arc.rotation.z=happy?0:Math.PI;
      e.p.position.set(S.lx*0.06,S.ly*0.05,0);
    }
    /* Cejas */
    const raise=0.02+pulse*0.05+(S.listening?0.05:0);
    for(const b of [browL,browR]){
      b.tilt.rotation.z=b.sx*(-0.45*sad)+(think?b.sx*0.15:0);
      b.tilt.position.y=raise+(sad?-0.02:0);
    }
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
