/* Clases de inglés con Pacco: pronunciación y conversación.
   Usa globals de index.html: view, esc, shuffle, talk, say, stopSay, home, AV, mood.
   Necesita micrófono (no funciona dentro del visor de claude.ai) y, para el modo completo, una clave de Gemini. */
"use strict";
const PH=[
["Good morning, how are you?","Buenos días, ¿cómo estás?"],
["I would like to take the written test.","Quisiera presentar el examen escrito."],
["Where is the DMV office?","¿Dónde está la oficina del DMV?"],
["Can you repeat that, please?","¿Puede repetirlo, por favor?"],
["I don't understand. Can you speak slowly?","No entiendo. ¿Puede hablar despacio?"],
["How much does it cost?","¿Cuánto cuesta?"],
["I need to renew my license.","Necesito renovar mi licencia."],
["Turn left at the next light.","Gire a la izquierda en el próximo semáforo."],
["What time does the office open?","¿A qué hora abre la oficina?"],
["I have an appointment at ten thirty.","Tengo una cita a las diez y media."],
["Please fasten your seat belt.","Por favor, abróchese el cinturón."],
["The speed limit is twenty-five miles per hour.","El límite de velocidad es veinticinco millas por hora."],
["Thank you very much for your help.","Muchas gracias por su ayuda."],
["I am looking for a job.","Estoy buscando trabajo."],
["Could I have a glass of water, please?","¿Me regala un vaso de agua, por favor?"],
["Do you accept credit cards?","¿Aceptan tarjetas de crédito?"],
["What is your phone number?","¿Cuál es su número de teléfono?"],
["I think this is the right place.","Creo que este es el lugar correcto."],
["The weather is beautiful today.","El clima está hermoso hoy."],
["Very good, I believe you are right.","Muy bien, creo que tiene razón."]
];
const SC={
 libre:{n:"Charla libre",i:"💬",d:"a relaxed everyday chat to practice basic English; ask about the user's day, work, family and hobbies",open:"Hi! I'm Pacco. How is your day going?"},
 dmv:{n:"En el DMV",i:"🚗",d:"the user is at the California DMV office and you are the clerk helping with the written test, documents, fees and appointments",open:"Hello! Welcome to the DMV. How can I help you today?"},
 resto:{n:"En un restaurante",i:"🍔",d:"you are a waiter in a restaurant in California taking the user's order",open:"Hi there! Welcome. Are you ready to order?"},
 trabajo:{n:"Entrevista de trabajo",i:"💼",d:"you are an interviewer doing a friendly entry-level job interview",open:"Good morning! Thanks for coming. Can you tell me a little about yourself?"},
 manejo:{n:"Con mi instructor de manejo",i:"🛣️",d:"you are a driving instructor giving short spoken instructions and asking the user about traffic rules",open:"Okay, let's start. Before we drive, what should you check first?"}
};

/* ---------- Clave de Gemini (queda solo en este teléfono) ---------- */
function getGem(){
  try{const g=JSON.parse(localStorage.getItem("pacco_gem")||"null");if(g)return {key:g.key||"",model:g.model||"gemini-3.6-flash"}}catch(e){}
  return {key:"",model:"gemini-3.6-flash"};
}
function setGem(g){try{localStorage.setItem("pacco_gem",JSON.stringify(g))}catch(e){}}
async function gemCall(parts,sys,hist){
  const g=getGem();
  if(!g.key)throw new Error("Falta la clave de Gemini.");
  const body={systemInstruction:{parts:[{text:sys}]},contents:[...(hist||[]),{role:"user",parts}],
    generationConfig:{responseMimeType:"application/json",temperature:0.6}};
  let r;
  try{
    r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(g.model)+":generateContent",
      {method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":g.key},body:JSON.stringify(body)});
  }catch(e){throw new Error("No pude conectar con Gemini. Si estás viendo Pacco dentro de claude.ai, es normal: abre la versión con su propio enlace.")}
  if(!r.ok){
    let m="";try{m=(await r.json()).error.message}catch(e){}
    if(r.status===404)m="El modelo “"+g.model+"” no existe. Cambia el nombre en Ajustes de Gemini. "+m;
    if(r.status===429)m="Llegaste al límite de uso gratuito por ahora. Espera un poco. "+m;
    throw new Error("Gemini "+r.status+": "+(m||r.statusText));
  }
  const j=await r.json();
  const c=j.candidates&&j.candidates[0]&&j.candidates[0].content;
  const t=c&&c.parts?c.parts.map(p=>p.text||"").join(""):"";
  if(!t)throw new Error("Gemini no devolvió texto.");
  try{return JSON.parse(t)}catch(e){const m=t.match(/\{[\s\S]*\}/);if(m)return JSON.parse(m[0]);throw new Error("Respuesta no válida de Gemini.")}
}

/* ---------- Grabación de voz (WAV 16 kHz) ---------- */
function wavB64(chunks,rate){
  let n=0;chunks.forEach(c=>n+=c.length);
  const all=new Float32Array(n);let o=0;chunks.forEach(c=>{all.set(c,o);o+=c.length});
  const tr=16000,ratio=rate/tr,len=Math.floor(n/ratio);
  const buf=new ArrayBuffer(44+len*2),dv=new DataView(buf);
  const w=(off,s)=>{for(let i=0;i<s.length;i++)dv.setUint8(off+i,s.charCodeAt(i))};
  w(0,"RIFF");dv.setUint32(4,36+len*2,true);w(8,"WAVE");w(12,"fmt ");dv.setUint32(16,16,true);
  dv.setUint16(20,1,true);dv.setUint16(22,1,true);dv.setUint32(24,tr,true);dv.setUint32(28,tr*2,true);
  dv.setUint16(32,2,true);dv.setUint16(34,16,true);w(36,"data");dv.setUint32(40,len*2,true);
  for(let i=0;i<len;i++){
    const a=Math.floor(i*ratio),b=Math.max(a+1,Math.floor((i+1)*ratio));
    let s=0;for(let k=a;k<b&&k<n;k++)s+=all[k];s/=(b-a);
    const v=Math.max(-1,Math.min(1,s));
    dv.setInt16(44+i*2,v<0?v*0x8000:v*0x7fff,true);
  }
  const u8=new Uint8Array(buf);let bin="";
  for(let i=0;i<u8.length;i+=0x8000)bin+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));
  return {b64:btoa(bin),secs:len/tr};
}
async function startRec(){
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error("NO_MIC");
  const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,channelCount:1}});
  const AC=window.AudioContext||window.webkitAudioContext;
  const ac=new AC();if(ac.state==="suspended")try{await ac.resume()}catch(e){}
  const src=ac.createMediaStreamSource(stream);
  const pr=ac.createScriptProcessor(4096,1,1);const ch=[];
  pr.onaudioprocess=e=>ch.push(new Float32Array(e.inputBuffer.getChannelData(0)));
  src.connect(pr);pr.connect(ac.destination);
  return {stop(){
    try{pr.disconnect();src.disconnect()}catch(e){}
    stream.getTracks().forEach(t=>t.stop());
    const rate=ac.sampleRate;try{ac.close()}catch(e){}
    return wavB64(ch,rate);
  }};
}
/* Escucha: con clave de Gemini graba audio; sin clave usa el reconocimiento de voz del navegador */
async function listenStart(){
  const g=getGem();
  if(g.key){const r=await startRec();return {mode:"wav",async stop(){const o=r.stop();return {wav:o.b64,secs:o.secs}}}}
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR)throw new Error("NO_STT");
  const rec=new SR();rec.lang="en-US";rec.interimResults=false;rec.maxAlternatives=1;rec.continuous=false;
  let text="",err=null,done;const fin=new Promise(r=>{done=r});
  rec.onresult=e=>{text=Array.from(e.results).map(r=>r[0].transcript).join(" ")};
  rec.onerror=e=>{err=e.error;done()};rec.onend=()=>done();
  rec.start();
  return {mode:"stt",async stop(){
    try{rec.stop()}catch(e){}
    await Promise.race([fin,new Promise(r=>setTimeout(r,2500))]);
    if(err&&!text)throw new Error("STT:"+err);
    return {text};
  }};
}
function micMsg(e){
  const m=String(e&&e.message||e);
  if(m==="NO_MIC"||/NotAllowed|Permission|denied/i.test(m)||/STT:(not-allowed|service-not-allowed)/.test(m))
    return "No pude usar el micrófono. Dentro de claude.ai está bloqueado: abre Pacco en su propio enlace y da permiso al micrófono cuando el navegador lo pida.";
  if(m==="NO_STT")return "Este navegador no tiene reconocimiento de voz. Conecta Gemini en “Ajustes de Gemini” para que Pacco te escuche, o usa Chrome en Android.";
  if(/STT:no-speech/.test(m))return "No te escuché. Habla cerca del teléfono e intenta otra vez.";
  return m;
}

/* ---------- Pantalla principal de inglés ---------- */
function englishHome(){
  stopSay();AV.listen(false);
  const g=getGem(),mic=!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia);
  talk("Vamos a practicar inglés. Elige: pronunciación de frases o conversación conmigo.");
  view.innerHTML=`<h2>🇺🇸 Clases de inglés</h2>
  <div class="note" style="margin:0 0 6px">Gemini: <b>${g.key?"conectado":"sin conectar"}</b> · Micrófono: <b>${mic?"disponible":"no disponible aquí"}</b></div>
  <button class="btn y" id="e1">🗣️ Pronunciación de frases<small>Pacco dice la frase, tú la repites y te corrige.</small></button>
  <button class="btn" id="e2">💬 Conversar con Pacco<small>Escenarios: DMV, restaurante, entrevista, instructor…</small></button>
  <button class="btn alt" id="e3">⚙️ Ajustes de Gemini</button>
  <p class="note">Sin clave de Gemini, Pacco te escucha con el reconocimiento de voz del teléfono y compara palabras (gratis, más básico). Con Gemini escucha tu audio y te corrige la pronunciación y la gramática.</p>`;
  document.getElementById("e1").onclick=()=>drill(0);
  document.getElementById("e2").onclick=chatMenu;
  document.getElementById("e3").onclick=gemSetup;
}

function gemSetup(){
  const g=getGem();
  view.innerHTML=`<h2>⚙️ Ajustes de Gemini</h2>
  <p class="note" style="margin-top:0">1) Entra a aistudio.google.com, toca “Get API key” y crea una clave. 2) En AI Studio restríngela solo a la API de Gemini. 3) Pégala aquí. Se guarda únicamente en este teléfono.</p>
  <input id="gk" type="password" placeholder="Clave de Gemini" value="${esc(g.key)}" autocomplete="off" style="width:100%;padding:13px;border-radius:12px;border:0;background:var(--card2);color:var(--tx);font-size:16px;margin:6px 0">
  <input id="gm" type="text" placeholder="Modelo" value="${esc(g.model)}" autocomplete="off" style="width:100%;padding:13px;border-radius:12px;border:0;background:var(--card2);color:var(--tx);font-size:16px;margin:6px 0">
  <p class="note" style="margin-top:0">Modelo sugerido: gemini-3.6-flash. Si da error 404, escribe otro nombre de modelo que veas en AI Studio.</p>
  <button class="btn y" id="gs">Guardar</button>
  <button class="btn" id="gt">Probar conexión</button>
  <div id="gr"></div>
  <button class="btn alt" id="gb">⬅ Volver</button>`;
  const read=()=>({key:document.getElementById("gk").value.trim(),model:document.getElementById("gm").value.trim()||"gemini-3.6-flash"});
  document.getElementById("gs").onclick=()=>{setGem(read());document.getElementById("gr").innerHTML='<div class="exp">✅ Guardado.</div>'};
  document.getElementById("gt").onclick=async()=>{
    setGem(read());const o=document.getElementById("gr");o.innerHTML='<div class="exp">Probando…</div>';
    try{const r=await gemCall([{text:"Reply with JSON {\"ok\":true,\"say\":\"Hello!\"}"}],"You are a test. Answer only with JSON.");
      o.innerHTML='<div class="exp">✅ Conectado. Respuesta: '+esc(JSON.stringify(r))+"</div>"}
    catch(e){o.innerHTML='<div class="exp">❌ '+esc(e.message)+"</div>"}
  };
  document.getElementById("gb").onclick=englishHome;
}

/* ---------- Práctica de pronunciación ---------- */
function cmpWords(target,said){
  const nz=s=>s.toLowerCase().replace(/[^a-z0-9' ]/g," ").split(/\s+/).filter(Boolean);
  const T=nz(target),H=nz(said),bag=new Map();
  H.forEach(w=>bag.set(w,(bag.get(w)||0)+1));
  const words=T.map(w=>{const c=bag.get(w)||0;if(c>0){bag.set(w,c-1);return {w,ok:true,tip_es:""}}return {w,ok:false,tip_es:""}});
  const okc=words.filter(x=>x.ok).length,score=T.length?Math.round(okc/T.length*100):0;
  return {heard:said,score,words,summary_es:score>=90?"¡Excelente! Te entendí casi todo.":score>=60?"Bien, pero algunas palabras no se entendieron. Toca las rojas para oírlas.":"Casi no te entendí. Escucha la frase despacio y prueba otra vez."};
}
function drill(i){
  const [en,es]=PH[i];let ctl=null,timer=null,busy=false;
  view.innerHTML=`<div class="meta"><span>Frase ${i+1} de ${PH.length}</span><span></span></div>
  <div class="bar"><i style="width:${(i+1)/PH.length*100}%"></i></div>
  <div class="card" style="font-size:22px;font-weight:600">${esc(en)}</div>
  <div class="qes" style="color:var(--mut);margin-bottom:6px">${esc(es)}</div>
  <div class="row"><button class="btn sm alt" id="p1">🔊 Escuchar</button><button class="btn sm alt" id="p2">🐢 Lento</button></div>
  <button class="btn y" id="mic">🎤 Toca y di la frase</button>
  <div id="res"></div>
  <div class="row"><button class="btn sm alt" id="pv" ${i?"":"disabled"}>◀ Anterior</button><button class="btn sm alt" id="nx" ${i+1<PH.length?"":"disabled"}>Siguiente ▶</button><button class="btn sm alt" id="hb">⬅ Inglés</button></div>`;
  const say1=r=>talk(en,r,"en-US");
  say1(0.85);
  document.getElementById("p1").onclick=()=>say1(0.9);
  document.getElementById("p2").onclick=()=>say1(0.6);
  document.getElementById("pv").onclick=()=>{if(i)drill(i-1)};
  document.getElementById("nx").onclick=()=>{if(i+1<PH.length)drill(i+1)};
  document.getElementById("hb").onclick=englishHome;
  const mic=document.getElementById("mic"),res=document.getElementById("res");
  mic.onclick=async()=>{
    if(busy)return;
    if(!ctl){
      stopSay();
      try{ctl=await listenStart()}catch(e){res.innerHTML='<div class="exp">'+esc(micMsg(e))+"</div>";return}
      AV.listen(true);bubble("Te escucho… di la frase y toca otra vez para terminar.");
      let s=0;mic.textContent="⏹ Terminar (0 s)";mic.style.background="#d63031";
      timer=setInterval(()=>{s++;mic.textContent="⏹ Terminar ("+s+" s)";if(s>=12)mic.click()},1000);
      return;
    }
    busy=true;clearInterval(timer);AV.listen(false);mic.style.background="";mic.textContent="Analizando…";
    const c=ctl;ctl=null;
    try{
      const o=await c.stop();let r;
      if(c.mode==="wav"){
        if(o.secs<0.5)throw new Error("No te escuché. Habla cerca del teléfono e intenta otra vez.");
        AV.gesture("think");
        r=await gemCall([{text:"Target phrase: \""+en+"\". Listen to the audio."},{inline_data:{mime_type:"audio/wav",data:o.wav}}],
          "You are Pacco, a kind English pronunciation coach for a native Spanish speaker. Listen to the audio and compare it to the target phrase. Typical Spanish-speaker problems: th sounds, b/v, short i/e vowels, final consonants, initial s+consonant, h, -ed endings. Answer ONLY with JSON: {\"heard\":\"what you heard, exactly\",\"score\":0-100,\"words\":[{\"w\":\"each word of the target phrase in order\",\"ok\":true or false,\"tip_es\":\"if not ok, a short Spanish tip on how to pronounce it, else empty\"}],\"summary_es\":\"two short encouraging sentences in Spanish with the most important thing to fix\"}.");
      }else{
        if(!o.text)throw new Error("STT:no-speech");
        r=cmpWords(en,o.text);
      }
      showResult(r);
    }catch(e){res.innerHTML='<div class="exp">'+esc(micMsg(e))+"</div>"}
    mic.textContent="🎤 Intentar otra vez";busy=false;
  };
  function showResult(r){
    const sc=Math.max(0,Math.min(100,Math.round(r.score||0)));
    const chips=(r.words||[]).map(x=>`<button class="chip ${x.ok?"ok":"bad"}" data-w="${esc(x.w)}" data-t="${esc(x.tip_es||"")}">${esc(x.w)}</button>`).join("");
    res.innerHTML=`<div class="exp"><div class="big" style="font-size:38px">${sc>=80?"🏆":sc>=50?"👍":"💪"} ${sc}%</div>
      <div class="row" style="justify-content:center">${chips}</div>
      <p style="margin:8px 0 0">${esc(r.summary_es||"")}</p>
      ${r.heard?`<p class="note" style="margin:6px 0 0">Te entendí: “${esc(r.heard)}”</p>`:""}</div>`;
    res.querySelectorAll(".chip").forEach(b=>b.onclick=()=>{
      const w=b.dataset.w,t=b.dataset.t;
      say(w,0.55,"en-US").then(()=>{if(t)talk(t,1)});
    });
    mood(sc>=80?"happy":sc>=50?"nod":"think");
    talk(r.summary_es||"Listo.",1);
  }
}

/* ---------- Conversación ---------- */
function chatMenu(){
  talk("¿Qué situación quieres practicar?");
  view.innerHTML="<h2>💬 Conversar con Pacco</h2>"+Object.entries(SC).map(([k,s])=>`<button class="btn" data-k="${k}">${s.i} ${esc(s.n)}</button>`).join("")+
   `<button class="btn alt" id="bk">⬅ Inglés</button><p class="note">Habla en inglés. Pacco te responde con voz, y debajo te da un consejo en español sobre gramática o pronunciación. También puedes escribir.</p>`;
  view.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>chat(b.dataset.k));
  document.getElementById("bk").onclick=englishHome;
}
function chat(k){
  const sc=SC[k];let ctl=null,timer=null,busy=false;
  const hist=[{role:"user",parts:[{text:"(start)"}]},{role:"model",parts:[{text:sc.open}]}];
  const sys="You are Pacco, a friendly 3D Pac-Man tutor who helps a Spanish-speaking adult practice spoken English. Scenario: "+sc.d+
   ". Stay in the scenario. Keep replies to 1 or 2 short sentences in simple English (A2 level) and end with a short question. The user's turn arrives as audio or typed text. "+
   "Answer ONLY with JSON: {\"heard\":\"the exact words the user said\",\"reply_en\":\"your reply\",\"tip_es\":\"one short tip in Spanish about a grammar or vocabulary mistake, or empty string\",\"pron_es\":\"one short note in Spanish about a pronunciation problem you heard (the word and how to fix it), or empty string\"}. Be encouraging.";
  view.innerHTML=`<div class="meta"><span>${sc.i} ${esc(sc.n)}</span><span></span></div>
  <div id="log" style="max-height:34vh;overflow:auto;margin:6px 0"></div>
  <button class="btn y" id="mic">🎤 Toca y habla</button>
  <div class="row" style="flex-wrap:nowrap;gap:6px"><input id="tx" placeholder="O escribe en inglés…" autocomplete="off" style="flex:1;min-width:0;padding:12px;border-radius:12px;border:0;background:var(--card2);color:var(--tx);font-size:16px"><button class="btn sm alt" id="sd" style="margin:0">Enviar</button></div>
  <div class="row"><button class="btn sm alt" id="hb">⬅ Escenarios</button></div>`;
  const log=document.getElementById("log"),mic=document.getElementById("mic");
  const add=(who,t,cls)=>{const d=document.createElement("div");d.className="wr";if(cls)d.style.background=cls;d.innerHTML="<b>"+who+"</b>"+esc(t);log.appendChild(d);log.scrollTop=log.scrollHeight;return d};
  add("Pacco",sc.open);talk(sc.open,0.9,"en-US");
  document.getElementById("hb").onclick=()=>{stopSay();AV.listen(false);chatMenu()};
  async function turn(parts,label){
    busy=true;AV.gesture("think");bubble("Pensando…");
    try{
      const r=await gemCall(parts,sys,hist);
      const heard=(r.heard||label||"").toString();
      if(heard)add("Tú",heard,"#22305e");
      hist.push({role:"user",parts:[{text:heard||"(inaudible)"}]},{role:"model",parts:[{text:r.reply_en||""}]});
      if(hist.length>24)hist.splice(2,hist.length-24);
      add("Pacco",r.reply_en||"…");
      const tips=[r.pron_es,r.tip_es].filter(x=>x&&x.trim());
      if(tips.length)add("💡 Consejo",tips.join(" "),"#3a3320");
      await say(r.reply_en||"",0.92,"en-US");
      if(tips.length)await talk(tips.join(" "),1);
    }catch(e){add("⚠️",micMsg(e),"#40202a")}
    busy=false;
  }
  mic.onclick=async()=>{
    if(busy)return;
    const g=getGem();
    if(!g.key){add("⚠️","Para conversar necesito la clave de Gemini. Ve a Inglés → Ajustes de Gemini.","#40202a");return}
    if(!ctl){
      stopSay();
      try{ctl=await listenStart()}catch(e){add("⚠️",micMsg(e),"#40202a");return}
      AV.listen(true);bubble("Te escucho…");
      let s=0;mic.textContent="⏹ Terminar (0 s)";mic.style.background="#d63031";
      timer=setInterval(()=>{s++;mic.textContent="⏹ Terminar ("+s+" s)";if(s>=25)mic.click()},1000);
      return;
    }
    clearInterval(timer);AV.listen(false);mic.style.background="";mic.textContent="🎤 Toca y habla";
    const c=ctl;ctl=null;
    try{
      const o=await c.stop();
      if(o.secs<0.5){add("⚠️","No te escuché. Intenta otra vez.","#40202a");return}
      await turn([{text:"The user's turn is in this audio. Transcribe it into 'heard' and reply."},{inline_data:{mime_type:"audio/wav",data:o.wav}}],"");
    }catch(e){add("⚠️",micMsg(e),"#40202a")}
  };
  const send=async()=>{
    const i=document.getElementById("tx"),t=i.value.trim();
    if(!t||busy)return;
    if(!getGem().key){add("⚠️","Para conversar necesito la clave de Gemini. Ve a Inglés → Ajustes de Gemini.","#40202a");return}
    i.value="";stopSay();
    await turn([{text:"The user typed: "+t}],t);
  };
  document.getElementById("sd").onclick=send;
  document.getElementById("tx").addEventListener("keydown",e=>{if(e.key==="Enter")send()});
}
