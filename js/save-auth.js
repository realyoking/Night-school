/* 夜校 Night School v7 — v6 script#3「存檔 / 解鎖」+「帳戶系統（登入閘門）」（v6 第 548–821 行原樣拆出，classic script、global 共享，載入順序同 v6 一致） */
"use strict";
/* ================= 存檔 / 解鎖 ================= */
const SKINS=[
 {id:"student",name:"學生",price:0,model:"char-student",body:0x2b4a7a,head:0xf2c79b,legs:0x22262e,css:"#2b4a7a"},
 {id:"jiawu",name:"家務哥",price:150,model:"char-jiawu",body:0xf2f2f2,head:0xf2c79b,legs:0x1c2440,css:"#f2f2f2",heart:true},
 {id:"clown",name:"小丑",price:300,model:"char-clown",body:0xd43a3a,head:0xf6f0e6,legs:0xf2c230,css:"#d43a3a",nose:true},
 {id:"ghost",name:"幽靈",price:500,model:"ghost",body:0xdfe8ee,head:0xe8f2f6,legs:0xc9d6de,css:"#dfe8ee",ghostly:true},
 {id:"robot",name:"機械人",price:800,model:"char-robot",body:0x8d99a6,head:0xb8c4cf,legs:0x59636e,css:"#8d99a6",antenna:true},
 {id:"king",name:"夜校之王",price:1500,model:"char-king",body:0x3a2158,head:0xf2c79b,legs:0x191224,css:"#3a2158",crown:true}
];
const TORCHES=[
 {id:"white",name:"白光",price:0,color:0xfff2d8,css:"#fff2d8"},
 {id:"green",name:"鬼火綠",price:200,color:0x5dff9d,css:"#5dff9d"},
 {id:"red",name:"血紅",price:400,color:0xff3b30,css:"#ff3b30"},
 {id:"purple",name:"紫魅",price:700,color:0xc05dff,css:"#c05dff"}
];
const SAVE_DEFAULTS={coins:0,skins:["student"],torches:["white"],skin:"student",torch:"white",name:"",tutDone:false,playedOnce:false,bots:true};
let save=JSON.parse(JSON.stringify(SAVE_DEFAULTS));
let currentAccount=null; // {key,username} — 登入後先有，唔登入入唔到主頁
function loadGuestSave(){let s=JSON.parse(JSON.stringify(SAVE_DEFAULTS));
  try{const g=JSON.parse(localStorage.getItem("nightSchoolSaveV1")||"null");if(g&&typeof g==="object")s=Object.assign(s,g);}catch(e){}
  return s;}
save=loadGuestSave();
let cloudSaveTimer=null;
function cloudSaveNow(){
  if(!currentAccount||!currentAccount.uid||typeof db==="undefined"||!db)return;
  try{db.ref("users/"+currentAccount.uid).set({
    name:save.name||"",coins:save.coins||0,skins:save.skins||["student"],
    torches:save.torches||["white"],skin:save.skin||"student",torch:save.torch||"white",
    tutDone:!!save.tutDone,playedOnce:!!save.playedOnce,updatedAt:Date.now()
  }).catch(()=>{});}catch(e){}
}
function persist(){try{
  if(currentAccount&&!currentAccount.uid){const accs=loadAccounts();if(accs[currentAccount.key]){accs[currentAccount.key].save=JSON.parse(JSON.stringify(save));saveAccounts(accs);}}
  else localStorage.setItem("nightSchoolSaveV1",JSON.stringify(save));
  if(currentAccount&&currentAccount.uid){clearTimeout(cloudSaveTimer);cloudSaveTimer=setTimeout(cloudSaveNow,700);}
}catch(e){}}
function skinOf(id){return SKINS.find(s=>s.id===id)||SKINS[0];}
function torchOf(id){return TORCHES.find(t=>t.id===id)||TORCHES[0];}
const $=id=>document.getElementById(id);
let toastTimer=null;
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),3200);}

/* ================= 帳戶系統（登入閘門） =================
   主路：Firebase Auth Email/Password（用戶名映射做
   用戶名@night-school.app）+ Realtime Database 雲端存檔 users/$uid。
   後備：連唔到 Firebase（例如學校網絡擋咗）就用本機帳戶
   （localStorage，密碼只存 SHA-256 hash），唔鎖死玩家。 */
const ACC_KEY="nightSchoolAccountsV1",SES_KEY="nightSchoolSessionV1";
function loadAccounts(){try{const a=JSON.parse(localStorage.getItem(ACC_KEY)||"null");return(a&&typeof a==="object")?a:{};}catch(e){return{};}}
function saveAccounts(a){try{localStorage.setItem(ACC_KEY,JSON.stringify(a));}catch(e){}}
async function hashPassword(salt,pw){
  const text=salt+"::"+pw;
  if(window.crypto&&crypto.subtle&&crypto.subtle.digest){
    const buf=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(text));
    return "sha256:"+Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,"0")).join("");
  }
  let h1=0xdeadbeef,h2=0x41c6ce57; // 後備 hash（非安全環境先用）
  for(let r=0;r<64;r++)for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);
    h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677);}
  return "fb:"+(h2>>>0).toString(16)+(h1>>>0).toString(16);
}
function randomSalt(){
  const a=new Uint8Array(16);
  if(window.crypto&&crypto.getRandomValues)crypto.getRandomValues(a);
  else for(let i=0;i<a.length;i++)a[i]=Math.floor(Math.random()*256);
  return Array.from(a).map(b=>b.toString(16).padStart(2,"0")).join("");
}
function authMsg(text,kind){const m=$("authMsg");m.textContent=text||"";
  m.className="auth-msg"+(text?" show "+(kind||"err"):"");}
function displayNameOf(id){return (id.indexOf("@")>0?id.split("@")[0]:id).slice(0,12)||"學生";}
function validateAuth(id,pw,isSignup){
  if(!id)return "入咗你個 Email 或者用戶名先，校長要點名。";
  if(id.length<3)return "用戶名最少 3 個字，唔好咁神秘。";
  if(id.indexOf("@")>=0&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id))return "呢個 Email 格式唔啱，檢查下有冇打錯。";
  if(!pw)return "入埋密碼先。";
  if(isSignup&&pw.length<6)return "密碼最少 6 個字，太短會俾校長估到。";
  return "";
}
function applySaveToUI(){
  if(save.name)$("nameIn").value=save.name;
  $("accountName").textContent=currentAccount?currentAccount.username:"—";
  refreshCoins();renderShop();updateMenuPreview();
  try{refreshShowcase();}catch(e){}
}
function enterHome(welcome){
  authGateOpen=false;
  $("authScr").classList.add("hidden");
  showScr("menuScr");
  applySaveToUI();
  if(welcome)toast(welcome);
}
function showGate(){
  authGateOpen=true;
  ["menuScr","shopScr","tutScr","lobbyScr","endScr"].forEach(id=>$(id).classList.add("hidden"));
  $("hud").classList.add("hidden");
  $("authScr").classList.remove("hidden");
  $("authPw").value="";
}
function emailFor(id){return id.indexOf("@")>=0?id:id.toLowerCase()+"@night-school.app";}
function isFbNetworkErr(e){
  const c=(e&&e.code)||"";
  return c==="auth/network-request-failed"||c==="auth/internal-error"||c==="auth/timeout"||!c;
}
function fbAuthError(e,isSignup){
  const c=(e&&e.code)||"";
  if(c==="auth/email-already-in-use")return "呢個名已經有人用咗…定係校長用緊？試下撳藍色「登入」。";
  if(c==="auth/user-not-found"||c==="auth/invalid-credential"||c==="auth/wrong-password")
    return isSignup?"註冊唔到，再試一次。":"帳戶或者密碼唔啱。未註冊嘅話撳橙色「註冊」；佢喺門後面笑緊你…再試一次。";
  if(c==="auth/weak-password")return "密碼太弱，最少 6 個字，唔好俾校長估到。";
  if(c==="auth/invalid-email")return "呢個用戶名用唔到（只可以用英文字母、數字同 . _ -）。換個名，或者用 Email 註冊。";
  if(c==="auth/too-many-requests")return "試太多次喇，校長鎖咗門一陣。等陣再試。";
  if(c==="auth/operation-not-allowed")return "Firebase 未開 Email/Password 登入（要喺 Console → Authentication 開啟）。而家用本機帳戶頂住先。";
  return "登入出咗啲問題（"+(c||"未知錯誤")+"），再試一次。";
}
async function loadCloudSave(uid,fallbackSave){
  try{
    const snap=await Promise.race([
      db.ref("users/"+uid).once("value"),
      new Promise((_,rej)=>setTimeout(()=>rej(new Error("timeout")),7000))
    ]);
    const v=snap.val();
    if(v&&typeof v==="object")return v;
  }catch(e){}
  return fallbackSave||null;
}
const LocalAuth={
  async signUp(id,pw){
    const key=id.toLowerCase(),accs=loadAccounts();
    if(accs[key])throw new Error("呢個名已經有人用咗…定係校長用緊？試下撳藍色「登入」。");
    const salt=randomSalt();
    const adopted=JSON.parse(JSON.stringify(save)); // 新帳戶接手而家嘅金幣/解鎖
    if(!adopted.name)adopted.name=displayNameOf(id);
    accs[key]={username:id,salt:salt,hash:await hashPassword(salt,pw),created:Date.now(),save:adopted};
    saveAccounts(accs);
    return{key:key,username:id,save:adopted,offline:true};
  },
  async signIn(id,pw){
    const key=id.toLowerCase(),acc=loadAccounts()[key];
    if(!acc)throw new Error("連唔到 Firebase，而呢部機又冇「"+id+"」嘅本機帳戶。撳橙色「註冊」可以用本機帳戶暫時玩，返到有網再登入雲端帳戶。");
    if(await hashPassword(acc.salt,pw)!==acc.hash)
      throw new Error("密碼唔啱。佢喺門後面笑緊你…再試一次。");
    return{key:key,username:acc.username,save:acc.save,offline:true};
  }
};
const AuthProvider={
  async signUp(id,pw){
    if(await ensureFirebase({quiet:true})){
      try{
        const cred=await firebase.auth().createUserWithEmailAndPassword(emailFor(id),pw);
        const adopted=JSON.parse(JSON.stringify(save));
        if(!adopted.name)adopted.name=displayNameOf(id);
        return{key:"fb:"+cred.user.uid,uid:cred.user.uid,username:id,save:adopted,cloud:true};
      }catch(e){
        if(!isFbNetworkErr(e))throw new Error(fbAuthError(e,true));
      }
    }
    return LocalAuth.signUp(id,pw);
  },
  async signIn(id,pw){
    if(await ensureFirebase({quiet:true})){
      try{
        const cred=await firebase.auth().signInWithEmailAndPassword(emailFor(id),pw);
        const cloud=await loadCloudSave(cred.user.uid,null);
        return{key:"fb:"+cred.user.uid,uid:cred.user.uid,username:id,save:cloud,cloud:true};
      }catch(e){
        if(!isFbNetworkErr(e))throw new Error(fbAuthError(e,false));
      }
    }
    return LocalAuth.signIn(id,pw);
  }
};
let authBusy=false;
async function doAuth(isSignup){
  if(authBusy)return;
  const id=$("authId").value.trim(),pw=$("authPw").value;
  const bad=validateAuth(id,pw,isSignup);
  if(bad){authMsg(bad);shakeAuth();return;}
  authBusy=true;authMsg("");
  const btn=isSignup?$("btnSignup"):$("btnLogin"),label=btn.querySelector("span"),old=label.textContent;
  btn.disabled=true;label.textContent=isSignup?"註冊緊…":"登入緊…";
  try{
    const res=isSignup?await AuthProvider.signUp(id,pw):await AuthProvider.signIn(id,pw);
    currentAccount={key:res.key,username:res.username,uid:res.uid||null};
    save=Object.assign(JSON.parse(JSON.stringify(SAVE_DEFAULTS)),res.save||{});
    if(!Array.isArray(save.skins)||!save.skins.length)save.skins=["student"];
    if(!Array.isArray(save.torches)||!save.torches.length)save.torches=["white"];
    if(!save.name)save.name=displayNameOf(res.username);
    try{localStorage.setItem(SES_KEY,JSON.stringify({key:res.key}));}catch(e){}
    persist();audio();
    enterHome((isSignup
      ?"帳戶開好喇，"+save.name+"。校門為你打開咗…入嚟啦。"
      :"歡迎返嚟，"+save.name+"。佢等咗你好耐。")
      +(res.offline?"（連唔到 Firebase，而家用本機帳戶，存檔只喺呢部機。）":"（雲端存檔已同步。）"));
  }catch(err){authMsg(err.message||"出咗啲問題，再試一次。");shakeAuth();}
  btn.disabled=false;label.textContent=old;authBusy=false;
}
function shakeAuth(){const f=$("authForm");f.classList.remove("shake");void f.offsetWidth;f.classList.add("shake");}
function logout(){
  persist();
  if(currentAccount&&currentAccount.uid&&typeof firebase!=="undefined"&&firebase.apps&&firebase.apps.length)
    firebase.auth().signOut().catch(()=>{});
  currentAccount=null;
  try{localStorage.removeItem(SES_KEY);}catch(e){}
  save=loadGuestSave();
  authMsg("你登出咗。校門喺你身後慢慢閂埋…","info");
  showGate();toast("已登出，返到校門口。");
}
function initAuth(){
  $("authForm").addEventListener("submit",e=>{e.preventDefault();doAuth(false);});
  $("btnSignup").onclick=()=>doAuth(true);
  $("btnForgot").onclick=async()=>{
    const id=$("authId").value.trim();
    if(!id){authMsg("入咗你個 Email 或者用戶名先，我先知你係邊個。","info");return;}
    if(id.indexOf("@")<0){
      authMsg("用戶名帳戶冇真電郵，寄唔到重設信。諗唔起密碼就用新名註冊一個新帳戶啦——舊帳戶嘅金幣唔會跟過去，校長唔會俾。","info");
      return;
    }
    if(await ensureFirebase({quiet:true})){
      try{
        await firebase.auth().sendPasswordResetEmail(id);
        authMsg("重設密碼嘅電郵寄咗去 "+id+"，去收件箱睇下（包括垃圾郵件）。","info");
        return;
      }catch(e){authMsg(fbAuthError(e,false));return;}
    }
    authMsg("而家連唔到 Firebase，寄唔到重設信。等有網嗰陣再試。","info");
  };
  $("btnEye").onclick=()=>{
    const pw=$("authPw"),show=pw.type==="password";
    pw.type=show?"text":"password";
    $("btnEye").classList.toggle("off",!show);
    $("btnEye").setAttribute("aria-pressed",show?"true":"false");
    $("btnEye").setAttribute("aria-label",show?"隱藏密碼":"顯示密碼");
    pw.focus();
  };
  $("btnLogout").onclick=()=>{audio();logout();};
  restoreSession();
}
function enterWithSave(account,rawSave){
  currentAccount=account;
  save=Object.assign(JSON.parse(JSON.stringify(SAVE_DEFAULTS)),rawSave||{});
  if(!Array.isArray(save.skins)||!save.skins.length)save.skins=["student"];
  if(!Array.isArray(save.torches)||!save.torches.length)save.torches=["white"];
  if(!save.name)save.name=displayNameOf(account.username);
  try{localStorage.setItem(SES_KEY,JSON.stringify({key:account.key}));}catch(e){}
  enterHome("");
}
async function restoreSession(){
  // 記住登入：先試 Firebase Auth session，唔得先用本機 session，冇就守住閘門
  if(await ensureFirebase({quiet:true})){
    const user=await new Promise(res=>{
      let done=false;
      const unsub=firebase.auth().onAuthStateChanged(u=>{if(!done){done=true;unsub();res(u);}});
      setTimeout(()=>{if(!done){done=true;try{unsub();}catch(e){}res(null);}},6000);
    });
    if(user){
      const username=(user.email||"").replace(/@night-school\.app$/,"");
      const cloud=await loadCloudSave(user.uid,null);
      enterWithSave({key:"fb:"+user.uid,username:username,uid:user.uid},cloud);
      persist(); // 雲端未有存檔就即刻建立一份
      return;
    }
  }
  let ses=null;try{ses=JSON.parse(localStorage.getItem(SES_KEY)||"null");}catch(e){}
  const acc=ses&&ses.key&&ses.key.indexOf("fb:")!==0?loadAccounts()[ses.key]:null;
  if(acc)enterWithSave({key:ses.key,username:acc.username},acc.save);
  else{
    if(ses)try{localStorage.removeItem(SES_KEY);}catch(e){}
    showGate();
  }
}
function refreshCoins(){$("menuCoins").textContent=save.coins;$("shopCoins").textContent=save.coins;$("coinNum").textContent=save.coins;}
function addCoins(n){save.coins+=n;persist();refreshCoins();}
window.addEventListener("error",e=>{const b=$("errBox");b.style.display="block";b.textContent="出錯："+(e.message||"未知錯誤");});
