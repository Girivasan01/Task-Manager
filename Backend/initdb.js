// initdb.js
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const {
  MONGODB_URI = 'mongodb://127.0.0.1:27017/mern_tasks',
  BCRYPT_ROUNDS = '12',
} = process.env;

const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, index: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  name: { type: String, required: true },
});

const TaskSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    status: { type: String, enum: ['todo', 'in_progress', 'done'], default: 'todo' },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const User = mongoose.model('User', UserSchema);
const Task = mongoose.model('Task', TaskSchema);

(async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('MongoDB connected');

    // Clear collections (dev only)
    await Promise.all([User.deleteMany({}), Task.deleteMany({})]);

    const passwordHash = await bcrypt.hash('password123', parseInt(BCRYPT_ROUNDS, 10));
    const user = await User.create({
      email: 'demo@example.com',
      passwordHash,
      name: 'Demo User',
    });

    const tasks = await Task.insertMany([
      { owner: user._id, title: 'Plan sprint backlog', description: 'Refine stories and estimate', status: 'todo' },
      { owner: user._id, title: 'Implement auth flow', description: 'JWT + refresh rotation', status: 'in_progress' },
      { owner: user._id, title: 'Write tests', description: 'Cover core endpoints', status: 'todo' },
    ]);

    console.log('Seeded user:', { email: user.email, password: 'password123' });
    console.log('Seeded tasks:', tasks.map((t) => t.title));

    await mongoose.disconnect();
    console.log('Done.');
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
})();
