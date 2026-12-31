# Africa Jobs Gate — Backend

The backend API for **Africa Jobs Gate**, a career and opportunity platform designed to connect African talent with employment, education, and professional development opportunities.

This repository contains the server-side application, REST API, authentication, business logic, and database integration that power the Africa Jobs Gate platform.

## Overview

The backend provides the services required by job seekers, employers, and platform administrators.

It handles user authentication, opportunity management, employer operations, applications, consulting enquiries, and administrative functionality.

## Core Features

- **Authentication and Authorization:** User registration, login, JWT-based authentication, and role-based access control.
- **User Management:** Manage job seeker, employer, and administrator accounts.
- **Opportunity Management:** Create, retrieve, approve, reject, and manage opportunities.
- **Employer Management:** Support employer profiles and verification workflows.
- **Application Management:** Retrieve and manage applications submitted by job seekers.
- **Consulting Enquiries:** Receive and manage consulting enquiries.
- **Category Management:** Create, update, and manage opportunity categories.
- **Admin Dashboard:** Provide dashboard statistics and analytics.
- **Administrative Permissions:** Support role-based administrative access and permission checks.
- **Activity Logging:** Record administrative activities for accountability and auditing.

## Technology Stack

- Node.js
- Express.js
- PostgreSQL
- JWT (JSON Web Tokens)
- pg (PostgreSQL client)
- JavaScript (ES Modules)

## API Structure

The backend exposes REST API endpoints organized into modules.

| API Route | Responsibility |
|---|---|
| `/api/auth` | Registration and authentication |
| `/api/categories` | Opportunity categories |
| `/api/opportunities` | Opportunity discovery and management |
| `/api/admin` | Administrative operations |
| `/api/consulting` | Consulting enquiries |

## Getting Started

### Prerequisites

Make sure you have the following installed:

- Node.js
- npm
- PostgreSQL
- Git

### Installation

Clone the repository:

```bash
git clone <BACKEND_REPOSITORY_URL>
```

Navigate into the project directory:

```bash
cd <BACKEND_PROJECT_DIRECTORY>
```

Install dependencies:

```bash
npm install
```

### Environment Configuration

Create a `.env` file in the backend project root.

Configure the required environment variables using the names expected by the application.

Typical configuration values include:

```env
PORT=5000
DATABASE_URL=<YOUR_POSTGRESQL_CONNECTION_STRING>
JWT_SECRET=<YOUR_SECRET_KEY>
```

**Important:** Check the backend configuration files for the exact environment variable names required by the application. Never commit real database credentials, JWT secrets, or other sensitive configuration values.

### Running the Server

Use the development or start command defined in the project's `package.json`.

The default development API address is:

```text
http://localhost:5000
```

The API root endpoint returns a message confirming that the server is running.

## Database

Africa Jobs Gate uses PostgreSQL for persistent application data.

The backend connects to the database through the PostgreSQL client and organizes database operations through its models.

## Authentication and Access Control

The platform supports the following primary user roles:

- **Job Seeker:** Access opportunities and manage a talent profile.
- **Employer:** Manage an employer profile, post opportunities, and manage applicants.
- **Admin:** Access authorized administrative operations.

Administrative access also supports permission-based controls for different administrative responsibilities.

## Project Architecture

The backend follows a modular structure that separates responsibilities such as:

- **Routes:** Define API endpoints.
- **Controllers:** Handle incoming requests and responses.
- **Models:** Manage database queries and data operations.
- **Middleware:** Handle authentication, authorization, and request processing.
- **Configuration:** Manage database and application configuration.

## Security Principles

The backend is developed with emphasis on:

- JWT-based authentication.
- Role-based and permission-based authorization.
- Protected administrative endpoints.
- Secure handling of environment variables and credentials.
- Validated and controlled database operations.
- Administrative activity tracking.

## Development Roadmap

### Phase 1 — Core Platform

The initial backend scope supports authentication, opportunity management, employer functionality, talent profiles, consulting enquiries, applications, and administrative operations.

### Phase 2 — AI Career Studio

Planned additions:

- AI CV Optimizer
- Cover Letter Builder
- Interview Preparation

### Phase 3 — Learning Hub

Planned additions:

- Micro-courses
- Skills development pathways

## Related Repository

The frontend application is maintained separately within the Africa Jobs Gate organization.

---

**Africa Jobs Gate — Opportunities. Talent. Growth.**
