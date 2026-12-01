#!/usr/bin/env node
import { hashPassword } from '../worker/lib/crypto.js';

const [, , email, password, name = 'Store Admin'] = process.argv;

if (!email || !password) {
  console.error('Usage: node scripts/create-admin-sql.mjs <email> <password> [name]');
  process.exit(1);
}

const hash = await hashPassword(password);
const safeEmail = email.trim().toLowerCase().replace(/'/g, "''");
const safeName = name.trim().replace(/'/g, "''");

console.log(
  `INSERT INTO admin_users (email, name, password_hash, role, is_active) `
  + `VALUES ('${safeEmail}', '${safeName}', '${hash}', 'ADMIN', 1) `
  + `ON CONFLICT(email) DO UPDATE SET name = excluded.name, password_hash = excluded.password_hash, is_active = 1;`
);
