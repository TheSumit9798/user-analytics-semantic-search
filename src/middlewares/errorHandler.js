// Centralized error handler. Any controller that calls next(error)
// (instead of handling the error itself) ends up here, so we have one
// consistent place that decides the response shape for failures.
// This must be registered LAST in app.js — Express identifies it as an
// error handler because it takes 4 arguments (err, req, res, next).
const errorHandler = (err, req, res, next) => {
  console.error(err.stack);

  const statusCode = err.statusCode || 500;

  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
};

module.exports = errorHandler;
