from pathlib import Path
import json
import sys
import pytest

SCRIPTS_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(SCRIPTS_DIR))

from check_coverage import evaluate_coverage_dir, evaluate_go_profile  # noqa: E402


def test_passes_when_summary_lines_meet_threshold(tmp_path: Path):
    summary = {
        "total": {
            "lines": {"pct": 74.5},
            "statements": {"pct": 75.0},
            "functions": {"pct": 71.0},
            "branches": {"pct": 65.0},
        }
    }
    (tmp_path / "coverage-summary.json").write_text(json.dumps(summary), encoding="utf-8")
    passed, line_pct = evaluate_coverage_dir(tmp_path, min_percent=70.0)
    assert passed is True
    assert line_pct == 74.5


def test_fails_when_summary_lines_below_threshold(tmp_path: Path):
    summary = {"total": {"lines": {"pct": 69.9}}}
    (tmp_path / "coverage-summary.json").write_text(json.dumps(summary), encoding="utf-8")
    passed, line_pct = evaluate_coverage_dir(tmp_path, min_percent=70.0)
    assert passed is False
    assert line_pct == 69.9


def test_falls_back_to_lcov_info_when_summary_missing(tmp_path: Path):
    lcov = "SF:src/app.service.ts\nLF:10\nLH:8\nend_of_record\n"
    (tmp_path / "lcov.info").write_text(lcov, encoding="utf-8")
    passed, line_pct = evaluate_coverage_dir(tmp_path, min_percent=70.0)
    assert passed is True
    assert line_pct == 80.0


def test_raises_when_no_coverage_artifacts_exist(tmp_path: Path):
    with pytest.raises(FileNotFoundError):
        evaluate_coverage_dir(tmp_path, min_percent=70.0)


def test_go_profile_coverage_is_computed_from_statement_blocks(tmp_path: Path):
    profile = tmp_path / "coverage.out"
    profile.write_text(
        "mode: atomic\n"
        "example/be/service.go:10.2,12.3 4 1\n"
        "example/be/service.go:13.2,14.3 1 0\n",
        encoding="utf-8",
    )
    passed, line_pct = evaluate_go_profile(profile, min_percent=70.0)
    assert passed is True
    assert line_pct == 80.0


def test_go_profile_fails_below_threshold(tmp_path: Path):
    profile = tmp_path / "coverage.out"
    profile.write_text("mode: atomic\nexample.go:1.1,2.1 5 0\n", encoding="utf-8")
    passed, line_pct = evaluate_go_profile(profile, min_percent=70.0)
    assert passed is False
    assert line_pct == 0.0
