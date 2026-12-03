# BookBridge — Online Library Management System

A learning/capstone full-stack library application built with React, Vite, Java 17, Spring Boot 3, Spring Data JPA, REST APIs and MySQL.

## Features
- Student registration and login; public registration always creates a STUDENT account.
- Book catalogue with title/author search and available-copy count.
- Admin book create/delete and borrowing request management.
- Borrowing lifecycle: PENDING → APPROVED / REJECTED; APPROVED → RETURNED.
- Inventory decreases on approval and increases on return.
- Student borrowing history shows book title, author, request date, issue date, return date and status.
- Admin borrowing table joins student and book details.
- Passwords are stored using BCrypt. Existing legacy demo password hashes are upgraded to BCrypt after a successful login.

## Requirements
- JDK 17 or later
- Apache Maven 3.9+
- Node.js 20+
- MySQL 8+

## 1. Configure MySQL
The default local configuration preserves the project credentials used during setup: MySQL username `bookbridge_user` and password `BookBridge@2026!`. If your MySQL credentials differ, set `DB_USERNAME` and `DB_PASSWORD` in each backend terminal before starting its service, or edit that service's `application.properties`. These are development credentials only; change them before any public deployment.

The three databases are created automatically by the JDBC URL. You can also run `database/schema.sql` in MySQL Workbench. Optional sample books are in `database/sample-data.sql` (run it only once to avoid duplicate sample entries).

## 2. Start backend services
Open three terminals from the project root and run one command in each:

```bash
cd backend/auth-service
mvn spring-boot:run
```

```bash
cd backend/book-service
mvn spring-boot:run
```

```bash
cd backend/borrowing-service
mvn spring-boot:run
```

Ports: Auth 8081, Books 8082, Borrowing 8083. Borrowing Service calls Book Service at `http://localhost:8082`; override with the `BOOK_SERVICE_URL` environment variable if needed.

## 3. Create an administrator
For security, the public registration form does not allow users to register as ADMIN. First register a normal account in the app. Then run this SQL in MySQL Workbench, replacing the email with that account's email:

```sql
USE bookbridge_auth;
UPDATE users SET role = 'ADMIN' WHERE email = 'your-admin-email@example.com';
```

Log out and log back in so the app refreshes the role. Keep the admin email private. Do not share production passwords or credentials.

## 4. Start frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## Suggested demo flow
1. Register a student and an admin account (promote the second account using the SQL above).
2. Log in as admin and add a few books.
3. Log in as student and request a book.
4. Log in as admin and approve or reject the request.
5. Log in as student and check My Borrowings.
6. Log in as admin and mark an approved borrowing as returned.
7. Confirm the quantity and dates update.

## Build checks
Run `mvn test` in each backend service and `npm run build` in `frontend`. The ZIP intentionally excludes generated `target`, `node_modules`, and `dist` folders; they are recreated by Maven/npm.

## Important scope note
This is an educational capstone project, not a production-ready library platform. The API currently uses open local CORS and does not implement JWT/session-based authorization on backend endpoints. For real deployment, add authentication/authorization, transactional inventory operations, audit logging, rate limiting and integration tests.
