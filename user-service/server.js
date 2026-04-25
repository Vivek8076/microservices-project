// ============================================
// STEP 1: Libraries import karo
// ============================================

const express = require('express');
// web server banane ke liye

const cors = require('cors');
// doosre ports se requests aane dene ke liye

const axios = require('axios');
// doosri service ko HTTP request karne ke liye
// yahan AUTH SERVICE ko call karenge token verify karne ke liye

require('dotenv').config();
// .env file ki values load karo


// ============================================
// STEP 2: Express app banao
// ============================================

const app = express();
app.use(express.json());
app.use(cors());


// ============================================
// STEP 3: Fake user data
// Real project mein yeh MongoDB mein hoti
// Abhi sirf seekhne ke liye array use kar rahe hain
// ============================================

const userProfiles = {
  'john': { name: 'John Doe', email: 'john@example.com', age: 25 },
  'jane': { name: 'Jane Smith', email: 'jane@example.com', age: 30 }
};
// object hai — key = username, value = profile data


// ============================================
// STEP 4: MIDDLEWARE — Token Verify Karo
// Yeh function har protected route se PEHLE chalega
// Socho ise ek "darwaza" ki tarah
// Bina valid token ke andar nahi aane deta
// ============================================

const verifyToken = async (req, res, next) => {
  // next = agar sab theek hai toh agle kaam par jao

  const token = req.headers['authorization'];
  // header mein token aata hai
  // format: "Bearer eyJhbGci..."

  if (!token) {
    // token hai hi nahi header mein
    return res.status(401).json({ message: 'Token required' });
  }

  try {
    // AUTH SERVICE ko call karo token verify karne ke liye
    // yahan service-to-service communication ho rahi hai!
    const response = await axios.get(
      `${process.env.AUTH_SERVICE_URL}/verify`,
      // AUTH_SERVICE_URL = http://localhost:3001 (.env se aayega)
      { headers: { authorization: token } }
      // token aage bhej do auth service ko
    );

    req.user = response.data.user;
    // auth service ne bataya ki yeh user kaun hai
    // ab req.user mein { username: "john" } hai
    // agle route mein use kar sakte hain

    next();
    // sab theek hai — aage badhoo

  } catch (err) {
    // auth service ne reject kiya token ko
    res.status(401).json({ message: 'Invalid token' });
  }
};


// ============================================
// STEP 5: GET PROFILE ROUTE
// URL: GET http://localhost:3002/profile
// Kaam: Logged in user ka profile deta hai
// verifyToken pehle chalega — phir yeh function
// ============================================

app.get('/profile', verifyToken, (req, res) => {
  // verifyToken ne req.user set kar diya
  // ab username pata hai

  const username = req.user.username;
  // token se username nikala

  const profile = userProfiles[username];
  // us username ka profile dhundo object mein

  if (!profile) {
    return res.status(404).json({ message: 'Profile not found' });
    // profile mili hi nahi
  }

  res.json({ username, ...profile });
  // response: { username: "john", name: "John Doe", email: "...", age: 25 }
  // ...profile matlab spread karo — saari values include ho jayengi
});


// ============================================
// STEP 6: UPDATE PROFILE ROUTE
// URL: PUT http://localhost:3002/profile
// Kaam: User apna profile update kar sakta hai
// ============================================

app.put('/profile', verifyToken, (req, res) => {

  const username = req.user.username;
  const { name, email, age } = req.body;
  // jo naya data user ne bheja

  // profile update karo
  // jo fields bheja hai woh update karo, baaki purana rakhho
  userProfiles[username] = {
    name: name || userProfiles[username]?.name,
    email: email || userProfiles[username]?.email,
    age: age || userProfiles[username]?.age
  };
  // "||" matlab: agar naya value aaya toh use karo,
  //              nahi toh purana value rakho

  res.json({ 
    message: 'Profile updated', 
    profile: userProfiles[username] 
  });
});


// ============================================
// STEP 7: SERVER START KARO
// ============================================

const PORT = process.env.PORT || 3002;
app.listen(PORT, () => {
  console.log(`✅ User Service chal raha hai port ${PORT} par`);
});
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'user-service' });
});