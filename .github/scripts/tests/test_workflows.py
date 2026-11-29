from pathlib import Path
import re
import yaml

WORKFLOWS_DIR = Path(__file__).resolve().parent.parent.parent / "workflows"
SHA_PIN_RE = re.compile(r"^[^@\s]+@[0-9a-f]{40}$")


def _extract_uses_refs(workflow: dict) -> list[str]:
    refs: list[str] = []
    for job in workflow.get("jobs", {}).values():
        for step in job.get("steps", []):
            if "uses" in step:
                refs.append(step["uses"])
    return refs


def test_workflows_have_least_privilege_and_pinned_shas():
    for wf_name in ("ci.yml", "promote-prod.yml"):
        wf = yaml.safe_load((WORKFLOWS_DIR / wf_name).read_text(encoding="utf-8"))
        assert wf["permissions"] == {"contents": "read"}
        for ref in _extract_uses_refs(wf):
            assert SHA_PIN_RE.fullmatch(ref), f"Unpinned action in {wf_name}: {ref}"


def test_ci_workflow_gates_push_and_infra_update_to_main_only():
    ci_wf = yaml.safe_load((WORKFLOWS_DIR / "ci.yml").read_text(encoding="utf-8"))
    update_job = ci_wf["jobs"]["update-dev-overlay"]
    assert "refs/heads/main" in update_job["if"]
    assert "push" in update_job["if"]

    build_steps = ci_wf["jobs"]["build-and-scan-images"]["steps"]
    push_steps = [s for s in build_steps if "Push" in s.get("name", "") or "GHCR" in s.get("name", "")]
    assert len(push_steps) >= 1
    for step in push_steps:
        assert "refs/heads/main" in step.get("if", "")


def test_promote_workflow_opens_pr_for_production_overlay():
    promote_wf = yaml.safe_load((WORKFLOWS_DIR / "promote-prod.yml").read_text(encoding="utf-8"))
    steps_script = "\n".join(
        s.get("run", "") for s in promote_wf["jobs"]["promote-production"]["steps"]
    )
    assert "gh pr create" in steps_script
    assert "k8s/overlays/production/kustomization.yaml" in steps_script
