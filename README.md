# Movu

A scalable REST API with JWT authentication, role-based access control and a React frontend.

## Tech Stack

- **Backend**: FastAPI, PostgreSQL, SQLAlchemy (async), JWT, bcrypt
- **Frontend**: React (Vite), React Router
- **Infra**: Docker, docker-compose

## Quick Start (Docker)

```bash
git clone https://github.com/areychana/movu
cd movu
docker-compose up --build
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:8000
- Swagger docs: http://localhost:8000/docs

## Local Setup (without Docker)

### Backend
```bash
cd backend
pip install -r requirements.txt

# Set env vars
export DATABASE_URL=postgresql+asyncpg://postgres:postgres@localhost:5432/movu
export SECRET_KEY=your-secret-key

uvicorn app.main:app --reload
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## API Overview (v1)

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Register new user |
| POST | `/api/v1/auth/login` | Login, get JWT token |
| GET | `/api/v1/users/me` | Get current user profile |

### Tasks (JWT required)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/tasks` | List tasks (admin sees all) |
| POST | `/api/v1/tasks` | Create task |
| GET | `/api/v1/tasks/{id}` | Get task |
| PATCH | `/api/v1/tasks/{id}` | Update task |
| DELETE | `/api/v1/tasks/{id}` | Delete task |

Query filters: `?status=todo&priority=high`

### Admin
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/tasks/admin/users` | List all users (admin only) |

## Roles

- **user** — CRUD on own tasks only
- **admin** — CRUD on all tasks + user management

To create an admin, register normally then update the role directly in the database:
```sql
UPDATE users SET role = 'admin' WHERE email = 'admin@example.com';
```

## Database Schema

```
users
  id, email (unique), username (unique), hashed_password,
  role (user|admin), is_active, created_at

tasks
  id, title, description, status (todo|in_progress|done),
  priority (low|medium|high), owner_id (FK→users), created_at, updated_at
```

## Security

- Passwords hashed with bcrypt
- JWT tokens (HS256), 24h expiry
- Bearer token auth on all protected routes
- Input validation via Pydantic (email format, username regex, password length)
- Role-based access enforced at route level

---

## Scalability Notes

### Current Architecture
Single-instance FastAPI with async SQLAlchemy - already non-blocking and capable of high concurrency per instance.

### Horizontal Scaling
- Stateless JWT auth means any instance can verify tokens - no sticky sessions needed
- Place a load balancer (nginx / AWS ALB) in front of N backend instances
- PostgreSQL connection pooling via PgBouncer for high traffic

### Caching Layer
- Add Redis for caching frequent read queries (e.g. task lists)
- Use Redis for rate limiting per user/IP

### Microservices Path
- Split auth service, task service, notification service independently
- Each service owns its database schema (bounded context)
- Communicate via message queue (Redis Pub/Sub or Kafka)

### Observability
- Structured logging (already in place) → ship to Datadog / CloudWatch
- Add `/metrics` endpoint (Prometheus) for latency, error rate, throughput
- Distributed tracing with OpenTelemetry for cross-service visibility

### Deployment
- Dockerized - ready for Kubernetes (add `k8s/` manifests or Helm chart)
- CI/CD via GitHub Actions: test → build image → push to registry → deploy
