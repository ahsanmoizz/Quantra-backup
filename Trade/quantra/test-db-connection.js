const { PrismaClient } = require('@prisma/client');

async function testConnection() {
  console.log('Testing database connection...');
  console.log('DATABASE_URL:', process.env.DATABASE_URL);

  const prisma = new PrismaClient({
    log: ['query', 'info', 'warn', 'error'],
  });

  try {
    // Try to connect
    await prisma.$connect();
    console.log('✅ Database connection successful!');

    // Try a simple query
    const result = await prisma.$queryRaw`SELECT version()`;
    console.log('✅ Database version:', result[0]?.version || 'Unknown');

    // Check if migrations have been applied
    const tables = await prisma.$queryRaw`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
    `;

    console.log(`✅ Found ${tables.length} tables in database`);

    if (tables.length > 0) {
      console.log('Tables found:');
      tables.forEach(table => console.log(`  - ${table.table_name}`));
    }

    await prisma.$disconnect();
    return true;

  } catch (error) {
    console.error('❌ Database connection failed:', error.message);

    if (error.code === 'P1001') {
      console.log('\n🔧 Troubleshooting steps:');
      console.log('1. Make sure PostgreSQL is running:');
      console.log('   Windows: Check Services (services.msc) for "PostgreSQL"');
      console.log('   Linux/Mac: Run "sudo systemctl status postgresql"');
      console.log('\n2. Check PostgreSQL credentials:');
      console.log('   Default: postgres/password');
      console.log('   Update .env file if different');
      console.log('\n3. Verify PostgreSQL port (default: 5432)');
      console.log('\n4. Create database if it doesn\'t exist:');
      console.log('   psql -U postgres');
      console.log('   CREATE DATABASE quantra_db;');
    }

    return false;
  }
}

// Run the test
testConnection().then(success => {
  process.exit(success ? 0 : 1);
});