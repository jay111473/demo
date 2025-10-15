const cache = require('../cache');

const cacheMiddleware = (ttl = 3600) => {
  return async (req, res, next) => {
    if (req.method !== 'GET') {
      return next();
    }

    const key = `cache:${req.originalUrl || req.url}`;

    try {
      const cachedResponse = await cache.get(key);

      if (cachedResponse) {
        console.log('Cache hit:', key);
        return res.json(cachedResponse);
      }

      console.log('Cache miss:', key);

      const originalJson = res.json.bind(res);
      res.json = (data) => {
        cache.set(key, data, ttl).catch(err => {
          console.error('Failed to cache response:', err);
        });
        return originalJson(data);
      };

      next();
    } catch (error) {
      console.error('Cache middleware error:', error);
      next();
    }
  };
};

module.exports = cacheMiddleware;
