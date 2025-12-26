const performanceMonitor = (req, res, next) => {
  const start = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - start;
    const { method, originalUrl, ip } = req;
    const { statusCode } = res;

    console.log({
      timestamp: new Date().toISOString(),
      method,
      url: originalUrl,
      statusCode,
      duration: `${duration}ms`,
      ip
    });

    if (duration > 1000) {
      console.warn(`Slow request detected: ${method} ${originalUrl} took ${duration}ms`);
    }
  });

  next();
};

module.exports = performanceMonitor;
