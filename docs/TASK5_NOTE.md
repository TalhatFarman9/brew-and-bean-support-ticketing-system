# Task 5 Note: Deployment and Handover

## What I did

1. **Deployed the whole application on free hosting.**
   - Frontend (React + Vite) on **Vercel**: https://brew-and-bean-support-ticketing-sys.vercel.app
   - API (Laravel) on **Render**, packaged with a Dockerfile: https://brew-and-bean-support-ticketing-system.onrender.com/api
   - Database (PostgreSQL) on **Neon**.
   - Settings such as the API address, database login and allowed origins are environment variables, not code.
2. **Set up CI/CD with GitHub Actions.** On every push and pull request it runs the PHPUnit tests against a real PostgreSQL database and does the frontend lint and build. A deploy job for the API runs only on `main` after both pass. Vercel and Render also redeploy from GitHub.
3. **Wrote the README** with step-by-step instructions for cloning, creating the database, running the API and frontend, deploying to each host, seeding demo data and fixing common problems.
4. **Added API documentation with Swagger.** An OpenAPI 3 file covers all 17 endpoints with the request rules, roles and error responses, and Swagger UI serves it at `/api-docs/` so it can be tried live.
5. **Wrote a handover guide** (`docs/HANDOVER.md`) covering architecture and the reasons for each decision, security measures and known gaps, maintenance tasks, troubleshooting and a first-day checklist for a new developer.

## Why I made these choices

- **The API is not on Vercel.** Vercel and Netlify are built for static sites and JavaScript functions and do not run a Laravel (PHP) app natively. I kept the React app on Vercel and put the API on Render, which runs any Docker container for free.
- **Docker** gives the API its own PHP 8.5, so it behaves the same on my computer, in CI and in production.
- **Neon** is free PostgreSQL that matches the database used in development and tests.
- **A hand-written OpenAPI file** instead of an annotation package, so the project does not depend on a package keeping up with Laravel and PHP upgrades. The cost is that the file must be updated when the API changes, which the handover guide says.
- **Demo passwords are read from environment variables.** The seeder used the password `password` for every account. That is fine on a laptop but not on a public site, so the live admin password is set separately and is not stored in the repository.

## Problems I hit and fixed

- The Docker build failed because OPcache is built into PHP 8.5, so I removed it from the extension install line.
- The deployed API first tried to connect to `127.0.0.1`, because the database settings were not reaching Laravel. I switched to separate `DB_HOST`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` variables.
- Browser requests need the frontend domain in `CORS_ALLOWED_ORIGINS`, and a page refresh on Vercel needs a rewrite rule (`frontend/vercel.json`), because the React router handles the paths.

## Things to know

- The free Render instance sleeps when idle, so the first request can take 30 to 60 seconds.
- The security scan from Task 4 was run on the local server. The handover guide lists a re-scan of the live HTTPS site and a `Strict-Transport-Security` header as follow-ups.
- The agent and customer demo accounts use a shared demo password. This is fine for a demo, not for real use.

## Links

- Repository: https://github.com/TalhatFarman9/brew-and-bean-support-ticketing-system
- Live app: https://brew-and-bean-support-ticketing-sys.vercel.app
- API docs: https://brew-and-bean-support-ticketing-system.onrender.com/api-docs/
- Handover guide: `docs/HANDOVER.md`
- Admin login for the mentor: `admin@brewbean.test`, password sent separately in the submission form.
