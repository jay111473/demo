const memoize = (fn, options = {}) => {
  const { ttl = 60000, maxSize = 100 } = options;
  const cache = new Map();
  const timestamps = new Map();

  return async (...args) => {
    const key = JSON.stringify(args);
    const now = Date.now();

    if (cache.has(key)) {
      const timestamp = timestamps.get(key);
      if (now - timestamp < ttl) {
        console.log('Memory cache hit:', key.substring(0, 50));
        return cache.get(key);
      } else {
        cache.delete(key);
        timestamps.delete(key);
      }
    }

    const result = await fn(...args);

    if (cache.size >= maxSize) {
      const firstKey = cache.keys().next().value;
      cache.delete(firstKey);
      timestamps.delete(firstKey);
    }

    cache.set(key, result);
    timestamps.set(key, now);

    return result;
  };
};

const batchFetch = (fetchFn, options = {}) => {
  const { maxBatchSize = 50, delay = 10 } = options;
  let batch = [];
  let timeoutId = null;

  const processBatch = async () => {
    if (batch.length === 0) return;

    const currentBatch = batch;
    batch = [];

    const ids = currentBatch.map(item => item.id);

    try {
      const results = await fetchFn(ids);

      currentBatch.forEach(item => {
        const result = results.find(r => r.id === item.id);
        if (result) {
          item.resolve(result);
        } else {
          item.reject(new Error(`Item ${item.id} not found`));
        }
      });
    } catch (error) {
      currentBatch.forEach(item => item.reject(error));
    }
  };

  return (id) => {
    return new Promise((resolve, reject) => {
      batch.push({ id, resolve, reject });

      if (batch.length >= maxBatchSize) {
        if (timeoutId) clearTimeout(timeoutId);
        processBatch();
      } else {
        if (timeoutId) clearTimeout(timeoutId);
        timeoutId = setTimeout(processBatch, delay);
      }
    });
  };
};

const debounce = (fn, delay = 300) => {
  let timeoutId = null;

  return (...args) => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    return new Promise((resolve, reject) => {
      timeoutId = setTimeout(async () => {
        try {
          const result = await fn(...args);
          resolve(result);
        } catch (error) {
          reject(error);
        }
      }, delay);
    });
  };
};

const throttle = (fn, limit = 1000) => {
  let inThrottle = false;

  return async (...args) => {
    if (!inThrottle) {
      inThrottle = true;
      const result = await fn(...args);
      setTimeout(() => {
        inThrottle = false;
      }, limit);
      return result;
    }
  };
};

module.exports = {
  memoize,
  batchFetch,
  debounce,
  throttle
};
