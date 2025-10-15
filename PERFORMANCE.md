# Performance Optimization Guide

This codebase has been optimized for high performance and scalability. This document outlines the key optimizations implemented.

## Key Performance Optimizations

### 1. Database Query Optimization

#### Indexed Columns
All frequently queried columns have appropriate indexes:
- `users`: username, email, created_at
- `posts`: user_id, created_at, composite index on (user_id, created_at)
- `comments`: post_id, user_id, composite index on (post_id, created_at)
- `likes`: post_id, user_id
- `tags`: name
- `post_tags`: post_id, tag_id

**Location**: `schema.sql`

#### Optimized Query Patterns
- **JOIN optimization**: Using INNER/LEFT JOIN efficiently to minimize data retrieval
- **Aggregation optimization**: COUNT operations with proper grouping
- **Limit + Offset**: Paginated queries to prevent loading large datasets
- **Selective columns**: Only selecting needed columns instead of SELECT *

**Examples**:
- `src/routes/users.js:11-35` - Optimized user list query with aggregations
- `src/routes/posts.js:9-51` - Efficient post listing with filtering

#### Connection Pooling
PostgreSQL connection pool configured with optimal settings:
- Max 20 connections
- 30s idle timeout
- 2s connection timeout

**Location**: `src/database.js:3-11`

### 2. Caching Strategy

#### Redis Caching Layer
Implemented multi-level caching:
- Response caching for GET requests
- Configurable TTL per endpoint
- Automatic cache invalidation

**Cache TTLs**:
- User list: 5 minutes (300s)
- User details: 10 minutes (600s)
- User posts: 3 minutes (180s)
- Post list: 2 minutes (120s)
- Post details: 5 minutes (300s)
- Comments: 1 minute (60s)

**Location**: `src/cache.js`, `src/middleware/cache.js`

#### In-Memory Memoization
Function-level caching for expensive computations:
- Configurable TTL (default: 60s)
- LRU eviction (max 100 items)
- Automatic cleanup of stale entries

**Location**: `src/utils/queryOptimizer.js:1-36`

### 3. Request Optimization

#### Compression
HTTP response compression with gzip:
- Level 6 compression (balanced speed/ratio)
- 1KB threshold (don't compress tiny responses)
- Smart filtering based on content type

**Location**: `src/index.js:13-21`

#### Request Size Limits
- JSON body: 1MB limit
- URL encoded: 1MB limit

**Location**: `src/index.js:23-24`

### 4. Performance Monitoring

#### Request Timing Middleware
Tracks every request:
- Response time logging
- Slow query detection (>1s warning)
- Request metadata (method, URL, status, IP)

**Location**: `src/middleware/performance.js`

#### Database Query Logging
All queries logged with:
- Query text
- Execution duration
- Row count

**Location**: `src/database.js:15-27`

### 5. Code-Level Optimizations

#### Batch Operations
Batch data fetching utility to prevent N+1 queries:
- Configurable batch size (default: 50)
- Automatic batching with minimal delay (10ms)
- Promise-based API

**Location**: `src/utils/queryOptimizer.js:38-77`

#### Debouncing & Throttling
Rate limiting utilities for expensive operations:
- Debounce: Delays execution until activity stops (default: 300ms)
- Throttle: Limits execution frequency (default: 1s)

**Location**: `src/utils/queryOptimizer.js:79-111`

#### Transaction Management
Proper use of database transactions:
- ACID compliance for multi-step operations
- Automatic rollback on errors
- Connection release in finally blocks

**Example**: `src/routes/posts.js:113-156` - Post creation with tags

### 6. Pagination Optimization

#### Smart Pagination Utilities
- Input validation and sanitization
- Maximum limit enforcement (default: 100)
- Response standardization
- Cursor-based pagination support

**Location**: `src/utils/pagination.js`

#### Cursor-Based Pagination
Alternative to offset pagination for large datasets:
- Better performance on large tables
- No missing/duplicate items
- Stable ordering

**Location**: `src/utils/pagination.js:24-36`

### 7. Security Headers

Using Helmet.js for security headers which also helps with performance:
- Prevents certain attack vectors that could slow down the server
- Reduces attack surface

**Location**: `src/index.js:12`

## Performance Best Practices

### Database
1. Always use parameterized queries (prevents SQL injection and allows query plan caching)
2. Create indexes on foreign keys and frequently queried columns
3. Use EXPLAIN ANALYZE to verify query plans
4. Avoid SELECT * - only fetch needed columns
5. Use connection pooling
6. Implement proper pagination

### Caching
1. Cache frequently accessed, rarely changed data
2. Set appropriate TTLs based on data volatility
3. Implement cache invalidation strategies
4. Use multiple cache layers (Redis + in-memory)

### API Design
1. Implement pagination for list endpoints
2. Support field selection (sparse fieldsets)
3. Use compression for responses
4. Set appropriate cache headers
5. Implement rate limiting (not included in this example)

### Code
1. Avoid synchronous operations in request handlers
2. Use batch operations to prevent N+1 queries
3. Implement request timeouts
4. Use streams for large data transfers
5. Avoid memory leaks with proper cleanup

## Monitoring Recommendations

### Metrics to Track
1. **Response Times**: p50, p95, p99 percentiles
2. **Database Query Performance**: Slow query log
3. **Cache Hit Ratio**: Redis hit/miss rate
4. **Error Rates**: 4xx, 5xx responses
5. **Resource Usage**: CPU, memory, connections

### Tools
- Application Performance Monitoring (APM): New Relic, DataDog, AppDynamics
- Database Monitoring: pg_stat_statements, pgBadger
- Cache Monitoring: Redis INFO command, redis-stat
- Load Testing: k6, Artillery, JMeter

## Performance Testing

### Load Testing Example
```bash
# Install k6
npm install -g k6

# Run load test
k6 run --vus 100 --duration 30s loadtest.js
```

### Database Performance Analysis
```sql
-- Find slow queries
SELECT query, mean_exec_time, calls
FROM pg_stat_statements
ORDER BY mean_exec_time DESC
LIMIT 10;

-- Find missing indexes
SELECT schemaname, tablename, attname, n_distinct, correlation
FROM pg_stats
WHERE schemaname = 'public'
AND correlation < 0.1
ORDER BY n_distinct DESC;
```

## Scaling Considerations

### Horizontal Scaling
- Application is stateless (except for cache)
- Can run multiple instances behind load balancer
- Session management should use Redis if implemented

### Database Scaling
- Read replicas for read-heavy workloads
- Connection pooling at application layer
- Consider partitioning for very large tables

### Cache Scaling
- Redis Cluster for distributed caching
- Consider separate cache instances per region
- Implement cache warming strategies

## Future Optimizations

1. **GraphQL with DataLoader**: Prevent N+1 queries automatically
2. **Full-Text Search**: PostgreSQL full-text search or Elasticsearch
3. **CDN Integration**: Serve static assets from CDN
4. **Rate Limiting**: Implement per-user rate limits
5. **Query Result Streaming**: Stream large result sets
6. **Database Read Replicas**: Distribute read load
7. **Async Job Processing**: Bull/BullMQ for background jobs
8. **API Response Caching**: ETag/If-None-Match support
