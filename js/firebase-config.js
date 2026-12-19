/* 夜校 Night School v7 — v6 script#2 FIREBASE_CONFIG（值原樣保留，唔好改）（v6 第 526–544 行原樣拆出，classic script、global 共享，載入順序同 v6 一致） */
"use strict";
/* ============================================================
   ★★★ FIREBASE（已設定）★★★
   登入/註冊：Firebase Auth（Email/Password；用戶名自動映射做
   用戶名@night-school.app）。雲端存檔：users/$uid。
   多人房間：rooms/$code。學校網絡連唔到 Firebase 嗰陣，
   自動用本機帳戶後備，唔會鎖死玩家。
   ============================================================ */
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAA-tF2DMBJRyv-MFQ0joEcHrRQeE8DywY",
  authDomain: "night-school-d2a79.firebaseapp.com",
  databaseURL: "https://night-school-d2a79-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "night-school-d2a79",
  storageBucket: "night-school-d2a79.firebasestorage.app",
  messagingSenderId: "523364561591",
  appId: "1:523364561591:web:6a47b6979161c0479fd332",
  measurementId: "G-EQL69GZ2GH"
};
const FB_READY = !!FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.databaseURL.indexOf("http") === 0;
