const express = require('express');
const routes = require('./routes');
const errorHandler = require('./middlewares/errorHandler');

const app = express();

// Parses incoming JSON request bodies into req.body
app.use(express.json());

// Simple health check / landing route
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'User Analytics + Semantic Search API is running',
  });
});

app.use('/', routes);

// 404 handler for any route that doesn't match
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
  });
});

// Error handler must be the LAST middleware registered
app.use(errorHandler);

module.exports = app;
