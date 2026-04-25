// ============================================
// STEP 1: Libraries import karo
// (jaise phone mein apps open karte ho)
// ============================================

const express = require('express');
// express = web server banane ki library
// iske bina hum koi bhi URL nahi sun sakte

const jwt = require('jsonwebtoken');
// jwt = token banane ki library
// login hone par ek "pass" deta hai user ko

const bcrypt = require('bcryptjs');
// bcrypt = password encrypt karne ki library
// password seedha save nahi karte — hamesha encrypt karke save karte hain
// jaise "pass123" → "$2a$10$xyzabc..." ban jaata hai

const cors = require('cors');
// cors = doosre ports se request aane deta hai
// bina iske gateway (port 3000) se request block ho jaati

require('dotenv').config();
// .env file ki values load karta hai
// jaise PORT=3001 aur JWT_SECRET=mySecretKey123


// ============================================
// STEP 2: Express app banao
// ============================================

const app = express();
// app = humara web server
// ab isme routes add karenge

app.use(express.json());
// yeh batata hai ki incoming request mein JSON data expect hai
// bina iske req.body undefined aata hai

app.use(cors());
// sabhi ports se requests allow karo
// development mein zaroori hai


// ============================================
// STEP 3: Users ka data store karo
// NOTE: Real project mein yahan MongoDB hoti hai
// abhi sirf seekhne ke liye array use kar rahe hain
// ============================================

const users = [];
// ek khali array — registered users yahan store honge
// example: [{username: "john", password: "encrypted..."}]


// ============================================
// STEP 4: REGISTER ROUTE
// URL: POST http://localhost:3001/register
// Kaam: Naya user banata hai
// ============================================

app.post('/register', async (req, res) => {
  // async isliye kyunki bcrypt time leta hai (awaitable operation)

  const { username, password } = req.body;
  // req.body mein woh data aata hai jo user ne bheja
  // example: { username: "john", password: "pass123" }

  // Check karo — kya yeh user pehle se registered hai?
  const existingUser = users.find(u => u.username === username);
  if (existingUser) {
    // 400 = "Bad Request" — galat kaam kar raha hai user
    return res.status(400).json({ message: 'User already exists' });
  }

  // Password ko encrypt karo
  // 10 = "salt rounds" — jitna zyada, utna secure (lekin thoda slow)
  // "pass123" → "$2a$10$randomhashvalue..." 
  const hashedPassword = await bcrypt.hash(password, 10);

  // Naya user array mein push karo
  users.push({ username, password: hashedPassword });
  // ab users array mein ek object save ho gaya

  // 201 = "Created" — successfully kuch naya bana
  res.status(201).json({ message: 'User registered successfully' });
});


// ============================================
// STEP 5: LOGIN ROUTE
// URL: POST http://localhost:3001/login
// Kaam: Username/password check karta hai
//       Sahi hone par JWT Token deta hai
// ============================================

app.post('/login', async (req, res) => {

  const { username, password } = req.body;
  // user ne jo username/password bheja woh yahan aaya

  // Array mein dhundo — yeh user hai kya?
  const user = users.find(u => u.username === username);
  if (!user) {
    // User mila hi nahi array mein
    return res.status(400).json({ message: 'User not found' });
  }

  // Password compare karo
  // user ne jo likha (plain) vs jo humne save kiya (encrypted)
  // bcrypt automatically handle karta hai yeh comparison
  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    // 401 = "Unauthorized" — sahi password nahi
    return res.status(401).json({ message: 'Wrong password' });
  }

  // ✅ Username sahi + Password sahi = Token banao!
  const token = jwt.sign(
    { username },
    // payload: token ke andar kya store karna hai
    // yahan sirf username store kar rahe hain

    process.env.JWT_SECRET || 'secret123',
    // secret key: .env file se lega
    // agar .env nahi mili toh 'secret123' use karega (fallback)

    { expiresIn: '1h' }
    // token sirf 1 ghante ke liye valid hai
    // baad mein user ko dobara login karna hoga
  );

  // Token user ko bhej do
  res.json({ token });
  // response: { "token": "eyJhbGciOiJIUzI1NiIs..." }
});


// ============================================
// STEP 6: VERIFY ROUTE
// URL: GET http://localhost:3001/verify
// Kaam: Token valid hai ya nahi — check karta hai
// Yeh route sirf USER SERVICE call karta hai
// (directly user nahi karta)
// ============================================

app.get('/verify', (req, res) => {

  // Token header mein aata hai is format mein:
  // Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
  // .split(' ')[1] se sirf token part liya
  const token = req.headers['authorization']?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'No token provided' });
  }

  try {
    // Token verify karo secret key se
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret123');
    // agar token sahi hai → decoded = { username: "john", iat: ..., exp: ... }

    res.json({ valid: true, user: decoded });
    // user service ko pata chalega ki kaun hai yeh banda

  } catch (err) {
    // Token galat ya expire ho gaya
    res.status(401).json({ valid: false, message: 'Invalid token' });
  }
});


// ============================================
// STEP 7: SERVER START KARO
// ============================================

const PORT = process.env.PORT || 3001;
// .env se PORT lega (3001)
// agar .env nahi hai toh default 3001

app.listen(PORT, () => {
  console.log(`✅ Auth Service chal raha hai port ${PORT} par`);
  // yeh message terminal mein dikhega jab server start hoga
});
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'auth-service' });
});