// @vitest-environment node
import { describe, it, expect, vi } from 'vitest';
import { OutlookAdapter } from '../../src/connectors/outlook/realAdapter.js';

const config = { mailbox: 'support@example.org', tenantId: 'tenant', clientId: 'client', clientSecret: 'secret' };
const json = (body, status = 200) => new Response(JSON.stringify(body), { status });

describe('Outlook Graph adapter', () => {
  it('creates and sends a draft with a stable message identity', async () => {
    const fetchImpl = vi.fn().mockResolvedValueOnce(json({ access_token: 'token', expires_in: 3600 }))
      .mockResolvedValueOnce(json({ id: 'draft/id' }, 201)).mockResolvedValueOnce(new Response(null, { status: 202 }));
    const adapter = new OutlookAdapter({ ...config, fetchImpl });
    expect(await adapter.sendMessage({ to: 'customer@example.org', subject: 'Quote', text: 'Hello' }))
      .toEqual({ status: 'sent', providerMessageId: 'outlook:support@example.org:draft/id' });
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect(fetchImpl.mock.calls[2][0]).toContain('/messages/draft%2Fid/send');
    expect(fetchImpl.mock.calls[1][1].headers.Authorization).toBe('Bearer token');
  });

  it('keeps uncertain sends pending and rejects foreign cursor URLs', async () => {
    const adapter = new OutlookAdapter({ ...config, fetchImpl: vi.fn().mockRejectedValue(new Error('offline')) });
    expect((await adapter.sendMessage({ to: 'customer@example.org', text: 'Hello' })).status).toBe('pending');
    await expect(adapter.graph('https://example.org/v1.0/steal')).rejects.toThrow('Invalid Graph URL');
  });

  it('normalizes incoming mail with mailbox-scoped identity', () => {
    const adapter = new OutlookAdapter(config);
    expect(adapter.normalize({ id: '123', subject: 'Parts', from: { emailAddress: { address: 'buyer@example.org' } },
      body: { content: 'Need a filter' } })).toMatchObject({ channel: 'email',
      providerMessageId: 'outlook:support@example.org:123', contactExternalId: 'buyer@example.org', text: 'Need a filter' });
    expect(adapter.normalize({ id: '123', '@removed': {} })).toBeNull();
  });
});
