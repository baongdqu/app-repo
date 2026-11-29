# App Repo CI/CD Pipeline & Governance Runbook (Part 2)

## 1. Pipeline Overview (`ci.yml`)

Triggered on every `pull_request` to `main`, push to `main` or `feat/**`, and `workflow_dispatch`:

1. **Lint, Unit Tests & Coverage Gate** (`test-and-lint`, parallel)
   - Runs pipeline script unit tests (`pytest .github/scripts/tests`).
   - Runs `npm run lint` and Jest unit tests on `backend/` and `frontend/`.
   - Enforces **>= 70% line coverage** on `backend/` via `.github/scripts/check_coverage.py`.
2. **Secret Scan** (`secret-scan`, parallel)
   - Checks out full git history (`fetch-depth: 0`) and runs Gitleaks with `.gitleaks.toml`.
   - `.gitleaks.toml` keeps all default rules active and allowlists only lockfiles (`package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`), `.env.example`, and `REPLACE_WITH_REAL_.*` placeholders.
3. **SAST & Quality Gate** (`sast-sonarqube`, after `test-and-lint`)
   - Consumes `backend/coverage/lcov.info` and runs SonarQube Cloud (`sonar-project.properties`) with `sonar.qualitygate.wait=true`, failing the job if the SonarQube Quality Gate fails.
4. **Dockerfile & Config Scan** (`iac-config-scan`, parallel)
   - Runs Trivy `config` scan on `app-repo`, failing on `HIGH,CRITICAL` findings.
5. **Build & Image Scan** (`build-and-scan-images`, matrix `[frontend, backend]`)
   - Builds separate multi-stage images with Docker Buildx GHA layer caching.
   - Scans each image locally with Trivy (`CRITICAL,HIGH` fail) before pushing.
   - **Push to GHCR (`main` push only, ADR 0001):** tags and pushes only the immutable `sha-<short>` Image Tag (`ghcr.io/baongdqu/app-repo/frontend:sha-<short>` and `backend:sha-<short>`).
6. **Update Dev Overlay** (`update-dev-overlay`, `main` push only)
   - Uses `PAT_INFRA_REPO` and `.github/scripts/update_kustomization_tags.py` to update `infra-repo/k8s/overlays/dev/kustomization.yaml` with a rebase-and-retry loop for concurrent pushes.

Scan SARIF reports and coverage reports are uploaded as GitHub Actions artifacts (`if: always()`).

---

## 2. Required GitHub Secrets

Configure in **`baongdqu/app-repo` → Settings → Secrets and variables → Actions**:

| Secret | Purpose | How to Create & Least-Privilege Scope |
| :--- | :--- | :--- |
| `SONAR_TOKEN` | Authenticate SonarQube Cloud SAST & Quality Gate wait | Sign in at [sonarcloud.io](https://sonarcloud.io) with GitHub → import `baongdqu/app-repo` (org `baongdqu`, project key `baongdqu_app-repo`) → disable Automatic Analysis (we use CI-based analysis) → Account → Security → Generate Token. |
| `PAT_INFRA_REPO` | Push `dev` overlay tag updates and open `production` Promotion PRs in `infra-repo` | GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Resource owner: `baongdqu` → Repository access: **Only select repositories → `baongdqu/infra-repo`** → Repository permissions: **Contents: Read and write**, **Pull requests: Read and write**, **Metadata: Read-only**. |

---

## 3. First-Push GHCR Public Visibility Step

GitHub Container Registry sets newly created packages to **Private** by default. After the first successful push to `main`:

1. Open `https://github.com/baongdqu?tab=packages` (or the Packages sidebar on `baongdqu/app-repo`).
2. Open **`app-repo/frontend`** → **Package settings** → **Danger Zone** → **Change visibility** → **Public**.
3. Repeat for **`app-repo/backend`**.

Without this step, AKS pods fail with `ImagePullBackOff`.

---

## 4. Production Promotion Flow (`promote-prod.yml`, ADR 0001)

- Triggered via Git tag `v*` (resolves `sha-<short>` of the tagged commit) or manually via **Actions → Promote to Production (PR) → Run workflow** with an explicit `sha-<short>` input.
- Verifies both `frontend:sha-<short>` and `backend:sha-<short>` already exist in GHCR.
- Opens a Pull Request in `baongdqu/infra-repo` bumping `k8s/overlays/production/kustomization.yaml` (never commits directly to `main`, never writes semver tags to manifests).
- After reviewing and merging the PR, manually sync `app-production` in the ArgoCD UI.

---

## 5. Branch Protection Rules (`main` in both repos)

Configure in **Settings → Rules / Branches → Branch protection rules** for `main` in both `app-repo` and `infra-repo`:

- Require a pull request before merging (**Require approvals: 1**).
- Require status checks to pass before merging (require branches to be up to date):
  - In **`app-repo`**: `Lint, Unit Tests & Coverage Gate`, `Secret Scan (Gitleaks)`, `SAST & Quality Gate (SonarQube Cloud)`, `Dockerfile & Config Scan (Trivy)`, `Build & Scan (frontend)`, `Build & Scan (backend)`.
  - In **`infra-repo`**: `Terraform fmt, validate & plan`, `Trivy IaC Scan (Terraform & K8s)`, `Infra & Bootstrap Contract Tests`.
- Do not allow bypassing the above settings.

---

## 6. Testing Pipeline Before Part 1 Lands

To exercise the Pipeline on a branch before `frontend/` and `backend/` are implemented:

1. Create a disposable test branch from `feat/part2-ci-terraform`.
2. Add minimal non-root `frontend/Dockerfile` and `backend/Dockerfile` (e.g., `FROM node:20-alpine` with `USER 1001` / `1000`) and push.
3. Verify PR/branch runs execute all Quality Gates, scan images, and **skip** GHCR push and `infra-repo` update (ADR 0001).
4. Test gate failures with deliberately bad inputs (e.g., a dummy high-entropy token for Gitleaks, `< 70%` Jest coverage, or an old vulnerable base image for Trivy), then delete the temporary branch.
