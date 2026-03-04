"use server";

/**
 * Data Protection Policies & Compliance Documentation
 */

/**
 * 1. PERSISTENCE & BACKUPS
 * - Strategy: Daily Automated Backups via Supabase (Point-in-Time Recovery).
 * - Retention: 7-30 days based on project tier.
 * - Manual Exports: Logical backups can be triggered via `pg_dump` if higher durability is required.
 */

/**
 * 2. ENCRYPTION AT REST & TRANSIT
 * - Transit: Mandatory TLS 1.2+ for all API connections (enforced in middleware and Supabase service).
 * - At Rest: Transparent Data Encryption (TDE) via AWS/GCP (Infra layer).
 * - Application Layer: Sensitive credentials (if any) are stored in encrypted Environment Variables.
 */

/**
 * 3. PREPARED STATEMENTS
 * - PostgREST (Supabase) automatically wraps all queries in prepared statements.
 * - No raw string concatenation for SQL is used in this codebase.
 * - SQL Injection is mitigated at the framework level.
 */

/**
 * 4. PII MINIMIZATION
 * - We only store: Email (auth), Mobile (otp), Full Name (optional).
 * - Passwords are never stored in plaintext (handled by Supabase Auth / Argon2 variant).
 * - Security logs are redacted to remove tokens and passwords.
 */

/**
 * 5. ROLE-BASED ACCESS
 * - Row Level Security (RLS) is enabled on all public schemas.
 * - Access is restricted via `auth.uid()` and `is_admin()` checks.
 */
