/* Pacco 3D v3: robot amigable (cabeza blanca, visor con ojos de luz, pelo azul, audífonos con micrófono, cuello y chaqueta).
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
  camera.position.set(0,1.1,9.2);camera.lookAt(0,0.2,0);
  scene.add(new THREE.HemisphereLight(0xeaf2ff,0x2a2450,1.0));
  const d1=new THREE.DirectionalLight(0xffffff,1.0);d1.position.set(3,5,6);scene.add(d1);
  const d2=new THREE.DirectionalLight(0x5fd8ff,0.9);d2.position.set(-5,1,-2);scene.add(d2);

  const R=1.2,CY=0x37c8ff,CYL=0xbff6ff;
  const white=new THREE.MeshStandardMaterial({color:0xf1f4fa,roughness:0.28,metalness:0.08});
  const blue=new THREE.MeshStandardMaterial({color:0x3f9cf5,roughness:0.3,metalness:0.1});
  const dark=new THREE.MeshStandardMaterial({color:0x1a2033,roughness:0.4,metalness:0.4});
  const red=new THREE.MeshStandardMaterial({color:0xd8433f,roughness:0.55,metalness:0.05});
  const navy=new THREE.MeshStandardMaterial({color:0x24325e,roughness:0.6,metalness:0.05});
  const glow=new THREE.MeshBasicMaterial({color:CY});
  const glowL=new THREE.MeshBasicMaterial({color:CYL});

  const root=new THREE.Group(),rig=new THREE.Group(),head=new THREE.Group();
  scene.add(root);root.add(rig);rig.add(head);

  /* Cabeza */
  const skull=new THREE.Mesh(new THREE.SphereGeometry(R,56,40),white);skull.scale.set(1.08,0.94,0.97);head.add(skull);
  const VA=1.0*R,VB=0.58*R,VC=0.5*R,VCY=0.12*R,VCZ=0.55*R;
  const visor=new THREE.Mesh(new THREE.SphereGeometry(1,56,36),new THREE.MeshStandardMaterial({color:0x080d1c,roughness:0.08,metalness:0.35}));
  visor.scale.set(VA,VB,VC);visor.position.set(0,VCY,VCZ);head.add(visor);
  function onVisor(x,y){
    const q=1-(x/VA)*(x/VA)-((y-VCY)/VB)*((y-VCY)/VB);
    const z=VCZ+VC*Math.sqrt(Math.max(0.01,q));
    const n=new THREE.Vector3(x/(VA*VA),(y-VCY)/(VB*VB),(z-VCZ)/(VC*VC)).normalize();
    return {p:new THREE.Vector3(x,y,z).addScaledVector(n,0.012),n};
  }
  function onSkull(x,y){
    const a=R*1.08,b=R*0.94,c=R*0.97;
    const z=c*Math.sqrt(Math.max(0.01,1-(x/a)*(x/a)-(y/b)*(y/b)));
    const n=new THREE.Vector3(x/(a*a),y/(b*b),z/(c*c)).normalize();
    return {p:new THREE.Vector3(x,y,z).addScaledVector(n,0.01),n};
  }
  function place(g,o){g.position.copy(o.p);g.lookAt(o.p.clone().add(o.n))}

  /* Ojos y cejas */
  function makeEye(sx){
    const g=new THREE.Group();place(g,onVisor(sx*0.39*R,0.1*R));
    const inner=new THREE.Group();g.add(inner);
    const e1=new THREE.Mesh(new THREE.CircleGeometry(0.22,36),glow);e1.scale.set(0.95,1.2,1);inner.add(e1);
    const e2=new THREE.Mesh(new THREE.CircleGeometry(0.13,28),glowL);e2.scale.set(0.9,1.1,1);e2.position.set(0,0.015,0.003);inner.add(e2);
    const hl=new THREE.Mesh(new THREE.CircleGeometry(0.04,14),glowL);hl.position.set(0.06,0.14,0.005);inner.add(hl);
    const arc=new THREE.Mesh(new THREE.TorusGeometry(0.15,0.038,8,24,Math.PI),glow);arc.visible=false;g.add(arc);
    const brow=new THREE.Group();brow.position.set(0,0.33,0);g.add(brow);
    const bm=new THREE.Mesh(new THREE.TorusGeometry(0.17,0.024,6,20,Math.PI*0.7),glow);bm.rotation.z=0.15*Math.PI;bm.position.y=-0.17;brow.add(bm);
    head.add(g);
    return {inner,arc,brow,sx};
  }
  const eyeL=makeEye(-1),eyeR=makeEye(1);

  /* Boca sonriente que se abre al hablar */
  const mouth=new THREE.Group();place(mouth,onSkull(0,-0.58*R));head.add(mouth);
  const mOut=new THREE.Mesh(new THREE.CircleGeometry(0.3,36,Math.PI,Math.PI),new THREE.MeshBasicMaterial({color:0x0a1226}));mOut.scale.set(1.1,1,1);mouth.add(mOut);
  const mTon=new THREE.Mesh(new THREE.CircleGeometry(0.19,28,Math.PI,Math.PI),glow);mTon.scale.set(1.25,1,1);mTon.position.set(0,-0.045,0.003);mouth.add(mTon);

  /* Pelo azul: casquete + mechón ondulado */
  const capM=new THREE.Mesh(new THREE.SphereGeometry(1,56,24,0,Math.PI*2,0,0.95),blue);
  capM.scale.set(1.12*R,0.97*R,1.0*R);capM.rotation.x=-0.38;head.add(capM);
  function lock(pts,depth,sc,x,y,z,rx,rz,mat){
    const sh=new THREE.Shape();sh.moveTo(pts[0][0],pts[0][1]);
    for(let i=1;i<pts.length;i++){const q=pts[i];sh.bezierCurveTo(q[0],q[1],q[2],q[3],q[4],q[5])}
    const g=new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:true,bevelThickness:0.1,bevelSize:0.1,bevelSegments:6,curveSegments:24});
    g.translate(0,0,-depth/2);
    const m=new THREE.Mesh(g,mat);m.scale.setScalar(sc);m.position.set(x,y,z);m.rotation.set(rx,0,rz);head.add(m);return m;
  }
  /* mechón grande: sube desde la derecha y se curva hacia la izquierda */
  lock([[0.95,0],[0.95,0.75,0.3,1.4,-0.75,1.4],[-0.1,1.0,-0.3,0.55,-0.95,0.1],[-0.3,-0.3,0.5,-0.3,0.95,0]],0.3,0.58*R,-0.05,R*0.74,R*0.55,-0.1,0.0,blue);

  /* Audífonos con micrófono */
  const band=new THREE.Mesh(new THREE.TorusGeometry(R*1.15,0.06,10,56,Math.PI),white);band.position.set(0,0.05,-0.05);head.add(band);
  [-1,1].forEach(sx=>{
    const cup=new THREE.Mesh(new THREE.CylinderGeometry(0.36,0.36,0.24,32),white);cup.rotation.z=Math.PI/2;cup.position.set(sx*R*1.11,-0.02,0);head.add(cup);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(0.24,0.035,8,32),glow);ring.rotation.y=Math.PI/2;ring.position.set(sx*(R*1.11+0.125),-0.02,0);head.add(ring);
    const cap=new THREE.Mesh(new THREE.CircleGeometry(0.17,28),new THREE.MeshStandardMaterial({color:0x1a2033,roughness:0.3}));cap.rotation.y=sx*Math.PI/2;cap.position.set(sx*(R*1.11+0.126),-0.02,0);head.add(cap);
    const an=new THREE.Mesh(new THREE.CylinderGeometry(0.018,0.018,0.5,8),white);an.position.set(sx*R*0.74,R*0.9,-0.05);an.rotation.z=-sx*0.25;head.add(an);
    const tip=new THREE.Mesh(new THREE.SphereGeometry(0.05,12,10),glow);tip.position.set(sx*(R*0.74+0.12),R*0.9+0.27,-0.05);head.add(tip);
  });
  const boom=new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(R*1.1,-0.3,0.18),new THREE.Vector3(R*1.0,-0.95,0.95),new THREE.Vector3(R*0.42,-0.82,1.02)),24,0.03,8,false),dark);head.add(boom);
  const mic=new THREE.Mesh(new THREE.SphereGeometry(0.07,14,12),dark);mic.position.set(R*0.42,-0.82,1.02);head.add(mic);

  /* Resplandor de fondo */
  function radial(c0,c1){const cv=document.createElement("canvas");cv.width=cv.height=128;const cx=cv.getContext("2d"),gr=cx.createRadialGradient(64,64,2,64,64,62);gr.addColorStop(0,c0);gr.addColorStop(1,c1);cx.fillStyle=gr;cx.fillRect(0,0,128,128);return new THREE.CanvasTexture(cv)}
  const aura=new THREE.Sprite(new THREE.SpriteMaterial({map:radial("rgba(80,190,255,.40)","rgba(80,190,255,0)"),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  aura.scale.set(7,7,1);aura.position.set(0,-0.2,-1.8);root.add(aura);

  /* Sombra en el piso */
  const shd=new THREE.Mesh(new THREE.PlaneGeometry(3.4,3.4),new THREE.MeshBasicMaterial({map:radial("rgba(0,0,0,.55)","rgba(0,0,0,0)"),transparent:true,depthWrite:false}));
  shd.rotation.x=-Math.PI/2;shd.position.set(0,-1.75,0);shd.scale.set(1,0.8,1);scene.add(shd);

  /* Estado */
  const S={mb:0,blinkT:0,nextBlink:1.5,lx:0,ly:0,tx:0,ty:0,nextLook:2,gest:null,spin:null,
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
      S.pitch=Math.max(-0.7,Math.min(0.7,S.drag.pitch+dy*0.01));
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
          case"nod":nod=Math.sin(p*Math.PI*4)*0.22*(1-p*0.3);break;
          case"shake":shk=Math.sin(p*Math.PI*4)*0.45*(1-p*0.3);break;
          case"hop":case"happy":hop=Math.sin(p*Math.PI)*0.35;tilt=Math.sin(p*Math.PI*2)*0.14;happy=true;break;
          case"sad":nod=Math.sin(Math.min(p*1.5,1)*Math.PI/2)*0.3*(p<0.8?1:(1-p)*5);sad=1;shk=Math.sin(p*Math.PI*6)*0.12;break;
          case"wink":wink=Math.sin(p*Math.PI);break;
          case"think":tilt=0.24*Math.sin(Math.min(p*3,1)*Math.PI/2)*(p<0.85?1:(1-p)/0.15);think=true;break;
        }
      }
    }
    if(S.listening){tilt+=0.1;}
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
      e.inner.rotation.z=-e.sx*0.25*sad;
      e.arc.visible=o<0.2;e.arc.rotation.z=0;
      e.brow.position.y=0.33+(S.listening?0.04:0)+pulse*0.04-(sad?0.04:0)+(happy?0.03:0);
      e.brow.rotation.z=e.sx*(-0.35*sad)+(think?e.sx*0.12:0);
    }
    /* Boca */
    S.mb+=((talking?1:0)-S.mb)*Math.min(1,dt*10);
    const wave=Math.abs(Math.sin(now*0.016))*(0.55+0.45*Math.abs(Math.sin(now*0.0043)));
    let h=0.55+0.04*Math.sin(t*2)+S.mb*(0.12+0.62*wave+pulse*0.2);
    if(happy)h=Math.max(h,0.75);
    mouth.scale.y+=(h-mouth.scale.y)*Math.min(1,dt*20);
    mouth.scale.x=1+(happy?0.1:0)-S.mb*0.12*wave;
    pulse*=Math.pow(0.9,dt*60);
    /* Brillo de pecho y fondo */
    aura.material.opacity=0.8+0.2*Math.sin(t*2)+(talking?0.2:0);
    /* Cabeza y flotación */
    head.rotation.set(nod+(talking?Math.sin(now*0.006)*0.035:0),shk+Math.sin(t*0.9)*0.07,tilt);
    const fl=Math.sin(t*1.7)*0.1;
    root.position.y=fl+hop;
    const hh=fl+hop;shd.scale.setScalar(Math.max(0.55,1-hh*0.9));shd.material.opacity=Math.max(0.45,1-hh*1.1);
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
