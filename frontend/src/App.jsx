import React, { useEffect, useState } from 'react'
import AuditLogs from './pages/AuditLogs'
import RateLimitConfigs from './pages/RateLimitConfigs'
import UserApiKeys from './pages/UserApiKeys'
import LoginPanel from './pages/LoginPanel'
import Analytics from './pages/Analytics'
import AdminUsers from './pages/AdminUsers'
import { fetchProfile } from './api'

export default function App() {
  const [tab, setTab] = useState('audit')
  const [token, setToken] = useState(null)
  const [user, setUser] = useState(null)

  useEffect(() => {
    const tokenValue = localStorage.getItem('token')
    if (tokenValue) {
      setToken(tokenValue)
      loadProfile()
    }
  }, [])

  async function loadProfile() {
    try {
      const profile = await fetchProfile()
      setUser(profile)
    } catch (err) {
      console.error(err)
      handleLogout()
    }
  }

  function handleLogout() {
    localStorage.removeItem('token')
    setToken(null)
    setUser(null)
  }

  function handleLogin(tokenValue) {
    setToken(tokenValue)
    loadProfile()
  }

  if (!token) {
    return (
      <div className="app auth-app">
        <header className="auth-header">
          <div className="header-left">
            <h1>RateLimiter</h1>
            <div className="user-info">API access, keys, limits, and usage insights in one dashboard.</div>
          </div>
        </header>
        <main className="auth-main">
          <LoginPanel onLogin={handleLogin} />
        </main>
      </div>
    )
  }

  return (
    <div className="app">
      <header>
        <div className="header-left">
          <h1>RateLimiter Dashboard</h1>
          {user && <div className="user-info">Welcome, {user.name || user.email} {user.isAdmin && <span className="admin-badge">Admin</span>}</div>}
        </div>
        <div className="header-right">
          <button onClick={handleLogout}>Logout</button>
        </div>
      </header>
      <nav className="tabs">
        <button className={tab === 'audit' ? 'active' : ''} onClick={() => setTab('audit')}>Audit Logs</button>
        <button className={tab === 'configs' ? 'active' : ''} onClick={() => setTab('configs')}>Rate Limit Configs</button>
        <button className={tab === 'keys' ? 'active' : ''} onClick={() => setTab('keys')}>API Keys</button>
        <button className={tab === 'analytics' ? 'active' : ''} onClick={() => setTab('analytics')}>Analytics</button>
        {user && user.isAdmin && (
          <button className={tab === 'users' ? 'active' : ''} onClick={() => setTab('users')}>Users</button>
        )}
      </nav>
      <main>
        {tab === 'audit' && <AuditLogs />}
        {tab === 'configs' && <RateLimitConfigs />}
        {tab === 'keys' && <UserApiKeys />}
        {tab === 'analytics' && <Analytics />}
        {tab === 'users' && <AdminUsers />}
      </main>
    </div>
  )
}
