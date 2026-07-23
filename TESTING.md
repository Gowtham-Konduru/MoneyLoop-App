# MoneyLoop – Full Test Suite & GitHub Actions Integration

This repository contains a complete automated testing suite for **MoneyLoop** (Budget Analyzer App), featuring over 300 test cases across 5 major testing domains:

1. 🧪 **Unit Testing** (Jest + Supertest for Backend, Vitest for Frontend)
2. 🌐 **Selenium Testing** (Python Selenium WebDriver + Pytest for Web UI)
3. 📱 **Appium Testing** (Python Appium + Pytest for Mobile UI/API)
4. 🔐 **Vulnerability & Security Testing** (Dependency Audits, Semgrep SAST, OWASP ZAP DAST, Custom Security Tests)
5. ⚡ **Load & Performance Testing** (k6 + Locust Load/Stress/Spike Tests)

---

## 🛠️ GitHub Actions Workflows

All workflows are located in `.github/workflows/`:

| Workflow File | Description | Triggers |
| --- | --- | --- |
| [`unit-tests.yml`](file:///.github/workflows/unit-tests.yml) | Runs Frontend & Backend Unit Tests | Push, PR, Dispatch |
| [`selenium-tests.yml`](file:///.github/workflows/selenium-tests.yml) | Runs Selenium UI Automated Tests | Push, PR, Cron (Mon 3 AM), Dispatch |
| [`appium-tests.yml`](file:///.github/workflows/appium-tests.yml) | Runs Appium Mobile & API Tests | Push, PR, Cron (Tue 4 AM), Dispatch |
| [`vulnerability-tests.yml`](file:///.github/workflows/vulnerability-tests.yml) | Dependency Audit, SAST, DAST, Custom Sec Tests | Push, PR, Cron (Daily 2 AM), Dispatch |
| [`load-tests.yml`](file:///.github/workflows/load-tests.yml) | k6 & Locust Load, Stress & Spike Tests | Push (main), PR, Cron (Sun 5 AM), Dispatch |
| [`main-pipeline.yml`](file:///.github/workflows/main-pipeline.yml) | Master Pipeline Orchestrator | Push, PR, Dispatch |

---

## 🏃 Running Tests Locally

### 1. Unit Tests
```bash
# Frontend Unit Tests
npm test

# Backend Unit Tests
cd backend
npm test
```

### 2. Selenium UI Tests
```bash
pip install -r tests/requirements.txt
pytest tests/selenium/test_moneyloop_selenium.py --html=selenium-report.html
```

### 3. Appium Mobile Tests
```bash
pytest tests/appium/test_moneyloop_appium.py --html=appium-report.html
```

### 4. Vulnerability & Security Tests
```bash
pytest tests/security/test_moneyloop_security.py --html=security-report.html
```

### 5. Load & Performance Tests
```bash
# k6 Load Test
k6 run tests/load/k6_load_test.js

# Locust Load Test
cd tests/load && locust -f locustfile.py
```

---

## 🚀 How to View Runs in GitHub Actions

1. Commit and push these workflow files to your GitHub repository ([`Gowtham-Konduru/MoneyLoop`](https://github.com/Gowtham-Konduru/MoneyLoop)):
   ```bash
   git add .github tests vitest.config.ts
   git commit -m "feat: add comprehensive GitHub Actions workflows & test suites"
   git push origin main
   ```
2. Go to your GitHub repository Actions page:  
   👉 [https://github.com/Gowtham-Konduru/MoneyLoop/actions](https://github.com/Gowtham-Konduru/MoneyLoop/actions)
3. You will see all test workflows running automatically on every push, pull request, schedule, or manual trigger (`workflow_dispatch`).
4. Click on any workflow run to view detailed logs, test reports, code coverage, and downloadable HTML/JSON artifacts.
