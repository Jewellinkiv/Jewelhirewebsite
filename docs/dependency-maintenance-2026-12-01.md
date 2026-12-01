# Dependency audit maintenance — December 1, 2026

The marketing repository's npm audit reported 29 vulnerabilities (8 moderate, 18 high, 3 critical). The updated lockfile reports zero after a clean `npm ci`.

## Changes

- Upgrade Next.js and eslint-config-next together from 16.3.0 to 16.4.6.
- Refresh dependencies within their declared ranges, including Firebase 12.19.0 and patched lint/build dependencies.
- Remove obsolete brace-expansion overrides that forced vulnerable versions.
- Raise the sharp override floor to ^0.35.5 (lockfile resolves 0.35.6).
- Pin @grpc/grpc-js to 1.13.6 because Firestore 4.17.2 still requests the vulnerable ~1.9.0 line. Remove this override when the Firebase dependency tree selects a patched version itself. See the [upstream advisory](https://github.com/grpc/grpc-node/security/advisories/GHSA-m9gg-hp2v-232j). Avoid npm's suggested downgrade to Firebase 9.

## Validation

- Clean npm ci and npm audit --audit-level=moderate: passed, zero vulnerabilities.
- Full Next.js production build: passed.
- Marketing build, journal tests (8), guided-demo marketing tests (2): passed.
- Request-security, JewelLink SSO hardening, and applicant-profile truthfulness tests: passed.
- Lint: zero errors; 48 existing warnings.
- Offline Firebase app/auth/Firestore initialization and shutdown: passed.
- Local production login page rendered in Chrome. No live login, billing, or database writes were performed.

The broader release-controls suite passed 91 of 93 tests. Two existing assertions in scripts/release-control-hardening.test.mjs expect the old Cloud Run application deployment commands in .github/workflows/deploy.yml. This repository now has a marketing-only validation workflow. The test and workflow files are unchanged by this dependency update; the mismatched assertions are not evidence of a dependency regression and were not weakened to obtain a green result.

This release updates the website repository and Cloudflare marketing deployment. It does not deploy the authenticated JewelHire application or apply database migrations.
