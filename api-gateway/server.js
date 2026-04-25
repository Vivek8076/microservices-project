// ============================================
// API GATEWAY — Sabka Darwaza
// 
// Socho ise ek RECEPTIONIST ki tarah:
// - Har request pehle yahan aati hai (port 3000)
// - Yeh dekhta hai URL kya hai
// - Phir sahi service ko forward karta hai
//
// /auth/...  → Auth Service (3001)
// /users/... → User Service (3002)
// ============================================

const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
// proxy = "aage bhej do" — gateway khud kaam nahi karta
// sirf traffic redirect karta hai sahi service ko

const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());

// ============================================
// ROUTE 1: /auth/* → Auth Service
//
// Example:
// POST /auth/login  → http://localhost:3001/login
// POST /auth/register → http://localhost:3001/register
// ============================================

app.use('/auth', createProxyMiddleware({
  target: process.env.AUTH_SERVICE_URL || 'http://localhost:3001',
  // kahan bhejni hai request

  changeOrigin: true,
  // origin header update karo — zaroori hai proxy ke liye

  pathRewrite: { '^/auth': '' },
  // URL se "/auth" hata do
  // /auth/login → /login (auth service ko sirf /login chahiye)

  on: {
    error: (err, req, res) => {
      // agar auth service band hai toh yeh error do
      res.status(503).json({ message: 'Auth service unavailable' });
    }
  }
}));

// ============================================
// ROUTE 2: /users/* → User Service
//
// Example:
// GET /users/profile → http://localhost:3002/profile
// PUT /users/profile → http://localhost:3002/profile
// ============================================

app.use('/users', createProxyMiddleware({
  target: process.env.USER_SERVICE_URL || 'http://localhost:3002',

  changeOrigin: true,

  pathRewrite: { '^/users': '' },
  // /users/profile → /profile

  on: {
    error: (err, req, res) => {
      res.status(503).json({ message: 'User service unavailable' });
    }
  }
}));

// ============================================
// HEALTH CHECK ROUTE
// URL: GET http://localhost:3000/health
//
// Yeh route Kubernetes use karta hai check karne ke liye
// ki gateway theek chal raha hai ya nahi
// Agar yeh route response deta hai → service healthy hai
// ============================================

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Gateway chal raha hai!',
    services: {
      auth: process.env.AUTH_SERVICE_URL,
      users: process.env.USER_SERVICE_URL
    }
  });
});

// ============================================
// 404 Handler
// Agar koi aisa URL aaya jo exist nahi karta
// ============================================

app.use((req, res) => {
  res.status(404).json({ message: 'Yeh route exist nahi karta!' });
});

// ============================================
// SERVER START
// ============================================

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ API Gateway chal raha hai port ${PORT} par`);
  console.log(`   /auth/*  → Auth Service (3001)`);
  console.log(`   /users/* → User Service (3002)`);
});