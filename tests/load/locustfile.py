"""
MoneyLoop – Locust Performance Test
Tests API performance with 100 concurrent users
"""

import os
import json
import random
import string
from locust import HttpUser, task, between, events
from faker import Faker

fake = Faker()
CATEGORIES = ['Food', 'Transport', 'Entertainment', 'Bills', 'Health', 'Shopping']
PERIODS    = ['weekly', 'monthly', 'yearly']
END_DATES  = {'weekly': '2025-01-07', 'monthly': '2025-01-31', 'yearly': '2025-12-31'}


class MoneyLoopUser(HttpUser):
    """Simulates a MoneyLoop user performing typical operations"""
    wait_time = between(0.5, 2.0)
    token     = None

    def on_start(self):
        """Login on start"""
        self.login()

    def login(self):
        """Authenticate and store token"""
        payload = {"identifier": "test@moneyloop.com", "password": "Test@123!"}
        with self.client.post("/api/v1/auth/login", json=payload,
                              name="Auth - Login", catch_response=True) as res:
            if res.status_code == 200:
                try:
                    self.token = res.json().get("data", {}).get("token")
                    res.success()
                except Exception:
                    res.failure("Failed to parse token")
            else:
                res.failure(f"Login failed: {res.status_code}")

    def get_auth_headers(self):
        if self.token:
            return {"Authorization": f"Bearer {self.token}", "Content-Type": "application/json"}
        return {"Content-Type": "application/json"}

    # ── Health ────────────────────────────────────────────
    @task(3)
    def health_check(self):
        """TC-LC-HEALTH: Health endpoint"""
        with self.client.get("/health", name="Health Check", catch_response=True) as res:
            if res.status_code == 200:
                res.success()
            else:
                res.failure(f"Health failed: {res.status_code}")

    # ── Auth ──────────────────────────────────────────────
    @task(2)
    def get_current_user(self):
        """TC-LC-AUTH-ME: Get current user"""
        with self.client.get("/api/v1/auth/me", headers=self.get_auth_headers(),
                             name="Auth - Get Current User", catch_response=True) as res:
            if res.status_code in [200, 401]:
                res.success()
            else:
                res.failure(f"Get user failed: {res.status_code}")

    # ── Transactions ──────────────────────────────────────
    @task(10)
    def get_transactions(self):
        """TC-LC-TX-GET: List transactions"""
        page  = random.randint(1, 5)
        limit = random.choice([10, 20, 50])
        with self.client.get(
            f"/api/v1/transactions?page={page}&limit={limit}",
            headers=self.get_auth_headers(),
            name="Transactions - List",
            catch_response=True
        ) as res:
            if res.status_code in [200, 401]:
                res.success()
            else:
                res.failure(f"Get transactions failed: {res.status_code}")

    @task(8)
    def create_transaction(self):
        """TC-LC-TX-CREATE: Create transaction"""
        payload = {
            "amount":      round(random.uniform(1, 5000), 2),
            "type":        random.choice(["income", "expense"]),
            "category":    random.choice(CATEGORIES),
            "date":        f"2025-{random.randint(1, 9):02d}-{random.randint(1, 28):02d}",
            "account":     "main",
            "description": fake.sentence()[:100],
        }
        with self.client.post(
            "/api/v1/transactions", json=payload,
            headers=self.get_auth_headers(),
            name="Transactions - Create",
            catch_response=True
        ) as res:
            if res.status_code in [200, 201, 401, 429]:
                res.success()
            else:
                res.failure(f"Create transaction failed: {res.status_code}")

    @task(5)
    def get_transaction_stats(self):
        """TC-LC-TX-STATS: Get transaction stats"""
        with self.client.get(
            "/api/v1/transactions/stats/summary",
            headers=self.get_auth_headers(),
            name="Transactions - Stats",
            catch_response=True
        ) as res:
            if res.status_code in [200, 401, 404]:
                res.success()
            else:
                res.failure(f"Stats failed: {res.status_code}")

    @task(3)
    def filter_transactions_by_type(self):
        """TC-LC-TX-FILTER: Filter transactions"""
        tx_type = random.choice(["income", "expense"])
        with self.client.get(
            f"/api/v1/transactions?type={tx_type}",
            headers=self.get_auth_headers(),
            name="Transactions - Filter by Type",
            catch_response=True
        ) as res:
            if res.status_code in [200, 401]:
                res.success()
            else:
                res.failure(f"Filter failed: {res.status_code}")

    # ── Budgets ───────────────────────────────────────────
    @task(8)
    def get_budgets(self):
        """TC-LC-BUD-GET: List budgets"""
        with self.client.get(
            "/api/v1/budgets",
            headers=self.get_auth_headers(),
            name="Budgets - List",
            catch_response=True
        ) as res:
            if res.status_code in [200, 401]:
                res.success()
            else:
                res.failure(f"Get budgets failed: {res.status_code}")

    @task(5)
    def create_budget(self):
        """TC-LC-BUD-CREATE: Create budget"""
        period  = random.choice(PERIODS)
        payload = {
            "name":       f"Locust Budget {fake.word().capitalize()}",
            "amount":     random.randint(100, 5000),
            "period":     period,
            "startDate":  "2025-01-01",
            "endDate":    END_DATES[period],
            "categories": random.sample(CATEGORIES, random.randint(1, 3)),
        }
        with self.client.post(
            "/api/v1/budgets", json=payload,
            headers=self.get_auth_headers(),
            name="Budgets - Create",
            catch_response=True
        ) as res:
            if res.status_code in [200, 201, 401, 429]:
                res.success()
            else:
                res.failure(f"Create budget failed: {res.status_code}")

    @task(3)
    def get_budget_summary(self):
        """TC-LC-BUD-SUMMARY: Budget summary"""
        with self.client.get(
            "/api/v1/budgets/summary/overview",
            headers=self.get_auth_headers(),
            name="Budgets - Summary",
            catch_response=True
        ) as res:
            if res.status_code in [200, 401, 404]:
                res.success()
            else:
                res.failure(f"Budget summary failed: {res.status_code}")

    # ── Analytics ─────────────────────────────────────────
    @task(7)
    def get_dashboard_analytics(self):
        """TC-LC-ANA-DASH: Dashboard analytics"""
        with self.client.get(
            "/api/v1/analytics/dashboard",
            headers=self.get_auth_headers(),
            name="Analytics - Dashboard",
            catch_response=True
        ) as res:
            if res.status_code in [200, 401]:
                res.success()
            else:
                res.failure(f"Analytics failed: {res.status_code}")

    @task(3)
    def get_spending_patterns(self):
        """TC-LC-ANA-PATTERNS: Spending patterns"""
        months = random.randint(1, 12)
        with self.client.get(
            f"/api/v1/analytics/spending-patterns?months={months}",
            headers=self.get_auth_headers(),
            name="Analytics - Spending Patterns",
            catch_response=True
        ) as res:
            if res.status_code in [200, 401, 404]:
                res.success()
            else:
                res.failure(f"Spending patterns failed: {res.status_code}")

    @task(2)
    def get_budget_performance(self):
        """TC-LC-ANA-BUDPERF: Budget performance"""
        with self.client.get(
            "/api/v1/analytics/budget-performance",
            headers=self.get_auth_headers(),
            name="Analytics - Budget Performance",
            catch_response=True
        ) as res:
            if res.status_code in [200, 401, 404]:
                res.success()
            else:
                res.failure(f"Budget performance failed: {res.status_code}")

    @task(2)
    def get_health_score(self):
        """TC-LC-ANA-HEALTH: Financial health score"""
        with self.client.get(
            "/api/v1/analytics/health-score",
            headers=self.get_auth_headers(),
            name="Analytics - Health Score",
            catch_response=True
        ) as res:
            if res.status_code in [200, 401, 404]:
                res.success()
            else:
                res.failure(f"Health score failed: {res.status_code}")

    # ── User Profile ──────────────────────────────────────
    @task(5)
    def get_user_profile(self):
        """TC-LC-USR-PROFILE: Get user profile"""
        with self.client.get(
            "/api/v1/users/profile",
            headers=self.get_auth_headers(),
            name="Users - Profile",
            catch_response=True
        ) as res:
            if res.status_code in [200, 401]:
                res.success()
            else:
                res.failure(f"Profile failed: {res.status_code}")

    @task(2)
    def get_user_stats(self):
        """TC-LC-USR-STATS: Get user stats"""
        with self.client.get(
            "/api/v1/users/stats",
            headers=self.get_auth_headers(),
            name="Users - Stats",
            catch_response=True
        ) as res:
            if res.status_code in [200, 401, 404]:
                res.success()
            else:
                res.failure(f"User stats failed: {res.status_code}")

    @task(2)
    def get_notifications(self):
        """TC-LC-USR-NOTIF: Get notifications"""
        with self.client.get(
            "/api/v1/users/notifications",
            headers=self.get_auth_headers(),
            name="Users - Notifications",
            catch_response=True
        ) as res:
            if res.status_code in [200, 401, 404]:
                res.success()
            else:
                res.failure(f"Notifications failed: {res.status_code}")

    @task(1)
    def logout_and_login(self):
        """TC-LC-AUTH-CYCLE: Logout and re-login"""
        with self.client.post(
            "/api/v1/auth/logout",
            headers=self.get_auth_headers(),
            name="Auth - Logout",
            catch_response=True
        ) as res:
            if res.status_code in [200, 401]:
                res.success()
            else:
                res.failure(f"Logout failed: {res.status_code}")
        self.token = None
        self.login()
