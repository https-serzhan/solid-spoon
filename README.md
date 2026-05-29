# Kundelik Students

Mock student/admin portal built with React, TypeScript, Vite, and TanStack Query.

The app now has separate student and admin workspaces:
- `student` users see the academic portal pages
- `admin` users see admin-only navigation and data management routes

## Stack

- React 19
- TypeScript
- Vite
- React Router
- TanStack Query
- Vitest + Testing Library

## Local setup

```bash
npm install
npm run dev
```

Default dev URL:

```text
http://localhost:5173
```

## Scripts

```bash
npm run dev
npm run build
npm run test
npm run lint
```

## Demo accounts

Student:

```text
username: 230103179
password: serzhan2006
```

Admin:

```text
username: admin
password: admin123
```

## Role behavior

### Student

Student routes:
- `/dashboard`
- `/assignments`
- `/grades`
- `/schedule`
- `/attendance`
- `/files`
- `/messages`
- `/exams`
- `/profile`
- `/settings`

Student assignment rules:
- assignment can be submitted only once
- submission may include a comment
- files can be removed before submission
- after submission, the upload is locked

Profile:
- student can update the profile photo from `My Profile`

### Admin

Admin routes:
- `/admin/students`
- `/admin/attendance`
- `/admin/grades`
- `/admin/assignments`
- `/admin/materials`
- `/admin/schedule`
- `/admin/exams`
- `/admin/announcements`

Admin grading rules:
- admin selects a student first
- saving a grade updates an existing row for that student+subject if it already exists
- assignment grading is also student-specific
- assignment review is blocked until that student has submitted the assignment

## Theme

- theme is controlled from the shared sidebar toggle
- theme controls were removed from `Settings`
- dark theme shell/background was adjusted so the extra gray container behind main content is gone

## Data model

The app uses a local mock repository backed by `localStorage`.

Important stored behavior:
- grade rows are student-specific
- assignments store per-student submissions
- older local data is normalized on read so previous saved states still load

To reset demo data, use the admin reset button or clear local storage for the app.

## Tests

Current tests cover:
- role-specific sidebar content
- theme toggle not rendering in the topbar
- settings page not containing theme controls

Run:

```bash
npm run test
```

## Notes for future work

- split admin sections into dedicated page components instead of one large `AdminPage`
- add explicit file-submission flows if the `Files` page should support uploads distinct from assignments
- move mock persistence behind a real API layer
