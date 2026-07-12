# University of Jhang LMS

A professional MERN-stack learning management system branded for the University of Jhang. The project includes a colorful React interface, a Node/Express API, MongoDB models, role-based dashboards, library, finance, quizzes, attendance, uploads, live classes and optional AI study tools.

## Features

- Unique JWT login and registration for students, teachers, library incharges, fee managers, admins and superadmins
- Branded University of Jhang digital campus UI
- Admin dashboard for users, courses, teacher assignment and student enrollment
- Teacher tools for attendance, materials, quizzes and live class scheduling
- Student tools for courses, quizzes, results, library, live classes and self-generated fee vouchers
- Professional assignment submission with PDF, PPT/PPTX upload and external link support
- Printable fee voucher PDF layout matching the University of Jhang fee voucher format
- Library incharge workspace for adding books, issuing books, return dates, return processing, fee-clearance checks and reports
- Fee manager workspace for challans, voucher tracking, payment recording, student fee verification and finance reports
- Live class rooms using Socket.io signaling and WebRTC
- Optional Gemini-powered AI assistant for study help, summaries and question generation
- Environment examples for both client and server

## Requirements

- Node.js 18 or newer
- MongoDB running locally or a MongoDB Atlas connection string

## Setup

Install everything:

```bash
npm run install:all
```

Create environment files:

```bash
copy server\.env.example server\.env
copy client\.env.example client\.env
```

Update `server/.env` with your real `JWT_SECRET`, database URL and optional Gemini key.

Start the API:

```bash
npm run dev:server
```

Start the React interface in a second terminal:

```bash
npm run dev:client
```

Open `http://localhost:5173`.

## First Admin

Admins do not self-register. Create the first admin account with:

```bash
cd server
node scripts/createAdmin.js
```

Then sign in and create teachers, students, library incharges, fee managers, courses and enrollments from the admin dashboard. Students, teachers, library incharges and fee managers can also register from the public registration screen when self-registration is enabled for your deployment.

## Role Workflows

- Student: logs in, studies courses, submits assignments through PDF, PPT/PPTX or link, takes quizzes, checks issued books, generates printable fee vouchers and views payment receipts.
- Teacher: logs in, manages assignments, attendance, materials, quizzes and live classes.
- Library Incharge: logs in at the same login page, adds books, issues books only after fee clearance, records issue and return dates, marks returns and views library reports.
- Fee Manager: logs in at the same login page, creates challans, records payments, verifies whether a student has paid fees and views finance reports.
- Admin/Superadmin: creates users for all roles and manages courses, library and finance from the main admin workspace.

## Production Build

```bash
npm run build
npm start
```

The React production files are generated in `client/dist`, and `server/app.js` serves them directly — visiting the server's own URL (e.g. `http://localhost:5000` locally, or your Render URL once deployed) shows the full app, API included. See `DEPLOYMENT.md` for the free, one-service Render walkthrough.

## Project Structure

```text
University-of-Jhang-LMS/
  client/    React, Vite and Tailwind interface
  server/    Express, MongoDB, Socket.io and API modules
  docs/      Documentation space
  tests/     Test space
```
