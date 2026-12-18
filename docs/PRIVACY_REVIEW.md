# Customer information privacy review

Review date 18 December 2026. This is a technical gap review, not a legal
opinion or a certification of POPIA compliance. The client must identify the
responsible party, appoint or identify its Information Officer, determine the
lawful purposes and grounds for processing, and obtain South African privacy
advice for the intended deployment.

## Information visible in the current data model

- Customer names, email addresses, and telephone numbers.
- Conversation subjects, message text, notes, timestamps, channel identifiers,
  and provider identifiers.
- Message attachments, retained as database byte content for uploaded email
  attachments.
- Vehicle make, model, year, registration, and other details stored on
  enquiries or quotes.
- Staff email addresses, display names, roles, branch membership, and password
  hashes.
- Quotes, order details, branch stock, and branch-to-provider account bindings.

Treat message history and vehicle registration details as personal information
when they can identify or be linked to a person. Keep them out of diagnostic
logs and support tickets unless necessary and access-controlled.

## Implemented safeguards observed

- Tenant records are held in PostgreSQL. The application derives branch and
  role from a verified JWT and uses transaction-scoped tenant context with
  forced RLS policies.
- Automated tests exercise cross-branch read and write denial, HQ access and
  audit, attachment branch restrictions, re-authentication persistence, and
  payload branch tampering.
- Passwords are stored as bcrypt hashes. Provider secrets are server-side
  environment settings. Outbound messages record pending/sent/failed states.
- The production start path now fails closed if the app database role or RLS
  readiness checks fail.

These controls reduce risk. They do not establish the client's lawful basis,
notice, operational access practices, or full compliance.

## Gaps to resolve before real personal information is loaded

1. **Purpose and notice.** The product has no client privacy notice or
   collection notice. Define each purpose, data category, source, recipient,
   whether supply is voluntary, data-subject rights, and any cross-border
   processing. Give the appropriate notice at collection or as soon as
   reasonably practicable.
2. **Lawful basis and messaging preferences.** No lawful-basis record,
   consent evidence, objection, suppression, or opt-out fields are present.
   Decide the basis per purpose and prohibit bulk/direct marketing until
   consent and suppression handling are designed and reviewed.
3. **Retention and deletion.** There is no configurable retention schedule,
   automated purge, data-subject access/export workflow, correction workflow,
   or deletion workflow. Define retention per record category and legal hold,
   then implement and test access, correction, restriction, deletion, and
   secure destruction across messages, attachments, customers, and backups.
4. **Session exposure.** Addressed in code. The browser receives an HttpOnly
   cookie, never the session JWT in JSON or localStorage. The database tracks
   session IDs and every request checks expiry, revocation, and account active
   status. Logout revokes the session. Unsafe cookie-authenticated requests
   require the configured origin, and SameSite cookie behavior is configurable.
   Residual risk remains because an XSS flaw could still issue actions as the
   signed-in user. Add and verify a restrictive Content Security Policy and
   routine dependency review before production.
5. **Access lifecycle.** The user record has an `is_active` flag, and the
   server checks it on every request. An operator can disable an account and
   revoke its sessions with `npm run user:disable -- <email>` using the
   privileged migration database credential. The product has no user
   administration or password-reset UI. Restrict this command and credential
   to authorized administrators, record each use in the operator's audit
   process, and define joiner/mover/leaver procedures and periodic least-
   privilege reviews before onboarding staff.
6. **Security monitoring.** The app has no configured central security log,
   login throttling, alerting, or access-log retention policy. Configure these
   at the service boundary and ensure logs do not contain message bodies,
   contact details, tokens, or secrets.
7. **Operator and provider contracts.** Identify all hosting, database,
   messaging, email, and support providers and processing locations. Confirm
   written operator terms, confidentiality and security duties, incident
   notification, sub-operators, deletion/return, and cross-border safeguards.
8. **Incident response.** Assign the responsible party and operator
   notification roles, contact points, and evidence process. Exercise a breach
   scenario. POPIA section 22 requires notification to the Regulator and
   affected data subjects as soon as reasonably possible where its threshold
   is met. The Information Regulator says there is no risk threshold for
   reporting security compromises.

## Legal reference points

The Protection of Personal Information Act addresses lawful processing and
objection (section 11), purpose specification (section 13), retention and
destruction (section 14), notification at collection (section 18), security
safeguards (section 19), operator duties (sections 20–21), security
compromises (section 22), and access/correction (sections 23–24). Confirm
application and implementation with the client's Information Officer or
qualified South African privacy counsel.

- [Official POPIA text from the Department of Justice](https://www.justice.gov.za/legislation/acts/2013-004.pdf)
- [Information Regulator guidance on security safeguards and compromises](https://inforegulator.org.za/popia/)
- [Information Regulator POPIA resources and forms](https://inforegulator.org.za/popia-forms/)

## Decision

Do not treat this review as approval to load client records. The app is ready
for controlled staging tests with synthetic data. The data owner and privacy
adviser must close or formally accept the gaps above before production
personal-information processing.

## Recommended privacy-by-design method

Use purpose limitation and data minimization at collection, least privilege
throughout access, privacy-safe defaults, and an auditable lifecycle for every
record class. For each category, the controller should approve a purpose,
lawful basis, notice, access roles, retention trigger and duration, legal-hold
rule, subject-request workflow, and destruction method. Apply the same schedule
to derived copies, attachments, exports, backups, and provider-held data.

No retention duration or automatic deletion rule is configured yet. Choosing
one without the client's recordkeeping, warranty, tax, dispute, and legal-hold
requirements could destroy records too early or retain them unlawfully. Treat
the lifecycle controls above as release criteria and implement scheduled
purging only after the data owner and privacy adviser approve the schedule.
