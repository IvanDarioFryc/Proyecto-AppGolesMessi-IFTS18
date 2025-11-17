const sql = require('mssql');

const dbConfig = {
  user: 'nodejs_user',
  password: 'TuPassword123',
  server: 'DESKTOP-SLDSHO6\\SQLEXPRESS',
  database: 'Goles_Messi',
  options: {
    encrypt: false,
    trustServerCertificate: true
  }
};

async function getConnection() {
  try {
    const pool = await sql.connect(dbConfig);
    console.log('✅ Conexión exitosa a la base de datos');
    return pool;
  } catch (err) {
    console.error('❌ Error al conectar a la base de datos:', err);
    return null;
  }
}

module.exports = dbConfig;