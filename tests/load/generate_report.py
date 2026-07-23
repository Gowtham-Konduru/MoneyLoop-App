import json
import sys
import os
from datetime import datetime

def generate_report(summary_file, output_dir):
    """Generate a readable load test summary from k6 JSON summary"""
    try:
        with open(summary_file, 'r') as f:
            data = json.load(f)
    except (FileNotFoundError, json.JSONDecodeError) as e:
        print(f"Warning: Could not read summary file {summary_file}: {e}")
        data = {}

    metrics = data.get('metrics', {})

    report = {
        "test_name": "MoneyLoop Load Test",
        "generated_at": datetime.now().isoformat(),
        "summary": {
            "total_requests": metrics.get('http_reqs', {}).get('values', {}).get('count', 0),
            "failed_requests": metrics.get('http_req_failed', {}).get('values', {}).get('count', 0),
            "failure_rate_pct": round(metrics.get('http_req_failed', {}).get('values', {}).get('rate', 0) * 100, 2),
            "avg_response_ms": round(metrics.get('http_req_duration', {}).get('values', {}).get('avg', 0), 2),
            "p50_response_ms": round(metrics.get('http_req_duration', {}).get('values', {}).get('p(50)', 0), 2),
            "p90_response_ms": round(metrics.get('http_req_duration', {}).get('values', {}).get('p(90)', 0), 2),
            "p95_response_ms": round(metrics.get('http_req_duration', {}).get('values', {}).get('p(95)', 0), 2),
            "p99_response_ms": round(metrics.get('http_req_duration', {}).get('values', {}).get('p(99)', 0), 2),
            "max_response_ms": round(metrics.get('http_req_duration', {}).get('values', {}).get('max', 0), 2),
            "rps": round(metrics.get('http_reqs', {}).get('values', {}).get('rate', 0), 2),
            "peak_vus": metrics.get('vus_max', {}).get('values', {}).get('max', 0),
        },
        "thresholds": {},
    }

    # Add threshold results
    for key, val in data.get('root_group', {}).get('checks', {}).items():
        passes = val.get('passes', 0)
        fails  = val.get('fails', 0)
        report["thresholds"][key] = {
            "passes": passes,
            "fails":  fails,
            "passed": fails == 0
        }

    # Write JSON report
    report_path = os.path.join(output_dir, "load_test_report.json")
    os.makedirs(output_dir, exist_ok=True)
    with open(report_path, 'w') as f:
        json.dump(report, f, indent=2)

    # Print summary to console
    print("\n" + "=" * 60)
    print("  ⚡ MoneyLoop Load Test Summary")
    print("=" * 60)
    s = report["summary"]
    print(f"  Total Requests:    {s['total_requests']}")
    print(f"  Failed Requests:   {s['failed_requests']} ({s['failure_rate_pct']}%)")
    print(f"  Peak VUs:          {s['peak_vus']}")
    print(f"  Requests/sec:      {s['rps']}")
    print(f"  Avg Response:      {s['avg_response_ms']} ms")
    print(f"  P50 Response:      {s['p50_response_ms']} ms")
    print(f"  P95 Response:      {s['p95_response_ms']} ms")
    print(f"  P99 Response:      {s['p99_response_ms']} ms")
    print(f"  Max Response:      {s['max_response_ms']} ms")
    print("=" * 60)

    # Status
    fail_rate = s['failure_rate_pct']
    p95       = s['p95_response_ms']
    if fail_rate < 10 and p95 < 2000:
        print("  ✅ PASSED – Performance targets met")
    else:
        print(f"  ⚠️  REVIEW – Failure rate: {fail_rate}%, P95: {p95}ms")
    print("=" * 60 + "\n")
    print(f"Report written to: {report_path}")


if __name__ == "__main__":
    summary = sys.argv[1] if len(sys.argv) > 1 else "k6-summary.json"
    output  = sys.argv[2] if len(sys.argv) > 2 else "."
    generate_report(summary, output)
