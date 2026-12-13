const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { getDatabase } = require("../config/database");

function getJwtSecret() {
  return process.env.JWT_SECRET || "event_booking_secret_key";
}

function createToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name },
    getJwtSecret(),
    { expiresIn: "24h" }
  );
}

function register(req, res) {
  const { name, email, password, role } = req.body;

  if (!name || typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ error: "Name is required" });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || typeof email !== "string" || !emailRegex.test(email.trim())) {
    return res.status(400).json({ error: "A valid email is required" });
  }

  if (!password || typeof password !== "string" || password.length < 6) {
    return res.status(400).json({ error: "Password must be at least 6 characters long" });
  }

  const assignedRole = role === undefined ? "user" : role;
  if (assignedRole !== "user" && assignedRole !== "admin") {
    return res.status(400).json({ error: "Role must be either user or admin" });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const db = getDatabase();
  const existingUser = db.prepare("SELECT id FROM users WHERE email = ?").get(normalizedEmail);
  if (existingUser) {
    return res.status(409).json({ error: "An account with this email already exists" });
  }

  const hashedPassword = bcrypt.hashSync(password, 10);
  const result = db
    .prepare("INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)")
    .run(name.trim(), normalizedEmail, hashedPassword, assignedRole);

  const createdUser = {
    id: Number(result.lastInsertRowid),
    name: name.trim(),
    email: normalizedEmail,
    role: assignedRole
  };

  const token = createToken(createdUser);
  return res.status(201).json({ user: createdUser, token });
}

function login(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const db = getDatabase();
  const user = db
    .prepare("SELECT id, name, email, password, role FROM users WHERE email = ?")
    .get(normalizedEmail);

  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
  };

  const token = createToken(safeUser);
  return res.status(200).json({ user: safeUser, token });
}

module.exports = {
  register,
  login
};
