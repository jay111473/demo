const redis = require('redis');

let client = null;
let isConnected = false;

const initializeCache = async () => {
  if (client) {
    return client;
  }

  client = redis.createClient({
    socket: {
      host: process.env.REDIS_HOST || 'localhost',
      port: process.env.REDIS_PORT || 6379,
      reconnectStrategy: (retries) => {
        if (retries > 10) {
          return new Error('Redis connection failed after 10 retries');
        }
        return Math.min(retries * 100, 3000);
      }
    }
  });

  client.on('error', (err) => {
    console.error('Redis Client Error:', err);
    isConnected = false;
  });

  client.on('connect', () => {
    console.log('Redis Client Connected');
    isConnected = true;
  });

  try {
    await client.connect();
    return client;
  } catch (error) {
    console.error('Failed to connect to Redis:', error);
    client = null;
    isConnected = false;
    return null;
  }
};

const get = async (key) => {
  if (!isConnected || !client) {
    return null;
  }

  try {
    const value = await client.get(key);
    return value ? JSON.parse(value) : null;
  } catch (error) {
    console.error('Cache get error:', error);
    return null;
  }
};

const set = async (key, value, ttl = 3600) => {
  if (!isConnected || !client) {
    return false;
  }

  try {
    await client.setEx(key, ttl, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error('Cache set error:', error);
    return false;
  }
};

const del = async (key) => {
  if (!isConnected || !client) {
    return false;
  }

  try {
    await client.del(key);
    return true;
  } catch (error) {
    console.error('Cache delete error:', error);
    return false;
  }
};

const flush = async () => {
  if (!isConnected || !client) {
    return false;
  }

  try {
    await client.flushAll();
    return true;
  } catch (error) {
    console.error('Cache flush error:', error);
    return false;
  }
};

module.exports = {
  initializeCache,
  get,
  set,
  del,
  flush
};
