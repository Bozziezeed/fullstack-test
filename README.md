# Fullstack Test - Production-Ready Application

## Part 1: คำอธิบายภาษาไทย

### Request Lifecycle ใน NestJS

การประมวลผล request ใน NestJS จะผ่านขั้นตอนต่างๆ ตามลำดับดังนี้:

1. **CORS (Cross-Origin Resource Sharing)**
   - ตรวจสอบและอนุญาต request จาก origin ที่แตกต่างกัน
   - กำหนด headers ที่อนุญาตให้ส่งกลับไปยัง client
   - ใช้ในการแก้ปัญหาการเชื่อมต่อระหว่าง frontend และ backend ที่อยู่คนละ domain

2. **Middleware**
   - ทำงานก่อนถึง route handler
   - สามารถปรับเปลี่ยน request และ response object
   - ใช้สำหรับงานที่ต้องทำกับทุก request เช่น logging, authentication check
   - ตัวอย่าง: RequestIdMiddleware สร้าง unique ID สำหรับแต่ละ request

3. **Guard**
   - ตัดสินใจว่า request จะถูกดำเนินการต่อหรือไม่
   - ใช้ในการตรวจสอบ authentication และ authorization
   - return true = อนุญาต, false/throw exception = ปฏิเสธ
   - ตัวอย่าง: JwtAuthGuard ตรวจสอบ JWT token

4. **Interceptor**
   - ทำงานก่อนและหลัง route handler execution
   - สามารถปรับเปลี่ยน response หรือจัดการ error
   - ใช้สำหรับ logging, caching, data transformation
   - ตัวอย่าง: LoggingInterceptor บันทึก request/response logs

5. **Controller**
   - จัดการ HTTP requests และกำหนด routes
   - รับ request data และส่งต่อไปยัง service
   - ส่งคืน response กลับไปยัง client

6. **Service**
   - ประกอบด้วย business logic หลักของ application
   - จัดการข้อมูลและดำเนินการตาม business rules
   - แยกออกจาก controller เพื่อให้ code สามารถนำไปใช้ซ้ำได้

### ความแตกต่างระหว่าง Middleware และ Guard

**Middleware:**
- ทำงานกับทุก request ที่ผ่านมา (global level)
- ใช้สำหรับงาน generic เช่น logging, request parsing, CORS
- สามารถปรับเปลี่ยน request/response object
- ไม่รู้เกี่ยวกับ route context หรือ metadata

**Guard:**
- ทำงานเฉพาะ route ที่ระบุ (route-specific)
- ใช้สำหรับ authentication และ authorization
- สามารถเข้าถึง route metadata และ execution context
- มีหน้าที่ตัดสินใจว่าจะให้ request ผ่านไปยัง handler หรือไม่

### JWT (JSON Web Token) Basics

**โครงสร้าง JWT:**
- Header: ระบุ algorithm และ token type
- Payload: ข้อมูลผู้ใช้และ metadata (claims)
- Signature: ตรวจสอบความถูกต้องของ token

**การทำงานของ JWT:**
1. Client ส่ง credentials ไปยัง server
2. Server ตรวจสอบและสร้าง JWT token
3. Client เก็บ token และส่งใน Authorization header
4. Server ตรวจสอบ signature และ expiry time
5. หาก valid จะอนุญาตให้เข้าถึง protected resources

**Secret Origin:**
- JWT Secret เป็น key สำหรับ sign และ verify token
- ต้องเก็บไว้อย่างปลอดภัยใน environment variables
- ความยาวและความซับซ้อนส่งผลต่อความปลอดภัย

**Token Expiry:**
- กำหนดอายุการใช้งานของ token (เช่น 1 ชั่วโมง)
- ป้องกัน token ที่ถูกขโมยไปใช้งานได้นาน
- ผู้ใช้ต้อง login ใหม่เมื่อ token หมดอายุ

**Refresh Token Concept:**
- Token ที่มีอายุการใช้งานยาวกว่า access token
- ใช้สำหรับขอ access token ใหม่โดยไม่ต้อง login ซ้ำ
- เก็บไว้ใน secure storage เท่านั้น

### CORS ระหว่าง Frontend และ Backend

**ปัญหา Same-Origin Policy:**
- Browser ป้องกันการส่ง request ไปยัง domain อื่น
- Frontend (localhost:5173) ไม่สามารถเรียก Backend (localhost:3000) ได้

**Key CORS Headers:**
- `Access-Control-Allow-Origin`: ระบุ origin ที่อนุญาต
- `Access-Control-Allow-Methods`: HTTP methods ที่อนุญาต
- `Access-Control-Allow-Headers`: Headers ที่อนุญาตให้ส่ง
- `Access-Control-Expose-Headers`: Headers ที่ frontend สามารถอ่านได้
- `Access-Control-Allow-Credentials`: อนุญาตการส่ง cookies/auth headers

**การแก้ไข:**
- Backend ต้อง response ด้วย CORS headers ที่เหมาะสม
- Frontend ต้องระบุ credentials: true หากต้องการส่ง auth headers

### Request ID และ Log Correlation

**ความสำคัญของ Request ID:**
- แต่ละ request ได้รับ unique identifier
- ช่วยในการ track และ debug ปัญหา
- สามารถ correlate logs จากหลาย services

**การทำงาน:**
1. Client ส่ง x-request-id header (optional)
2. Server สร้าง UUID ใหม่หากไม่มี
3. Request ID ถูกส่งต่อไปยังทุก component
4. Logs จะแสดง Request ID เพื่อการ tracing
5. Response ส่งกลับ Request ID ใน header

**ประโยชน์:**
- Debug ปัญหาได้รวดเร็ว
- Monitor performance ของ request แต่ละตัว
- Audit trail สำหรับการตรวจสอบ
- Distributed tracing ในระบบ microservices

---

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

| Email | Password | Role |
|-------|----------|------|
| admin@example.com | admin123 | Admin |
| user@example.com | user123 | User |
| test@example.com | test123 | Test |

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