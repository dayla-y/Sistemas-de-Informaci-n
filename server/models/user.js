import { pool } from '../config/db.js'

export const UserModel = {
    async create({ name, email, password, role = 'usuario_normal' }) {
        const [result] = await pool.query(
            'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
            [name, email, password, role]
        );
        return { id: result.insertId, name, email, role };
    },

    async findByEmail(email) {
        const [rows] = await pool.query(
            'SELECT * FROM users WHERE email = ? LIMIT 1',
            [email]
        );
        return rows[0] || null;
    },

    async findById(id) {
        const [rows] = await pool.query(
            'SELECT id, name, email, role FROM users WHERE id = ? LIMIT 1',
            [id]
        );
        return rows[0] || null;
    },

    async updateName(id, name) {
        await pool.query('UPDATE users SET name = ? WHERE id = ?', [name, id]);
        return { id, name };
    },

    async updatePassword(id, hashedPassword) {
        await pool.query('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, id]);
    },
};