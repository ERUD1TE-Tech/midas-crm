import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { getPool } from '../db/pool.js';
import { checkDatabaseReadiness, validateProductionEnvironment } from '../production.js';
import { createApp } from '../app.js';

describe('production environment validation', () => {
  it('requires a PostgreSQL URL and a strong JWT secret', () => {
    expect(() => validateProductionEnvironment({})).toThrow('DATABASE_URL is required');
    expect(() => validateProductionEnvironment({ DATABASE_URL: 'postgres://db/app', JWT_SECRET: 'short' }))
      .toThrow('JWT_SECRET must contain at least 32 bytes');
  });

  it('rejects non-PostgreSQL database URLs', () => {
    expect(() => validateProductionEnvironment({ DATABASE_URL: 'mysql://db/app', JWT_SECRET: 'x'.repeat(40) }))
      .toThrow('Invalid DATABASE_URL protocol');
  });

  it('accepts valid production settings', () => {
    expect(() => validateProductionEnvironment({ DATABASE_URL: 'postgres://db/app', JWT_SECRET: 'x'.repeat(40) }))
      .not.toThrow();
  });
});

describe('production database readiness', () => {
  afterEach(() => vi.restoreAllMocks());

  function mockDatabase({ identity, tables }) {
    const query = vi.fn(async (sql) => {
      if (sql.includes('FROM pg_roles')) return { rows: identity ? [identity] : [] };
      if (sql.includes('FROM pg_class')) return { rows: tables };
      return { rows: [] };
    });
    vi.spyOn(getPool(), 'connect').mockResolvedValue({ query, release: vi.fn() });
    return query;
  }

  const identity = {
    effective_user: 'midas_app', connection_user: 'midas_app', rolsuper: false, rolbypassrls: false,
  };
  const tables = [
    'branches', 'users', 'auth_sessions', 'channel_bindings', 'customers', 'enquiries', 'customer_messages',
    'message_attachments', 'message_templates', 'quotes', 'quote_lines', 'orders', 'catalogue',
    'stock', 'settings', 'outlook_sync',
  ].map((relname) => ({ relname, relrowsecurity: true, relforcerowsecurity: true }));

  it('requires the app to connect directly as midas_app and checks every tenant table', async () => {
    const query = mockDatabase({ identity, tables });
    await expect(checkDatabaseReadiness()).resolves.toBeUndefined();
    expect(query).toHaveBeenCalledWith(expect.stringContaining('FROM pg_class'), [expect.arrayContaining(['auth_sessions', 'quote_lines', 'stock', 'outlook_sync'])]);
  });

  it('rejects a privileged connection role', async () => {
    mockDatabase({ identity: { ...identity, connection_user: 'database_owner' }, tables });
    await expect(checkDatabaseReadiness()).rejects.toThrow('restricted midas_app role');
  });

  it('rejects missing or unforced RLS policies', async () => {
    mockDatabase({ identity, tables: tables.map((row) => row.relname === 'orders' ? { ...row, relforcerowsecurity: false } : row) });
    await expect(checkDatabaseReadiness()).rejects.toThrow('tenant security schema');
  });

  it('exposes a non-sensitive readiness response when the database is unavailable', async () => {
    vi.spyOn(getPool(), 'connect').mockRejectedValue(new Error('database secret/details stay private'));
    const response = await request(createApp()).get('/readyz').expect(503);
    expect(response.body).toEqual({ status: 'unavailable' });
  });

  it('returns ready only after the database and RLS checks pass', async () => {
    mockDatabase({ identity, tables });
    const response = await request(createApp()).get('/readyz').expect(200);
    expect(response.body).toEqual({ status: 'ready' });
  });
});
