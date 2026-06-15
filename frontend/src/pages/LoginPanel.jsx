import React, { useState } from 'react'
import { login, register } from '../api'

export default function LoginPanel({ onLogin }) {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)
  const [loading, setLoading] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccess(null)
    try {
      if (mode === 'register') {
        await register(email, password, name)
        setSuccess('Registration complete. You can now sign in.')
        setMode('login')
        setName('')
      } else {
        const { token } = await login(email, password)
        localStorage.setItem('token', token)
        onLogin(token)
      }
    } catch (err) {
      console.error(err)
      setError(err.response?.data?.error || (mode === 'register' ? 'Registration failed' : 'Login failed'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-panel">
      <h2>{mode === 'register' ? 'Create your account' : 'Sign in to RateLimiter'}</h2>
      <p className="login-subtitle">
        {mode === 'register' ? 'Start managing API access and limits.' : 'Access your API keys, limits, and dashboard.'}
      </p>
      <form onSubmit={submit}>
        {mode === 'register' && (
          <label>Name<input value={name} onChange={(e) => setName(e.target.value)} required /></label>
        )}
        <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        <button type="submit" disabled={loading}>{loading ? (mode === 'register' ? 'Registering…' : 'Signing in…') : (mode === 'register' ? 'Register' : 'Sign in')}</button>
      </form>
      <div className="login-toggle">
        {mode === 'register' ? (
          <p>Already have an account? <button onClick={() => { setMode('login'); setError(null); setSuccess(null) }}>Sign in</button></p>
        ) : (
          <p>Need an account? <button onClick={() => { setMode('register'); setError(null); setSuccess(null) }}>Register</button></p>
        )}
      </div>
      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}
    </div>
  )
}
