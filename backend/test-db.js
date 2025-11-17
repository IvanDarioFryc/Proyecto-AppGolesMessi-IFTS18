import { getConnection } from './db.js';

async function testConnection() {
  const pool = await getConnection();
  if (!pool) {
    throw new Error('No se pudo obtener el pool de conexión');
  }

  try {
    const result = await pool.request().query('SELECT 1 AS Resultado');
    console.log('✅ Prueba exitosa. Resultado de la consulta:', result.recordset);
  } catch (err) {
    console.error('❌ Error durante la prueba:', err);
  }
}

testConnection();