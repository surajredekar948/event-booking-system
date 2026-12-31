# Event Booking & Management System
React (Vite) + Django REST Framework + PostgreSQL + JWT + Swagger.

## Install first
Python 3.11+, Node.js 20+ (LTS), PostgreSQL, Git, Postman.

## 1. Database
In pgAdmin or psql: `CREATE DATABASE eventdb;`

## 2. Backend (terminal 1)
    cd backend
    python -m venv .venv
    .venv\Scripts\activate        # Mac/Linux: source .venv/bin/activate
    pip install -r requirements.txt
    copy .env.example .env        # Mac/Linux: cp .env.example .env
Edit `.env`: set SECRET_KEY and your PostgreSQL password.
(Quick trial without PostgreSQL: delete the DB_NAME line to use SQLite.)

    python manage.py makemigrations api
    python manage.py migrate
    python manage.py createsuperuser   # this is your admin login
    python manage.py seed              # sample events
    python manage.py runserver

## 3. Frontend (terminal 2)
    cd frontend
    npm install
    npm run dev

App: http://localhost:5173
Swagger: http://127.0.0.1:8000/api/docs/

## Postman
Import > Link > `http://127.0.0.1:8000/api/schema/`, then export the collection for submission.
Call `POST /api/auth/login/`, then use the `access` value as a Bearer token.

## ER diagram
```mermaid
erDiagram
  USER ||--o{ BOOKING : makes
  EVENT ||--o{ BOOKING : has
  CATEGORY ||--o{ EVENT : groups
  USER { int id string username string email bool is_staff }
  CATEGORY { int id string name }
  EVENT { int id int category_id string title string venue datetime starts_at decimal price int capacity int available bool is_active }
  BOOKING { int id string code int user_id int event_id int quantity decimal total string status }
```

## Manual test checklist
- Register and log in
- Book tickets and check that available count drops
- Try booking more than available (rejected)
- Cancel and check that the count returns; cancel again through the API (rejected)
- As a normal user, call `/api/admin/stats/` (403)

## Push to GitHub
    git init && git add . && git commit -m "Event booking system"
    git branch -M main && git remote add origin <your-repo-url> && git push -u origin main

## Common errors
- `KeyError: SECRET_KEY`: the `.env` file is missing in `backend`.
- `password authentication failed`: wrong DB_PASSWORD.
- PowerShell blocks activate: run `Set-ExecutionPolicy -Scope Process RemoteSigned`.
