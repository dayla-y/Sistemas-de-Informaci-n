import dotenv from 'dotenv';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';


import userRoutes from './routes/userRoutes.js';
import { testConnection, pool} from './config/db.js';

dotenv.config();

// Orígenes permitidos
const allowedOrigins = ['http://localhost:5173'];

const app = express();

// Middlewares globales
app.use(cors({
  origin: allowedOrigins,
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.set('view engine', 'ejs');

// Rutas
app.get('/', (req, res) =>
  res.send(`API funcionando, la base de datos usada es ${process.env.DB_DATABASE}`)
);

app.use('/api/users', userRoutes);

// 404
app.use((req, res) => res.status(404).json({ message: 'Ruta no encontrada' }));

const PORT = process.env.PORT || 3000;
async function startServer() {
  try {
    await testConnection();

    app.listen(PORT, () => {
      console.log(`Servidor corriendo en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Error al iniciar el servidor:', error);
  }
}

startServer();