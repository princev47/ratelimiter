# Quick Reference Card

## 🚀 Quick Start

```powershell
# Terminal 1: Start Kafka
C:\kafka\bin\windows\kafka-server-start.bat C:\kafka\config\server.properties

# Terminal 2: Start Backend
cd backend && npm run dev

# Terminal 3: Start Frontend  
cd frontend && npm run dev
```

**Then open browser:** http://localhost:5173

---

## 📋 Test Credentials

### Register New User
```
Email: unique-email@example.com
Password: TestPassword123  (8+ chars)
Name: Your Name
```

### Test Admin User
```
Email: admin@example.com
Password: Admin123456
```

---

## 🔗 Service Endpoints

| Service | URL | Purpose |
|---------|-----|---------|
| Frontend | http://localhost:5173 | React UI |
| Backend API | http://localhost:3000 | REST API |
| MySQL | localhost:3306 | Database |
| Redis | localhost:6379 | Cache |
| Kafka | localhost:9092 | Message Broker |

---

## 🔐 API Quick Test

### 1. Register
```powershell
$body = @{
    email = "test@example.com"
    password = "TestPassword123"
    name = "Test User"
} | ConvertTo-Json

Invoke-WebRequest -Uri "http://localhost:3000/auth/register" `
    -Method POST -ContentType "application/json" -Body $body -UseBasicParsing
```

### 2. Login
```powershell
$body = @{
    email = "test@example.com"
    password = "TestPassword123"
} | ConvertTo-Json

$resp = Invoke-WebRequest -Uri "http://localhost:3000/auth/login" `
    -Method POST -ContentType "application/json" -Body $body -UseBasicParsing

$token = ($resp.Content | ConvertFrom-Json).token
```

### 3. Create API Key
```powershell
$body = @{ name = "MyKey" } | ConvertTo-Json

Invoke-WebRequest -Uri "http://localhost:3000/auth/apikeys" `
    -Method POST -ContentType "application/json" -Body $body `
    -Headers @{Authorization="Bearer $token"} -UseBasicParsing
```

### 4. Get User Info
```powershell
Invoke-WebRequest -Uri "http://localhost:3000/auth/me" `
    -Method GET -Headers @{Authorization="Bearer $token"} -UseBasicParsing
```

---

## 🛑 Kill Running Services

```powershell
# Kill all Node processes
taskkill /F /IM node.exe

# Kill Kafka manually if needed
# Just close the terminal window
```

---

## 📊 Check Service Status

```powershell
# Test all ports
Test-NetConnection localhost 3306  # MySQL
Test-NetConnection localhost 3000  # Backend
Test-NetConnection localhost 5173  # Frontend
Test-NetConnection localhost 6379  # Redis
Test-NetConnection localhost 9092  # Kafka
```

---

## 📁 Project Structure

```
RateLimiter/
├── backend/              # Express.js API server
│   ├── src/
│   │   ├── app.js       # Main Express app
│   │   ├── index.js     # Server startup
│   │   ├── db.js        # MySQL connection
│   │   ├── redis.js     # Redis client
│   │   ├── models/      # Database queries
│   │   ├── routes/      # API endpoints
│   │   ├── middleware/  # Auth & middleware
│   │   └── kafka/       # Kafka producer
│   └── package.json
│
├── frontend/             # React.js UI
│   ├── src/
│   │   ├── App.jsx      # Main app component
│   │   ├── api.js       # API client
│   │   ├── pages/       # React components
│   │   └── main.jsx     # Entry point
│   └── package.json
│
├── gateway/              # API Gateway (optional)
├── monitoring/           # Prometheus/Grafana config
├── nginx/               # Nginx config
└── docker-compose.yml   # Docker setup (not used)
```

---

## 🧪 Testing Files

Created for your reference:

1. **TESTING_GUIDE.md** - Complete testing guide with all API examples
2. **TESTING_CHECKLIST.md** - Step-by-step checklist for manual testing
3. **TEST_SUMMARY.md** - Comprehensive test results report
4. **QUICK_REFERENCE.md** - This file!

---

## ⚠️ Troubleshooting

### Backend won't start (Port 3000 in use)
```powershell
taskkill /F /IM node.exe
Start-Sleep -Seconds 2
cd backend && npm run dev
```

### Kafka won't start
```powershell
# Format storage
C:\kafka\bin\windows\kafka-storage.bat random-uuid
# Use output cluster-id in next command:

C:\kafka\bin\windows\kafka-storage.bat format `
    --config C:\kafka\config\server.properties `
    --cluster-id <CLUSTER_ID> --standalone
```

### Can't connect to MySQL
```powershell
Test-NetConnection localhost 3306

# If fails, MySQL service might not be running
# Check MySQL service in Services app
```

### Can't connect to Redis
```powershell
Test-NetConnection localhost 6379

# If fails, Redis service might not be running
```

---

## 🔑 Key Features

✅ User registration & login
✅ JWT authentication
✅ API key management
✅ Rate limiting (3 algorithms)
✅ Admin dashboard
✅ Analytics
✅ Audit logging
✅ MySQL persistence
✅ Redis caching
✅ Kafka streaming
✅ Responsive UI

---

## 📞 Common Issues

| Issue | Solution |
|-------|----------|
| "Cannot GET /health" | /health endpoint doesn't exist, use /auth/me |
| "user exists" | Email already registered, use different email |
| "invalid credentials" | Wrong password, check capitalization |
| Port 3000 in use | Kill Node.js processes: `taskkill /F /IM node.exe` |
| Frontend can't reach backend | Ensure backend is running on 3000 |
| Rate limit issues | Check Redis is running on 6379 |
| Database errors | Verify MySQL running, check credentials |

---

## 🎯 Feature Validation Checklist

- [ ] Can register new user
- [ ] Can login with credentials
- [ ] Can create API key
- [ ] Can delete API key
- [ ] Can view profile (/auth/me)
- [ ] Rate limiting enforces 3 req/min
- [ ] Admin can see analytics
- [ ] Admin can manage users
- [ ] Data persists after logout
- [ ] Audit logs created

---

## 💾 Database Tables

### users
- id, email, password_hash, name, is_admin, created_at

### api_keys
- id, user_id, key_hash, name, created_at

### audit_logs
- id, user_id, action, details, created_at

---

## 🚀 Next Steps

1. Review TESTING_GUIDE.md for detailed API documentation
2. Follow TESTING_CHECKLIST.md to validate all features
3. Check TEST_SUMMARY.md for test results
4. Make code modifications as needed
5. Consider Docker deployment for production

---

## 📚 Documentation

- **TESTING_GUIDE.md** - Full API reference with code examples
- **TESTING_CHECKLIST.md** - Step-by-step validation tests
- **TEST_SUMMARY.md** - Complete test results and metrics
- **README.md** - Project overview
- **docker-compose.yml** - Docker setup instructions

---

**Created:** June 8, 2026
**Status:** ✅ All services tested and operational
**Ready:** Yes, proceed with testing

Good luck! 🎉
