import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import apiRouter from './routes/index.js';
import { errorHandler } from './middleware/error.middleware.js';
import appointmentRouter from './modules/appointments/appointment.routes.js';
import reviewRouter from './modules/reviews/review.routes.js';
import notificationRouter from './modules/notifications/notification.routes.js';
import adminRouter from './modules/admin/admin.routes.js';
import kycRouter from './modules/kyc/kyc.routes.js';
import inviteRouter from './modules/invites/invite.routes.js';

const app = express();

// Security and utility middleware
app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health Check API
app.get('/api/v1/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Real Estate Platform API is running smoothly',
    timestamp: new Date().toISOString(),
  });
});

// Mount Master API v1 Routes
app.use('/api/v1', apiRouter);
app.use('/api/v1/appointments', appointmentRouter);
app.use('/api/v1/reviews', reviewRouter);
app.use('/api/v1/notifications', notificationRouter);
app.use('/api/v1/admin', adminRouter);
app.use('/api/v1/kyc', kycRouter);
app.use('/api/v1/invites', inviteRouter);

// Centralized Error Handling Middleware
app.use(errorHandler);

export default app;