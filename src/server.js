if (process.env.NODE_ENV === 'development') {
  console.log('Starting server.js...');
}
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const fs = require('fs');
const { errorHandler, notFound } = require('./middleware/errorHandler');

// Load environment variables
if (process.env.NODE_ENV === 'production') {
  dotenv.config({ path: '.env.production' });
} else {
  dotenv.config();
}

// Initialize express app
const app = express();

// Middleware
const allowedOrigins = process.env.CORS_ALLOWED_ORIGINS
  ? process.env.CORS_ALLOWED_ORIGINS.split(',').map(s => s.trim())
  : '*';
app.use(cors({
  origin: allowedOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Financial-Year']
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const { run: runInDbContext, getDbNameForFY, cacheFYs } = require('./utils/dbContext');

// Populates initial financial year cache on startup
cacheFYs();

// Global middleware to handle financial year database switching context.
// Accounting tables (payments, receipts, journal) always live in the MASTER db
// so we skip the context switch for those routes.
// Customer-facing routes also use the master TVL database directly.
const MASTER_ONLY_PATHS = [
  '/api/payments',
  '/api/receipts',
  '/api/journal',
  '/api/contra',
  '/api/accounting',
  '/api/profile',
  '/api/auth',       // Auth is always master DB
  '/api/security',
  '/api/session',
];
app.use(async (req, res, next) => {
  const fy = req.header('X-Financial-Year');
  if (fy) {
    const isMasterOnly = MASTER_ONLY_PATHS.some(p => req.path.startsWith(p));
    if (!isMasterOnly) {
      try {
        const dbName = await getDbNameForFY(fy);
        if (dbName) {
          return runInDbContext(dbName, next);
        }
      } catch (err) {
        console.error('Error resolving database name for financial year:', err.message);
      }
    }
  }
  next();
});

// Universal audit middleware — attaches req.audit helpers for forensic logging
const auditMiddleware = require('./middleware/auditMiddleware');
app.use(auditMiddleware.attach);

// Log all requests (development only)
app.use((req, res, next) => {
  if (process.env.NODE_ENV === 'development') {
    console.log(`Incoming request: ${req.method} ${req.url}`);
  }
  next();
});

// Serve static files from public directory
app.use(express.static('public'));

// Routes
app.get('/', (req, res) => {
  if (process.env.NODE_ENV === 'development') {
    console.log('Root route called');
  }
  res.redirect('/demo-portals.html');
});

// Import models to ensure associations are initialized
require('./models');

// Import routes
const authRoutes = require('./routes/authRoutes');
const sessionRoutes = require('./routes/sessionRoutes');
const travelPlanRoutes = require('./routes/travelPlanRoutes');
const reportRoutes = require('./routes/reportRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const debugRoutes = require('./routes/debugRoutes');
const permissionRoutes = require('./routes/permissionRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const contraRoutes = require('./routes/contraRoutes');
const receiptRoutes = require('./routes/receiptRoutes');
const creditDebitNoteRoutes = require('./routes/creditDebitNoteRoutes');
const journalRoutes = require('./routes/journalRoutes');
const employeeRoutes = require('./routes/employeeRoutes');
const employeeBookingRoutes = require('./routes/employeeBookingRoutes');
const employeePaymentRoutes = require('./routes/employeePaymentRoutes');
const employeeBillingRoutes = require('./routes/employeeBillingRoutes');
const customerRoutes = require('./routes/customerRoutes');
const employeeCustomerRoutes = require('./routes/employeeCustomerRoutes');
const masterPassengerRoutes = require('./routes/masterPassengerRoutes');
const masterPassengerListRoutes = require('./routes/masterPassengerListRoutes');
const auditRoutes = require('./routes/auditRoutes');
const configRoutes = require('./routes/configRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const searchRoutes = require('./routes/searchRoutes');
const statisticsRoutes = require('./routes/statisticsRoutes');
const stationRoutes = require('./routes/stationRoutes');
const trainRoutes = require('./routes/trainRoutes');
const companyRoutes = require('./routes/companyRoutes');
const userRoutes = require('./routes/userRoutes');
const securityRoutes = require('./routes/securityRoutes');
const billingRoutes = require('./routes/billingRoutes');
const adminRoutes = require('./routes/adminRoutes');
const profileRoutes = require('./routes/profileRoutes');
const accountingRoutes = require('./routes/accountingRoutes');
const passengerRoutes = require('./routes/passengerRoutes');
const healthRoutes = require('./routes/healthRoutes');
const stationBoyRoutes = require('./routes/stationBoyRoutes');
const reconciliationRoutes = require('./routes/reconciliationRoutes');

// Use routes
if (process.env.NODE_ENV === 'development') {
  console.log('Registering auth routes');
}
app.use('/api/auth', authRoutes);
app.use('/api/session', sessionRoutes);
app.use('/api/security', securityRoutes);
if (process.env.NODE_ENV === 'development') {
  console.log('Auth routes registered');
}
app.use('/api/travel-plans', travelPlanRoutes);
app.use('/api/reports', reportRoutes);
if (process.env.NODE_ENV === 'development') {
  app.use('/api/debug', debugRoutes);
}
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/permissions', permissionRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/contra', contraRoutes);
app.use('/api/receipts', receiptRoutes);
app.use('/api/notes', creditDebitNoteRoutes);
app.use('/api/journal', journalRoutes);
// Employee booking, payment, billing, and customer routes - separate access for employees
app.use('/api/employee/bookings', employeeBookingRoutes);
app.use('/api/employee/payments', employeePaymentRoutes);
app.use('/api/employee/billing', employeeBillingRoutes);
app.use('/api/employee/customers', employeeCustomerRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/employee', employeeRoutes); // Employee dashboard routes
// Customer portal routes - removed /api/customers to avoid conflicts
// IMPORTANT: Register specific routes BEFORE general routes to avoid conflicts
app.use('/api/customer/master-passengers', masterPassengerRoutes); // Master passenger routes (cmpXmasterpassenger)
app.use('/api/customer/master-list', masterPassengerListRoutes); // Master passenger list routes (mlXmasterlist)
app.use('/api/customer', customerRoutes); // Customer portal routes
app.get('/api/customers/:id/ledger', require('./middleware/authMiddleware'), require('./controllers/customerController').getCustomerLedger);
app.get('/api/customers/:id/ledger/pdf', require('./middleware/authMiddleware'), require('./controllers/customerController').getCustomerLedgerPdf);
app.use('/api/audit', auditRoutes);
app.use('/api/config', configRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/statistics', statisticsRoutes);
app.use('/api/reconciliation', reconciliationRoutes);
app.use('/api/stations', stationRoutes);
app.use('/api/trains', trainRoutes);
app.use('/api/company', companyRoutes);
app.use('/api/users', userRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/accounting', accountingRoutes);
app.use('/api/passengers', passengerRoutes);
app.use('/api/health', healthRoutes);
const pnrRoutes = require('./routes/pnrRoutes');
const serviceChargeRoutes = require('./routes/serviceChargeRoutes');
app.use('/api/station-boys', stationBoyRoutes);
app.use('/api/pnrs', pnrRoutes);
app.use('/api/service-charge', serviceChargeRoutes);

// 404 handler
app.use(notFound);

// Error handler
app.use(errorHandler);

// Database connection
const { connectDB } = require('../config/db');
const QueryPerformance = require('./services/queryPerformance');

// Connect to database and start server
connectDB().then(async () => {
  // Synchronize database schemas (creating missing tables safely)
  try {
    const { sequelize, sequelizeTVL } = require('./models');
    console.log('🔄 Synchronizing database schemas (force: false, alter: false)...');
    await sequelize.sync({ alter: false, force: false });
    await sequelizeTVL.sync({ alter: false, force: false });
    console.log('✅ Database schemas synchronized successfully!');
  } catch (syncErr) {
    console.error('⚠️  Failed to synchronize database schemas:', syncErr);
  }

  // Initialize query performance optimizations
  try {
    await QueryPerformance.initialize();
    console.log('✅ Query Performance Optimizations initialized');
  } catch (error) {
    console.error('⚠️  Failed to initialize Query Performance Optimizations:', error);
    // Continue startup even if performance optimizations fail
  }
  console.log('Database connection established');

  // Schedule nightly financial ledger integrity checks
  try {
    const { runValidation } = require('./scripts/nightly-validation');
    setTimeout(runValidation, 10000); // Run check 10 seconds after server startup
    setInterval(runValidation, 24 * 60 * 60 * 1000); // Run check every 24 hours
  } catch (scheduleErr) {
    console.error('Failed to schedule nightly integrity checks:', scheduleErr.message);
  }

  const PORT = process.env.PORT || 5004;

  let server;
  if (process.env.HTTPS === 'true' && process.env.SSL_KEY && process.env.SSL_CERT) {
    const https = require('https');
    const sslOptions = {
      key: fs.readFileSync(process.env.SSL_KEY),
      cert: fs.readFileSync(process.env.SSL_CERT)
    };
    server = https.createServer(sslOptions, app);
    server.listen(PORT, () => {
      console.log(`HTTPS server running on port ${PORT}`);
    });
  } else {
    server = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  }

  // Initialize Socket.IO
  const { Server } = require('socket.io');
  const io = new Server(server, {
    cors: {
      origin: process.env.CORS_ALLOWED_ORIGINS
        ? process.env.CORS_ALLOWED_ORIGINS.split(',').map(s => s.trim())
        : '*',
      methods: ["GET", "POST"]
    }
  });

  // Initialize Real-Time Service
  const RealTimeService = require('./services/realTimeService');
  RealTimeService.init(io);

  // Initialize PNR Sync Cron Jobs
  const { initCronJobs } = require('./jobs/cronJobs');
  initCronJobs();

  server.on('listening', () => {
    const address = server.address();
    console.log(`Server is listening on:`, address);
  });

  server.on('error', (error) => {
    console.error('Server error:', error);
    if (error.code === 'EADDRINUSE') {
      console.error('❌ EADDRINUSE: Port is already in use. Exiting process...');
      process.exit(1);
    }
  });
})
  .catch((error) => {
    console.error('Failed to connect to database:', error);
    process.exit(1);
  });