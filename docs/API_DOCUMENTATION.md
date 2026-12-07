# BookBridge API Documentation

Base URLs: Auth `http://localhost:8081`, Books `http://localhost:8082`, Borrowing `http://localhost:8083`.

## Auth
- `POST /api/auth/register` – `{ "name":"Asha", "email":"asha@example.com", "password":"pass123", "role":"STUDENT" }`
- `POST /api/auth/login` – `{ "email":"asha@example.com", "password":"pass123" }`
- `GET /api/auth/users` – list users (demo endpoint)

## Books
- `GET /api/books`
- `GET /api/books?search=java`
- `GET /api/books/{id}`
- `POST /api/books` – `{ "title":"Core Java", "author":"C. Horstmann", "category":"Programming", "quantity":5 }`
- `PUT /api/books/{id}`
- `DELETE /api/books/{id}`

## Borrowings
- `POST /api/borrowings` – `{ "userId":1, "bookId":1 }`
- `GET /api/borrowings?userId=1`
- `GET /api/borrowings`
- `PUT /api/borrowings/{id}/approve`
- `PUT /api/borrowings/{id}/reject`
- `PUT /api/borrowings/{id}/return`

Borrowing Service calls Book Service to check and update available copies.
