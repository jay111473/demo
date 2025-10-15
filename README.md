# Performance-Optimized Application

A high-performance Node.js/Express REST API with PostgreSQL and Redis, demonstrating enterprise-grade performance optimizations.

## Performance Features

### Database Optimizations
- **Connection pooling** with configurable limits
- **Comprehensive indexing** on all frequently queried columns
- **Optimized queries** with selective column fetching
- **Efficient JOINs** and aggregations
- **Query performance logging** for monitoring
- **Proper transaction management** with rollback support

### Caching Strategy
- **Redis caching layer** for HTTP responses
- **Configurable TTLs** per endpoint type
- **In-memory memoization** for expensive computations
- **LRU cache eviction** to prevent memory overflow
- **Cache middleware** for automatic request/response caching

### Request Optimization
- **HTTP compression** (gzip) with smart filtering
- **Request size limits** to prevent abuse
- **Response streaming** capability
- **Security headers** via Helmet.js

### Performance Monitoring
- **Request timing middleware** tracking all endpoints
- **Slow query detection** with automatic warnings
- **Detailed logging** with timestamps and durations
- **Database query profiling** built-in

### Code-Level Optimizations
- **Batch data fetching** to prevent N+1 queries
- **Debouncing & throttling** utilities
- **Smart pagination** with validation and limits
- **Cursor-based pagination** support for large datasets
- **Memory-efficient operations** throughout

## Project Structure

```
.
├── src/
│   ├── index.js                    # Main application entry point
│   ├── database.js                 # PostgreSQL connection pool & utilities
│   ├── cache.js                    # Redis caching layer
│   ├── middleware/
│   │   ├── cache.js               # Response caching middleware
│   │   └── performance.js          # Request performance monitoring
│   ├── routes/
│   │   ├── users.js               # User endpoints with optimized queries
│   │   └── posts.js               # Post endpoints with caching
│   └── utils/
│       ├── queryOptimizer.js       # Memoization, batching, throttling
│       └── pagination.js           # Pagination utilities
├── schema.sql                      # Database schema with indexes
├── PERFORMANCE.md                  # Detailed performance documentation
├── package.json
└── .env.example

```

## Quick Start

### Prerequisites
- Node.js 16+
- PostgreSQL 12+
- Redis 6+

### Installation

1. Clone the repository
2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

4. Initialize the database:
```bash
psql -U postgres -d appdb -f schema.sql
```

5. Start the application:
```bash
npm start
```

For development with auto-reload:
```bash
npm run dev
```

## API Endpoints

### Users
- `GET /api/users` - List users (paginated, cached 5min)
- `GET /api/users/:id` - Get user details (cached 10min)
- `GET /api/users/:id/posts` - Get user's posts (cached 3min)
- `POST /api/users` - Create new user

### Posts
- `GET /api/posts` - List posts (paginated, cached 2min)
- `GET /api/posts/:id` - Get post details (cached 5min)
- `GET /api/posts/:id/comments` - Get post comments (cached 1min)
- `POST /api/posts` - Create new post with tags

### Health
- `GET /health` - Health check endpoint

## Performance Benchmarks

All queries are optimized with:
- **Sub-10ms response times** for cached requests
- **Sub-100ms response times** for database queries with proper indexes
- **20 connection pool** for optimal database utilization
- **Automatic slow query warnings** for queries >1s

## Key Optimizations Implemented

1. **Database**: Indexes, connection pooling, query optimization, transaction management
2. **Caching**: Multi-layer (Redis + in-memory), configurable TTLs
3. **Compression**: Gzip compression for responses >1KB
4. **Monitoring**: Request timing, query profiling, slow query detection
5. **Code**: Memoization, batching, throttling, debouncing
6. **Pagination**: Smart limits, cursor support, validation
7. **Security**: Helmet.js headers, input validation

## Documentation

See [PERFORMANCE.md](PERFORMANCE.md) for comprehensive performance documentation including:
- Detailed optimization explanations
- Performance best practices
- Monitoring recommendations
- Scaling considerations
- Load testing examples

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment mode | development |
| `PORT` | Server port | 3000 |
| `DB_HOST` | PostgreSQL host | localhost |
| `DB_PORT` | PostgreSQL port | 5432 |
| `DB_NAME` | Database name | appdb |
| `DB_USER` | Database user | postgres |
| `DB_PASSWORD` | Database password | password |
| `REDIS_HOST` | Redis host | localhost |
| `REDIS_PORT` | Redis port | 6379 |

## Performance Tips

1. **Always use indexes** on frequently queried columns
2. **Cache aggressively** but with appropriate TTLs
3. **Monitor slow queries** and optimize them
4. **Use pagination** for all list endpoints
5. **Implement connection pooling** for databases
6. **Enable compression** for API responses
7. **Track performance metrics** in production

## License

MIT