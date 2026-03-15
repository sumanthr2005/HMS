const client = require('prom-client');

const register = new client.Registry();
client.collectDefaultMetrics({ register });

const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register],
});

function registerMetrics(app) {
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      const duration = (Date.now() - start) / 1000;
      httpRequestDuration.observe(
        { method: req.method, route: req.route?.path || req.path, status_code: res.statusCode },
        duration
      );
    });
    next();
  });
}

function metricsMiddleware(req, res) {
  res.setHeader('Content-Type', register.contentType);
  register.metrics().then((data) => res.send(data)).catch((err) => res.status(500).send(err));
}

module.exports = { registerMetrics, metricsMiddleware };
