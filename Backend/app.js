// app.js
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');

const app = express();

// ---------- Config ----------
const {
  PORT = 4000,
  MONGODB_URI = 'mongodb://127.0.0.1:27017/mern_tasks',
  JWT_ACCESS_SECRET,
  JWT_REFRESH_SECRET,
  JWT_ACCESS_EXPIRES = '15m',
  JWT_REFRESH_EXPIRES = '7d',
  REFRESH_COOKIE_NAME = 'rtid',
  REFRESH_COOKIE_SECURE = 'false',
  REFRESH_COOKIE_SAMESITE = 'Lax',
  REFRESH_COOKIE_PATH = '/auth/refresh',
  REFRESH_COOKIE_HTTPONLY = 'true',
  UNDO_WINDOW_SECONDS = '30',
  BCRYPT_ROUNDS = '12',
  NODE_ENV = 'development',
} = process.env;

if (!JWT_ACCESS_SECRET || !JWT_REFRESH_SECRET) {
  console.error('Missing JWT secrets in env');
  process.exit(1);
}

// ---------- Middleware ----------
app.use(express.json());
app.use(cookieParser());

// Adjust CORS as needed for your frontend origin
app.use(
  cors({
    origin: 'http://localhost:5173',
    credentials: true,
  })
);

// ---------- DB Connection ----------
mongoose
  .connect(MONGODB_URI)
  .then(() => console.log('MongoDB connected'))
  .catch((err) => {
    console.error('MongoDB connection error', err);
    process.exit(1);
  });

// ---------- Schemas ----------
const RefreshTokenSchema = new mongoose.Schema(
  {
    jti: { type: String, required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    revoked: { type: Boolean, default: false },
    expiresAt: { type: Date, required: true, index: true },
  },
  { timestamps: true }
);

const UserSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, index: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true },
  },
  { timestamps: true }
);

const TaskSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    status: { type: String, enum: ['todo', 'in_progress', 'done'], default: 'todo' },

    // Soft delete fields
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const RefreshToken = mongoose.model('RefreshToken', RefreshTokenSchema);
const User = mongoose.model('User', UserSchema);
const Task = mongoose.model('Task', TaskSchema);

// ---------- Auth helpers ----------
const signAccessToken = (user) => {
  return jwt.sign(
    { sub: user._id.toString(), email: user.email, name: user.name },
    JWT_ACCESS_SECRET,
    { expiresIn: JWT_ACCESS_EXPIRES }
  );
};

const signRefreshToken = async (userId) => {
  const jti = uuidv4();
  const expires = computeExpiryDate(JWT_REFRESH_EXPIRES);
  await RefreshToken.create({
    jti,
    userId,
    expiresAt: expires,
  });
  const token = jwt.sign({ sub: userId.toString(), jti }, JWT_REFRESH_SECRET, { expiresIn: JWT_REFRESH_EXPIRES });
  return { token, jti, expiresAt: expires };
};

const rotateRefreshToken = async (oldJti, userId) => {
  if (oldJti) {
    await RefreshToken.updateOne({ jti: oldJti, userId }, { $set: { revoked: true } });
  }
  return signRefreshToken(userId);
};

const setRefreshCookie = (res, token, expiresAt) => {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: REFRESH_COOKIE_HTTPONLY === 'true',
    secure: REFRESH_COOKIE_SECURE === 'true' ? true : NODE_ENV === 'production',
    sameSite: REFRESH_COOKIE_SAMESITE,
    path: REFRESH_COOKIE_PATH,
    expires: expiresAt,
  });
};

const clearRefreshCookie = (res) => {
  res.clearCookie(REFRESH_COOKIE_NAME, { path: REFRESH_COOKIE_PATH });
};

const computeExpiryDate = (expString) => {
  // Accepts formats like "7d", "15m", "1h"
  const match = /^(\d+)([smhd])$/.exec(expString);
  if (!match) {
    // fallback: 7d
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d;
  }
  const qty = parseInt(match[1], 10);
  const unit = match[2];
  const d = new Date();
  const map = { s: 'Seconds', m: 'Minutes', h: 'Hours', d: 'Date' };
  if (unit === 'd') d.setDate(d.getDate() + qty);
  if (unit === 'h') d.setHours(d.getHours() + qty);
  if (unit === 'm') d.setMinutes(d.getMinutes() + qty);
  if (unit === 's') d.setSeconds(d.getSeconds() + qty);
  return d;
};

// ---------- Auth middleware ----------
const requireAuth = (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Missing access token' });

  try {
    const payload = jwt.verify(token, JWT_ACCESS_SECRET);
    req.user = { id: payload.sub, email: payload.email, name: payload.name };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired access token' });
  }
};

// ---------- Routes: Auth ----------
app.post('/auth/register', async (req, res) => {
  try {
    const { email, password, name } = req.body || {};
    if (!email || !password || !name) return res.status(400).json({ error: 'Missing fields' });

    const exists = await User.findOne({ email });
    if (exists) return res.status(409).json({ error: 'Email already registered' });

    const passwordHash = await bcrypt.hash(password, parseInt(BCRYPT_ROUNDS, 10));
    const user = await User.create({ email, passwordHash, name });

    const accessToken = signAccessToken(user);
    const { token: refreshToken, expiresAt } = await signRefreshToken(user._id);
    setRefreshCookie(res, refreshToken, expiresAt);

    return res.status(201).json({
      user: { id: user._id, email: user.email, name: user.name },
      accessToken,
    });
  } catch (err) {
    console.error('Register error', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

app.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'Missing fields' });

    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

    const accessToken = signAccessToken(user);
    const { token: refreshToken, expiresAt } = await signRefreshToken(user._id);
    setRefreshCookie(res, refreshToken, expiresAt);

    return res.json({
      user: { id: user._id, email: user.email, name: user.name },
      accessToken,
    });
  } catch (err) {
    console.error('Login error', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

app.post('/auth/refresh', async (req, res) => {
  try {
    const token = req.cookies[REFRESH_COOKIE_NAME];
    if (!token) return res.status(401).json({ error: 'Missing refresh token' });

    let payload;
    try {
      payload = jwt.verify(token, JWT_REFRESH_SECRET);
    } catch {
      clearRefreshCookie(res);
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }

    const { sub: userId, jti } = payload;
    const stored = await RefreshToken.findOne({ jti, userId });
    if (!stored || stored.revoked || stored.expiresAt < new Date()) {
      clearRefreshCookie(res);
      return res.status(401).json({ error: 'Refresh token revoked or expired' });
    }

    // Rotate refresh token
    const { token: newRefresh, expiresAt } = await rotateRefreshToken(jti, userId);
    setRefreshCookie(res, newRefresh, expiresAt);

    const user = await User.findById(userId);
    const accessToken = signAccessToken(user);

    return res.json({ accessToken });
  } catch (err) {
    console.error('Refresh error', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

app.post('/auth/logout', async (req, res) => {
  try {
    const token = req.cookies[REFRESH_COOKIE_NAME];
    if (token) {
      try {
        const payload = jwt.verify(token, JWT_REFRESH_SECRET);
        await RefreshToken.updateOne({ jti: payload.jti, userId: payload.sub }, { $set: { revoked: true } });
      } catch {
        // ignore parse errors
      }
    }
    clearRefreshCookie(res);
    return res.json({ success: true });
  } catch (err) {
    console.error('Logout error', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// ---------- Routes: Tasks ----------
app.get('/tasks', requireAuth, async (req, res) => {
  const includeDeleted = req.query.includeDeleted === 'true';
  const query = { owner: req.user.id };
  if (!includeDeleted) query.isDeleted = false;

  const tasks = await Task.find(query).sort({ createdAt: -1 });
  return res.json({ tasks });
});

app.post('/tasks', requireAuth, async (req, res) => {
  const { title, description = '', status = 'todo' } = req.body || {};
  if (!title) return res.status(400).json({ error: 'Title is required' });

  const task = await Task.create({ owner: req.user.id, title, description, status });
  return res.status(201).json({ task });
});

// Soft delete with undo window
app.delete('/tasks/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const task = await Task.findOne({ _id: id, owner: req.user.id, isDeleted: false });
  if (!task) return res.status(404).json({ error: 'Task not found' });

  task.isDeleted = true;
  task.deletedAt = new Date();
  await task.save();

  // Client can optimistically remove it; server provides undo window
  return res.json({
    success: true,
    undoUntil: new Date(task.deletedAt.getTime() + parseInt(UNDO_WINDOW_SECONDS, 10) * 1000),
  });
});

// Undo delete if within window
app.post('/tasks/:id/undo-delete', requireAuth, async (req, res) => {
  const { id } = req.params;
  const task = await Task.findOne({ _id: id, owner: req.user.id });
  if (!task || !task.isDeleted || !task.deletedAt) {
    return res.status(400).json({ error: 'Nothing to undo' });
  }

  const windowMs = parseInt(UNDO_WINDOW_SECONDS, 10) * 1000;
  const deadline = task.deletedAt.getTime() + windowMs;

  if (Date.now() > deadline) {
    return res.status(410).json({ error: 'Undo window expired' });
  }

  task.isDeleted = false;
  task.deletedAt = null;
  await task.save();

  return res.json({ success: true, task });
});

// Permanent cleanup endpoint (optional, call via cron during dev)
app.delete('/tasks/:id/permanent', requireAuth, async (req, res) => {
  const { id } = req.params;
  const task = await Task.findOne({ _id: id, owner: req.user.id });
  if (!task) return res.status(404).json({ error: 'Task not found' });

  if (!task.isDeleted) return res.status(400).json({ error: 'Task is not soft-deleted' });

  const windowMs = parseInt(UNDO_WINDOW_SECONDS, 10) * 1000;
  const deadline = task.deletedAt ? task.deletedAt.getTime() + windowMs : 0;
  if (Date.now() <= deadline) {
    return res.status(409).json({ error: 'Undo window still active' });
  }

  await Task.deleteOne({ _id: id, owner: req.user.id });
  return res.json({ success: true });
});

// Update task (title, description, status)
app.put('/tasks/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const { title, description, status } = req.body || {};
  const updates = {};
  if (title !== undefined) updates.title = title;
  if (description !== undefined) updates.description = description;
  if (status !== undefined) updates.status = status;

  const task = await Task.findOneAndUpdate(
    { _id: id, owner: req.user.id, isDeleted: false },
    { $set: updates },
    { new: true }
  );
  if (!task) return res.status(404).json({ error: 'Task not found' });
  return res.json({ task });
});

// ---------- Root ----------
app.get('/', (req, res) => {
  res.json({ status: 'OK', message: 'MERN Task API is running' });
});

// ---------- Start ----------
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
