import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserModel } from '../models/user.js';
import { pool } from '../config/db.js';

const COOKIE_OPTIONS = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 1000 * 60 * 60 * 2
};

// POST /users/register
export const register = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ message: 'Todos los campos son obligatorios' });
        }
        if (password.length < 6) {
            return res.status(400).json({ message: 'La contraseña debe tener al menos 6 caracteres' });
        }

        const exists = await UserModel.findByEmail(email);
        if (exists) {
            return res.status(409).json({ message: 'El email ya está registrado' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await UserModel.create({ name, email, password: hashedPassword });

        const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role || 'usuario_normal' },
        process.env.JWT_SECRET,
        { expiresIn: '2h' }
        );

        res.cookie('token', token, COOKIE_OPTIONS);
        return res.status(201).json({ message: 'Usuario registrado', user });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Error en el servidor' });
    }
};

// POST /users/login
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: 'Email y contraseña requeridos' });
        }

        const user = await UserModel.findByEmail(email);
        if (!user) {
            return res.status(401).json({ message: 'Credenciales inválidas' });
        }

        const match = await bcrypt.compare(password, user.password);
        if (!match) {
            return res.status(401).json({ message: 'Credenciales inválidas' });
        }

        const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: '2h' }
        );

        res.cookie('token', token, COOKIE_OPTIONS);

        return res.json({
        message: 'Login exitoso',
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Error en el servidor' });
    }
};

// POST /users/logout
export const logout = (req, res) => {
    res.clearCookie('token', { ...COOKIE_OPTIONS, maxAge: 0 });
    return res.json({ message: 'Sesión cerrada' });
};

// GET /users/me  (ruta protegida)
export const getMe = async (req, res) => {
    try {
        const user = await UserModel.findById(req.user.id);
        if (!user) return res.status(404).json({ message: 'Usuario no encontrado' });
        return res.json({ user });
    } catch (err) {
        return res.status(500).json({ message: 'Error en el servidor' });
    }
};

// PUT /users/me  (protegida) — actualizar nombre
export const updateProfile = async (req, res) => {
    try {
        const { name } = req.body;
        if (!name || !name.trim()) {
            return res.status(400).json({ message: 'El nombre es obligatorio' });
        }

        const updated = await UserModel.updateName(req.user.id, name.trim());
        const user = await UserModel.findById(req.user.id);
        return res.json({ message: 'Perfil actualizado', user });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Error en el servidor' });
    }
};

// PUT /users/me/password  (protegida) — cambiar contraseña
export const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ message: 'Todos los campos son obligatorios' });
        }
        if (newPassword.length < 6) {
            return res.status(400).json({ message: 'La nueva contraseña debe tener al menos 6 caracteres' });
        }

        const user = await UserModel.findByEmail(req.user.email);
        if (!user) return res.status(404).json({ message: 'Usuario no encontrado' });

        const match = await bcrypt.compare(currentPassword, user.password);
        if (!match) {
            return res.status(401).json({ message: 'Contraseña actual incorrecta' });
        }

        const hashed = await bcrypt.hash(newPassword, 10);
        await UserModel.updatePassword(user.id, hashed);

        return res.json({ message: 'Contraseña actualizada' });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Error en el servidor' });
    }
};

export const listUsers = async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, email, role FROM users ORDER BY id'
    );
    return res.json({ users: rows });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

export const updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    const valid = ['admin', 'enfermeria', 'cuidador', 'usuario_normal'];
    if (!valid.includes(role)) {
      return res.status(400).json({ message: 'Rol inválido' });
    }

    // Evita que un admin se quite a sí mismo el rol admin por accidente
    if (Number(req.params.id) === req.user.id && role !== 'admin') {
      return res.status(400).json({
        message: 'No puedes cambiar tu propio rol de administrador',
      });
    }

    const [result] = await pool.query(
      'UPDATE users SET role = ? WHERE id = ?',
      [role, req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }
    return res.json({ message: 'Rol actualizado' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};