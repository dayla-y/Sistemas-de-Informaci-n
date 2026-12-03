import env from 'dotenv';
import mysql from 'mysql2/promise';

env.config();

console.log('🔌 Conectando a MySQL en', process.env.DB_HOST, ':', process.env.DB_PORT);

export const dbConfig = {
  host: process.env.DB_HOST || '127.0.0.1',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'Towalbk',
  port: Number(process.env.DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 30000,
  timezone: '-06:00',
  dateStrings: true
};

export const pool = mysql.createPool(dbConfig);

export async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('✅ Conexión a MySQL exitosa!');
    connection.release();
  } catch (err) {
    console.error('❌ Puro pito:', err.message);
    throw err;
  }
}