import dotenv from 'dotenv';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';

import { testConnection, pool} from './config/db.js';


import userRoutes from './routes/userRoutes.js';
import childRoutes from './routes/childRoutes.js';
import preRoutes from './routes/preinscriptionRoutes.js';
import supplyRoutes from './routes/supplyRoutes.js';
import ageCategoryRoutes from './routes/ageCategoryRoutes.js';
import schoolCycleRoutes from './routes/schoolCycleRoutes.js';
import classroomRoutes from './routes/classroomRoutes.js';
import classroomChangeRequestRoutes from './routes/classroomChangeRequestRoutes.js';
import attendanceRoutes from './routes/attendanceRoutes.js';
import justificationRoutes from './routes/justificationRoutes.js';
import activityRoutes from './routes/activityRoutes.js';
import feedingRoutes from './routes/feedingRoutes.js';
import {
  medicationRouter,
  doseRouter,
  nursingReportRouter,
} from './routes/medicationFollowupRoutes.js';
import adminReportRoutes from './routes/adminReportRoutes.js';
import {
  nursingRouter,
  incidentsRouter,
  anthropometricsRouter
} from './routes/nursingRoutes.js';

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
app.use('/api/children', childRoutes);
app.use('/api/preinscriptions', preRoutes);
app.use('/api/supplies', supplyRoutes);
app.use('/api/age-categories', ageCategoryRoutes);
app.use('/api/cycles', schoolCycleRoutes);
app.use('/api/classrooms', classroomRoutes);
app.use('/api/classroom-change-requests', classroomChangeRequestRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/justifications', justificationRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/feeding', feedingRoutes);
app.use('/api/medications', medicationRouter);
app.use('/api/medication-doses', doseRouter);
app.use('/api/nursing-reports', nursingReportRouter);
app.use('/api/admin-reports', adminReportRoutes);
app.use('/api/nursing', nursingRouter);
app.use('/api/incidents', incidentsRouter);
app.use('/api/anthropometrics', anthropometricsRouter);

// 404
app.use((req, res) => res.status(404).json({ message: 'Puro pitooooooo' }));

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