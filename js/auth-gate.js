/* 夜校 Night School v7 — v6 script#0 登入閘門 IIFE（authScr 之後、menuScr 之前執行，位置不變）（v6 第 398–406 行原樣拆出，classic script、global 共享，載入順序同 v6 一致） */
/* 閘門先行：有登入 session 就直入主頁，冇就停喺登入畫面（主程式會再驗證） */
(function(){try{
  var f=document.getElementById("authForm");
  if(f)f.addEventListener("submit",function(e){e.preventDefault();});
  if(localStorage.getItem("nightSchoolSessionV1")){
    document.getElementById("authScr").classList.add("hidden");
    document.getElementById("menuScr").classList.remove("hidden");
  }
}catch(e){}})();
