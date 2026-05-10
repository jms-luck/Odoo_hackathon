import { Router } from "express";
import { generateToken, verifyToken } from "../services/auth.service.js";
import { getUserByEmail, createUserIfNotExists } from "../services/database.service.js";
import crypto from "crypto";

const router = Router();

function hashPassword(password) {
  return crypto.createHash("sha256").update(password).digest("hex");
}

router.post("/signup", async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password required" });
    }
    
    const existing = await getUserByEmail(email);
    if (existing) {
      return res.status(409).json({ error: "User already exists" });
    }
    
    const passwordHash = hashPassword(password);
    const user = await createUserIfNotExists(email, passwordHash);
    const token = generateToken(user.id, user.email);
    
    res.status(201).json({
      user: { id: user.id, email: user.email },
      token
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password required" });
    }
    
    const user = await getUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    
    const passwordHash = hashPassword(password);
    if (user.passwordHash !== passwordHash) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    
    const token = generateToken(user.id, user.email);
    
    res.json({
      user: { id: user.id, email: user.email },
      token
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/verify", (req, res) => {
  const { token } = req.body;
  
  if (!token) {
    return res.status(400).json({ error: "Token required" });
  }
  
  const decoded = verifyToken(token);
  
  if (!decoded) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
  
  res.json({ valid: true, user: decoded });
});

export { router as authRoutes };
