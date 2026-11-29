from pathlib import Path
import sys
import pytest

SCRIPTS_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(SCRIPTS_DIR))

from update_kustomization_tags import (  # noqa: E402
    DEFAULT_IMAGES,
    update_kustomization_images,
    validate_image_tag,
)


DEV_KUSTOMIZATION = """apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization

namespace: dev

resources:
  - ../../base
  # Keep comment intact
  # - sealed-secret.yaml

images:
  - name: ghcr.io/baongdqu/app-repo/frontend
    newTag: sha-initial
  - name: ghcr.io/baongdqu/app-repo/backend
    newTag: sha-initial

patches:
  - target:
      kind: Ingress
      name: app-ingress
    patch: |-
      - op: replace
        path: /spec/rules/0/host
        value: dev.REPLACE_LB_IP.nip.io
"""


def test_updates_only_target_images_and_preserves_comments():
    updated, changed = update_kustomization_images(
        DEV_KUSTOMIZATION, DEFAULT_IMAGES, "sha-1a2b3c4"
    )
    assert changed is True
    assert "newTag: sha-1a2b3c4" in updated
    assert updated.count("newTag: sha-1a2b3c4") == 2
    assert "# Keep comment intact" in updated
    assert "value: dev.REPLACE_LB_IP.nip.io" in updated


def test_is_idempotent_when_tag_already_matches():
    first, changed_first = update_kustomization_images(
        DEV_KUSTOMIZATION, DEFAULT_IMAGES, "sha-deadbee"
    )
    assert changed_first is True
    second, changed_second = update_kustomization_images(
        first, DEFAULT_IMAGES, "sha-deadbee"
    )
    assert changed_second is False
    assert second == first


@pytest.mark.parametrize(
    "bad_tag",
    ["v1.0.0", "latest", "sha-", "sha-xyz1234", "sha-123", "main", "sha-1234567;rm -rf"],
)
def test_rejects_non_immutable_or_malformed_tags(bad_tag: str):
    with pytest.raises(ValueError):
        validate_image_tag(bad_tag)


def test_raises_when_expected_image_missing():
    incomplete = """images:
  - name: ghcr.io/baongdqu/app-repo/frontend
    newTag: sha-initial
"""
    with pytest.raises(ValueError, match="backend"):
        update_kustomization_images(incomplete, DEFAULT_IMAGES, "sha-1a2b3c4")
