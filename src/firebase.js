// src/firebase.js
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// Cấu hình Firebase từ project book-store-b31a1 của bạn
var firebaseConfig = {
  apiKey: "AIzaSyB2I4Epw4lnye78xBhktQIWCYyX8vHHfwo",
  authDomain: "book-store-b31a1.firebaseapp.com",
  projectId: "book-store-b31a1",
  storageBucket: "book-store-b31a1.firebasestorage.app",
  messagingSenderId: "961174723326",
  appId: "1:961174723326:web:661569aac2efc7a02ea3af",
  measurementId: "G-TRDN456NHC"
};

// Khởi tạo Firebase App
var app = initializeApp(firebaseConfig);

// Khởi tạo Cloud Firestore (Database để lưu trạm sạc, lịch sử, doanh thu)
var db = getFirestore(app);

export { db };