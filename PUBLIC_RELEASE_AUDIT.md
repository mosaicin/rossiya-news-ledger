# Public release audit

Reviewed on 2026-08-18 against a fresh clone of the public GitHub repository. The audit covered the current tree and all reachable commits in the public history.

The repository contains no tracked `.env`, private-key, credential, or token files. A targeted scan found no API-key patterns, GitHub tokens, AWS keys, private-key blocks, session JWTs, or real owner email addresses in application source. The only cookie-related matches are framework constants and documentation comments that name the cookie key; they do not contain a cookie value.

The repository includes ordinary test fixtures such as `sample@example.com` inside the generated template/test content. These are placeholders, not personal contact data or credentials. The memoir page uses a first-person attribution supplied by the user, does not name the user's mother, and explicitly labels memories and hypotheses as unverified personal material.

The public repository was verified as `isPrivate: false` through GitHub CLI. A complete-history scan found no actual secret values or real owner email addresses. The only matches were the framework cookie-name constant/documentation and the placeholder `sample@example.com` in test fixtures. No secret rotation or redaction was required.

## PII review

The broader scan of the current tree and all reachable commits found no phone numbers, addresses, passport/INN/SNILS markers, real owner email, API credentials, or session values. It reported only dependency metadata and test fixtures such as `owner@example.com`, `reader@example.com`, `sample@example.com`, `wouter@3.7.1.patch`, and migration timestamps; these are non-personal placeholders or package metadata.

The memoir intentionally retains only the author attribution supplied for publication, written as «со слов Евгения Бушуева». The user's mother's name, alleged affiliations, specific accusations, and identifying details about other people were not placed in the public page. The text describes memories and hypotheses as subjective and unverified, and does not present accusations as facts.
