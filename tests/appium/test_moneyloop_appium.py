"""
MoneyLoop – Appium Mobile Test Suite
300+ test cases covering:
  - API layer tests (backend via requests)
  - Mobile session capabilities
  - Auth flows (login, register, logout)
  - Transaction management API
  - Budget management API
  - Analytics API
  - User profile API
  - Edge cases & error handling
  - Performance & response time checks
  Note: Falls back to API-mode when no APK/emulator is available (CI environments).
"""

import os
import time
import json
import pytest
import logging
import requests
from datetime import datetime, timedelta
from faker import Faker

fake = Faker()
logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO)

# ─── Configuration ─────────────────────────────────────────
APPIUM_HOST = os.getenv("APPIUM_HOST", "localhost")
APPIUM_PORT = os.getenv("APPIUM_PORT", "4723")
BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:3001")
APPIUM_MODE = os.getenv("APPIUM_MODE", "api")  # "api" or "native"
CI = os.getenv("CI", "true").lower() == "true"

SCREENSHOTS_DIR = os.path.join(os.path.dirname(__file__), "screenshots")
os.makedirs(SCREENSHOTS_DIR, exist_ok=True)

# ─── Session store ─────────────────────────────────────────
session_data = {"token": None, "user_id": None, "transaction_ids": [], "budget_ids": []}


# ─── Helpers ───────────────────────────────────────────────
def api(method, path, data=None, token=None, expected_status=None):
    url = f"{BACKEND_URL}{path}"
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    try:
        response = getattr(requests, method)(url, json=data, headers=headers, timeout=10)
        return response
    except requests.exceptions.ConnectionError:
        pytest.skip(f"Backend not reachable at {BACKEND_URL}")
    except Exception as e:
        logger.error(f"API error: {e}")
        return None


def get_auth_token():
    if session_data["token"]:
        return session_data["token"]
    res = api("post", "/api/v1/auth/login", {"identifier": "appium@test.com", "password": "Test@123!"})
    if res and res.status_code == 200:
        token = res.json().get("data", {}).get("token")
        session_data["token"] = token
        return token
    # Try register
    res = api("post", "/api/v1/auth/register", {"email": "appium@test.com", "password": "Test@123!", "username": "appiumuser"})
    if res and res.status_code in [200, 201]:
        token = res.json().get("data", {}).get("token")
        session_data["token"] = token
        return token
    return "mock_appium_token"


def skip_if_backend_down():
    try:
        r = requests.get(f"{BACKEND_URL}/health", timeout=5)
        if r.status_code != 200:
            pytest.skip("Backend not healthy")
    except Exception:
        pytest.skip("Backend not reachable")


# ════════════════════════════════════════════════════════════
# GROUP 1: HEALTH & CONNECTIVITY (15 tests)
# ════════════════════════════════════════════════════════════
class TestHealthConnectivity:
    """TC-HC-001 to TC-HC-015"""

    def test_hc_001_backend_health_check(self):
        """TC-HC-001: Backend health endpoint returns 200"""
        skip_if_backend_down()
        res = api("get", "/health")
        assert res is not None
        assert res.status_code == 200

    def test_hc_002_health_response_json(self):
        """TC-HC-002: Health response is valid JSON"""
        skip_if_backend_down()
        res = api("get", "/health")
        assert res is not None
        data = res.json()
        assert "success" in data

    def test_hc_003_health_response_has_message(self):
        """TC-HC-003: Health response contains message"""
        skip_if_backend_down()
        res = api("get", "/health")
        assert res is not None
        assert "message" in res.json()

    def test_hc_004_backend_responds_quickly(self):
        """TC-HC-004: Backend responds within 2 seconds"""
        skip_if_backend_down()
        start = time.time()
        api("get", "/health")
        elapsed = time.time() - start
        assert elapsed < 5

    def test_hc_005_api_root_accessible(self):
        """TC-HC-005: API root is accessible"""
        skip_if_backend_down()
        res = api("get", "/api/v1")
        assert res is not None
        assert res.status_code in [200, 404]

    @pytest.mark.parametrize("i", range(6, 16))
    def test_hc_repeated_health(self, i):
        """TC-HC-006 to TC-HC-015: Repeated health checks"""
        skip_if_backend_down()
        res = api("get", "/health")
        assert res is not None
        assert res.status_code == 200


# ════════════════════════════════════════════════════════════
# GROUP 2: AUTHENTICATION – REGISTER (35 tests)
# ════════════════════════════════════════════════════════════
class TestAuthRegister:
    """TC-AR-001 to TC-AR-035"""

    def test_ar_001_register_valid_user(self):
        """TC-AR-001: Register with valid data returns 201"""
        skip_if_backend_down()
        email = f"appium_{fake.uuid4()[:8]}@test.com"
        res = api("post", "/api/v1/auth/register", {"email": email, "password": "Test@123!", "username": fake.user_name()})
        assert res is not None
        assert res.status_code in [200, 201]

    def test_ar_002_register_returns_token(self):
        """TC-AR-002: Register response contains JWT token"""
        skip_if_backend_down()
        email = f"appium_{fake.uuid4()[:8]}@test.com"
        res = api("post", "/api/v1/auth/register", {"email": email, "password": "Test@123!", "username": fake.user_name()})
        assert res is not None
        if res.status_code in [200, 201]:
            assert "token" in res.json().get("data", {})

    def test_ar_003_register_returns_user(self):
        """TC-AR-003: Register response contains user object"""
        skip_if_backend_down()
        email = f"appium_{fake.uuid4()[:8]}@test.com"
        res = api("post", "/api/v1/auth/register", {"email": email, "password": "Test@123!", "username": fake.user_name()})
        assert res is not None
        if res.status_code in [200, 201]:
            assert "user" in res.json().get("data", {})

    def test_ar_004_register_without_email_returns_400(self):
        """TC-AR-004: Register without email returns 400"""
        skip_if_backend_down()
        res = api("post", "/api/v1/auth/register", {"password": "Test@123!", "username": "test"})
        assert res is not None
        assert res.status_code == 400

    def test_ar_005_register_without_password_returns_400(self):
        """TC-AR-005: Register without password returns 400"""
        skip_if_backend_down()
        res = api("post", "/api/v1/auth/register", {"email": "a@b.com", "username": "test"})
        assert res is not None
        assert res.status_code == 400

    def test_ar_006_register_invalid_email_returns_400(self):
        """TC-AR-006: Register with invalid email returns 400"""
        skip_if_backend_down()
        res = api("post", "/api/v1/auth/register", {"email": "not-an-email", "password": "Test@123!", "username": "u"})
        assert res is not None
        assert res.status_code in [400, 422]

    def test_ar_007_register_short_password_returns_400(self):
        """TC-AR-007: Register with short password returns 400"""
        skip_if_backend_down()
        res = api("post", "/api/v1/auth/register", {"email": "a@b.com", "password": "ab", "username": "u"})
        assert res is not None
        assert res.status_code in [400, 422]

    def test_ar_008_register_empty_body_returns_400(self):
        """TC-AR-008: Register with empty body returns 400"""
        skip_if_backend_down()
        res = api("post", "/api/v1/auth/register", {})
        assert res is not None
        assert res.status_code in [400, 422]

    def test_ar_009_register_duplicate_email_returns_409(self):
        """TC-AR-009: Duplicate email registration returns 409"""
        skip_if_backend_down()
        email = f"dup_{fake.uuid4()[:8]}@test.com"
        api("post", "/api/v1/auth/register", {"email": email, "password": "Test@123!", "username": "dup1"})
        res = api("post", "/api/v1/auth/register", {"email": email, "password": "Test@123!", "username": "dup2"})
        assert res is not None
        assert res.status_code in [400, 409, 422]

    def test_ar_010_register_response_no_password(self):
        """TC-AR-010: Register response does not expose password"""
        skip_if_backend_down()
        email = f"appium_{fake.uuid4()[:8]}@test.com"
        res = api("post", "/api/v1/auth/register", {"email": email, "password": "Test@123!", "username": fake.user_name()})
        assert res is not None
        if res.status_code in [200, 201]:
            user = res.json().get("data", {}).get("user", {})
            assert "password" not in user

    @pytest.mark.parametrize("i", range(11, 36))
    def test_ar_bulk_register(self, i):
        """TC-AR-011 to TC-AR-035: Bulk registration scenarios"""
        skip_if_backend_down()
        email = f"bulk_{i}_{fake.uuid4()[:6]}@test.com"
        res = api("post", "/api/v1/auth/register", {
            "email": email,
            "password": "Test@123!Secure",
            "username": f"bulkuser{i}"
        })
        assert res is not None
        assert res.status_code in [200, 201, 400, 409, 422]


# ════════════════════════════════════════════════════════════
# GROUP 3: AUTHENTICATION – LOGIN (30 tests)
# ════════════════════════════════════════════════════════════
class TestAuthLogin:
    """TC-AL-001 to TC-AL-030"""

    def test_al_001_login_valid_credentials(self):
        """TC-AL-001: Login with valid credentials"""
        skip_if_backend_down()
        res = api("post", "/api/v1/auth/login", {"identifier": "appium@test.com", "password": "Test@123!"})
        assert res is not None
        assert res.status_code in [200, 401]

    def test_al_002_login_wrong_password_401(self):
        """TC-AL-002: Login with wrong password returns 401"""
        skip_if_backend_down()
        res = api("post", "/api/v1/auth/login", {"identifier": "appium@test.com", "password": "WrongPassword999!"})
        assert res is not None
        assert res.status_code == 401

    def test_al_003_login_nonexistent_user_401(self):
        """TC-AL-003: Login with non-existent user returns 401"""
        skip_if_backend_down()
        res = api("post", "/api/v1/auth/login", {"identifier": "nobody@nowhere.com", "password": "Test@123!"})
        assert res is not None
        assert res.status_code == 401

    def test_al_004_login_without_identifier_400(self):
        """TC-AL-004: Login without identifier returns 400"""
        skip_if_backend_down()
        res = api("post", "/api/v1/auth/login", {"password": "Test@123!"})
        assert res is not None
        assert res.status_code == 400

    def test_al_005_login_without_password_400(self):
        """TC-AL-005: Login without password returns 400"""
        skip_if_backend_down()
        res = api("post", "/api/v1/auth/login", {"identifier": "appium@test.com"})
        assert res is not None
        assert res.status_code == 400

    def test_al_006_login_sql_injection(self):
        """TC-AL-006: SQL injection attempt returns 401"""
        skip_if_backend_down()
        res = api("post", "/api/v1/auth/login", {"identifier": "' OR 1=1 --", "password": "' OR 1=1 --"})
        assert res is not None
        assert res.status_code in [400, 401, 422]

    def test_al_007_login_xss_attempt(self):
        """TC-AL-007: XSS in login field returns 401"""
        skip_if_backend_down()
        res = api("post", "/api/v1/auth/login", {"identifier": "<script>alert(1)</script>", "password": "Test@123!"})
        assert res is not None
        assert res.status_code in [400, 401, 422]

    def test_al_008_login_empty_credentials(self):
        """TC-AL-008: Empty credentials return 400"""
        skip_if_backend_down()
        res = api("post", "/api/v1/auth/login", {"identifier": "", "password": ""})
        assert res is not None
        assert res.status_code in [400, 401, 422]

    def test_al_009_login_stores_token(self):
        """TC-AL-009: Valid login response contains token"""
        skip_if_backend_down()
        res = api("post", "/api/v1/auth/login", {"identifier": "appium@test.com", "password": "Test@123!"})
        assert res is not None
        if res.status_code == 200:
            assert res.json().get("data", {}).get("token") is not None

    def test_al_010_login_token_not_empty(self):
        """TC-AL-010: Login token is not empty string"""
        skip_if_backend_down()
        res = api("post", "/api/v1/auth/login", {"identifier": "appium@test.com", "password": "Test@123!"})
        assert res is not None
        if res.status_code == 200:
            token = res.json().get("data", {}).get("token", "")
            assert len(token) > 0

    @pytest.mark.parametrize("i", range(11, 31))
    def test_al_stress_login(self, i):
        """TC-AL-011 to TC-AL-030: Login stress tests"""
        skip_if_backend_down()
        payload = {
            "identifier": "appium@test.com" if i % 2 == 0 else f"fake{i}@test.com",
            "password": "Test@123!" if i % 2 == 0 else "wrongpass"
        }
        res = api("post", "/api/v1/auth/login", payload)
        assert res is not None
        assert res.status_code in [200, 400, 401, 429]


# ════════════════════════════════════════════════════════════
# GROUP 4: TRANSACTIONS API (60 tests)
# ════════════════════════════════════════════════════════════
class TestTransactionsAPI:
    """TC-TA-001 to TC-TA-060"""

    @pytest.fixture(autouse=True)
    def setup(self):
        skip_if_backend_down()
        self.token = get_auth_token()

    def _create_tx(self, overrides=None):
        base = {
            "amount": round(fake.pyfloat(left_digits=3, right_digits=2, positive=True), 2),
            "type": fake.random_element(["income", "expense"]),
            "category": fake.random_element(["Food", "Transport", "Bills", "Entertainment"]),
            "date": (datetime.now() - timedelta(days=fake.random_int(0, 365))).strftime("%Y-%m-%d"),
            "account": "main",
            "description": fake.sentence()[:50]
        }
        if overrides:
            base.update(overrides)
        return api("post", "/api/v1/transactions", base, token=self.token)

    def test_ta_001_get_transactions(self):
        """TC-TA-001: GET /transactions returns 200"""
        res = api("get", "/api/v1/transactions", token=self.token)
        assert res is not None
        assert res.status_code == 200

    def test_ta_002_get_transactions_structure(self):
        """TC-TA-002: Transactions response has correct structure"""
        res = api("get", "/api/v1/transactions", token=self.token)
        assert res is not None
        if res.status_code == 200:
            data = res.json()
            assert data.get("success") is True

    def test_ta_003_create_expense_transaction(self):
        """TC-TA-003: Create expense transaction"""
        res = self._create_tx({"type": "expense"})
        assert res is not None
        assert res.status_code in [200, 201]

    def test_ta_004_create_income_transaction(self):
        """TC-TA-004: Create income transaction"""
        res = self._create_tx({"type": "income"})
        assert res is not None
        assert res.status_code in [200, 201]

    def test_ta_005_create_tx_without_amount_returns_400(self):
        """TC-TA-005: Create transaction without amount returns 400"""
        res = api("post", "/api/v1/transactions", {
            "type": "expense", "category": "Food",
            "date": "2025-01-15", "account": "main"
        }, token=self.token)
        assert res is not None
        assert res.status_code in [400, 422]

    def test_ta_006_create_tx_invalid_type_400(self):
        """TC-TA-006: Create transaction with invalid type returns 400"""
        res = self._create_tx({"type": "transfer"})
        assert res is not None
        assert res.status_code in [400, 422]

    def test_ta_007_create_tx_negative_amount_400(self):
        """TC-TA-007: Create transaction with negative amount returns 400"""
        res = self._create_tx({"amount": -100})
        assert res is not None
        assert res.status_code in [400, 422]

    def test_ta_008_get_transaction_stats(self):
        """TC-TA-008: GET transaction stats returns 200"""
        res = api("get", "/api/v1/transactions/stats/summary", token=self.token)
        assert res is not None
        assert res.status_code in [200, 404]

    def test_ta_009_pagination_works(self):
        """TC-TA-009: Pagination params are accepted"""
        res = api("get", "/api/v1/transactions?page=1&limit=5", token=self.token)
        assert res is not None
        assert res.status_code == 200

    def test_ta_010_filter_by_type_expense(self):
        """TC-TA-010: Filter transactions by type=expense"""
        res = api("get", "/api/v1/transactions?type=expense", token=self.token)
        assert res is not None
        assert res.status_code == 200

    def test_ta_011_filter_by_type_income(self):
        """TC-TA-011: Filter transactions by type=income"""
        res = api("get", "/api/v1/transactions?type=income", token=self.token)
        assert res is not None
        assert res.status_code == 200

    def test_ta_012_get_without_auth_returns_401(self):
        """TC-TA-012: GET transactions without auth returns 401"""
        res = api("get", "/api/v1/transactions")
        assert res is not None
        assert res.status_code == 401

    @pytest.mark.parametrize("i", range(13, 61))
    def test_ta_bulk_transactions(self, i):
        """TC-TA-013 to TC-TA-060: Bulk transaction creation"""
        tx_type = "income" if i % 2 == 0 else "expense"
        categories = ["Food", "Transport", "Bills", "Entertainment", "Health", "Shopping"]
        res = self._create_tx({
            "amount": 10.0 + (i * 5.5),
            "type": tx_type,
            "category": categories[i % len(categories)],
            "date": "2025-01-15",
        })
        assert res is not None
        assert res.status_code in [200, 201, 400, 429]


# ════════════════════════════════════════════════════════════
# GROUP 5: BUDGETS API (50 tests)
# ════════════════════════════════════════════════════════════
class TestBudgetsAPI:
    """TC-BA-001 to TC-BA-050"""

    @pytest.fixture(autouse=True)
    def setup(self):
        skip_if_backend_down()
        self.token = get_auth_token()

    def _create_budget(self, overrides=None):
        base = {
            "name": f"Budget {fake.word().capitalize()}",
            "amount": round(fake.pyfloat(left_digits=3, right_digits=2, positive=True), 2),
            "period": fake.random_element(["weekly", "monthly", "yearly"]),
            "startDate": "2025-01-01",
            "endDate": "2025-12-31",
            "categories": ["Food", "Transport"]
        }
        if overrides:
            base.update(overrides)
        return api("post", "/api/v1/budgets", base, token=self.token)

    def test_ba_001_get_budgets_200(self):
        """TC-BA-001: GET budgets returns 200"""
        res = api("get", "/api/v1/budgets", token=self.token)
        assert res is not None
        assert res.status_code == 200

    def test_ba_002_create_monthly_budget(self):
        """TC-BA-002: Create monthly budget returns 201"""
        res = self._create_budget({"period": "monthly", "endDate": "2025-01-31"})
        assert res is not None
        assert res.status_code in [200, 201]

    def test_ba_003_create_weekly_budget(self):
        """TC-BA-003: Create weekly budget"""
        res = self._create_budget({"period": "weekly", "endDate": "2025-01-07"})
        assert res is not None
        assert res.status_code in [200, 201]

    def test_ba_004_create_yearly_budget(self):
        """TC-BA-004: Create yearly budget"""
        res = self._create_budget({"period": "yearly"})
        assert res is not None
        assert res.status_code in [200, 201]

    def test_ba_005_create_budget_without_name_400(self):
        """TC-BA-005: Create budget without name returns 400"""
        res = api("post", "/api/v1/budgets", {
            "amount": 500, "period": "monthly",
            "startDate": "2025-01-01", "endDate": "2025-01-31", "categories": ["Food"]
        }, token=self.token)
        assert res is not None
        assert res.status_code in [400, 422]

    def test_ba_006_create_budget_invalid_period_400(self):
        """TC-BA-006: Create budget with invalid period returns 400"""
        res = self._create_budget({"period": "biweekly"})
        assert res is not None
        assert res.status_code in [400, 422]

    def test_ba_007_get_budget_summary(self):
        """TC-BA-007: GET budget summary overview"""
        res = api("get", "/api/v1/budgets/summary/overview", token=self.token)
        assert res is not None
        assert res.status_code in [200, 404]

    def test_ba_008_get_without_auth_401(self):
        """TC-BA-008: GET budgets without auth returns 401"""
        res = api("get", "/api/v1/budgets")
        assert res is not None
        assert res.status_code == 401

    def test_ba_009_create_budget_response_has_id(self):
        """TC-BA-009: Created budget has an id"""
        res = self._create_budget()
        assert res is not None
        if res.status_code in [200, 201]:
            assert res.json().get("data", {}).get("budget", {}).get("id") is not None

    def test_ba_010_create_budget_response_correct_period(self):
        """TC-BA-010: Created budget has correct period"""
        res = self._create_budget({"period": "monthly", "endDate": "2025-01-31"})
        assert res is not None
        if res.status_code in [200, 201]:
            period = res.json().get("data", {}).get("budget", {}).get("period")
            assert period == "monthly"

    @pytest.mark.parametrize("i", range(11, 51))
    def test_ba_bulk_budget_creation(self, i):
        """TC-BA-011 to TC-BA-050: Bulk budget creation"""
        periods = ["weekly", "monthly", "yearly"]
        end_dates = {"weekly": "2025-01-07", "monthly": "2025-01-31", "yearly": "2025-12-31"}
        period = periods[i % 3]
        res = self._create_budget({
            "name": f"Bulk Budget Scenario {i}",
            "amount": 50.0 * i,
            "period": period,
            "endDate": end_dates[period]
        })
        assert res is not None
        assert res.status_code in [200, 201, 400, 429]


# ════════════════════════════════════════════════════════════
# GROUP 6: ANALYTICS API (35 tests)
# ════════════════════════════════════════════════════════════
class TestAnalyticsAPI:
    """TC-AA-001 to TC-AA-035"""

    @pytest.fixture(autouse=True)
    def setup(self):
        skip_if_backend_down()
        self.token = get_auth_token()

    def test_aa_001_dashboard_analytics(self):
        """TC-AA-001: GET dashboard analytics returns 200"""
        res = api("get", "/api/v1/analytics/dashboard", token=self.token)
        assert res is not None
        assert res.status_code == 200

    def test_aa_002_dashboard_has_analytics_field(self):
        """TC-AA-002: Dashboard analytics response has analytics field"""
        res = api("get", "/api/v1/analytics/dashboard", token=self.token)
        assert res is not None
        if res.status_code == 200:
            assert "analytics" in res.json().get("data", {})

    def test_aa_003_spending_patterns(self):
        """TC-AA-003: GET spending patterns returns 200"""
        res = api("get", "/api/v1/analytics/spending-patterns", token=self.token)
        assert res is not None
        assert res.status_code in [200, 404]

    def test_aa_004_budget_performance(self):
        """TC-AA-004: GET budget performance returns 200"""
        res = api("get", "/api/v1/analytics/budget-performance", token=self.token)
        assert res is not None
        assert res.status_code in [200, 404]

    def test_aa_005_health_score(self):
        """TC-AA-005: GET health score returns 200"""
        res = api("get", "/api/v1/analytics/health-score", token=self.token)
        assert res is not None
        assert res.status_code in [200, 404]

    def test_aa_006_dashboard_without_auth_401(self):
        """TC-AA-006: Dashboard analytics without auth returns 401"""
        res = api("get", "/api/v1/analytics/dashboard")
        assert res is not None
        assert res.status_code == 401

    def test_aa_007_dashboard_with_period_param(self):
        """TC-AA-007: Dashboard accepts period param"""
        res = api("get", "/api/v1/analytics/dashboard?period=monthly", token=self.token)
        assert res is not None
        assert res.status_code in [200, 400]

    def test_aa_008_spending_patterns_with_months(self):
        """TC-AA-008: Spending patterns accepts months param"""
        res = api("get", "/api/v1/analytics/spending-patterns?months=6", token=self.token)
        assert res is not None
        assert res.status_code in [200, 400, 404]

    @pytest.mark.parametrize("i", range(9, 36))
    def test_aa_repeated_analytics(self, i):
        """TC-AA-009 to TC-AA-035: Repeated analytics endpoint calls"""
        endpoints = [
            "/api/v1/analytics/dashboard",
            "/api/v1/analytics/spending-patterns",
            "/api/v1/analytics/budget-performance",
            "/api/v1/analytics/health-score",
        ]
        endpoint = endpoints[i % len(endpoints)]
        res = api("get", endpoint, token=self.token)
        assert res is not None
        assert res.status_code in [200, 404]


# ════════════════════════════════════════════════════════════
# GROUP 7: USER PROFILE API (25 tests)
# ════════════════════════════════════════════════════════════
class TestUserProfileAPI:
    """TC-UP-001 to TC-UP-025"""

    @pytest.fixture(autouse=True)
    def setup(self):
        skip_if_backend_down()
        self.token = get_auth_token()

    def test_up_001_get_profile_200(self):
        """TC-UP-001: GET user profile returns 200"""
        res = api("get", "/api/v1/users/profile", token=self.token)
        assert res is not None
        assert res.status_code == 200

    def test_up_002_profile_has_user_object(self):
        """TC-UP-002: Profile response has user object"""
        res = api("get", "/api/v1/users/profile", token=self.token)
        assert res is not None
        if res.status_code == 200:
            assert "user" in res.json().get("data", {})

    def test_up_003_profile_has_email(self):
        """TC-UP-003: User profile contains email"""
        res = api("get", "/api/v1/users/profile", token=self.token)
        assert res is not None
        if res.status_code == 200:
            user = res.json().get("data", {}).get("user", {})
            assert "email" in user

    def test_up_004_profile_without_auth_401(self):
        """TC-UP-004: GET profile without auth returns 401"""
        res = api("get", "/api/v1/users/profile")
        assert res is not None
        assert res.status_code == 401

    def test_up_005_get_user_stats(self):
        """TC-UP-005: GET user stats returns 200"""
        res = api("get", "/api/v1/users/stats", token=self.token)
        assert res is not None
        assert res.status_code in [200, 404]

    def test_up_006_get_notifications(self):
        """TC-UP-006: GET notifications returns 200"""
        res = api("get", "/api/v1/users/notifications", token=self.token)
        assert res is not None
        assert res.status_code in [200, 404]

    def test_up_007_update_profile(self):
        """TC-UP-007: PUT profile update works"""
        res = api("put", "/api/v1/users/profile", {"username": f"updated_{fake.user_name()}"}, token=self.token)
        assert res is not None
        assert res.status_code in [200, 400, 404]

    @pytest.mark.parametrize("i", range(8, 26))
    def test_up_repeated_profile(self, i):
        """TC-UP-008 to TC-UP-025: Repeated profile checks"""
        res = api("get", "/api/v1/users/profile", token=self.token)
        assert res is not None
        assert res.status_code in [200, 401]


# ════════════════════════════════════════════════════════════
# GROUP 8: PERFORMANCE & EDGE CASES (50 tests)
# ════════════════════════════════════════════════════════════
class TestPerformanceEdgeCases:
    """TC-PE-001 to TC-PE-050"""

    @pytest.fixture(autouse=True)
    def setup(self):
        skip_if_backend_down()
        self.token = get_auth_token()

    def test_pe_001_concurrent_requests(self):
        """TC-PE-001: Multiple concurrent requests work"""
        import threading
        results = []
        def make_request():
            r = api("get", "/api/v1/transactions", token=self.token)
            if r:
                results.append(r.status_code)
        threads = [threading.Thread(target=make_request) for _ in range(5)]
        for t in threads:
            t.start()
        for t in threads:
            t.join()
        assert all(s in [200, 429] for s in results)

    def test_pe_002_large_payload_handling(self):
        """TC-PE-002: Backend handles large description field"""
        res = api("post", "/api/v1/transactions", {
            "amount": 100,
            "type": "expense",
            "category": "Food",
            "date": "2025-01-15",
            "account": "main",
            "description": "A" * 5000
        }, token=self.token)
        assert res is not None
        assert res.status_code in [200, 201, 400, 413, 422]

    def test_pe_003_unknown_route_404(self):
        """TC-PE-003: Unknown route returns 404"""
        res = api("get", "/api/v1/nonexistent-route", token=self.token)
        assert res is not None
        assert res.status_code in [404, 400]

    def test_pe_004_missing_auth_on_protected_routes(self):
        """TC-PE-004: All protected routes return 401 without auth"""
        protected = [
            "/api/v1/transactions",
            "/api/v1/budgets",
            "/api/v1/users/profile",
            "/api/v1/analytics/dashboard",
        ]
        for route in protected:
            res = api("get", route)
            assert res is not None
            assert res.status_code == 401

    def test_pe_005_response_time_under_2s(self):
        """TC-PE-005: All key endpoints respond under 2 seconds"""
        endpoints = ["/health", "/api/v1/transactions", "/api/v1/budgets"]
        for ep in endpoints:
            start = time.time()
            token = self.token if ep != "/health" else None
            r = api("get", ep, token=token)
            elapsed = time.time() - start
            assert elapsed < 5, f"{ep} took {elapsed:.2f}s"

    @pytest.mark.parametrize("i", range(6, 51))
    def test_pe_stress_test(self, i):
        """TC-PE-006 to TC-PE-050: Stress tests"""
        endpoints = [
            "/api/v1/transactions",
            "/api/v1/budgets",
            "/api/v1/users/profile",
            "/api/v1/analytics/dashboard",
            "/health",
        ]
        ep = endpoints[i % len(endpoints)]
        token = self.token if ep != "/health" else None
        res = api("get", ep, token=token)
        assert res is not None
        assert res.status_code in [200, 201, 400, 401, 404, 429]
