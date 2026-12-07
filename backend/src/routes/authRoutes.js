import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { protect } from "../middleware/auth.js";

const router = Router();

function makeToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d"
  });
}

router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role, category, adminKey } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email and password are required" });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: "Password must contain at least 8 characters" });
    }
    const normalizedEmail = email.toLowerCase().trim();
    if (await User.findOne({ email: normalizedEmail })) {
      return res.status(409).json({ message: "An account with this email already exists" });
    }

    let assignedRole = "CUSTOMER";
    if (role === "ADMIN") {
      if (!process.env.ADMIN_REGISTRATION_KEY ||
          adminKey !== process.env.ADMIN_REGISTRATION_KEY) {
        return res.status(403).json({ message: "A valid admin registration key is required" });
      }
      assignedRole = "ADMIN";
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.create({
      name, email: normalizedEmail, password: hashedPassword,
      role: assignedRole, category: category || "REGULAR"
    });
    return res.status(201).json({
      token: makeToken(user),
      user: { id: user._id, name: user.name, email: user.email, role: user.role, category: user.category }
    });
  } catch (error) {
    return res.status(500).json({ message: "Registration failed", error: error.message });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email?.toLowerCase().trim() }).select("+password");
    if (!user || !(await bcrypt.compare(password || "", user.password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    return res.json({
      token: makeToken(user),
      user: { id: user._id, name: user.name, email: user.email, role: user.role, category: user.category }
    });
  } catch (error) {
    return res.status(500).json({ message: "Login failed", error: error.message });
  }
});

router.get("/me", protect, (req, res) => {
  const { _id, name, email, role, category } = req.user;
  res.json({ user: { id: _id, name, email, role, category } });
});

export default router;
