# 📚 BookBridge — Full-Stack Digital Library Management System

BookBridge is a full-stack digital library management application designed to simplify library operations through a role-based interface and a microservices-based backend architecture.

It allows students to explore books, submit borrowing requests, track borrowed books, and monitor return deadlines. Administrators can manage books, members, borrowing requests, returns, overdue records, and fines through a dedicated Admin Control Center.

---

## 🚀 Technology Stack

### Frontend
- React 18
- Vite
- HTML, CSS, JavaScript

### Backend
- Java 17
- Spring Boot 3
- Spring Data JPA
- REST APIs
- BCrypt Password Encryption
- Maven
- Microservices Architecture

### Database
- MySQL 8+
- MySQL Workbench

### Development Tools
- Visual Studio Code
- Git and GitHub
- Node.js and npm

---

## ✨ Key Features

### 1. Student Dashboard
- Browse the available book catalogue.
- Search books by title and author.
- Filter books by category.
- Submit book borrowing requests.
- View personal borrowing records.
- Track borrowing status and return deadlines.
- View overdue alerts and applicable fines.
- Access library rules and borrowing guidelines.

### 2. Admin Control Center
- Dedicated administrator dashboard.
- View library statistics.
- Manage the book inventory.
- Add, update stock, and delete books.
- View and manage borrowing requests.
- Approve or reject borrowing requests.
- Manage book returns.
- View overdue borrowing records.
- Monitor overdue fines.
- View registered library members.

### 3. Library Rules and Fine Management
- Standard borrowing period: 15 days.
- Overdue fine: ₹10 per day.
- Student borrowing guidelines.
- Book care and damage policy.
- Active borrowing request validation.
- Overdue tracking and fine calculation.

### 4. Backend Validations and Security
- Role-based access for Students and Admins.
- BCrypt-based password encryption.
- Public registration creates Student accounts.
- Duplicate pending or approved borrowing requests are restricted.
- Book availability is validated before request creation.
- Stock availability is managed during borrowing operations.
- Environment variables are used for database password configuration.

---

## 🏗️ System Architecture

BookBridge follows a microservices-based architecture with three independent Spring Boot backend services and a React frontend.

| Component | Port | Responsibility |
|---|---:|---|
| Auth Service | 8081 | User registration, login and authentication |
| Book Service | 8082 | Book catalogue and inventory management |
| Borrowing Service | 8083 | Borrowing requests, returns and fines |
| React Frontend | 5173 | User interface and dashboards |

### Project Structure

```text
BookBridge-GitHub/
│
├── backend/
│   ├── auth-service/
│   ├── book-service/
│   └── borrowing-service/
│
├── database/
│   ├── schema.sql
│   └── sample-data.sql
│
├── docs/
│
├── frontend/
│
├── .gitignore
└── README.md
```

---

## ⚙️ Prerequisites

Make sure the following software is installed:

- JDK 17 or later
- Apache Maven 3.9+
- Node.js 20 or later
- MySQL 8 or later
- MySQL Workbench
- Git

---

## 🗄️ Database Setup

BookBridge uses three MySQL databases:

1. `bookbridge_auth`
2. `bookbridge_books`
3. `bookbridge_borrowing`

### Database Configuration

The backend services use the following database
bookbridge_user

Configure the MySQL password through the DB_PASSWORD environment variable.

Important: Never store actual database passwords in public source code, README files, or GitHub repositories.

Database Initialization

Open MySQL Workbench.

Connect to your MySQL server.

Open the project's database/schema.sql file.

Execute the SQL script.

Optionally execute database/sample-data.sql to insert sample book records.

Make sure the database user has the required permissions for all three databases.

▶️ How to Run the Application

Run the backend services first, followed by the frontend.

Step 1: Start Auth Service

Open a terminal in the project root:

cd backend/auth-service
mvn spring-boot:run

Auth Service runs on:

http://localhost:8081

Step 2: Start Book Service

Open a new terminal:

cd backend/book-service
mvn spring-boot:run

Book Service runs on:

http://localhost:8082

Step 3: Start Borrowing Service

Open another terminal:

cd backend/borrowing-service
mvn spring-boot:run

Borrowing Service runs on:

http://localhost:8083

Step 4: Start React Frontend

Open another terminal:

cd frontend
npm install
npm run dev

The frontend will be available at:

http://localhost:5173

Open the above address in your web browser to access BookBridge.

Note: Configure DB_PASSWORD in each backend terminal environment before starting the services.

👥 User Roles

Student

Register a new account.

Log in securely.

Browse available books.

Submit borrowing requests.

Track borrowing history and due dates.

View overdue notifications and fines.

Admin

Public registration creates Student accounts by default.

To assign Admin access to an account, first register a normal account and then execute the following SQL query in MySQL Workbench:

USE bookbridge_auth;

UPDATE users
SET role = 'ADMIN'
WHERE email = 'your-admin-email@example.com';

Replace the example email with the registered administrator's email address.

Log out and log in again to access the Admin Control Center.

🔐 Security Practices

Passwords are encrypted using BCrypt.

Database credentials are configured through environment variables.

Role-based access separates Student and Admin functionality.

Public registration does not directly grant administrator privileges.

Sensitive credentials should never be committed to GitHub.

🎯 Project Objectives

Develop a digital platform for library management.

Simplify book inventory and borrowing operations.

Provide separate dashboards for Students and Administrators.

Automate borrowing deadlines and overdue fine tracking.

Apply microservices architecture in a real-world application.

Practice full-stack development using Java, Spring Boot, React, and MySQL.

🔮 Future Enhancements

Email notifications for borrowing deadlines.

Online fine payment integration.

Advanced analytics and reporting.

Book recommendation functionality.

Enhanced search and filtering.

👩‍💻 Project Information

Project Name: BookBridge — Digital Library Management System

Project Type: Full-Stack Web Application

Architecture: Microservices Architecture

Frontend: React and Vite

Backend: Java and Spring Boot

Database: MySQL

📌 Conclusion

BookBridge provides a centralized digital library management solution with separate Student and Admin interfaces. By combining React, Spring Boot, REST APIs, and MySQL, the application supports book inventory management, borrowing workflows, return tracking, and overdue fine management through a structured full-stack architecture.