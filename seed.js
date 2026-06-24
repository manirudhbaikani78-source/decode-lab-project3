/**
 * seed.js — Database Seeder
 * ─────────────────────────────────────────────────────────────
 * Populates the database with sample data for testing and demos.
 * Run with: npm run seed  (or: node seed.js)
 *
 * This script:
 *  1. Connects to MongoDB
 *  2. Clears all existing data (⚠ destructive — only for dev!)
 *  3. Inserts sample Tags, Users, UserProfiles, and Tasks
 *  4. Wires up all relationships (FKs)
 *  5. Disconnects cleanly
 *
 * The seeded data demonstrates all three relationship types:
 *  • 1:1  — Each User has exactly one UserProfile
 *  • 1:M  — Each User owns multiple Tasks
 *  • M:M  — Each Task has multiple Tags (and each Tag is on multiple Tasks)
 * ─────────────────────────────────────────────────────────────
 */

require('dotenv').config();
const mongoose = require('mongoose');

const User        = require('./models/User');
const UserProfile = require('./models/UserProfile');
const Task        = require('./models/Task');
const Tag         = require('./models/Tag');

const seedDatabase = async () => {
  try {
    // ── Connect ────────────────────────────────────────────────────
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅  Connected to MongoDB for seeding');

    // ── Clear existing data ────────────────────────────────────────
    // ⚠ WARNING: This deletes ALL documents in these collections.
    // Only use in development / testing — never in production.
    await Promise.all([
      User.deleteMany({}),
      UserProfile.deleteMany({}),
      Task.deleteMany({}),
      Tag.deleteMany({}),
    ]);
    console.log('🗑️   Cleared existing data');

    // ── 1. Create Tags (M:M partner for Tasks) ────────────────────
    const tags = await Tag.insertMany([
      { name: 'bug',         color: '#E74C3C' },
      { name: 'feature',     color: '#3498DB' },
      { name: 'urgent',      color: '#E67E22' },
      { name: 'documentation', color: '#2ECC71' },
      { name: 'refactor',    color: '#9B59B6' },
    ]);
    console.log(`🏷️   Created ${tags.length} tags`);

    // ── 2. Create Users ───────────────────────────────────────────
    const users = await User.insertMany([
      {
        username: 'manirudh',
        email: 'manirudh@decodelabs.dev',
        password: 'secure123',  // In production, ALWAYS hash with bcrypt
        role: 'admin',
      },
      {
        username: 'janedoe',
        email: 'jane@example.com',
        password: 'password456',
        role: 'user',
      },
      {
        username: 'alexdev',
        email: 'alex@example.com',
        password: 'devpass789',
        role: 'user',
      },
    ]);
    console.log(`👤  Created ${users.length} users`);

    // ── 3. Create UserProfiles (1:1 with User) ────────────────────
    const profiles = await UserProfile.insertMany([
      {
        user: users[0]._id,       // FK → manirudh
        bio: 'Full-stack developer interning at DecodeLabs. Building cool stuff.',
        avatarUrl: 'https://api.dicebear.com/7.x/initials/svg?seed=MR',
        age: 21,
        location: 'Hyderabad, India',
      },
      {
        user: users[1]._id,       // FK → janedoe
        bio: 'Frontend enthusiast who loves clean UI.',
        avatarUrl: 'https://api.dicebear.com/7.x/initials/svg?seed=JD',
        age: 24,
        location: 'Mumbai, India',
      },
      {
        user: users[2]._id,       // FK → alexdev
        bio: 'Backend engineer specializing in Node.js and databases.',
        avatarUrl: 'https://api.dicebear.com/7.x/initials/svg?seed=AD',
        age: 22,
        location: 'Bangalore, India',
      },
    ]);
    console.log(`📋  Created ${profiles.length} user profiles`);

    // ── 4. Create Tasks (1:M with User, M:M with Tags) ────────────
    const tasks = await Task.insertMany([
      {
        title: 'Set up MongoDB connection',
        description: 'Configure Mongoose and connect to MongoDB Atlas with env variables.',
        status: 'completed',
        priority: 'high',
        dueDate: new Date('2026-06-20'),
        user: users[0]._id,                              // FK → manirudh
        tags: [tags[0]._id, tags[1]._id],                // M:M → bug, feature
      },
      {
        title: 'Design User schema with validation',
        description: 'Create Mongoose schema with required, unique, and custom validators.',
        status: 'completed',
        priority: 'high',
        dueDate: new Date('2026-06-22'),
        user: users[0]._id,
        tags: [tags[3]._id, tags[1]._id],                // M:M → documentation, feature
      },
      {
        title: 'Implement Task CRUD API',
        description: 'Build full REST API for tasks: POST, GET, PUT, DELETE.',
        status: 'in_progress',
        priority: 'high',
        dueDate: new Date('2026-06-25'),
        user: users[0]._id,
        tags: [tags[1]._id, tags[2]._id],                // M:M → feature, urgent
      },
      {
        title: 'Write README documentation',
        description: 'Document API endpoints, schema design, and setup instructions.',
        status: 'pending',
        priority: 'medium',
        dueDate: new Date('2026-06-28'),
        user: users[0]._id,
        tags: [tags[3]._id],                              // M:M → documentation
      },
      {
        title: 'Review PR for auth module',
        description: 'Review the authentication module pull request from the team.',
        status: 'pending',
        priority: 'low',
        dueDate: new Date('2026-06-30'),
        user: users[1]._id,                               // FK → janedoe
        tags: [tags[4]._id],                               // M:M → refactor
      },
      {
        title: 'Fix login page CSS bug',
        description: 'The login form overflows on mobile viewport widths.',
        status: 'in_progress',
        priority: 'medium',
        dueDate: new Date('2026-06-26'),
        user: users[1]._id,
        tags: [tags[0]._id, tags[2]._id],                 // M:M → bug, urgent
      },
      {
        title: 'Optimize database queries',
        description: 'Add proper indexes and review N+1 query patterns.',
        status: 'pending',
        priority: 'high',
        dueDate: new Date('2026-07-05'),
        user: users[2]._id,                               // FK → alexdev
        tags: [tags[4]._id, tags[1]._id],                 // M:M → refactor, feature
      },
    ]);
    console.log(`✅  Created ${tasks.length} tasks`);

    // ── Summary ────────────────────────────────────────────────────
    console.log(`
  ╔══════════════════════════════════════════════════════════╗
  ║  🌱 Database seeded successfully!                       ║
  ║                                                          ║
  ║  Tags:          ${tags.length}                                       ║
  ║  Users:         ${users.length}                                       ║
  ║  User Profiles: ${profiles.length}  (1:1 with Users)                  ║
  ║  Tasks:         ${tasks.length}  (1:M with Users, M:M with Tags)     ║
  ╚══════════════════════════════════════════════════════════╝
    `);
  } catch (error) {
    console.error('❌  Seeding failed:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('🔌  Disconnected from MongoDB');
  }
};

seedDatabase();
