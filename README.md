# SchoolCare — Guidance & Discipline Management Frontend

A responsive browser frontend for the School Guidance Counselor and Prefect of Discipline Management System.

## Included

- Supabase email/password sign-in and staff profile lookup
- Role-aware navigation for admin, guidance counselor, prefect, teacher, principal, and registrar
- Dashboard summary cards and chart
- Student records with create/update/delete and Excel/CSV import
- Incident reports, disciplinary cases/actions, referrals, appointments, counseling sessions, parent conferences, interventions, violation directory
- Staff profile listing/editing, notifications, and read-only audit log
- Responsive desktop and mobile layout

## Supabase project configuration

`config.js` is preconfigured for the connected project:

- Project URL: `https://sziwfitzeelmhzxaqhdd.supabase.co`
- Uses the project's **publishable** key, which is designed for browser clients.

The publishable key is not a secret. **Never replace it with a `service_role` or secret key.**

## Run locally

Because this is a static frontend, you can use VS Code Live Server or any static web server.

For example, with Python installed:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080`.

You can also deploy the folder to a static host such as Netlify, Vercel (static), or your school's web server.

## Authentication setup

1. In Supabase Dashboard → Authentication → Users, create/invite staff accounts.
2. Ensure each Auth user has a matching row in `public.profiles` where `profiles.id` equals the Auth user's UUID.
3. Set `full_name`, `email`, `role`, and `is_active` appropriately.
4. Add your local/deployed frontend URL to Authentication → URL Configuration → Redirect URLs if required by your deployment.
5. Sign in using the staff email and password.

The frontend does not expose a public sign-up form or create Auth users from the browser. User provisioning should be handled by a trusted administrator workflow.

## Database compatibility

This app was built against the existing 15 public tables and column names discovered in project `gcdms-db`:

`profiles`, `grade_levels`, `sections`, `students`, `violations`, `incident_reports`, `disciplinary_cases`, `disciplinary_actions`, `student_referrals`, `counseling_appointments`, `counseling_sessions`, `parent_conferences`, `student_interventions`, `notifications`, `audit_logs`.

No database schema changes or data mutations were made while generating this frontend.

## Important security notes

- Supabase RLS remains the actual authorization boundary. Role-based navigation is only a user-interface convenience.
- Test every role with a separate account and confirm that the database policies allow only the intended rows and operations.
- Counseling session notes and other sensitive student information require especially restrictive SELECT/INSERT/UPDATE policies.
- Never treat `user_metadata` as an authorization source. Keep role authority in trusted profile/app metadata and enforce it in RLS.
- The generic forms use UUID reference fields where the schema expects foreign keys. Paste valid IDs from related records.
- The audit log is read-only in the frontend.
- Auth user creation is intentionally not implemented in this browser app because the Supabase Admin API requires a server-side secret.

## Current implementation boundaries

- Dashboard counts and records are limited to what the signed-in user can access under RLS.
- Student Excel import expects headers matching database column names. For linked grade/section fields, use valid UUIDs.
- This is a functional starter frontend, not a substitute for a full security review, policy testing, accessibility audit, or production QA.
- The UI does not currently implement PDF report generation, automated email/SMS, or advanced relational pickers; these can be added as the next development phase.

## Suggested production checklist

- Review and test all RLS policies with each role.
- Confirm that confidential counseling notes are not visible to prefects, teachers, or unauthorized administrators.
- Configure leaked-password protection and MFA according to school policy.
- Configure backups, retention, and audit requirements.
- Deploy over HTTPS and restrict allowed origins/redirect URLs.
- Have the school review privacy, consent, records retention, and child-protection requirements before entering real student data.
