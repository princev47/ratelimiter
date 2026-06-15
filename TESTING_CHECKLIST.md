# Quick Testing Checklist

## Pre-Flight Checks

- [ ] Kafka running on port 9092: `C:\kafka\bin\windows\kafka-server-start.bat C:\kafka\config\server.properties`
- [ ] Backend running on port 3000: `cd backend && npm run dev`
- [ ] Frontend running on port 5173: `cd frontend && npm run dev`
- [ ] MySQL responsive on port 3306
- [ ] Redis responsive on port 6379

---

## Authentication Testing

### Register & Login Flow
- [ ] Navigate to `http://localhost:5173`
- [ ] Click "Register" tab
- [ ] Enter unique email, password (8+ chars), and name
- [ ] Verify "User registered successfully" message
- [ ] Click "Login" tab
- [ ] Enter credentials from registration
- [ ] Verify login succeeds and JWT token is stored
- [ ] Verify "Welcome [Name]" appears in header

### API Testing (PowerShell)
```powershell
# Register new user
$email = "test-$(Get-Random)@example.com"
$body = @{
    email = $email
    password = "TestPassword123"
    name = "Test User"
} | ConvertTo-Json

$registerResp = Invoke-WebRequest -Uri "http://localhost:3000/auth/register" `
    -Method POST -ContentType "application/json" -Body $body -UseBasicParsing

Write-Output "✓ Registration: $($registerResp.StatusCode)"

# Login
$loginBody = @{
    email = $email
    password = "TestPassword123"
} | ConvertTo-Json

$loginResp = Invoke-WebRequest -Uri "http://localhost:3000/auth/login" `
    -Method POST -ContentType "application/json" -Body $loginBody -UseBasicParsing

$token = ($loginResp.Content | ConvertFrom-Json).token
Write-Output "✓ Login: $($loginResp.StatusCode)"

# Get user info
$userResp = Invoke-WebRequest -Uri "http://localhost:3000/auth/me" `
    -Method GET -Headers @{Authorization="Bearer $token"} -UseBasicParsing

Write-Output "✓ Get User: $($userResp.StatusCode)"
$userResp.Content | ConvertFrom-Json | Format-List
```

- [ ] Register endpoint returns 200 with user ID
- [ ] Login endpoint returns 200 with JWT token
- [ ] /auth/me endpoint returns user details
- [ ] Invalid credentials return error

---

## API Key Management

### UI Testing
- [ ] Go to "API Keys" tab in browser
- [ ] Click "+ Create New Key"
- [ ] Enter key name
- [ ] Verify key is displayed in list
- [ ] Copy key (verify it's shown only once)
- [ ] Click delete button on a key
- [ ] Confirm deletion dialog
- [ ] Verify key is removed from list

### API Testing
```powershell
$token = "YOUR_TOKEN"

# Create key
$createBody = @{ name = "TestKey" } | ConvertTo-Json
$createResp = Invoke-WebRequest -Uri "http://localhost:3000/auth/apikeys" `
    -Method POST -ContentType "application/json" -Body $createBody `
    -Headers @{Authorization="Bearer $token"} -UseBasicParsing

Write-Output "✓ Create API Key: $($createResp.StatusCode)"
$keyId = ($createResp.Content | ConvertFrom-Json).id

# List keys
$listResp = Invoke-WebRequest -Uri "http://localhost:3000/auth/apikeys" `
    -Method GET -Headers @{Authorization="Bearer $token"} -UseBasicParsing

Write-Output "✓ List API Keys: $($listResp.StatusCode)"

# Delete key
$deleteResp = Invoke-WebRequest -Uri "http://localhost:3000/auth/apikeys/$keyId" `
    -Method DELETE -Headers @{Authorization="Bearer $token"} -UseBasicParsing

Write-Output "✓ Delete API Key: $($deleteResp.StatusCode)"
```

- [ ] Create API Key returns 200 with key and ID
- [ ] List API Keys returns array
- [ ] Delete API Key returns { "ok": true }

---

## Rate Limiting

### Configuration Verification
- [ ] Backend has rate limiting middleware
- [ ] Three algorithms available: Fixed Window, Sliding Window, Token Bucket
- [ ] Default limit: 3 requests per minute
- [ ] Rate limit data stored in Redis

### Testing
```powershell
$token = "YOUR_TOKEN"

# Make multiple requests rapidly
for ($i = 1; $i -le 5; $i++) {
    try {
        $resp = Invoke-WebRequest -Uri "http://localhost:3000/api/limited" `
            -Method GET -Headers @{Authorization="Bearer $token"} `
            -UseBasicParsing -ErrorAction Stop
        Write-Output "Request $i: $($resp.StatusCode)"
    } catch {
        Write-Output "Request $i: $($_.Exception.Response.StatusCode.Value)"
    }
}
```

- [ ] First 3 requests succeed (200)
- [ ] Subsequent requests return 429 (Too Many Requests)
- [ ] Rate limit resets after time window

---

## Admin Features

### User Management
- [ ] Login with admin account (if available)
- [ ] Go to "Users" tab
- [ ] View all users in table
- [ ] Click promote/demote button
- [ ] Verify confirmation dialog appears
- [ ] Verify user role changes

### Analytics Dashboard
- [ ] Go to "Analytics" tab (admin only)
- [ ] View overview stats (4 cards showing metrics)
- [ ] Check Traffic Trends table
- [ ] Check Top APIs table
- [ ] Check Usage by User table
- [ ] Non-admin users should see error message

### API Testing
```powershell
$adminToken = "ADMIN_TOKEN"

# List users
$usersResp = Invoke-WebRequest -Uri "http://localhost:3000/admin/users" `
    -Method GET -Headers @{Authorization="Bearer $adminToken"} -UseBasicParsing

Write-Output "✓ List Users: $($usersResp.StatusCode)"
$usersResp.Content | ConvertFrom-Json | Format-Table -Property id, email, name, is_admin

# Get specific user
$userResp = Invoke-WebRequest -Uri "http://localhost:3000/admin/users/5" `
    -Method GET -Headers @{Authorization="Bearer $adminToken"} -UseBasicParsing

Write-Output "✓ Get User: $($userResp.StatusCode)"

# Update admin status
$updateBody = @{ isAdmin = $true } | ConvertTo-Json
$updateResp = Invoke-WebRequest -Uri "http://localhost:3000/admin/users/5/admin" `
    -Method PUT -ContentType "application/json" -Body $updateBody `
    -Headers @{Authorization="Bearer $adminToken"} -UseBasicParsing

Write-Output "✓ Update Admin Status: $($updateResp.StatusCode)"
```

- [ ] /admin/users returns list of all users
- [ ] /admin/users/:id returns single user details
- [ ] PUT /admin/users/:id/admin updates admin status
- [ ] Non-admin users get 403 Forbidden

---

## Database Verification

### MySQL
- [ ] Database: `rate_limiter`
- [ ] Tables exist: `users`, `api_keys`, `audit_logs`
- [ ] User registration creates record in `users` table
- [ ] API key creation creates record in `api_keys` table
- [ ] Verify data persists after restart

### Redis
- [ ] Cache is operational
- [ ] Rate limiting data is stored
- [ ] Keys expire after time window

### Kafka
- [ ] Broker is running on port 9092
- [ ] Topic: `request-logs` exists (auto-created)
- [ ] Request logs are produced to Kafka

---

## Frontend UI Testing

### Home/Login Page
- [ ] Displays login form
- [ ] Email and password fields
- [ ] "Don't have an account?" link
- [ ] Submit button

### Register Page
- [ ] Displays registration form
- [ ] Email, password, confirm password, name fields
- [ ] Validation messages appear for invalid input
- [ ] Success message on registration
- [ ] "Already have an account?" link

### Dashboard Pages (After Login)
- [ ] Navigation tabs visible at top
- [ ] User name displayed in header
- [ ] Admin status badge shows (if admin)
- [ ] Logout button works

### API Keys Page
- [ ] Table displays existing keys
- [ ] Create button opens form
- [ ] Copy button works
- [ ] Delete button shows confirmation
- [ ] Empty state message if no keys

### Analytics Page (Admin)
- [ ] Overview cards show stats
- [ ] Traffic trends table with data
- [ ] Top APIs table with data
- [ ] Usage by user table with data
- [ ] Non-admin sees error message

### Audit Logs Page
- [ ] Table displays user's audit logs
- [ ] Actions are logged (login, create key, etc.)
- [ ] Timestamps are accurate
- [ ] Proper formatting

---

## Error Handling

### Invalid Requests
```powershell
# Missing required fields
$body = @{ email = "test@example.com" } | ConvertTo-Json
$resp = Invoke-WebRequest -Uri "http://localhost:3000/auth/register" `
    -Method POST -ContentType "application/json" -Body $body -UseBasicParsing `
    -ErrorAction SilentlyContinue

Write-Output "Missing password: $($resp.StatusCode)"
```

- [ ] Missing fields return 400 Bad Request
- [ ] Invalid email returns error
- [ ] Weak password returns error
- [ ] Duplicate email returns "user exists"
- [ ] Invalid credentials return error

### Authorization
```powershell
# Missing token
$resp = Invoke-WebRequest -Uri "http://localhost:3000/auth/me" `
    -Method GET -UseBasicParsing -ErrorAction SilentlyContinue

Write-Output "No token: $($resp.StatusCode)"

# Invalid token
$resp = Invoke-WebRequest -Uri "http://localhost:3000/auth/me" `
    -Method GET -Headers @{Authorization="Bearer invalid"} `
    -UseBasicParsing -ErrorAction SilentlyContinue

Write-Output "Invalid token: $($resp.StatusCode)"
```

- [ ] Missing token returns 401 Unauthorized
- [ ] Invalid token returns 401
- [ ] Expired token returns 401
- [ ] No admin privilege returns 403 Forbidden

---

## Performance Testing

```powershell
# Measure response time
$token = "YOUR_TOKEN"
$stopwatch = [System.Diagnostics.Stopwatch]::StartNew()

$resp = Invoke-WebRequest -Uri "http://localhost:3000/auth/me" `
    -Method GET -Headers @{Authorization="Bearer $token"} -UseBasicParsing

$stopwatch.Stop()
Write-Output "Response time: $($stopwatch.ElapsedMilliseconds)ms"
```

- [ ] /auth/me responds in < 100ms
- [ ] /admin/users responds in < 200ms
- [ ] /analytics endpoints respond in < 500ms
- [ ] No memory leaks (check Task Manager)

---

## Stress Testing (Optional)

```powershell
# Make 100 requests
$token = "YOUR_TOKEN"
$times = @()

for ($i = 1; $i -le 100; $i++) {
    $stopwatch = [System.Diagnostics.Stopwatch]::StartNew()
    
    try {
        $resp = Invoke-WebRequest -Uri "http://localhost:3000/auth/me" `
            -Method GET -Headers @{Authorization="Bearer $token"} `
            -UseBasicParsing -ErrorAction Stop
    } catch { }
    
    $stopwatch.Stop()
    $times += $stopwatch.ElapsedMilliseconds
}

Write-Output "Min: $($times | Measure-Object -Minimum).Minimum ms"
Write-Output "Max: $($times | Measure-Object -Maximum).Maximum ms"
Write-Output "Avg: $($times | Measure-Object -Average).Average ms"
```

- [ ] Server handles 100+ concurrent requests
- [ ] No crashes or memory issues
- [ ] Response times remain consistent

---

## Final Verification

- [ ] All services running without errors
- [ ] Database data persists after restart
- [ ] No console errors in browser DevTools
- [ ] No error logs in terminal windows
- [ ] All tests in this checklist pass ✓
- [ ] Ready for production testing

---

**Testing Completed:** ___________
**Tester Name:** ___________
**Notes:** ___________
