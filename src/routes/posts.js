const express = require('express');
const router = express.Router();
const db = require('../database');
const cacheMiddleware = require('../middleware/cache');

router.get('/', cacheMiddleware(120), async (req, res) => {
  try {
    const { page = 1, limit = 20, userId, tag } = req.query;
    const offset = (page - 1) * limit;

    let queryText = `
      SELECT
        p.id,
        p.title,
        p.content,
        p.created_at,
        u.id as author_id,
        u.username as author_username,
        COUNT(DISTINCT c.id) as comment_count,
        COUNT(DISTINCT l.id) as like_count
      FROM posts p
      INNER JOIN users u ON p.user_id = u.id
      LEFT JOIN comments c ON p.id = c.post_id
      LEFT JOIN likes l ON p.id = l.post_id
      LEFT JOIN post_tags pt ON p.id = pt.post_id
      LEFT JOIN tags t ON pt.tag_id = t.id
    `;

    const params = [];
    const conditions = [];

    if (userId) {
      params.push(userId);
      conditions.push(`p.user_id = $${params.length}`);
    }

    if (tag) {
      params.push(tag);
      conditions.push(`t.name = $${params.length}`);
    }

    if (conditions.length > 0) {
      queryText += ` WHERE ${conditions.join(' AND ')}`;
    }

    queryText += `
      GROUP BY p.id, p.title, p.content, p.created_at, u.id, u.username
      ORDER BY p.created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `;

    params.push(limit, offset);

    const result = await db.query(queryText, params);

    res.json({
      data: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Error fetching posts:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', cacheMiddleware(300), async (req, res) => {
  try {
    const { id } = req.params;

    const postQuery = `
      SELECT
        p.id,
        p.title,
        p.content,
        p.created_at,
        p.updated_at,
        u.id as author_id,
        u.username as author_username,
        u.email as author_email,
        json_agg(DISTINCT jsonb_build_object('id', t.id, 'name', t.name)) FILTER (WHERE t.id IS NOT NULL) as tags
      FROM posts p
      INNER JOIN users u ON p.user_id = u.id
      LEFT JOIN post_tags pt ON p.id = pt.post_id
      LEFT JOIN tags t ON pt.tag_id = t.id
      WHERE p.id = $1
      GROUP BY p.id, p.title, p.content, p.created_at, p.updated_at, u.id, u.username, u.email
    `;

    const result = await db.query(postQuery, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const countsQuery = `
      SELECT
        (SELECT COUNT(*) FROM comments WHERE post_id = $1) as comment_count,
        (SELECT COUNT(*) FROM likes WHERE post_id = $1) as like_count
    `;

    const countsResult = await db.query(countsQuery, [id]);

    const post = {
      ...result.rows[0],
      ...countsResult.rows[0]
    };

    res.json(post);
  } catch (error) {
    console.error('Error fetching post:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id/comments', cacheMiddleware(60), async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    const commentsQuery = `
      SELECT
        c.id,
        c.content,
        c.created_at,
        u.id as author_id,
        u.username as author_username
      FROM comments c
      INNER JOIN users u ON c.user_id = u.id
      WHERE c.post_id = $1
      ORDER BY c.created_at ASC
      LIMIT $2 OFFSET $3
    `;

    const result = await db.query(commentsQuery, [id, limit, offset]);

    res.json({
      data: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Error fetching comments:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', async (req, res) => {
  const client = await db.getClient();

  try {
    await client.query('BEGIN');

    const { title, content, userId, tags } = req.body;

    if (!title || !content || !userId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const insertPostQuery = `
      INSERT INTO posts (title, content, user_id, created_at)
      VALUES ($1, $2, $3, NOW())
      RETURNING id, title, content, user_id, created_at
    `;

    const postResult = await client.query(insertPostQuery, [title, content, userId]);
    const post = postResult.rows[0];

    if (tags && Array.isArray(tags) && tags.length > 0) {
      for (const tagName of tags) {
        const tagQuery = `
          INSERT INTO tags (name)
          VALUES ($1)
          ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
          RETURNING id
        `;
        const tagResult = await client.query(tagQuery, [tagName]);
        const tagId = tagResult.rows[0].id;

        await client.query(
          'INSERT INTO post_tags (post_id, tag_id) VALUES ($1, $2)',
          [post.id, tagId]
        );
      }
    }

    await client.query('COMMIT');

    res.status(201).json(post);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error creating post:', error);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    client.release();
  }
});

module.exports = router;
