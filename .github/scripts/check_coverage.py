"""Enforce backend coverage gates from Go coverprofile or Jest reports."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import sys


def _line_coverage_from_lcov(lcov_path: Path) -> float:
    total_found = 0
    total_hit = 0
    for line in lcov_path.read_text(encoding="utf-8").splitlines():
        if line.startswith("LF:"):
            total_found += int(line[3:])
        elif line.startswith("LH:"):
            total_hit += int(line[3:])
    if total_found == 0:
        return 0.0
    return round((total_hit / total_found) * 100.0, 2)


def evaluate_coverage_dir(coverage_dir: Path, min_percent: float = 70.0) -> tuple[bool, float]:
    """Read Jest coverage-summary.json or lcov.info and compare line coverage against min_percent."""
    summary_path = coverage_dir / "coverage-summary.json"
    if summary_path.is_file():
        data = json.loads(summary_path.read_text(encoding="utf-8"))
        line_pct = float(data["total"]["lines"]["pct"])
        return line_pct >= min_percent, line_pct

    lcov_path = coverage_dir / "lcov.info"
    if lcov_path.is_file():
        line_pct = _line_coverage_from_lcov(lcov_path)
        return line_pct >= min_percent, line_pct

    raise FileNotFoundError(
        f"No coverage-summary.json or lcov.info found in {coverage_dir}"
    )


def evaluate_go_profile(profile_path: Path, min_percent: float = 70.0) -> tuple[bool, float]:
    """Compute statement coverage percentage from a Go `-coverprofile` file."""
    total_statements = 0
    covered_statements = 0
    for line in profile_path.read_text(encoding="utf-8").splitlines():
        if not line or line.startswith("mode:"):
            continue
        fields = line.rsplit(" ", 2)
        if len(fields) != 3:
            raise ValueError(f"Malformed Go coverage line: {line}")
        num_statements = int(fields[1])
        count = int(fields[2])
        total_statements += num_statements
        if count > 0:
            covered_statements += num_statements
    if total_statements == 0:
        raise ValueError(f"No coverage statements found in {profile_path}")
    pct = round((covered_statements / total_statements) * 100.0, 2)
    return pct >= min_percent, pct


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Verify backend test coverage meets the Quality Gate threshold."
    )
    parser.add_argument("--coverage-dir", type=Path)
    parser.add_argument("--go-profile", type=Path)
    parser.add_argument("--min", type=float, default=70.0)
    args = parser.parse_args(argv)

    if args.go_profile:
        passed, line_pct = evaluate_go_profile(args.go_profile, min_percent=args.min)
    elif args.coverage_dir:
        passed, line_pct = evaluate_coverage_dir(args.coverage_dir, min_percent=args.min)
    else:
        parser.error("one of --coverage-dir or --go-profile is required")
        return 2
    print(f"Backend line coverage: {line_pct:.2f}% (threshold: {args.min:.2f}%)")
    if not passed:
        print(
            f"::error::Coverage Quality Gate failed: {line_pct:.2f}% < {args.min:.2f}%",
            file=sys.stderr,
        )
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
