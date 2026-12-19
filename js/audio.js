/* 夜校 Night School v7 — v6 script#3「音效（Web Audio 合成）」（v6 第 822–949 行原樣拆出，classic script、global 共享，載入順序同 v6 一致） */
"use strict";
/* ================= 音效（Web Audio 合成） ================= */
let AC=null,ambientNodes=null,masterGain=null,chaseNodes=null,chasePulseT=0;
function audio(){
  if(!AC){try{
    AC=new (window.AudioContext||window.webkitAudioContext)();
    const comp=AC.createDynamicsCompressor();
    comp.threshold.value=-18;comp.ratio.value=8;
    masterGain=AC.createGain();masterGain.gain.value=.92;
    masterGain.connect(comp);comp.connect(AC.destination);
  }catch(e){}}
  if(AC&&AC.state==="suspended")AC.resume();return AC;
}
function outNode(pan){
  if(!audio())return null;
  if(pan!=null&&AC.createStereoPanner){
    const p=AC.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));
    p.connect(masterGain);return p;
  }
  return masterGain;
}
function tone(freq,dur,type,vol,slideTo,pan,delay){
  if(!audio())return;const t=AC.currentTime+(delay||0),o=AC.createOscillator(),g=AC.createGain();
  o.type=type||"sine";o.frequency.setValueAtTime(freq,t);
  if(slideTo)o.frequency.exponentialRampToValueAtTime(Math.max(20,slideTo),t+dur);
  g.gain.setValueAtTime(vol||.15,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g).connect(outNode(pan));o.start(t);o.stop(t+dur+.02);
}
function noiseBurst(dur,vol,filterFreq,pan,filterType,delay){
  if(!audio())return;const t=AC.currentTime+(delay||0),len=Math.max(1,AC.sampleRate*dur),
    buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);
  let last=0;
  for(let i=0;i<len;i++){const w=Math.random()*2-1;last=(last+.035*w)/1.035;d[i]=(filterType==="lowpass"?last*3.2:w)*(1-i/len);}
  const src=AC.createBufferSource();src.buffer=buf;
  const f=AC.createBiquadFilter();f.type=filterType||"bandpass";f.frequency.value=filterFreq||800;f.Q.value=.8;
  const g=AC.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  src.connect(f).connect(g).connect(outNode(pan));src.start(t);
}
function sPickup(){tone(880,.14,"sine",.16);setTimeout(()=>tone(1318,.22,"sine",.16),90);}
function sBattery(){tone(520,.12,"triangle",.16);setTimeout(()=>tone(780,.18,"triangle",.16),80);}
function sScream(){
  tone(1560,1.05,"sawtooth",.26,240);tone(2210,.8,"square",.1,420);
  tone(784,.95,"sawtooth",.16,196);noiseBurst(.95,.3,1700);
  [0,.09,.18].forEach((d,i)=>tone(1180-i*170,.34,"sawtooth",.13,520,null,d));
}
function sSlam(pan,vol){noiseBurst(.35,vol||.3,220,pan,"lowpass");tone(70,.42,"sine",(vol||.3),40,pan);}
function sHeart(inten){const v=.28+(inten||0)*.42;tone(58,.16,"sine",v,43);tone(52,.13,"sine",v*.72,40,null,.17);}
function sWin(){[523,659,784,1046].forEach((f,i)=>tone(f,.35,"triangle",.18,null,null,i*.14));}
function sWhisper(pan,vol){
  const p=pan==null?(Math.random()*1.6-.8):pan,v=vol||.055;
  noiseBurst(1.15,v,2500,p);noiseBurst(.8,v*.85,1750,p,null,.48);noiseBurst(.55,v*.6,3100,p,null,1.02);
}
function sCreak(pan,vol){
  const v=vol||.07,p=pan||0;
  tone(96+Math.random()*55,.75,"sawtooth",v,58+Math.random()*30,p);
  tone(210+Math.random()*90,.5,"triangle",v*.55,130,p,.08);
  noiseBurst(.55,v*.5,520,p,null,.05);
}
function sStep(vol,pan,heavy){
  noiseBurst(heavy?.22:.13,vol,heavy?150:260,pan,"lowpass");
  tone(heavy?54:72,heavy?.24:.13,"sine",vol*.8,heavy?36:48,pan);
  if(heavy)noiseBurst(.34,vol*.45,900,pan,null,.03); // 長手拖地
}
function sGiggle(pan,vol){
  const v=vol||.08,p=pan||0;
  [880,740,932,622,784].forEach((f,i)=>tone(f,.16,"sine",v,f*.82,p,i*.14));
  noiseBurst(.7,v*.35,2600,p,null,.08);
}
function sTrap(){noiseBurst(.16,.42,2600);tone(190,.3,"square",.22,70);tone(1250,.22,"triangle",.16,420,null,.02);sSlam(0,.24);}
function sLocker(open){sCreak(0,.11);noiseBurst(.28,.2,420,null,"lowpass",open?.16:.3);if(!open)sSlam(0,.2);}
function sVent(){for(let i=0;i<5;i++){noiseBurst(.18,.13,700+i*180,(i%2?.35:-.35),null,i*.24);tone(180+i*35,.16,"triangle",.06,120,null,i*.24);}}
function sToy(pan){tone(1180,.16,"sine",.13,1560,pan);tone(1560,.2,"sine",.11,980,pan,.15);}
function sPower(){tone(60,.9,"sawtooth",.12,120);tone(120,1.1,"triangle",.1,240,null,.1);noiseBurst(1,.08,1800);sSlam(0,.18);}
function sBlackout(){tone(220,1.1,"sawtooth",.11,38);noiseBurst(.8,.1,500,null,"lowpass");sWhisper(null,.07);}
function sStinger(){
  [466,494,698,740].forEach(f=>tone(f,.85,"sawtooth",.13,f*.94));
  tone(58,.9,"sine",.42,34);noiseBurst(.7,.22,1500);sGiggle(0,.1);
}
function sScrape(pan,vol){noiseBurst(.8,vol||.09,650,pan);tone(82,.8,"sawtooth",(vol||.09)*.7,55,pan);}
function startAmbient(){
  if(!audio()||ambientNodes)return;
  const o=AC.createOscillator(),o2=AC.createOscillator(),g=AC.createGain();
  o.type="sine";o.frequency.value=49;o2.type="sine";o2.frequency.value=73.4;g.gain.value=.022;
  o.connect(g);o2.connect(g);g.connect(masterGain);o.start();o2.start();
  // 風聲：循環噪聲 + 低通 + 慢 LFO
  const len=AC.sampleRate*3,buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);let last=0;
  for(let i=0;i<len;i++){const w=Math.random()*2-1;last=(last+.025*w)/1.025;d[i]=last*3.4;}
  const wind=AC.createBufferSource();wind.buffer=buf;wind.loop=true;
  const wf=AC.createBiquadFilter();wf.type="lowpass";wf.frequency.value=420;
  const wg=AC.createGain();wg.gain.value=.045;
  const lfo=AC.createOscillator(),lfoG=AC.createGain();
  lfo.frequency.value=.07;lfoG.gain.value=.026;lfo.connect(lfoG);lfoG.connect(wg.gain);
  wind.connect(wf).connect(wg).connect(masterGain);wind.start();lfo.start();
  ambientNodes={o,o2,g,wind,wg};
}
function startChaseAudio(){
  if(!audio()||chaseNodes)return;
  const g=AC.createGain();g.gain.value=0;
  const f=AC.createBiquadFilter();f.type="lowpass";f.frequency.value=950;
  const oscs=[55,58.27,110,116.54,220].map((fr,i)=>{
    const o=AC.createOscillator();o.type=i<2?"sawtooth":"triangle";o.frequency.value=fr;o.detune.value=(i-2)*7;
    o.connect(f);o.start();return o;
  });
  f.connect(g).connect(masterGain);
  g.gain.linearRampToValueAtTime(.045,AC.currentTime+.35);
  chaseNodes={g,f,oscs};chasePulseT=0;
}
function stopChaseAudio(){
  if(!chaseNodes||!AC)return;
  const n=chaseNodes;chaseNodes=null;
  try{
    n.g.gain.cancelScheduledValues(AC.currentTime);
    n.g.gain.linearRampToValueAtTime(0,AC.currentTime+.45);
    setTimeout(()=>n.oscs.forEach(o=>{try{o.stop();}catch(e){}}),550);
  }catch(e){}
}
function updateChaseAudio(dt,inten){
  if(!chaseNodes)return;
  chaseNodes.g.gain.value=.032+inten*.055;
  chaseNodes.f.frequency.value=750+inten*1100;
  chasePulseT-=dt;
  if(chasePulseT<=0){
    chasePulseT=Math.max(.19,.34-inten*.13);
    tone(65,.18,"sine",.24+inten*.22,38);
    noiseBurst(.09,.07+inten*.08,2400);
    if(Math.random()<.55)tone(466+Math.random()*28,.22,"sawtooth",.045+inten*.05,440);
  }
}
