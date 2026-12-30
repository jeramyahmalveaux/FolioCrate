# FolioCrate

**V1 · Full-stack document management** · [Public showcase](https://foliocrate.app) · [Interactive demo](https://demo.foliocrate.app)

FolioCrate is a personal document workspace built with **React, Spring Boot, and PostgreSQL**. When filenames look alike, users can identify the right document by checking its details or previewing it in the browser. The API checks ownership on every read, download, and deletion.

The **password-protected demo** is available [on request via GitHub](https://github.com/jeramyahmalveaux). Use sample files only. This portfolio demo is not intended for sensitive personal information.

[Architecture](#architecture) · [Security](#security-and-validation) · [API](#api) · [Local setup](#local-development) · [Tests](#testing-and-ci) · [Deployment](#deployment) · [Trade-offs](#trade-offs-and-next-steps)

## The workspace

![FolioCrate dashboard showing recent uploads, storage totals, and the document list](https://foliocrate.app/assets/foliocrate4.png)

- **Upload** one PDF, DOC, DOCX, PNG, or JPEG at a time by drag and drop or file picker.
- **Search** by filename, ignoring case. Results appear newest first, with the six latest matches highlighted. Storage, file count, and seven-day upload totals cover the whole account.
- **Preview** images and browser-supported PDFs alongside size, type, and upload date. Download Word files to open them.
- **Download or delete** originals from the list or details panel. The UI asks for confirmation before deletion.

<details>
<summary>More screenshots · Document preview, search, and account flow</summary>

| Document preview | Filename search |
| --- | --- |
| ![Image preview with file details and download and delete controls](https://foliocrate.app/assets/foliocrate3.png) | ![Dashboard filtered by a filename query](https://foliocrate.app/assets/foliocrate5.png) |

| Sign in | Register | Account created |
| --- | --- | --- |
| ![Email and password sign-in form](https://foliocrate.app/assets/foliocrate1.png) | ![Registration form with password confirmation](https://foliocrate.app/assets/foliocrate2.png) | ![Registration confirmation with a link to sign in](https://foliocrate.app/assets/foliocrate6.png) |

</details>

## Architecture

Caddy serves the static showcase and forwards demo requests to a single container serving React assets and the Spring Boot API.

```mermaid
flowchart LR
    subgraph Host["Docker on AWS EC2"]
        App["Spring Boot API and React assets"]
    end
    Browser --> Caddy
    Caddy -->|foliocrate.app| Site["Static showcase"]
    Caddy -->|demo.foliocrate.app| App
    ECR["Amazon ECR"] -.->|Container image| App
    App -->|Accounts and metadata| DB[(PostgreSQL)]
    App -->|File contents| S3[(Amazon S3)]
```

| Layer | Technology | Responsibility |
| --- | --- | --- |
| [Frontend](frontend/src) | React 19, TypeScript, Vite | Session recovery, filename search, previews, and dashboard summaries |
| [Backend](backend/src/main/java/com/foliocrate) | Java, Spring Boot 3.5, Spring Security, Spring Data JPA | REST endpoints, validation, and ownership checks |
| [Database](backend/src/main/resources/db/migration/V1__initial_schema.sql) | PostgreSQL, Flyway | Versioned SQL migrations create the schema. Hibernate validates it at startup. |
| [Storage](backend/src/main/java/com/foliocrate/storage) | Local filesystem or Amazon S3 | The `dev` storage adapter prefixes filenames with a UUID. The `prod` adapter uses a UUID alone as the S3 key. |

The initial Flyway migration creates `users` and `document`, with unique emails and a foreign key linking each document to its owner. [DocumentService](backend/src/main/java/com/foliocrate/service/DocumentService.java) writes bytes through `StorageService`, then records the owner, filename, MIME type, size, timestamp, and storage key in PostgreSQL. Document responses omit the storage key.

## Security and validation

- **Authentication** uses BCrypt password hashing and server-side HTTP sessions. Login rotates the session ID. Logout invalidates the session. Production cookies use `Secure`, `HttpOnly`, and `SameSite=Lax`.
- **Authorization** applies at the query level. [DocumentRepository](backend/src/main/java/com/foliocrate/repository/DocumentRepository.java) filters by owner ID, including when looking up a specific document. Missing documents and those owned by other accounts both return `404`.
- **CSRF protection** covers every `POST` and `DELETE`, including registration and login. The [client](frontend/src/api) fetches a token from `/api/auth/csrf` and includes it in the specified request header. [Spring Security](backend/src/main/java/com/foliocrate/config/SecurityConfig.java) stores the CSRF token in the session and resets it on authentication.
- **Upload validation** checks extensions in the browser and declared MIME types on the server. Both reject empty files and files over 10 MiB. Neither inspects file signatures.

The default [Spring Boot multipart limit](https://docs.spring.io/spring-boot/3.5/api/java/org/springframework/boot/autoconfigure/web/servlet/MultipartProperties.html) can reject files **over 1 MB** before validation. To support 10 MiB files, set `spring.servlet.multipart.max-file-size=10MB` and raise `spring.servlet.multipart.max-request-size` above 10 MB for form overhead.

## API

All document routes require an authenticated session. `{id}` is a document UUID.

| Method | Path | Behavior |
| --- | --- | --- |
| GET | `/api/health` | Return the API status message. |
| GET | `/api/auth/csrf` | Return the token and header name. |
| POST | `/api/auth/register` | Create an account (`201`). Duplicate email returns `409`. |
| POST | `/api/auth/login` | Authenticate with email and password and establish a session. |
| GET | `/api/auth/me` | Return the current user's ID and email, or `401` if signed out. |
| POST | `/api/auth/logout` | End the session (`204`). |
| GET | `/api/documents` | List the owner's document metadata. |
| POST | `/api/documents/upload` | Accept a multipart `file` field and return the saved metadata. |
| GET | `/api/documents/{id}` | Read one document's metadata. |
| GET | `/api/documents/{id}/download` | Return the original bytes for download or preview. |
| DELETE | `/api/documents/{id}` | Delete the stored file and its database record (`204`). |

## Local development

Install Docker with Compose and use the same toolchain as CI (JDK 25 and Node.js 24). The included Maven wrapper runs a [build targeting Java 23](backend/pom.xml). Local storage requires no AWS account.

**1. Start PostgreSQL.** From the repository root in Bash, enter a local password. For an existing volume, use its original password. [Compose](docker-compose.yml) runs only PostgreSQL 17 on port 5432.

```bash
read -rsp 'Local PostgreSQL password: ' DB_PASSWORD
printf '\n'
export DB_PASSWORD
docker compose up -d postgres
```

**2. Start Spring Boot.** Once PostgreSQL is ready, use the same shell to reuse `DB_PASSWORD`. These commands read the configured database user and keep uploads outside the checkout.

```bash
export DB_USERNAME="$(docker compose exec -T postgres printenv POSTGRES_USER)"
export UPLOAD_DIR="$HOME/.foliocrate/uploads"
cd backend
bash ./mvnw spring-boot:run
```

The default [`dev` profile](backend/src/main/resources/application-dev.yml) points `DB_URL` at the Compose database. Override it with another JDBC URL if needed. Without `UPLOAD_DIR`, uploads go to `uploads/` under the working directory. On Windows, the native wrapper is `.\mvnw.cmd`.

**3. Start Vite** in a second terminal at the repository root.

```bash
cd frontend
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173), register, and sign in. [Vite](frontend/vite.config.ts) proxies `/api` to Spring Boot on port 8080. The [health endpoint](http://localhost:8080/api/health) checks API reachability.

## Testing and CI

Run these commands from the repository root after installing frontend dependencies.

| Check | Command |
| --- | --- |
| Backend tests (requires Docker) | `(cd backend && bash ./mvnw clean test)` |
| Frontend tests | `node --test frontend/tests/api.test.mjs frontend/tests/documents.test.mjs` |
| TypeScript and Vite build | `(cd frontend && npm run build)` |

- [Unit tests](backend/src/test/java/com/foliocrate) use JUnit and Mockito to check authentication, validation, ownership, deletion, and S3 operations with a mocked client.
- [Integration tests](backend/src/test/java/com/foliocrate/integration/FolioCrateIntegrationTest.java) use MockMvc, PostgreSQL 17 through Testcontainers, and a temporary upload directory. They verify file persistence, logout, and rejection of cross-account reads, downloads, and deletes.
- [Node tests](frontend/tests) check search, summaries, upload rules, preview types, and cookie and CSRF behavior with mocked HTTP requests.

On pushes and pull requests, [GitHub Actions](.github/workflows/ci.yml) runs backend tests and the frontend build in parallel. Both must pass before the Docker build. Frontend tests, ECR publication, and deployment are outside this workflow.

## Deployment

Build with `docker build -t foliocrate:v1 .` from the repository root. The [multi-stage Dockerfile](Dockerfile) builds React, packages the assets in the Spring Boot JAR, and runs it as a non-root user on a Java 25 runtime. The container exposes port 8080.

The [demo architecture](https://foliocrate.app/#architecture) uses Amazon ECR for image storage and Docker on AWS EC2 behind Caddy. Select the [production profile](backend/src/main/resources/application-prod.yml) with `SPRING_PROFILES_ACTIVE=prod`. Supply `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `S3_BUCKET`, and `AWS_REGION` at runtime.

[S3Config](backend/src/main/java/com/foliocrate/config/S3Config.java) uses the [AWS SDK default credential chain](https://docs.aws.amazon.com/sdk-for-java/latest/developer-guide/credentials-chain.html), which supports an EC2 IAM role. The S3 adapter needs object read, write, and delete access. IAM policies, EC2 provisioning, and Caddy configuration are external to this repository.

## Trade-offs and next steps

| V1 decision | Limitation and potential improvement |
| --- | --- |
| Package the UI and API together | A single deployment keeps browser requests on one origin. UI changes require rebuilding the image. |
| Filter and sort metadata in React | Search responds without another request, but the browser loads the full list. Add server-side filtering and pagination for larger collections. |
| Separate file contents from relational metadata | Storage and database writes can fail independently. Add cleanup for orphaned files and retries for partial deletions. |
| Buffer S3 transfers in memory | The adapter is simple for small files. Stream transfers before raising upload limits. |
| Validate in both the form and API | Registration currently requires eight characters in the [form](frontend/src/pages/RegisterPage.tsx) and six in the [API](backend/src/main/java/com/foliocrate/dto/RegistrationRequest.java). Align these rules and add boundary tests. |

[MIT License](LICENSE)
