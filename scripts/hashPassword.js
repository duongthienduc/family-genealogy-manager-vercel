import bcrypt from 'bcryptjs';

const password = process.argv[2];

if (!password) {
  console.error('Please provide a password to hash.');
  console.error('Usage: node scripts/hashPassword.js <password>');
  process.exit(1);
}

// Generate a salt and hash the password
const salt = await bcrypt.genSalt(10);
const hash = await bcrypt.hash(password, salt);

console.log('\n--- Password Hash Generator ---');
console.log(`Password: ${password}`);
console.log(`Hash:     ${hash}`);
console.log('-------------------------------');
console.log('Run this SQL in your Neon Console to create the user:');
console.log(`\nINSERT INTO auth_users (username, password_hash, role) VALUES ('admin', '${hash}', 'ADMIN');\n`);
