# CivicLens

CivicLens is a full-stack web app where people in a community report and track local issues such as potholes, broken streetlights, graffiti, unsafe intersections, and abandoned property.

- **Residents** create an account, submit reports, follow their progress, vote on other people's reports, and ask staff to resolve or reopen their own reports.
- **Staff** see every report, move reports between statuses, decide residents' requests, and add new categories.

The original course assignment is kept in [COURSE_INSTRUCTIONS.md](COURSE_INSTRUCTIONS.md).

## Contents

1. [What is covered](#what-is-covered)
2. [Tech stack](#tech-stack)
3. [Project structure](#project-structure)
4. [Setup, step by step](#setup-step-by-step)
5. [Demo accounts](#demo-accounts)
6. [Making someone staff](#making-someone-staff)
7. [Running the tests](#running-the-tests)
8. [Run with Docker](#run-with-docker)
9. [Deploy to AWS EC2 with Docker Compose](#deploy-to-aws-ec2-with-docker-compose)
10. [Resetting the database](#resetting-the-database)
11. [How the app works](#how-the-app-works)
12. [API reference](#api-reference)
13. [Pages](#pages)
14. [Database schema](#database-schema)
15. [Security notes](#security-notes)
16. [Scripts reference](#scripts-reference)
17. [Course phases: where this project stands](#course-phases-where-this-project-stands)
18. [Not included](#not-included)
19. [Troubleshooting](#troubleshooting)

## What is covered

**Accounts**
- Register and log in. Passwords are hashed with bcrypt, and logging in returns a JWT that lasts 24 hours.
- Three roles: `resident`, `staff`, and `admin`. Everyone who registers is a resident. Admins create accounts and change roles in the app; the first admin is made from the command line or by the seeder.
- Change your own name and password in Settings. Email and account type cannot be changed.
- Protected pages: signed-out visitors are sent to the login page, and an expired token signs you out.

**Reports**
- Create, view, edit, and delete reports. Only the person who wrote a report can edit or delete it.
- Every report has a title (up to 100 characters), a description (up to 1000), a category, and a status.
- An optional photo: a JPEG, PNG, or WebP up to 2 MB. Add it when reporting, or replace or remove it when editing. The server checks the file's contents, not just its name.
- Search by title or description, filter by category and status, and load more results page by page (10 per page).
- Overview page with totals and a status breakdown for your own reports.

**Community**
- Everyone signed in can browse all reports, search, filter, and sort by newest or most votes.
- Vote for someone else's report, or take your vote back. You cannot vote on your own report, and a vote counts once.

**Statuses and staff tools**
- New reports start as **Submitted**. Statuses are Submitted, In progress, Resolved, and Closed.
- Only staff and admins change a status, from a dropdown on each row of My reports and Community, or on the report page.
- Residents can ask staff to resolve or reopen their own report, with a written reason, from the report page or straight from the row on My reports.
- Staff review these requests on the Requests page: approve (the status changes) or decline with a reason the resident sees. The Requests item shows how many are waiting.
- Every status change is written into the report's **Updates**: the old and new status, who made the change, and whether it came from staff or from an approved request.
- Staff add notes to a report (up to 500 characters). Anyone who can see the report can read them in **Updates**.
- The staff **Overview** shows reports by status, requests waiting for a decision, reports from the last 7 days, and the newest reports.
- Staff see every account on the **Users** page: name, email, role, number of reports, and join date. For staff the page is read-only. It shows 20 accounts at a time, with a "Load more accounts" button.
- **Admins** can do everything staff can. They also create accounts (resident or staff) with a temporary password they choose, and move people between resident and staff, both from the Users page. There is one kind of admin and nobody becomes one through the app.
- Staff can add categories. The six starting ones are Pothole, Streetlight, Graffiti, Unsafe intersection, Abandoned property, and Other.

**Quality**
- Input is validated in the browser for quick feedback and again on the server.
- Login and register are rate limited (60 requests per minute per IP address).
- 128 automated backend tests cover accounts, permissions, listing, votes, categories, status requests, status history, staff notes, photos, the staff overview, the allowed websites (CORS), profile changes, and the staff script.
- Keyboard and screen-reader friendly forms: labelled fields, a skip link, and focus that moves to the first field with an error.

## Tech stack

| Part | Technology |
|---|---|
| API | Node.js, Express 5 |
| Database | PostgreSQL with Sequelize 6 (models, migrations, seeders) |
| Auth | bcrypt, JSON Web Tokens |
| Frontend | React 19, TypeScript, Vite, React Router, CSS Modules |
| Tests | Node's built-in test runner (`node:test`) |
| Lint | oxlint |
| Packaging | Docker (one container serves the API and the built React app) |

## Project structure

```
civiclens/
├── backend/
│   ├── config/            Sequelize CLI database config
│   ├── migrations/        Table definitions, in order
│   ├── seeders/           Demo users and demo reports
│   ├── scripts/           make-staff.js (change an account's role, including making an admin)
│   ├── src/
│   │   ├── constants/     Statuses, categories, roles
│   │   ├── controllers/   auth, issue, category, statusRequest
│   │   ├── helpers/       Validation, serializers, status request rules
│   │   ├── middleware/    validateSession, requireStaff, validators, rate limiter
│   │   ├── models/        user, issue, vote, category, statusRequest
│   │   ├── routes/        auth, issue, category, statusRequest
│   │   └── app.js         Express app
│   ├── test/              Backend tests and test helpers
│   ├── db.js              Sequelize connection
│   └── server.js          Starts the API
├── frontend/
│   └── src/
│       ├── api/           fetch helpers for each part of the API
│       ├── components/    account, auth, dashboard, layout, reports, ui
│       ├── hooks/         Data loading and list filters
│       ├── pages/         One file per page
│       ├── utils/         Formatting, validation, status labels
│       ├── App.tsx        Routes
│       └── main.tsx
├── design-reference/      Visual design mockup
├── Dockerfile             Builds the React app and runs the API
├── docker-compose.yml     The app and PostgreSQL together (used for the EC2 demo)
├── .env.example           Settings for docker-compose.yml
├── COURSE_INSTRUCTIONS.md The original assignment
└── README.md
```

## Setup, step by step

These steps start the app on your own computer. Run them in order.

### 1. What you need

- **Node.js 22 or newer** and npm. Check with `node --version`.
- **PostgreSQL 14 or newer** (tested with 16), running on your computer. Step 3 shows two ways to get one.
- **Docker** is only needed for step 3 (option B) and for [Run with Docker](#run-with-docker).

### 2. Install the packages

From the project folder:

```bash
cd backend && npm install
cd ../frontend && npm install
cd ..
```

### 3. Create the databases

You need two empty databases: `civiclens` for the app and `civiclens_test` for the tests. The tests empty their database, so they never touch `civiclens`.

**Option A: PostgreSQL is installed on your computer**

```bash
createdb -U postgres civiclens
createdb -U postgres civiclens_test
```

**Option B: run PostgreSQL in Docker**

```bash
docker run -d --name civiclens-db -e POSTGRES_PASSWORD=postgres -p 5432:5432 postgres:16
docker exec civiclens-db createdb -U postgres civiclens
docker exec civiclens-db createdb -U postgres civiclens_test
```

If something else already uses port 5432, change `-p 5432:5432` to `-p 5433:5432` and use `5433` in the connection string in step 4.

### 4. Configure the backend

```bash
cd backend
cp .env.example .env
```

Open `backend/.env` and set:

| Variable | Meaning |
|---|---|
| `PORT` | Port the API listens on. Keep `4000` unless you change the frontend setting in step 7. |
| `HOST` | Address the API listens on. `127.0.0.1` is right for your own computer. |
| `SALT` | bcrypt work factor. `10` is fine. |
| `JWT_KEY` | Secret that signs login tokens. Use a long random value. |
| `DB_URL` | `postgresql://USER:PASSWORD@localhost:5432/civiclens` with your own user and password. |
| `CORS_ORIGIN` | Optional. The websites allowed to call the API from a browser, separated by commas. Defaults to `http://localhost:5173,http://127.0.0.1:5173` (the Vite dev server). The Docker app does not need it. |
| `TEST_DB_URL` | Optional. Defaults to your database name plus `_test`. |

To make a random `JWT_KEY`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

`backend/.env` holds secrets. It is listed in `.gitignore`, so it is not committed.

### 5. Create the tables

Still in `backend`:

```bash
npx sequelize-cli db:migrate
```

This runs all twelve migrations: the users and issues tables, a votes column on issues, the update to the issue categories, the `issue_votes` table, user roles, the `categories` table (with the six starting categories), the `status_requests` table, the `status_events`, `issue_comments`, and `issue_photos` tables, and the admin role. Run it before the first start of the API, and again after pulling new migrations.

### 6. Add demo data (optional but recommended)

```bash
npx sequelize-cli db:seed:all
```

This adds four demo accounts (see [Demo accounts](#demo-accounts)) and 12 reports written by the two residents. The reports have a mix of statuses and categories, a status history, a few staff notes, votes, and one pending status request so the Requests page has something to show. Only the four demo accounts are used, so real accounts never get demo reports. Run it once: a second run fails because the demo emails already exist. To start over, see [Resetting the database](#resetting-the-database).

### 7. Configure the frontend

```bash
cd ../frontend
cp .env.example .env
```

`VITE_API_URL` must match the backend `PORT`. The default, `http://localhost:4000`, matches the default `PORT`. Optionally set `VITE_CONTACT_EMAIL` for the Contact page.

### 8. Start both servers

Use two terminals.

Terminal 1, the API:

```bash
cd backend
npm run dev
```

You should see `[server] running on 127.0.0.1:4000` and `[database] running`.

Terminal 2, the website:

```bash
cd frontend
npm run dev
```

### 9. Open the app

Go to **http://localhost:5173** and sign in with a demo account.

## Demo accounts

Created by the seeder. All four use the same password.

| Role | Name | Email | Password |
|---|---|---|---|
| Admin | Admin User | `admin@civiclens.test` | `Password123!` |
| Staff | Staff User | `staff@civiclens.test` | `Password123!` |
| Resident | Resident One | `resident1@civiclens.test` | `Password123!` |
| Resident | Resident Two | `resident2@civiclens.test` | `Password123!` |

A good walk-through:

1. Sign in as **Resident One**, open My reports, and click **Ask staff to resolve** on an open report. Write a reason and send it.
2. Sign in as **Staff User**, open **Requests**, and approve or decline it.
3. Sign in as **Resident One** again to see the result. A declined request shows the staff member's reason on the report page.
4. As **Staff User**, change any report's status from the dropdown in Community, and add a category in Settings.
5. Sign in as **Admin User**, open **Users**, add a new account with a temporary password, and move someone from resident to staff. Sign in as that person to see the new tools.

## Roles, new accounts, and making an admin

There are three roles. **Residents** report and vote. **Staff** also change statuses, add notes, decide requests, and add categories. **Admins** do everything staff do, and can also create accounts and change a role.

New accounts made on the sign-up page are always residents, whatever the request says. Admins can then:

- **Create an account.** On the **Users** page, use **Add an account**. Enter the name, email, role (resident or staff), and a temporary password (the **Generate** button makes a strong one). Share the password with the person. They can change it in Settings.
- **Change a role.** On the **Users** page, pick Resident or Staff in a person's Role column and press **Save**. It applies on their next request.

Admins cannot create another admin, change their own role, or change another admin's role. The only way to make an admin is the command line, so nobody can promote themselves. The person registers first (or an admin creates the account), then run this in `backend`:

```bash
npm run make-staff -- someone@example.com             # make them staff
npm run make-staff -- someone@example.com --admin     # make them an admin
npm run make-staff -- someone@example.com --resident  # make them a resident again
```

They need to sign in again, or refresh the page, to see the new tools. With Docker Compose, use `docker compose run --rm app npm run make-staff -- someone@example.com --admin`.

## Running the tests

The tests need their own database that has been migrated once:

```bash
cd backend
DB_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/civiclens_test npx sequelize-cli db:migrate
npm test
```

Use your own password in that connection string. After that, `npm test` is all you need. The test setup refuses to run unless the database name ends in `_test`, and it empties that database between tests.

Frontend checks:

```bash
cd frontend
npm run lint
npx tsc -b
npm run build
```

## Run with Docker

The `Dockerfile` builds the React app and runs the API in one container. The API serves both the pages and the data on port 4000, so no separate web server is needed. PostgreSQL stays outside the container.

From the project folder:

```bash
# 1. Build the image
docker build -t civiclens .

# 2. Create the tables (once, and again after pulling new migrations)
docker run --rm \
  -e DB_URL=postgresql://postgres:YOUR_PASSWORD@host.docker.internal:5432/civiclens \
  civiclens npx sequelize-cli db:migrate

# 3. Optional demo data
docker run --rm \
  -e DB_URL=postgresql://postgres:YOUR_PASSWORD@host.docker.internal:5432/civiclens \
  civiclens npx sequelize-cli db:seed:all

# 4. Start the app on http://localhost:4010
docker run -d --name civiclens-local -p 4010:4000 \
  -e DB_URL=postgresql://postgres:YOUR_PASSWORD@host.docker.internal:5432/civiclens \
  -e JWT_KEY=your-long-random-secret \
  -e SALT=10 \
  civiclens
```

Notes:

- Inside a container, `localhost` means the container itself. Use `host.docker.internal` to reach PostgreSQL on your computer.
- Your `backend/.env` is not copied into the image. Pass the settings with `-e`.
- Stop it with `docker stop civiclens-local`, and start it again with `docker start civiclens-local`.
- For an **AWS EC2** server, use Docker Compose, which runs PostgreSQL in a container too. See [Deploy to AWS EC2 with Docker Compose](#deploy-to-aws-ec2-with-docker-compose).
- The frontend is built with an empty `VITE_API_URL`, so the browser calls the same address that served the page.

## Deploy to AWS EC2 with Docker Compose

A demo on one small server. The app and PostgreSQL both run in Docker containers, started together by `docker-compose.yml`. Nothing is installed on the server except Docker.

You need an AWS account and a GitHub account.

### A. Put the code on GitHub

Run this in the project folder. The `.gitignore` keeps `backend/.env` and `.env` out of git.

```bash
git init
git add .
git status          # check that no real .env file is listed (.env.example is fine)
git commit -m "CivicLens"
```

Create an empty repository on GitHub (no README, no .gitignore), then:

```bash
git branch -M main
git remote add origin https://github.com/YOUR-NAME/civiclens.git
git push -u origin main
```

A public repository is the easiest, because the server can clone it without a login. No secrets are in it.

### B. Launch the server

In the AWS console, open **EC2**, then **Launch instance**:

1. **Name:** `civiclens-demo`.
2. **Image:** Ubuntu Server 24.04 LTS.
3. **Instance type:** the one marked **Free tier eligible** (`t3.micro` or `t2.micro`).
4. **Key pair:** create a new one and download the `.pem` file. Keep it safe, because you cannot download it again.
5. **Network settings:** create a security group that allows **SSH from My IP** and **HTTP from anywhere**. Do not open port 5432. The database is reachable only from the app container.
6. **Storage:** the default is fine.
7. Click **Launch instance**, then copy the **Public IPv4 address** from the instance page.

### C. Prepare the server

From your computer:

```bash
chmod 400 ~/Downloads/YOUR-KEY.pem
ssh -i ~/Downloads/YOUR-KEY.pem ubuntu@PUBLIC-IP
```

On the server:

```bash
# A free-tier server has 1 GB of memory, which is tight while building the React app. Add swap space.
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile

# Docker and Docker Compose
sudo apt-get update && sudo apt-get install -y docker.io docker-compose-v2
sudo usermod -aG docker $USER
exit
```

Connect again with the same `ssh` command (so the new group applies), then check `docker compose version`.

### D. Start CivicLens

On the server:

```bash
git clone https://github.com/YOUR-NAME/civiclens.git
cd civiclens

# Create the settings file with random secrets
cat > .env <<EOF
DB_PASSWORD=$(openssl rand -hex 16)
JWT_KEY=$(openssl rand -hex 32)
EOF

docker compose up -d db
docker compose run --rm app npx sequelize-cli db:migrate
docker compose run --rm app npx sequelize-cli db:seed:all
docker compose up -d --build
```

What each command does:

1. Starts only the database and waits until it is healthy.
2. Builds the app image (the first build takes a few minutes), then creates the tables.
3. Adds the demo accounts and reports.
4. Starts the app.

The order matters. The app creates any missing tables when it starts, so run the migrations before the first start.

Open **http://PUBLIC-IP** in a browser and sign in with a [demo account](#demo-accounts).

### E. Everyday commands

Run these in the `civiclens` folder on the server.

```bash
docker compose ps                    # what is running
docker compose logs -f app           # watch the app's log (Ctrl+C to stop watching)
docker compose stop                  # stop both containers
docker compose start                 # start them again
docker compose down                  # remove the containers but keep the data
docker compose down -v               # remove the containers AND erase the database

# Update after pushing a change to GitHub
git pull
docker compose build
docker compose run --rm app npx sequelize-cli db:migrate
docker compose up -d

# Save a copy of the database
docker compose exec -T db pg_dump -U civiclens civiclens > backup.sql
```

The containers start again by themselves after a server reboot.

### F. Cost and cleanup

- AWS changed its free tier for new accounts in 2025: they get credits to spend instead of a fixed set of free hours, while older accounts get 750 free `t2.micro`/`t3.micro` hours a month for 12 months. Check the **Billing** page for your account, and create a **budget alert** so a surprise cannot grow.
- Every public IPv4 address can carry a small hourly charge outside the free allowance.
- The public IP address changes if you stop and start the instance. That is fine for a demo.
- When you are finished, **terminate** the instance (EC2, Instance state, Terminate). Stopping it does not remove the disk.

### G. Limits of this setup

- It uses plain **HTTP**, so browsers show "Not secure". A real site would add a domain name and a proxy that handles HTTPS, such as Caddy.
- The demo accounts share a public password (`Password123!`). Do not leave a seeded server running. To skip the seeder, register in the app, then run `docker compose run --rm app npm run make-staff -- you@example.com --admin` to get an admin account, and create everyone else from the Users page.
- `CORS_ORIGIN` is not needed, because the pages and the API come from the same address.

## Resetting the database

These commands erase data. Run them in `backend`.

```bash
# Remove only the demo data, then add it again
npx sequelize-cli db:seed:undo:all
npx sequelize-cli db:seed:all

# Erase everything and rebuild the tables
npx sequelize-cli db:migrate:undo:all
npx sequelize-cli db:migrate
npx sequelize-cli db:seed:all
```

`db:seed:undo:all` removes the four demo accounts and everything attached to them (their reports, votes, notes, and requests). Accounts and reports that real people made are kept, except for anything of theirs that is attached to a demo report, such as a vote.

### Reset from Docker

The Docker image includes the same tool, so no Node setup is needed. For the single container from [Run with Docker](#run-with-docker), pass the same database address as before:

```bash
DB=postgresql://postgres:YOUR_PASSWORD@host.docker.internal:5432/civiclens

# Remove only the demo data, then add it again
docker run --rm -e DB_URL=$DB civiclens npx sequelize-cli db:seed:undo:all
docker run --rm -e DB_URL=$DB civiclens npx sequelize-cli db:seed:all

# Erase everything and rebuild the tables
docker run --rm -e DB_URL=$DB civiclens npx sequelize-cli db:migrate:undo:all
docker run --rm -e DB_URL=$DB civiclens npx sequelize-cli db:migrate
docker run --rm -e DB_URL=$DB civiclens npx sequelize-cli db:seed:all
```

With Docker Compose (the EC2 setup), run the same commands through the `app` service:

```bash
docker compose run --rm app npx sequelize-cli db:seed:undo:all
docker compose run --rm app npx sequelize-cli db:seed:all

# Erase everything, including the database volume, and start from scratch
docker compose down -v
docker compose up -d db
docker compose run --rm app npx sequelize-cli db:migrate
docker compose run --rm app npx sequelize-cli db:seed:all
docker compose up -d --build
```

## How the app works

### Who can do what

| Action | Visitor | Resident | Staff | Admin |
|---|---|---|---|---|
| See Home, About, Contact, register, log in | Yes | Yes | Yes | Yes |
| See the category list | Yes | Yes | Yes | Yes |
| Create a report | | Yes | Yes | Yes |
| Edit or delete a report | | Own reports only | Own reports only | Own reports only |
| Browse every report in Community | | Yes | Yes | Yes |
| Vote on a report | | Others' reports only | Others' reports only | Others' reports only |
| Ask for a status change | | Own reports only | Not needed (staff change it directly) | Not needed |
| Change any report's status | | | Yes | Yes |
| Approve or decline status requests | | | Yes | Yes |
| Add a category | | | Yes | Yes |
| Change your own name and password | | Yes | Yes | Yes |
| Read a report's status history and staff notes | | Yes | Yes | Yes |
| Add a staff note to a report | | | Yes | Yes |
| Add, replace, or remove a report's photo | | Own reports only | Own reports only | Own reports only |
| See the Overview totals and the Users list | | | Yes | Yes |
| Create a resident or staff account | | | | Yes |
| Change someone between resident and staff | | | | Yes |

The server checks every one of these. Hiding a button in the browser is only a convenience.

### Statuses

A report moves through **Submitted** (`open`), **In progress**, **Resolved**, and **Closed**. A new report is always Submitted, whatever the request says. Staff are the only people who change a status. Nothing changes a status automatically. Each real change is saved in the report's history (a change to the status it already has is not recorded).

### Status change requests

A resident can ask staff to move one of their own reports. The rules:

- Only the person who submitted the report can ask.
- A **Submitted** or **In progress** report can be asked to move to **Resolved**.
- A **Resolved** or **Closed** report can be asked to **reopen**, as Submitted or In progress.
- A reason of 10 to 500 characters is required.
- A report can have one pending request at a time. The resident can withdraw it.
- Staff approve (the status changes immediately) or decline (a reason of 10 to 500 characters is required, and the resident sees it).
- A request that has been decided cannot be decided again.

### Categories

The starting categories are Pothole, Streetlight, Graffiti, Unsafe intersection, Abandoned property, and Other. Staff can add more in Settings (2 to 40 characters, letters, numbers, and spaces). Categories cannot be renamed or deleted, so reports never point to a category that is gone.

### Input rules

| Field | Rule |
|---|---|
| Name | Letters and spaces, up to 100 characters |
| Email | Must look like an email address and be unique |
| Password | At least 8 characters with an uppercase letter, a lowercase letter, a number, and one of `@ $ ! % * ? &` |
| Report title | Required, up to 100 characters |
| Report description | Required, up to 1000 characters |
| Search | Up to 100 characters |
| Photo | Optional. JPEG, PNG, or WebP, up to 2 MB |
| Staff note | 1 to 500 characters, after spaces at the ends are removed |

### Privacy

Other people see only your first name and the first letter of your last name (for example "Ada L."). Emails and password hashes are never sent to the browser.

## API reference

Send the token on every request except the public ones: `Authorization: Bearer <token>`. Errors come back as JSON with a `message`. A missing, invalid, or expired token gets `403 Forbidden`.

### Accounts (rate limited)

| Method and path | Who | What it does |
|---|---|---|
| `POST /auth/register` | Public | Create a resident. Body: `first_name`, `last_name`, `email`, `password`. Returns the user and a token. |
| `POST /auth/login` | Public | Body: `email`, `password`. Returns a token. |
| `GET /auth/me` | Signed in | Your profile. |
| `PATCH /auth/me` | Signed in | Change your name. Body: `first_name`, `last_name`. Nothing else can be changed. |
| `PUT /auth/resetpassword` | Signed in | Body: `currentPassword`, `newPassword`. |

### Reports

| Method and path | Who | What it does |
|---|---|---|
| `GET /issues` | Signed in | List reports. Optional query: `page`, `limit` (1 to 50), `status`, `category`, `q` (search), `sort` (`newest` or `votes`), `mine=true`. The response also has `pagination` and status `counts`. |
| `GET /issues/:id` | Signed in | One report. `hasPhoto` says whether it has a photo. |
| `GET /issues/:id/photo` | Signed in | The photo file, with its own image type. Returns 404 when there is no photo. |
| `POST /issues` | Signed in | Create a report. Body: `title`, `description`, `category`, and optionally `photo` (a base64 data URL such as `data:image/png;base64,...`). |
| `PUT /issues/:id` | Owner | Edit title, description, category. The status cannot be changed here. `photo`: a data URL replaces the photo, `null` removes it, and leaving it out keeps it. |
| `DELETE /issues/:id` | Owner | Delete a report. |
| `PATCH /issues/:id/status` | Staff | Body: `status`. |
| `POST /issues/:id/vote` | Signed in | Vote. Not allowed on your own report. |
| `DELETE /issues/:id/vote` | Signed in | Take your vote back. |
| `GET /issues/:id/activity` | Signed in | The status history and the staff notes for one report, oldest first. Each history entry says whether it came from `staff` or a `request`. |
| `POST /issues/:id/comments` | Staff | Add a staff note. Body: `body` (1 to 500 characters). |

### Staff overview

| Method and path | Who | What it does |
|---|---|---|
| `GET /staff/summary` | Staff | Counts of every report by status, the number of requests waiting for a decision, the number of reports from the last 7 days, and the 5 newest reports. |
| `GET /staff/users?page=1&limit=20` | Staff | One page of accounts, sorted by name: name, email, role, how many reports it has submitted, and when it joined. `limit` is 1 to 50 (default 20). The response has `pagination` (`page`, `limit`, `total`, `hasMore`) and `counts` (`all`, `resident`, `staff`, `admin`) across every account. Passwords are never sent. |

Where a table says **Staff**, admins can use the route too.

### Admin

| Method and path | Who | What it does |
|---|---|---|
| `POST /admin/users` | Admin | Create an account. Body: `first_name`, `last_name`, `email`, `password` (the temporary password, same rules as sign-up), and optionally `role` (`resident`, the default, or `staff`). Returns 201 and the new account without its password. An email that is already used returns 409, and `role: "admin"` is refused with 400. |
| `PATCH /admin/users/:id/role` | Admin | Body: `role` (`resident`, `staff`, or `admin`). Refused with 403 for your own account and for any admin. Returns the updated account. |

### Status requests

| Method and path | Who | What it does |
|---|---|---|
| `POST /issues/:id/status-requests` | Owner | Body: `requestedStatus`, `note`. |
| `GET /issues/:id/status-requests` | Owner or staff | The request history for one report, newest first. |
| `DELETE /issues/:id/status-requests/:requestId` | Requester | Withdraw a pending request. |
| `GET /status-requests` | Staff | Every pending request, oldest first. |
| `PATCH /status-requests/:id` | Staff | Body: `decision` (`approve` or `decline`) and `decisionNote` (required to decline). |

### Categories

| Method and path | Who | What it does |
|---|---|---|
| `GET /categories` | Public | The category list. |
| `POST /categories` | Staff | Add a category. Body: `label`. |

## Pages

| Page | Address | Who |
|---|---|---|
| Home, About, Contact | `/`, `/about`, `/contact` | Everyone |
| Log in, Create account | `/login`, `/register` | Everyone |
| Forgot password | `/forgot-password` | Everyone (explains that email reset is not available) |
| Overview | `/dashboard` | Signed in (staff also see the staff overview) |
| My reports | `/reports` | Signed in |
| New report | `/reports/new` | Signed in |
| Report details | `/reports/:id` | Signed in (shows the photo, the Updates with status history and staff notes; staff can add a note) |
| Community | `/community` | Signed in |
| Requests | `/requests` | Staff |
| Users | `/users` | Staff and admins (admins can also add accounts and change roles) |
| Settings | `/settings` | Signed in (staff also see the category form) |

## Database schema

Eight tables, created by the migrations in `backend/migrations`.

**users**: `id`, `first_name`, `last_name`, `email` (unique), `password` (bcrypt hash), `role` (`resident` or `staff`), `createdAt`, `updatedAt`

**categories**: `slug` (primary key, for example `pothole`), `label` (unique, for example `Pothole`), `createdAt`, `updatedAt`

**issues**: `id`, `userId` (the author, deleted along with the user), `title`, `description`, `category` (a category slug), `status` (`open`, `in_progress`, `resolved`, or `closed`), `votes` (running total), `createdAt`, `updatedAt`

**issue_votes**: `id`, `userId`, `issueId`, `createdAt`, `updatedAt`. One row per person per report (unique pair), deleted along with either side.

**status_requests**: `id`, `issueId`, `userId` (the requester), `requestedStatus`, `note`, `state` (`pending`, `approved`, `declined`, or `withdrawn`), `decisionNote`, `decidedById` (the staff member), `decidedAt`, `createdAt`, `updatedAt`. A database rule allows only one `pending` row per report.

**status_events**: `id`, `issueId`, `fromStatus`, `toStatus`, `changedById` (the person who made the change, cleared if their account is deleted), `via` (`staff` or `request`), `createdAt`, `updatedAt`. One row per real status change.

**issue_comments**: `id`, `issueId`, `userId` (the staff member who wrote it), `body` (up to 500 characters), `createdAt`, `updatedAt`.

**issue_photos**: `issueId` (the primary key, so a report has at most one photo), `mimeType` (`image/jpeg`, `image/png`, or `image/webp`), `data` (the image bytes), `createdAt`, `updatedAt`. Deleted with its report.

```
users ──< issues >── categories
  │         │
  │         ├──< issue_votes >── users
  │         ├──< status_requests >── users
  │         ├──< status_events
  │         ├──< issue_comments >── users
  │         └──── issue_photos (at most one per report)
```

## Security notes

- Passwords are hashed with bcrypt. The hash is never returned by the API.
- Tokens are signed with `JWT_KEY` and expire after 24 hours. The role is read from the database on every request, so promoting or demoting someone takes effect immediately.
- A wrong email and a wrong password give the same login message, so the API does not reveal which emails exist.
- Database queries go through Sequelize, which parameterizes values. Search text is escaped for `LIKE`.
- `backend/.env` is ignored by git and by Docker. Use `backend/.env.example` as the template.
- Browsers can only call the API from the websites listed in `CORS_ORIGIN` (default: the Vite dev server on `localhost:5173`). Other websites get no `Access-Control-Allow-Origin` header, so the browser will not hand them the answer. Requests without an `Origin` header (such as `curl`) are not affected by this setting.
- Photos are checked on the server: the file's first bytes must match the type it claims, and the request is limited to 4 MB.

## Scripts reference

**backend**

| Command | What it does |
|---|---|
| `npm run dev` | Start the API and restart it when files change |
| `npm start` | Start the API |
| `npm test` | Run the backend tests |
| `npm run seed` / `npm run seed:undo` | Add or remove the demo data |
| `npm run make-staff -- <email> [--admin \| --resident]` | Make an account staff (the default), an admin, or a resident |
| `npx sequelize-cli db:migrate` | Create or update the tables |
| `npx sequelize-cli db:migrate:undo:all` | Remove every table |

**frontend**

| Command | What it does |
|---|---|
| `npm run dev` | Start the website at http://localhost:5173 |
| `npm run build` | Type-check and build for production into `dist/` |
| `npm run lint` | Run oxlint |
| `npm run preview` | Preview the production build |

## Course phases: where this project stands

| Phase | Status |
|---|---|
| 1. Routes (Express API) | Done. The in-memory array was replaced by the database in phase 2. |
| 2. Database (PostgreSQL and Sequelize) | Done, with migrations and seeders. |
| 3. Authentication | Done: register, login, JWT, protected routes, owner-only edit and delete. |
| 4. React frontend | Done, written in TypeScript with Vite and React Router. |
| 5. Deployment | The `Dockerfile` and `docker-compose.yml` are ready to run on an EC2 server, with PostgreSQL in a container too (see [Deploy to AWS EC2 with Docker Compose](#deploy-to-aws-ec2-with-docker-compose)). The compose setup was tested on a laptop, but the app has not been deployed to AWS yet. There is no Caddyfile or `fly.toml`, because the single container serves everything. |
| 6. CI/CD (GitHub Actions) | Not done. |

## Not included

- Password reset by email. Signed-in users can change their password in Settings.
- Sending email. The Contact form opens the visitor's own email app and sends nothing from the server.
- Maps on reports.
- More than one photo per report.
- Editing or deleting a staff note.
- Automated tests for the frontend. It is checked with the TypeScript compiler and lint.
- Automated deployment (phase 6).

## Troubleshooting

**The website loads but every request fails.** The API is not running, or `VITE_API_URL` in `frontend/.env` does not match the backend `PORT`. Restart `npm run dev` in `frontend` after editing `.env`.

**`database "civiclens" does not exist`.** Create it first (setup step 3).

**`relation "users" does not exist`, or the categories list is empty.** The migrations have not run. Use `npx sequelize-cli db:migrate` in `backend`.

**`password authentication failed`.** The user and password in `DB_URL` do not match your PostgreSQL.

**`EADDRINUSE` on port 4000 or 5173.** Another program is using that port. Stop it, or change `PORT` in `backend/.env` and `VITE_API_URL` in `frontend/.env` to match.

**Tests fail with `database "..._test" does not exist`.** Create the test database and migrate it (see [Running the tests](#running-the-tests)). Also check that your terminal has no leftover `DB_URL` variable from an earlier command: run `echo $DB_URL`, and `unset DB_URL` if it prints something.

**The seeder says the users already exist.** It has already run. See [Resetting the database](#resetting-the-database).

**I made a new account but there are no staff tools.** New accounts are residents. Ask an admin to change your role on the Users page, or run `npm run make-staff -- your@email.com` in `backend` (add `--admin` for an admin), then sign in again.

**EC2: `relation "users" already exists` when running the migrations.** The app started before the migrations ran and created the tables itself. Start over (this erases the database): `docker compose down -v`, then repeat [step D](#d-start-civiclens) from the first `docker compose up -d db`.

**EC2: the page does not open.** Check that the security group allows HTTP (port 80) from anywhere, that you used `http://` and not `https://`, and that `docker compose ps` shows both containers running.

**EC2: the build stops with `Killed`.** The server ran out of memory. Make sure the swap space from [step C](#c-prepare-the-server) is on (`free -h` should show 2 GB of swap), then run the command again.

**EC2: `permission denied` when running `docker`.** Log out and connect again after `usermod`, or put `sudo` in front of the command.

**Docker: the container exits right away.** Run `docker logs civiclens-local`. The usual cause is a `DB_URL` that uses `localhost` instead of `host.docker.internal`.

**Docker: the page does not show my latest changes.** The image was built before the change, so the container still runs the old code. Rebuild it and start a new container:

```bash
docker build -t civiclens .
docker rm -f civiclens-local
```

Then run step 4 of [Run with Docker](#run-with-docker) again. If the change added a migration, run step 2 first. Also make sure you open the Docker port (4010 in these steps), not the Vite port (5173).
