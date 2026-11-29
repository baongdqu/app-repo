"""Idempotently update immutable sha-<short> image tags in a Kustomize overlay."""

from __future__ import annotations

import argparse
from pathlib import Path
import re
import sys

DEFAULT_IMAGES = [
    "ghcr.io/baongdqu/app-repo/frontend",
    "ghcr.io/baongdqu/app-repo/backend",
]

SHA_TAG_PATTERN = re.compile(r"^sha-[0-9a-f]{7,40}$")


def validate_image_tag(tag: str) -> str:
    """Validate that the image tag follows the immutable sha-<short> contract."""
    if not SHA_TAG_PATTERN.fullmatch(tag):
        raise ValueError(
            f"Invalid Image Tag '{tag}'. Expected immutable format 'sha-<hex>' (7-40 lowercase hex chars)."
        )
    return tag


def update_kustomization_images(
    content: str, image_names: list[str], new_tag: str
) -> tuple[str, bool]:
    """Update newTag for the specified Kustomize image entries while preserving comments and formatting."""
    validate_image_tag(new_tag)
    updated = content
    missing: list[str] = []

    for image_name in image_names:
        escaped_name = re.escape(image_name)
        pattern = re.compile(
            rf"(-\s+name:\s+{escaped_name}\r?\n\s+newTag:\s*)(\S+)"
        )
        if not pattern.search(updated):
            missing.append(image_name)
            continue
        updated = pattern.sub(rf"\g<1>{new_tag}", updated, count=1)

    if missing:
        raise ValueError(
            f"Missing expected image entries in kustomization.yaml: {', '.join(missing)}"
        )

    return updated, updated != content


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Update frontend/backend newTag in a Kustomize overlay."
    )
    parser.add_argument("--file", required=True, type=Path, help="Path to kustomization.yaml")
    parser.add_argument("--tag", required=True, help="Immutable image tag (sha-<short>)")
    parser.add_argument(
        "--image",
        action="append",
        dest="images",
        help="Image name to update (defaults to frontend & backend GHCR images)",
    )
    args = parser.parse_args(argv)

    images = args.images if args.images else DEFAULT_IMAGES
    original = args.file.read_text(encoding="utf-8")
    updated, changed = update_kustomization_images(original, images, args.tag)

    if changed:
        args.file.write_text(updated, encoding="utf-8")
        print(f"Updated {args.file} to {args.tag}")
    else:
        print(f"No changes needed: {args.file} already at {args.tag}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
