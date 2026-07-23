/**
 * MoneyLoop – k6 Load Test
 * Simulates 50 concurrent users for 60 seconds
 * Tests all key API endpoints with realistic traffic patterns
 * 300+ virtual user iterations per run
 */
import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Trend, Counter, Rate } from 'k6/metrics';
import { randomString, randomIntBetween } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';

// ─── Custom Metrics ───────────────────────────────────────
const responseTimeTrend    = new Trend('response_time_trend', true);
const successCounter       = new Counter('successful_requests');
const failureCounter       = new Counter('failed_requests');
const authSuccessRate      = new Rate('auth_success_rate');
const apiSuccessRate       = new Rate('api_success_rate');
const transactionCreateRate = new Rate('transaction_create_rate');
const budgetCreateRate     = new Rate('budget_create_rate');

// ─── Config ───────────────────────────────────────────────
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3001';
const CATEGORIES = ['Food', 'Transport', 'Entertainment', 'Bills', 'Health', 'Shopping', 'Education', 'Other'];
const TX_TYPES   = ['income', 'expense'];
const PERIODS    = ['weekly', 'monthly', 'yearly'];
const END_DATES  = { weekly: '2025-01-07', monthly: '2025-01-31', yearly: '2025-12-31' };

// ─── Options ──────────────────────────────────────────────
export const options = {
  stages: [
    { duration: '10s', target: 10  },  // Ramp up to 10 users
    { duration: '20s', target: 50  },  // Ramp up to 50 users
    { duration: '20s', target: 50  },  // Stay at 50 users
    { duration: '10s', target: 0   },  // Ramp down
  ],
  thresholds: {
    http_req_duration:      ['p(95)<2000'],  // 95% of requests < 2s
    http_req_failed:        ['rate<0.10'],   // < 10% failures allowed
    auth_success_rate:      ['rate>0.80'],   // > 80% auth success
    api_success_rate:       ['rate>0.80'],   // > 80% API success
  },
};

// ─── Helpers ──────────────────────────────────────────────
function makeHeaders(token) {
  const h = { 'Content-Type': 'application/json' };
  if (token) h['Authorization'] = `Bearer ${token}`;
  return h;
}

function login() {
  const payload = JSON.stringify({ identifier: 'test@moneyloop.com', password: 'Test@123!' });
  const res = http.post(`${BASE_URL}/api/v1/auth/login`, payload, { headers: makeHeaders() });
  const ok = check(res, {
    'Login status 200': r => r.status === 200,
    'Login has token':  r => { try { return JSON.parse(r.body).data?.token !== undefined; } catch { return false; } },
  });
  authSuccessRate.add(ok);
  if (!ok) return null;
  try { return JSON.parse(res.body).data?.token; } catch { return null; }
}

function checkResponse(res, groupName) {
  const ok = res.status >= 200 && res.status < 300;
  apiSuccessRate.add(ok);
  if (ok) successCounter.add(1);
  else     failureCounter.add(1);
  responseTimeTrend.add(res.timings.duration);
  return ok;
}

// ─── Main Scenario ─────────────────────────────────────────
export default function () {
  let token = null;

  // ── 1. Health Check ─────────────────────────────────────
  group('Health Check', () => {
    const res = http.get(`${BASE_URL}/health`, { headers: makeHeaders() });
    check(res, {
      'Health status 200':       r => r.status === 200,
      'Health response time ok': r => r.timings.duration < 1000,
      'Health is JSON':          r => r.headers['Content-Type']?.includes('application/json'),
    });
    checkResponse(res, 'health');
    sleep(0.1);
  });

  // ── 2. Auth – Register ───────────────────────────────────
  group('Auth Register', () => {
    const email = `loadtest_${randomString(8)}@moneyloop.com`;
    const payload = JSON.stringify({ email, password: 'Test@123!', username: `user_${randomString(6)}` });
    const res = http.post(`${BASE_URL}/api/v1/auth/register`, payload, { headers: makeHeaders() });
    check(res, {
      'Register 201 or 409': r => [200, 201, 409].includes(r.status),
    });
    checkResponse(res, 'register');
    sleep(0.2);
  });

  // ── 3. Auth – Login ──────────────────────────────────────
  group('Auth Login', () => {
    token = login();
    sleep(0.2);
  });

  if (!token) {
    sleep(1);
    return;  // Skip authenticated tests if login failed
  }

  // ── 4. Get Transactions ──────────────────────────────────
  group('Get Transactions', () => {
    const page  = randomIntBetween(1, 10);
    const limit = randomIntBetween(5, 20);
    const res   = http.get(
      `${BASE_URL}/api/v1/transactions?page=${page}&limit=${limit}`,
      { headers: makeHeaders(token) }
    );
    check(res, {
      'Transactions 200':      r => r.status === 200,
      'Has transactions array': r => { try { return Array.isArray(JSON.parse(r.body).data?.transactions); } catch { return false; } },
    });
    checkResponse(res, 'get_transactions');
    sleep(0.1);
  });

  // ── 5. Create Transaction ────────────────────────────────
  group('Create Transaction', () => {
    const type     = TX_TYPES[randomIntBetween(0, 1)];
    const category = CATEGORIES[randomIntBetween(0, CATEGORIES.length - 1)];
    const amount   = (randomIntBetween(1, 999) + Math.random()).toFixed(2);
    const payload  = JSON.stringify({
      amount: parseFloat(amount),
      type,
      category,
      date:        `2025-0${randomIntBetween(1, 9)}-${randomIntBetween(10, 28)}`,
      account:     'main',
      description: `Load test transaction ${randomString(10)}`,
    });
    const res = http.post(`${BASE_URL}/api/v1/transactions`, payload, { headers: makeHeaders(token) });
    const ok  = check(res, {
      'Create transaction 201': r => [200, 201].includes(r.status),
    });
    transactionCreateRate.add(ok);
    checkResponse(res, 'create_transaction');
    sleep(0.1);
  });

  // ── 6. Get Budgets ───────────────────────────────────────
  group('Get Budgets', () => {
    const res = http.get(`${BASE_URL}/api/v1/budgets`, { headers: makeHeaders(token) });
    check(res, {
      'Budgets 200':      r => r.status === 200,
      'Has budgets array': r => { try { return Array.isArray(JSON.parse(r.body).data?.budgets); } catch { return false; } },
    });
    checkResponse(res, 'get_budgets');
    sleep(0.1);
  });

  // ── 7. Create Budget ─────────────────────────────────────
  group('Create Budget', () => {
    const period  = PERIODS[randomIntBetween(0, 2)];
    const amount  = randomIntBetween(100, 5000);
    const payload = JSON.stringify({
      name:       `Load Test Budget ${randomString(6)}`,
      amount,
      period,
      startDate:  '2025-01-01',
      endDate:    END_DATES[period],
      categories: [CATEGORIES[randomIntBetween(0, CATEGORIES.length - 1)]],
    });
    const res = http.post(`${BASE_URL}/api/v1/budgets`, payload, { headers: makeHeaders(token) });
    const ok  = check(res, {
      'Create budget 201': r => [200, 201].includes(r.status),
    });
    budgetCreateRate.add(ok);
    checkResponse(res, 'create_budget');
    sleep(0.1);
  });

  // ── 8. Analytics Dashboard ───────────────────────────────
  group('Analytics Dashboard', () => {
    const res = http.get(`${BASE_URL}/api/v1/analytics/dashboard`, { headers: makeHeaders(token) });
    check(res, {
      'Analytics 200':  r => r.status === 200,
      'Has analytics':  r => { try { return JSON.parse(r.body).data?.analytics !== undefined; } catch { return false; } },
    });
    checkResponse(res, 'analytics_dashboard');
    sleep(0.1);
  });

  // ── 9. User Profile ──────────────────────────────────────
  group('User Profile', () => {
    const res = http.get(`${BASE_URL}/api/v1/users/profile`, { headers: makeHeaders(token) });
    check(res, {
      'Profile 200': r => r.status === 200,
      'Has user':    r => { try { return JSON.parse(r.body).data?.user !== undefined; } catch { return false; } },
    });
    checkResponse(res, 'user_profile');
    sleep(0.1);
  });

  // ── 10. Transaction Stats ─────────────────────────────────
  group('Transaction Stats', () => {
    const res = http.get(`${BASE_URL}/api/v1/transactions/stats/summary`, { headers: makeHeaders(token) });
    check(res, {
      'Stats 200 or 404': r => [200, 404].includes(r.status),
    });
    checkResponse(res, 'transaction_stats');
    sleep(0.1);
  });

  // ── 11. Spending Patterns ─────────────────────────────────
  group('Spending Patterns', () => {
    const months = randomIntBetween(1, 12);
    const res    = http.get(`${BASE_URL}/api/v1/analytics/spending-patterns?months=${months}`, { headers: makeHeaders(token) });
    check(res, {
      'Patterns 200 or 404': r => [200, 404].includes(r.status),
    });
    checkResponse(res, 'spending_patterns');
    sleep(0.1);
  });

  // ── 12. Budget Performance ────────────────────────────────
  group('Budget Performance', () => {
    const res = http.get(`${BASE_URL}/api/v1/analytics/budget-performance`, { headers: makeHeaders(token) });
    check(res, {
      'Budget perf 200 or 404': r => [200, 404].includes(r.status),
    });
    checkResponse(res, 'budget_performance');
    sleep(0.1);
  });

  // ── 13. Health Score ──────────────────────────────────────
  group('Financial Health Score', () => {
    const res = http.get(`${BASE_URL}/api/v1/analytics/health-score`, { headers: makeHeaders(token) });
    check(res, {
      'Health score 200 or 404': r => [200, 404].includes(r.status),
    });
    checkResponse(res, 'health_score');
    sleep(0.1);
  });

  // ── 14. User Notifications ────────────────────────────────
  group('User Notifications', () => {
    const res = http.get(`${BASE_URL}/api/v1/users/notifications`, { headers: makeHeaders(token) });
    check(res, {
      'Notifications 200 or 404': r => [200, 404].includes(r.status),
    });
    checkResponse(res, 'notifications');
    sleep(0.1);
  });

  // ── 15. User Stats ────────────────────────────────────────
  group('User Stats', () => {
    const res = http.get(`${BASE_URL}/api/v1/users/stats`, { headers: makeHeaders(token) });
    check(res, {
      'User stats 200 or 404': r => [200, 404].includes(r.status),
    });
    checkResponse(res, 'user_stats');
    sleep(0.1);
  });

  // ── 16. Filter Transactions ───────────────────────────────
  group('Filter Transactions', () => {
    const type = TX_TYPES[randomIntBetween(0, 1)];
    const res  = http.get(`${BASE_URL}/api/v1/transactions?type=${type}`, { headers: makeHeaders(token) });
    check(res, { 'Filter transactions 200': r => r.status === 200 });
    checkResponse(res, 'filter_transactions');
    sleep(0.1);
  });

  // ── 17. Budget Summary ────────────────────────────────────
  group('Budget Summary', () => {
    const res = http.get(`${BASE_URL}/api/v1/budgets/summary/overview`, { headers: makeHeaders(token) });
    check(res, { 'Budget summary 200 or 404': r => [200, 404].includes(r.status) });
    checkResponse(res, 'budget_summary');
    sleep(0.1);
  });

  // ── 18. Logout ────────────────────────────────────────────
  group('Logout', () => {
    const res = http.post(`${BASE_URL}/api/v1/auth/logout`, null, { headers: makeHeaders(token) });
    check(res, { 'Logout 200': r => [200, 201].includes(r.status) });
    checkResponse(res, 'logout');
    sleep(0.2);
  });

  sleep(randomIntBetween(1, 3));
}

// ─── Summary Report ───────────────────────────────────────
export function handleSummary(data) {
  return {
    'stdout': textSummary(data, { indent: ' ', enableColors: false }),
  };
}

function textSummary(data, options) {
  const d = data.metrics;
  let summary = '\n========== MoneyLoop k6 Load Test Summary ==========\n';
  summary += `VUs Max:          ${data.metrics.vus_max?.values?.max || 'N/A'}\n`;
  summary += `HTTP Requests:    ${data.metrics.http_reqs?.values?.count || 0}\n`;
  summary += `Success Rate:     ${(1 - (data.metrics.http_req_failed?.values?.rate || 0)).toFixed(2) * 100}%\n`;
  summary += `Avg Response:     ${(data.metrics.http_req_duration?.values?.avg || 0).toFixed(0)}ms\n`;
  summary += `P95 Response:     ${(data.metrics.http_req_duration?.values['p(95)'] || 0).toFixed(0)}ms\n`;
  summary += `P99 Response:     ${(data.metrics.http_req_duration?.values['p(99)'] || 0).toFixed(0)}ms\n`;
  summary += '=====================================================\n';
  return summary;
}
