const express = require('express');
const router = express.Router();
const db = require('../database');
const cacheMiddleware = require('../middleware/cache');

router.get('/', cacheMiddleware(300), async (req, res) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    const offset = (page - 1) * limit;

    let queryText = `
      SELECT
        u.id,
        u.username,
        u.email,
        u.created_at,
        COUNT(p.id) as post_count
      FROM users u
      LEFT JOIN posts p ON u.id = p.user_id
    `;

    const params = [];

    if (search) {
      queryText += ` WHERE u.username ILIKE $1 OR u.email ILIKE $1`;
      params.push(`%${search}%`);
    }

    queryText += ` GROUP BY u.id, u.username, u.email, u.created_at`;
    queryText += ` ORDER BY u.created_at DESC`;
    queryText += ` LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;

    params.push(limit, offset);

    const result = await db.query(queryText, params);

    const countQuery = search
      ? `SELECT COUNT(*) FROM users WHERE username ILIKE $1 OR email ILIKE $1`
      : `SELECT COUNT(*) FROM users`;

    const countParams = search ? [`%${search}%`] : [];
    const countResult = await db.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);

    res.json({
      data: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', cacheMiddleware(600), async (req, res) => {
  try {
    const { id } = req.params;

    const userQuery = `
      SELECT
        u.id,
        u.username,
        u.email,
        u.created_at,
        u.bio,
        COUNT(DISTINCT p.id) as post_count,
        COUNT(DISTINCT f.follower_id) as follower_count
      FROM users u
      LEFT JOIN posts p ON u.id = p.user_id
      LEFT JOIN followers f ON u.id = f.following_id
      WHERE u.id = $1
      GROUP BY u.id, u.username, u.email, u.created_at, u.bio
    `;

    const result = await db.query(userQuery, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id/posts', cacheMiddleware(180), async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const postsQuery = `
      SELECT
        p.id,
        p.title,
        p.content,
        p.created_at,
        COUNT(DISTINCT c.id) as comment_count,
        COUNT(DISTINCT l.id) as like_count
      FROM posts p
      LEFT JOIN comments c ON p.id = c.post_id
      LEFT JOIN likes l ON p.id = l.post_id
      WHERE p.user_id = $1
      GROUP BY p.id, p.title, p.content, p.created_at
      ORDER BY p.created_at DESC
      LIMIT $2 OFFSET $3
    `;

    const result = await db.query(postsQuery, [id, limit, offset]);

    res.json({
      data: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Error fetching user posts:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { username, email, password, bio } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const insertQuery = `
      INSERT INTO users (username, email, password, bio, created_at)
      VALUES ($1, $2, $3, $4, NOW())
      RETURNING id, username, email, created_at
    `;

    const result = await db.query(insertQuery, [username, email, password, bio]);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
