import dotenv from 'dotenv';
import connectDB from '../config/db.js';
import Admin from '../models/Admin.js';

dotenv.config();

const seedAdmin = async () => {
  await connectDB();
  const email = process.env.INITIAL_ADMIN_EMAIL || 'admin@tarunkirana.com';
  const password = process.env.INITIAL_ADMIN_PASSWORD || 'Admin@12345';
  const name = process.env.INITIAL_ADMIN_NAME || 'Tarun Admin';

  const existing = await Admin.findOne({ email: email.toLowerCase() });
  if (existing) {
    console.log(`Admin already exists: ${existing.email}`);
    process.exit(0);
  }

  await Admin.create({
    name,
    email,
    password,
    role: 'admin',
  });

  console.log(`Initial admin created successfully: ${email}`);
  process.exit(0);
};

seedAdmin().catch((err) => {
  console.error('Failed to seed admin:', err);
  process.exit(1);
});
