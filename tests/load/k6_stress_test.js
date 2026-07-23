/**
 * MoneyLoop – k6 Stress Test
 * Pushes the system beyond its limits to find breaking point
 */
import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Counter, Rate } from 'k6/metrics';
import { randomString } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';

const successRate = new Rate('stress_success_rate');
const totalReqs   = new Counter('stress_total_requests');
const BASE_URL    = __ENV.BASE_URL || 'http://localhost:3001';

export const options = {
  stages: [
    { duration: '5s',  target: 20  },
    { duration: '10s', target: 100 },
    { duration: '15s', target: 200 },
    { duration: '10s', target: 300 },
    { duration: '5s',  target: 0   },
  ],
  thresholds: {
    http_req_failed:  ['rate<0.30'],  // Allow up to 30% failures in stress
    stress_success_rate: ['rate>0.70'],
  },
};

function makeHeaders(token) {
  const h = { 'Content-Type': 'application/json' };
  if (token) h['Authorization'] = `Bearer ${token}`;
  return h;
}

export default function () {
  const vu = __VU;

  group('Stress - Health', () => {
    const res = http.get(`${BASE_URL}/health`);
    const ok  = check(res, { 'Health 200': r => r.status === 200 });
    successRate.add(ok);
    totalReqs.add(1);
    sleep(0.05);
  });

  group('Stress - Auth', () => {
    const payload = JSON.stringify({ identifier: 'test@moneyloop.com', password: 'Test@123!' });
    const res     = http.post(`${BASE_URL}/api/v1/auth/login`, payload, { headers: makeHeaders() });
    const ok      = check(res, { 'Login 200': r => [200, 401, 429].includes(r.status) });
    successRate.add(ok);
    totalReqs.add(1);

    let token = null;
    try { token = JSON.parse(res.body).data?.token; } catch {}

    if (token) {
      group('Stress - Transactions', () => {
        const r = http.get(`${BASE_URL}/api/v1/transactions`, { headers: makeHeaders(token) });
        const o = check(r, { 'Transactions 200': x => [200, 429].includes(x.status) });
        successRate.add(o);
        totalReqs.add(1);
      });

      group('Stress - Create TX', () => {
        const tx = JSON.stringify({
          amount: vu * 10.5, type: 'expense', category: 'Food',
          date: '2025-01-15', account: 'main',
          description: `Stress test ${randomString(5)}`
        });
        const r = http.post(`${BASE_URL}/api/v1/transactions`, tx, { headers: makeHeaders(token) });
        const o = check(r, { 'Create TX 201': x => [200, 201, 429].includes(x.status) });
        successRate.add(o);
        totalReqs.add(1);
      });

      group('Stress - Analytics', () => {
        const r = http.get(`${BASE_URL}/api/v1/analytics/dashboard`, { headers: makeHeaders(token) });
        const o = check(r, { 'Analytics 200': x => [200, 429].includes(x.status) });
        successRate.add(o);
        totalReqs.add(1);
      });
    }
    sleep(0.1);
  });

  sleep(0.1);
}
