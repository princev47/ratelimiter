import React, { useEffect, useState } from 'react'
import { fetchAnalyticsOverview, fetchTopApis, fetchTrafficTrends, fetchUsageStats } from '../api'

function toNumber(value, fallback = 0) {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

function formatNumber(value) {
  return toNumber(value).toLocaleString()
}

function formatLatency(value) {
  if (value === null || value === undefined || value === '') return 'N/A'
  const n = Number(value)
  return Number.isFinite(n) ? `${n.toFixed(2)}ms` : 'N/A'
}

function formatTableLatency(value) {
  if (value === null || value === undefined || value === '') return 'N/A'
  const n = Number(value)
  return Number.isFinite(n) ? n.toFixed(2) : 'N/A'
}

export default function Analytics() {
  const [overview, setOverview] = useState(null)
  const [topApis, setTopApis] = useState([])
  const [trends, setTrends] = useState([])
  const [usage, setUsage] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [interval, setInterval] = useState('day')
  const [days, setDays] = useState(7)

  useEffect(() => {
    loadAnalytics()
  }, [interval, days])

  async function loadAnalytics() {
    setLoading(true)
    try {
      const [overviewData, topApisData, trendsData, usageData] = await Promise.all([
        fetchAnalyticsOverview(),
        fetchTopApis(10),
        fetchTrafficTrends(interval, days),
        fetchUsageStats(10)
      ])
      setOverview(overviewData)
      setTopApis(topApisData)
      setTrends(trendsData)
      setUsage(usageData)
      setError(null)
    } catch (err) {
      console.error(err)
      setError('Unable to load analytics')
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <div className="analytics"><p>Loading analytics...</p></div>
  if (error) return <div className="analytics"><div className="error">{error}</div></div>

  return (
    <div className="analytics">
      <div className="section">
        <h2>Analytics Overview</h2>
        {overview && (
          <div className="stats-grid">
            <div className="stat-card">
              <h3>Total Requests</h3>
              <p className="stat-value">{formatNumber(overview.total_requests)}</p>
            </div>
            <div className="stat-card">
              <h3>Blocked Requests</h3>
              <p className="stat-value">{formatNumber(overview.blocked_requests)}</p>
            </div>
            <div className="stat-card">
              <h3>Average Latency</h3>
              <p className="stat-value">{formatLatency(overview.avg_latency_ms)}</p>
            </div>
            <div className="stat-card">
              <h3>Unique API Keys</h3>
              <p className="stat-value">{formatNumber(overview.unique_api_keys)}</p>
            </div>
          </div>
        )}
      </div>

      <div className="section">
        <h2>Traffic Trends</h2>
        <div className="form-grid">
          <label>Interval
            <select value={interval} onChange={(e) => setInterval(e.target.value)}>
              <option value="hour">Hour</option>
              <option value="day">Day</option>
            </select>
          </label>
          <label>Days
            <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
              <option value={1}>Last 1 day</option>
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
            </select>
          </label>
        </div>
        <table>
          <thead>
            <tr>
              <th>Time Period</th>
              <th>Total Requests</th>
              <th>Blocked</th>
              <th>Avg Latency (ms)</th>
            </tr>
          </thead>
          <tbody>
            {trends.length === 0 ? (
              <tr><td colSpan={4}>No data</td></tr>
            ) : trends.map((trend, idx) => (
              <tr key={idx}>
                <td>{trend.period}</td>
                <td>{formatNumber(trend.request_count)}</td>
                <td>{formatNumber(trend.blocked_count)}</td>
                <td>{formatTableLatency(trend.avg_latency_ms)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="section">
        <h2>Top APIs</h2>
        <table>
          <thead>
            <tr>
              <th>Endpoint</th>
              <th>Request Count</th>
              <th>Blocked</th>
              <th>Avg Latency (ms)</th>
            </tr>
          </thead>
          <tbody>
            {topApis.length === 0 ? (
              <tr><td colSpan={4}>No data</td></tr>
            ) : topApis.map((api, idx) => (
              <tr key={idx}>
                <td><pre>{api.endpoint || api.path || api.api_key || 'Unknown'}</pre></td>
                <td>{formatNumber(api.request_count)}</td>
                <td>{formatNumber(api.blocked_count)}</td>
                <td>{formatTableLatency(api.avg_latency_ms)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="section">
        <h2>Usage by User</h2>
        <table>
          <thead>
            <tr>
              <th>User ID</th>
              <th>Request Count</th>
              <th>Blocked</th>
              <th>Avg Latency (ms)</th>
            </tr>
          </thead>
          <tbody>
            {usage.length === 0 ? (
              <tr><td colSpan={4}>No data</td></tr>
            ) : usage.map((user, idx) => (
              <tr key={idx}>
                <td>{user.user_id}</td>
                <td>{formatNumber(user.request_count)}</td>
                <td>{formatNumber(user.blocked_count)}</td>
                <td>{formatTableLatency(user.avg_latency_ms)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
