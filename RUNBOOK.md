# Production Deployment and Operations Runbook

## 1. Overview

This application runs using Docker Compose and includes:

- React frontend served by Nginx
- Express API
- PostgreSQL database
- Redis for background MLS synchronization jobs

## 2. Prerequisites

- Docker Desktop with Docker Compose
- Git
- Access to the project repository

## 3. Environment Configuration

1. Copy `.env.example` to `.env`.
2. Replace all placeholder values with secure production values.
3. Set a strong database password and admin API key.
4. Configure `DATABASE_URL` to use the PostgreSQL service name `db`.
5. Keep `.env` private. Never commit credentials to Git.

## 4. Deploy the Application

From the project root, run:

```bash
docker compose -f docker-compose.prod.yml up --build -d
```

This builds and starts the frontend, API, PostgreSQL, and Redis containers.

Check container status:

```bash
docker compose -f docker-compose.prod.yml ps
```

## 5. Verify Deployment

Check the API and database health:

```bash
curl http://localhost:5000/health
```

Expected response:

```json
{
  "status": "healthy",
  "database": "connected"
}
```

Open the frontend in a browser using the configured `CLIENT_PORT`. The default configuration uses:

`http://localhost`

## 6. Continuous Integration

GitHub Actions runs the CI workflow when code is pushed to `main` or `automated-accessibility-ci`, and when a pull request targets `main`.

The workflow:

1. Checks out the repository.
2. Sets up Node.js.
3. Creates a temporary CI environment file.
4. Builds and starts the production Docker containers.
5. Waits for the API health check.
6. Installs Playwright and Chromium.
7. Runs the accessibility and keyboard navigation tests.
8. Uploads test results if a test fails.
9. Stops the containers and removes the temporary database volume.

## 7. Accessibility Testing

Run the accessibility tests locally against the production frontend:

```bash
cd client
npm run build
npm run preview
```

In a second terminal:

```bash
cd client
npm run test:a11y
```

The tests check WCAG 2.1 AA accessibility violations and keyboard navigation.

## 8. Database Backup

Create a PostgreSQL backup:

```bash
docker compose -f docker-compose.prod.yml exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' > backup.sql
```

Store backups securely outside the project repository.

## 9. Database Restore

Restore a backup into the database:

```bash
Get-Content .\backup.sql | docker compose -f docker-compose.prod.yml exec -T db sh -c 'psql -U "$POSTGRES_USER" "$POSTGRES_DB"'
```

Perform restores carefully and verify the data afterward.

## 10. Updating the Application

After obtaining the latest approved code:

```bash
git pull
docker compose -f docker-compose.prod.yml up --build -d
```

Verify container status and the API health endpoint after updating.

## 11. Rollback Procedure

1. Identify the last known working Git commit.
2. Check out that version.
3. Rebuild and restart the containers.

```bash
git checkout <known-good-commit>
docker compose -f docker-compose.prod.yml up --build -d
```

Do not use `docker compose down -v` during a normal rollback because it deletes the database volume.

## 12. Troubleshooting

View all service logs:

```bash
docker compose -f docker-compose.prod.yml logs
```

View API logs:

```bash
docker compose -f docker-compose.prod.yml logs -f api
```

View database logs:

```bash
docker compose -f docker-compose.prod.yml logs -f db
```

View Redis logs:

```bash
docker compose -f docker-compose.prod.yml logs -f redis
```

Check running containers:

```bash
docker compose -f docker-compose.prod.yml ps
```

If the API is unhealthy, verify the database and Redis services are running and check the API logs.

## 13. Security Notes

- Keep `.env` out of version control.
- Use strong database credentials and admin API keys.
- Do not expose PostgreSQL or Redis ports publicly.
- Keep production secrets separate from CI test credentials.
- Rotate credentials if they are accidentally exposed.
