import dotenv from 'dotenv';
dotenv.config();

import app from './app.js';
import connectDB from './config/db.js';
import { startSlaRefundScheduler } from '../jobs/slaRefund.job.js';

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  startSlaRefundScheduler();

  app.listen(PORT, () => {
    console.log(`[Server] Running in ${process.env.NODE_ENV} mode on port ${PORT}`);
  });
};

startServer();