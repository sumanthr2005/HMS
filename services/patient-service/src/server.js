const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const patientRoutes = require('./routes/patient.routes');
const { registerMetrics, metricsMiddleware } = require('./middleware/metrics');

const PORT = process.env.PORT || 3002;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/medops';

const app = express();
app.use(cors({ origin: '*' }));
app.use(express.json());

registerMetrics(app);
app.use('/patients', patientRoutes);
app.get('/health', (req, res) => res.json({ status: 'ok', service: 'patient-service' }));
app.get('/metrics', metricsMiddleware);

async function start() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Patient service connected to MongoDB');
    app.listen(PORT, '0.0.0.0', () => console.log(`Patient service listening on port ${PORT}`));
  } catch (err) {
    console.error('Failed to start patient service:', err);
    process.exit(1);
  }
}

start();
