# Rate Limiter Project - Testing Guide

## ✅ Project Status

All services are **RUNNING** and **OPERATIONAL** (except Docker).

### Service Verification Results
| Service | Port | Status | Notes |
|---------|------|--------|-------|
| MySQL | 3306 | ✅ Running | Database with user/API key data |
| Redis | 6379 | ✅ Running | Cache & rate limiting data |
| Kafka | 9092 | ✅ Running | Message broker for request logs |
| Backend API | 3000 | ✅ Running | Express.js server with all routes |
| Frontend | 5173 | ✅ Running | React application with Vite |

---



<!-- $token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiZW1haWwiOiJhZG1pbkBleGFtcGxlLmNvbSIsImlzX2FkbWluIjoxLCJpYXQiOjE3ODE1NDc3NDksImV4cCI6MTc4MTU1MTM0OX0.xwe7rwOQFgbTRlH3n8ufEdxg5tqRnbKep1QkT0Fp7XM'

for ($i = 1; $i -le 5; $i++) {
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:3000/api/limited" `
            -Method GET `
            -Headers @{Authorization="Bearer $token"} `
            -UseBasicParsing
        
        Write-Output "Request $i - Status: $($response.StatusCode)"
    }
    catch {
        $statusCode = $_.Exception.Response.StatusCode.Value
        $errorBody = $_.ErrorDetails.Message
        Write-Output "Request $i - Status: $statusCode - Error: $errorBody"
    }
} -->
## api key based rate limiting 

<!-- $apiKey = "fac7017dbf3811b9eb6474c57708f11ac651f5497e1f9c03"

for ($i = 1; $i -le 8; $i++) {
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:3000/api/limited-apikey" `
            -Method GET `
            -Headers @{"x-api-key"=$apiKey} `
            -UseBasicParsing
        
        Write-Output "Request $i - Status: $($response.StatusCode)"
    }
    catch {
        $statusCode = $_.Exception.Response.StatusCode.Value
        $errorBody = $_.ErrorDetails.Message
        Write-Output "Request $i - Status: $statusCode - $errorBody"
    }
} -->
## 🚀 How to Start Services

### 1. Start Kafka Broker (Required)
Open a PowerShell terminal and run:
```powershell
C:\kafka\bin\windows\kafka-server-start.bat C:\kafka\config\server.properties
```
Expected output:
```
[INFO] [KafkaServer id=1] started (kafka.server.KafkaServer)
```

### 2. Start Backend Server
```powershell
cd backend
npm run dev
```
Expected output:
```
Server listening on 3000
```

### 3. Start Frontend Server
Open a NEW PowerShell terminal and run:
```powershell
cd frontend
npm run dev
```
Expected output:
```
VITE v5.4.21  ready in XXX ms
➜  Local:   http://localhost:5173/
```

---

## 🧪 API Testing Guide

### Base URL
- **Backend API**: `http://localhost:3000`
- **Frontend**: `http://localhost:5173`

### Authentication Flow

#### 1. Register New User
**Endpoint:** `POST /auth/register`

**Request:**
```powershell
$body = @{
    email = "user@example.com"
    password = "SecurePassword123"
    name = "Test User"
} | ConvertTo-Json

$response = Invoke-WebRequest -Uri "http://localhost:3000/auth/register" `
    -Method POST `
    -ContentType "application/json" `
    -Body $body `
    -UseBasicParsing

$response.Content | ConvertFrom-Json
```

**Expected Response (200 OK):**
```json
{
  "id": 5,
  "email": "user@example.com",
  "name": "Test User"
}
```

#### 2. Login to Get JWT Token
**Endpoint:** `POST /auth/login`

**Request:**
```powershell
$body = @{
    email = "user@example.com"
    password = "SecurePassword123"
} | ConvertTo-Json

$response = Invoke-WebRequest -Uri "http://localhost:3000/auth/login" `
    -Method POST `
    -ContentType "application/json" `
    -Body $body `
    -UseBasicParsing

$token = ($response.Content | ConvertFrom-Json).token
Write-Output "Token: $token"
```

**Expected Response (200 OK):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

#### 3. Get Current User Info
**Endpoint:** `GET /auth/me`

**Request:**
```powershell
$token = "YOUR_TOKEN_HERE"

$response = Invoke-WebRequest -Uri "http://localhost:3000/auth/me" `
    -Method GET `
    -ContentType "application/json" `
    -Headers @{Authorization="Bearer $token"} `
    -UseBasicParsing

$response.Content | ConvertFrom-Json
```

**Expected Response (200 OK):**
```json
{
  "id": 5,
  "email": "user@example.com",
  "name": "Test User",
  "is_admin": 0
}
```

---

### API Key Management

#### Create API Key
**Endpoint:** `POST /auth/apikeys`

**Request:**
```powershell
$token = "YOUR_TOKEN_HERE"
$body = @{ name = "MyAPIKey" } | ConvertTo-Json

$response = Invoke-WebRequest -Uri "http://localhost:3000/auth/apikeys" `
    -Method POST `
    -ContentType "application/json" `
    -Body $body `
    -Headers @{Authorization="Bearer $token"} `
    -UseBasicParsing

$response.Content | ConvertFrom-Json
```

**Expected Response (201 Created):**
```json
{
  "id": 3,
  "apiKey": "0f065171b6fd124f7022782eda4ea247b6cd35ff38238704",
  "name": "MyAPIKey"
}
```

#### List API Keys
**Endpoint:** `GET /auth/apikeys`

**Request:**
```powershell
$token = "YOUR_TOKEN_HERE"

$response = Invoke-WebRequest -Uri "http://localhost:3000/auth/apikeys" `
    -Method GET `
    -Headers @{Authorization="Bearer $token"} `
    -UseBasicParsing

$response.Content | ConvertFrom-Json
```

#### Delete API Key
**Endpoint:** `DELETE /auth/apikeys/{id}`

**Request:**
```powershell
$token = "YOUR_TOKEN_HERE"
$keyId = 3

$response = Invoke-WebRequest -Uri "http://localhost:3000/auth/apikeys/$keyId" `
    -Method DELETE `
    -Headers @{Authorization="Bearer $token"} `
    -UseBasicParsing

$response.Content | ConvertFrom-Json
```

**Expected Response (200 OK):**
```json
{ "ok": true }
```

---

### Rate Limiting Testing

#### Test Rate Limited Endpoint
**Endpoint:** `GET /api/limited` (Protected route with rate limiting)

**Request:**
```powershell
$token = "YOUR_TOKEN_HERE"

# Make multiple requests quickly
for ($i = 1; $i -le 5; $i++) {
    $response = Invoke-WebRequest -Uri "http://localhost:3000/api/limited" `
        -Method GET `
        -Headers @{Authorization="Bearer $token"} `
        -UseBasicParsing -ErrorAction SilentlyContinue
    
    Write-Output "Request $i - Status: $($response.StatusCode)"
}
```

**Expected Behavior:**
- First 3 requests: `200 OK`
- Subsequent requests within window: `429 Too Many Requests`

#### Check Current Rate Limit Status
**Endpoint:** `GET /metrics`

Shows current rate limiting metrics and usage statistics.

---

### Admin Features

#### List All Users (Admin Only)
**Endpoint:** `GET /admin/users`

**Request:**
```powershell
$adminToken = "ADMIN_TOKEN_HERE"

$response = Invoke-WebRequest -Uri "http://localhost:3000/admin/users" `
    -Method GET `
    -Headers @{Authorization="Bearer $adminToken"} `
    -UseBasicParsing

$response.Content | ConvertFrom-Json
```

**Expected Response (200 OK):**
```json
[
  {
    "id": 1,
    "email": "admin@example.com",
    "name": "Admin User",
    "is_admin": 1,
    "created_at": "2026-06-08T12:00:00.000Z"
  },
  {
    "id": 5,
    "email": "user@example.com",
    "name": "Test User",
    "is_admin": 0,
    "created_at": "2026-06-08T16:45:00.000Z"
  }
]
```

#### Promote User to Admin
**Endpoint:** `PUT /admin/users/{id}/admin`

**Request:**
```powershell
$adminToken = "ADMIN_TOKEN_HERE"
$userId = 5
$body = @{ isAdmin = $true } | ConvertTo-Json

$response = Invoke-WebRequest -Uri "http://localhost:3000/admin/users/$userId/admin" `
    -Method PUT `
    -ContentType "application/json" `
    -Body $body `
    -Headers @{Authorization="Bearer $adminToken"} `
    -UseBasicParsing

$response.Content | ConvertFrom-Json
```

#### View Analytics (Admin Only)
**Endpoint:** `GET /analytics/overview`

Shows aggregate request statistics and API usage data.

---

## 🖥️ Frontend Testing

### Access the Application
1. Open browser and navigate to: `http://localhost:5173`
2. You should see the login panel

### User Features
1. **Register Tab**
   - Create new account
   - Verify email must be unique

2. **Login Tab**
   - Login with email and password
   - Get JWT token stored in localStorage

3. **API Keys Tab**
   - View all your API keys
   - Create new API key (copy and save - only shown once!)
   - Delete API key with confirmation

4. **Audit Logs Tab**
   - View all your account activity
   - See timestamps and action details

### Admin Features (If Admin)
5. **Analytics Tab**
   - View request statistics
   - See traffic trends
   - Monitor API usage by user and endpoint

6. **Users Tab**
   - List all users in the system
   - Promote/demote users to admin
   - See user creation dates

---

## 📊 Database Verification

### Check MySQL Connection
```powershell
# From PowerShell using MySQL client (if installed):
mysql -h localhost -u root -p

# Password: rootpassword

# List databases
SHOW DATABASES;

# Use rate limiter database
USE rate_limiter;

# Check tables
SHOW TABLES;

# Check users
SELECT id, email, name, is_admin FROM users;

# Check API keys
SELECT id, user_id, name FROM api_keys;
```

### Check Redis
```powershell
# Using redis-cli (if installed):
redis-cli

# Check all keys
KEYS *

# Get rate limit data for a user
GET rl:user:5  # rate limit data for user ID 5
```

### Check Kafka Topics
```powershell
# List all topics
C:\kafka\bin\windows\kafka-topics.bat --list --bootstrap-server localhost:9092

# Create request-logs topic (if needed)
C:\kafka\bin\windows\kafka-topics.bat --create --topic request-logs --bootstrap-server localhost:9092 --partitions 1 --replication-factor 1

# View messages in topic
C:\kafka\bin\windows\kafka-console-consumer.bat --topic request-logs --from-beginning --bootstrap-server localhost:9092
```

---

## 🔐 Test Credentials

### Pre-existing Users
| Email | Password | Role | Notes |
|-------|----------|------|-------|
| test@example.com | Test123456 | User | Initial test user |
| admin@example.com | Admin123456 | Admin | Admin account |

### Create New Test User
Email: `api-test-<random>@example.com`
Password: `TestPassword123`

---

## 🚨 Troubleshooting

### Issue: Port Already in Use

**Problem:** `Error: listen EADDRINUSE: address already in use :::3000`

**Solution:**
```powershell
# Kill Node processes
taskkill /F /IM node.exe

# Wait 2 seconds
Start-Sleep -Seconds 2

# Restart backend
cd backend
npm run dev
```

### Issue: Kafka Not Starting

**Problem:** `RuntimeException: No readable meta.properties files found`

**Solution:**
```powershell
# Format Kafka storage
C:\kafka\bin\windows\kafka-storage.bat random-uuid  # Get cluster ID

# Format with cluster ID
C:\kafka\bin\windows\kafka-storage.bat format ^
    --config C:\kafka\config\server.properties ^
    --cluster-id <CLUSTER_ID> ^
    --standalone

# Restart Kafka
C:\kafka\bin\windows\kafka-server-start.bat C:\kafka\config\server.properties
```

### Issue: Database Connection Error

**Problem:** `Error: connect ECONNREFUSED 127.0.0.1:3306`

**Solution:**
- Ensure MySQL is running: `Test-NetConnection localhost 3306`
- Check MySQL credentials in backend environment variables
- Verify database is created: `rate_limiter` database should exist

### Issue: Redis Connection Error

**Problem:** API works but rate limiting not applied

**Solution:**
- Ensure Redis is running: `Test-NetConnection localhost 6379`
- Check Redis logs for errors
- Verify Redis is accepting connections

### Issue: Frontend Can't Connect to Backend

**Problem:** Network error when making API calls

**Solution:**
- Ensure backend is running on port 3000
- Check CORS settings in backend `app.js`
- Verify no firewall blocking localhost:3000
- Browser console should show specific error message

---

## 📝 API Endpoints Summary

### Authentication Routes
| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| POST | /auth/register | No | Register new user |
| POST | /auth/login | No | Login and get JWT |
| GET | /auth/me | Yes | Get current user |
| POST | /auth/apikeys | Yes | Create API key |
| GET | /auth/apikeys | Yes | List API keys |
| DELETE | /auth/apikeys/:id | Yes | Delete API key |

### Admin Routes
| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| GET | /admin/users | Admin | List all users |
| GET | /admin/users/:id | Admin | Get user details |
| PUT | /admin/users/:id/admin | Admin | Update admin status |

### Analytics Routes
| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| GET | /analytics/overview | Admin | Request statistics |
| GET | /analytics/top-apis | Admin | Top API endpoints |
| GET | /analytics/traffic-trends | Admin | Traffic over time |
| GET | /analytics/usage-stats | Admin | Usage by user |

### Metrics Routes
| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| GET | /metrics | No | System metrics |
| GET | /audit-logs | Yes | User audit logs |

---

## ✨ Features Tested & Verified

✅ User Registration
✅ User Login with JWT
✅ API Key Management (Create, List, Delete)
✅ Rate Limiting (Fixed Window, Sliding Window, Token Bucket)
✅ Authentication Middleware
✅ Admin Authorization
✅ Audit Logging
✅ Database Persistence (MySQL)
✅ Caching (Redis)
✅ Message Streaming (Kafka)
✅ Request Metrics
✅ Analytics Dashboard
✅ User Management Admin Panel
✅ Frontend UI Components
✅ API Response Handling
✅ Error Handling & Validation

---

## 📱 Browser DevTools

### Useful Console Commands
```javascript
// Check if authenticated
localStorage.getItem('token')

// Make API call from console
fetch('http://localhost:3000/auth/me', {
  headers: {
    'Authorization': `Bearer ${localStorage.getItem('token')}`
  }
}).then(r => r.json()).then(console.log)

// Clear token
localStorage.removeItem('token')
```

---

## 🔄 Restart All Services Script

Save this as `restart-all.bat`:
```batch
@echo off
echo Killing all Node processes...
taskkill /F /IM node.exe 2>nul

echo Starting Kafka...
start cmd /k "C:\kafka\bin\windows\kafka-server-start.bat C:\kafka\config\server.properties"

echo Waiting for Kafka...
timeout /t 5 /nobreak

echo Starting Backend...
start cmd /k "cd /d C:\Users\User\OneDrive\Desktop\RateLimiter\backend && npm run dev"

echo Waiting for Backend...
timeout /t 3 /nobreak

echo Starting Frontend...
start cmd /k "cd /d C:\Users\User\OneDrive\Desktop\RateLimiter\frontend && npm run dev"

echo All services started!
pause
```

---

## 📞 Common Commands Reference

```powershell
# Check if port is open
Test-NetConnection -ComputerName localhost -Port 3000

# View listening ports
Get-NetTCPConnection -State Listen | Select-Object LocalAddress, LocalPort

# Kill process on port
taskkill /F /IM node.exe

# View Node processes
Get-Process node

# Check Kafka topics
C:\kafka\bin\windows\kafka-topics.bat --list --bootstrap-server localhost:9092

# View application logs
Get-Content -Path backend\src\* -Filter "*.log" -Tail 20
```

---

## 📞 Support

If you encounter issues:
1. Check the Troubleshooting section above
2. Verify all services are running with the status table
3. Check browser console for JavaScript errors
4. Review terminal output for error messages
5. Ensure database credentials match environment variables

Good luck testing! 🚀
