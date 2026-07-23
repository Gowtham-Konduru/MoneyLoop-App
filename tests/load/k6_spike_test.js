/**
 * MoneyLoop – k6 Spike Test
 * Tests sudden traffic spikes (0 → 500 → 0 users)
 */
import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Counter } from 'k6/metrics';
import { randomString } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';

const spikeSuccess = new Rate('spike_success_rate');
const spikeTotal   = new Counter('spike_total_requests');
const BASE_URL     = __ENV.BASE_URL || 'http://localhost:3001';

export const options = {
  stages: [
    { duration: '5s',  target: 5   },   // Baseline
    { duration: '3s',  target: 500 },   // Sudden spike
    { duration: '10s', target: 500 },   // Maintain spike
    { duration: '3s',  target: 5   },   // Drop back
    { duration: '5s',  target: 0   },   // Zero
  ],
  thresholds: {
    http_req_failed:   ['rate<0.50'],   // Allow 50% failures during spike
    spike_success_rate: ['rate>0.50'],
  },
};

function makeHeaders(token) {
  const h = { 'Content-Type': 'application/json' };
  if (token) h['Authorization'] = `Bearer ${token}`;
  return h;
}

export default function () {
  group('Spike - Health', () => {
    const res = http.get(`${BASE_URL}/health`);
    const ok  = check(res, { 'Spike health ok': r => [200, 429, 503].includes(r.status) });
    spikeSuccess.add(ok);
    spikeTotal.add(1);
  });

  group('Spike - Login', () => {
    const payload = JSON.stringify({ identifier: 'test@moneyloop.com', password: 'Test@123!' });
    const res     = http.post(`${BASE_URL}/api/v1/auth/login`, payload, { headers: makeHeaders() });
    const ok      = check(res, { 'Spike login ok': r => [200, 401, 429, 503].includes(r.status) });
    spikeSuccess.add(ok);
    spikeTotal.add(1);

    let token = null;
    try { token = JSON.parse(res.body).data?.token; } catch {}

    if (token) {
      const r = http.get(`${BASE_URL}/api/v1/transactions`, { headers: makeHeaders(token) });
      const o = check(r, { 'Spike transactions ok': x => [200, 429, 503].includes(x.status) });
      spikeSuccess.add(o);
      spikeTotal.add(1);

      const budgetR = http.get(`${BASE_URL}/api/v1/budgets`, { headers: makeHeaders(token) });
      const budgetO = check(budgetR, { 'Spike budgets ok': x => [200, 429, 503].includes(x.status) });
      spikeSuccess.add(budgetO);
      spikeTotal.add(1);
    }
  });

  sleep(0.05);
}
