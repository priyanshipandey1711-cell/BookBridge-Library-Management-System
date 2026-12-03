# Implementation notes and honest scope

- The project contains three independently runnable Spring Boot services and a React frontend.
- Borrowing Service makes a real HTTP call to Book Service to verify a book, decrease stock on approval, and restore stock on return.
- The sample auth endpoint returns a user object but does not issue or validate a JWT. The password hashing in this quick-start scaffold is intentionally a placeholder and is NOT secure. Replace with Spring Security + BCrypt + signed JWT before claiming secure authentication.
- The frontend is a functional starter UI; admin route visibility is role-based in the UI only. Add backend authorization before production use.
- Tests currently include smoke tests. Add the required meaningful JUnit/Mockito tests for successful/failed login, book creation/retrieval and successful borrowing before final submission.
- `schema.sql` creates separate databases. JPA creates tables on service startup.
