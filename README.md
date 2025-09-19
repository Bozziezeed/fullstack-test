# Fullstack Test - Production-Ready Application

## Installation & Setup

### Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0
- Git

### Quick Start

1. **Clone the repository:**

```bash
git clone <repository-url>
cd fullstack-test
```

2. **Install dependencies:**

```bash
# Install root dependencies
npm install

# Install backend dependencies
cd backend && npm install

# Install frontend dependencies
cd ../frontend && npm install
```

3. **Environment setup:**

```bash
# Backend environment
cp backend/.env.example backend/.env

# Frontend environment
cp frontend/.env.example frontend/.env
```

4. **Start development servers:**

```bash
# From root directory - starts both backend and frontend
npm run dev

# Or start individually:
npm run dev:backend  # Backend on http://localhost:3000
npm run dev:frontend # Frontend on http://localhost:5173
```

### Environment Variables

**Backend (.env):**

```env
PORT=3000
JWT_SECRET=your-super-secret-jwt-key-change-in-production
CORS_ORIGIN=http://localhost:5173
```

**Frontend (.env):**

```env
VITE_API_BASE_URL=http://localhost:3000
```

## Testing

### Run All Tests

```bash
npm test                 # Run all tests
npm run test:backend     # Backend tests only
npm run test:frontend    # Frontend tests only
```

### Backend Testing

```bash
cd backend
npm test                 # Unit tests
npm run test:e2e         # End-to-end tests
npm run test:watch       # Watch mode
npm run test:cov         # Coverage report
```

### Frontend Testing

```bash
cd frontend
npm test                 # Run tests
npm run test:watch       # Watch mode
npm run coverage         # Coverage report
```

## API Documentation

- **Swagger UI:** http://localhost:3000/docs
- **API Base URL:** http://localhost:3000

### Authentication Endpoints

**POST /auth/login**

```json
{
  "email": "admin@example.com",
  "password": "admin123"
}
```

**GET /auth/profile** (Protected)

- Requires: `Authorization: Bearer <token>`

### Demo Endpoints

**GET /demo/echo?x=hello**

- Returns request ID and echo parameter

**GET /demo/error**

- Triggers 500 error for testing

**GET /demo/random?q=test**

- Cached random values with TTL

**GET /demo/items?offset=0&limit=20&q=search**

- Paginated demo items with search

**POST /demo/payments**

- Requires: `Idempotency-Key` header
- Creates idempotent payments

### Articles Endpoints

**GET /articles?search=query&offset=0&limit=20**

- Public article listing with search

**GET /articles/:id**

- Get specific article details

**POST /articles** (Protected)

- Create new article
- Requires authentication

## Available Mock Users

| Email             | Password | Role  |
| ----------------- | -------- | ----- |
| admin@example.com | admin123 | Admin |
| user@example.com  | user123  | User  |
| test@example.com  | test123  | Test  |

## Project Structure

```
fullstack-test/
├── backend/                 # NestJS Backend
│   ├── src/
│   │   ├── auth/           # Authentication module
│   │   ├── demo/           # Demo endpoints
│   │   ├── articles/       # Articles management
│   │   ├── common/         # Shared utilities
│   │   └── main.ts         # Application entry point
│   ├── test/               # E2E tests
│   └── package.json
├── frontend/               # React Frontend
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── pages/          # Page components
│   │   ├── lib/            # API utilities
│   │   ├── store/          # State management
│   │   └── main.tsx        # Application entry point
│   └── package.json
└── README.md               # This file
```

## Features Implemented

### Backend Features

- ✅ JWT Authentication with 1-hour expiry
- ✅ Request ID middleware for correlation
- ✅ Global logging interceptor
- ✅ In-memory caching with TTL (60 seconds)
- ✅ Idempotency key handling for payments
- ✅ Pagination with stable sorting
- ✅ Input validation and error handling
- ✅ CORS configuration
- ✅ Swagger documentation
- ✅ Comprehensive unit tests
- ✅ End-to-end tests with Supertest

### Frontend Features

- ✅ React 18 with TypeScript
- ✅ Vite for fast development
- ✅ Zustand for state management
- ✅ API wrapper with auto-auth
- ✅ Request ID generation
- ✅ Login with mock button
- ✅ Articles listing with search
- ✅ Article detail views
- ✅ Offline fallback with localStorage
- ✅ Protected article creation
- ✅ Responsive design
- ✅ Comprehensive testing with Vitest + RTL + MSW

## Development Scripts

**Root Level:**

```bash
npm run dev          # Start both backend and frontend
npm run build        # Build both applications
npm run test         # Run all tests
npm run lint         # Lint both applications
```

**Backend:**

```bash
npm run start:dev    # Development server
npm run build        # Build for production
npm run test         # Unit tests
npm run test:e2e     # End-to-end tests
npm run lint         # ESLint
```

**Frontend:**

```bash
npm run dev          # Development server
npm run build        # Build for production
npm run test         # Vitest tests
npm run lint         # ESLint
npm run type-check   # TypeScript check
```

## Screenshots Checklist

When submitting this project, provide screenshots of:

### Backend Screenshots

- [ ] VSCode showing middleware, guards, and controllers
- [ ] Terminal with request logs showing correlation IDs
- [ ] Swagger UI with Bearer authentication working
- [ ] Terminal showing cache behavior before/after 60s TTL
- [ ] Postman/curl showing idempotency (same key = same response)
- [ ] API validation errors (400) and successful responses
- [ ] Test results showing all tests passing

### Frontend Screenshots

- [ ] Login page with "Login (mock)" button
- [ ] Header showing "Logged in" status after authentication
- [ ] Network tab showing Authorization header and x-request-id
- [ ] Articles page with search functionality and debounce behavior
- [ ] Article list → detail view navigation
- [ ] Offline cached list with "(cached)" indicator
- [ ] Protected "Create Article" action with 401 toast
- [ ] Test results showing all frontend tests passing

### Performance & Quality

- [ ] Lighthouse scores (Performance, Accessibility, Best Practices, SEO)
- [ ] Bundle size analysis
- [ ] Test coverage reports (backend and frontend)
- [ ] Network waterfall showing efficient API calls

## Production Considerations

This is a demonstration project. For production use, consider:

### Security

- Use proper password hashing (bcrypt, argon2)
- Implement rate limiting
- Add request size limits
- Use HTTPS everywhere
- Implement proper CORS policies
- Add input sanitization
- Use environment-specific secrets

### Database

- Replace in-memory storage with persistent database
- Add database migrations
- Implement proper indexing
- Add backup and recovery procedures

### Monitoring & Logging

- Implement structured logging
- Add application monitoring (APM)
- Set up health checks
- Add metrics collection
- Implement alerting

### Performance

- Add response caching strategies
- Implement CDN for static assets
- Add database query optimization
- Consider implementing Redis for caching
- Add image optimization

## License

This project is for demonstration purposes only.

## Contributing

This is a test project and not open for contributions.

---

**Total Development Time:** Approximately 8-10 hours for a complete, production-ready implementation with comprehensive testing and documentation.
