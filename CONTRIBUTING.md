# Contributing to UmmahSalah

UmmahSalah is a community-focused application. Contributions from people and AI-assisted development tools are welcome, but access to the project does not grant authority to publish changes to the official application.

## Development workflow

1. Work in a fork or a dedicated development branch. Do not push directly to the `main` branch.
2. Submit proposed changes through a pull request.
3. Describe the purpose, files changed, risks, and tests performed.
4. Preserve existing functionality unless the change explicitly targets it.
5. Do not merge a pull request, publish a release, or deploy to production unless the project owner has explicitly approved that action.

## Production and account permissions

- The project owner controls the official repository, hosting, domains, backend services, API credentials, and production releases.
- A pull request is a proposal, not authorization to release.
- Contributors and AI agents must not change production hosting settings, DNS, Cloudflare Worker configuration, database contents, or production secrets without explicit owner approval.
- The owner reviews and authorizes changes to the official production branch.

## Secrets and user data

- Never commit API keys, private keys, passwords, access tokens, VAPID private keys, or other credentials.
- Keep server-side credentials in the hosting provider's secret-management facility.
- Do not include real user data, private mosque contact details, or personal information in test fixtures or pull requests.
- If a credential is exposed, notify the project owner so it can be rotated.

## Testing expectations

- Explain what was tested and what could not be tested.
- Check browser console errors and mobile/PWA behaviour when relevant.
- Identify any changes to prayer-time calculations, notifications, offline behaviour, or stored user data.
- Do not claim a test passed unless it was actually performed.

## Official application

The official public application is hosted at:

https://gebbazz.github.io/Ummatisalah/

Forks and modified copies are independent projects and must not be presented as official UmmahSalah releases.
