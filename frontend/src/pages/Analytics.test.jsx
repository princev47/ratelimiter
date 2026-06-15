import { render, screen, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'
import { vi } from 'vitest'
import Analytics from './Analytics'
import {
  fetchAnalyticsOverview,
  fetchTopApis,
  fetchTrafficTrends,
  fetchUsageStats
} from '../api'

vi.mock('../api', () => ({
  fetchAnalyticsOverview: vi.fn(),
  fetchTopApis: vi.fn(),
  fetchTrafficTrends: vi.fn(),
  fetchUsageStats: vi.fn()
}))

describe('Analytics', () => {
  test('renders analytics when numeric values are returned as strings', async () => {
    fetchAnalyticsOverview.mockResolvedValue({
      total_requests: '12',
      blocked_requests: '3',
      avg_latency_ms: '18.45',
      unique_api_keys: '2'
    })
    fetchTopApis.mockResolvedValue([
      { endpoint: '/api/limited', request_count: '8', blocked_count: '1', avg_latency_ms: '12.1' }
    ])
    fetchTrafficTrends.mockResolvedValue([
      { period: '2026-06-16', request_count: '12', blocked_count: '3', avg_latency_ms: '18.45' }
    ])
    fetchUsageStats.mockResolvedValue([
      { user_id: 1, request_count: '12', blocked_count: '3', avg_latency_ms: '18.45' }
    ])

    render(<Analytics />)

    await waitFor(() => expect(screen.getByText('Analytics Overview')).toBeInTheDocument())

    expect(screen.getAllByText('12').length).toBeGreaterThan(0)
    expect(screen.getByText('18.45ms')).toBeInTheDocument()
    expect(screen.getByText('/api/limited')).toBeInTheDocument()
    expect(screen.queryByText('Unable to load analytics')).not.toBeInTheDocument()
  })
})
