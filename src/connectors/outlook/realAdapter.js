// Server-only Microsoft Graph application access to a configured mailbox.
export class OutlookAdapter {
  provider = 'outlook';
  constructor(config = {}) {
    for (const key of ['mailbox', 'tenantId', 'clientId', 'clientSecret']) {
      if (!config[key]) throw new Error('Missing Outlook configuration');
    }
    this.config = config;
    this.fetch = config.fetchImpl || fetch;
  }

  async token() {
    if (this.accessToken && Date.now() < this.expiresAt) return this.accessToken;
    const { tenantId, clientId, clientSecret } = this.config;
    const response = await this.fetch(`https://login.microsoftonline.com/${encodeURIComponent(tenantId)}/oauth2/v2.0/token`, {
      method: 'POST', body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret,
        scope: 'https://graph.microsoft.com/.default', grant_type: 'client_credentials' }),
    });
    if (!response.ok) throw new Error(`Microsoft token request failed (${response.status})`);
    const body = await response.json();
    if (!body.access_token) throw new Error('Microsoft token missing');
    this.accessToken = body.access_token;
    this.expiresAt = Date.now() + Math.max(0, Number(body.expires_in || 0) - 60) * 1000;
    return this.accessToken;
  }

  async graph(path, options = {}) {
    const url = new URL(path.startsWith('https://') ? path : 'https://graph.microsoft.com/v1.0/' + path);
    if (url.origin !== 'https://graph.microsoft.com' || !url.pathname.startsWith('/v1.0/'))
      throw new Error('Invalid Graph URL');
    return this.fetch(url.toString(), { ...options, redirect: 'error', headers: {
      ...options.headers, Authorization: `Bearer ${await this.token()}`,
      Prefer: 'IdType="ImmutableId", outlook.body-content-type="text"',
    } });
  }

  mailboxPath() { return `users/${encodeURIComponent(this.config.mailbox)}`; }
  initialDelta() { return `${this.mailboxPath()}/mailFolders/inbox/messages/delta?$select=id,subject,body,from,receivedDateTime,hasAttachments`; }

  async attachments(messageId) {
    const base = `${this.mailboxPath()}/messages/${encodeURIComponent(messageId)}/attachments`;
    let path = `${base}?$select=id,name,contentType,size,isInline`;
    const files = [];
    while (path && files.length < 10) {
      const response = await this.graph(path);
      if (!response.ok) throw new Error('Microsoft attachment listing failed');
      const data = await response.json();
      for (const file of data.value || []) {
        if (files.length >= 10) break;
        const metadata = { type: 'file', filename: file.name, mime: file.contentType };
        if (file.id && file.size <= 5 * 1024 * 1024) {
          const detail = await this.graph(`${base}/${encodeURIComponent(file.id)}`);
          if (!detail.ok) throw new Error('Microsoft attachment download failed');
          const content = await detail.json();
          if (content.contentBytes) metadata.bytes = Buffer.from(content.contentBytes, 'base64');
        }
        files.push(metadata);
      }
      path = data['@odata.nextLink'];
    }
    return files;
  }

  normalize(message) {
    const from = message.from?.emailAddress?.address;
    if (!message.id || !from || message['@removed']) return null;
    return { channel: 'email', direction: 'in', status: 'received',
      providerMessageId: `outlook:${this.config.mailbox.toLowerCase()}:${message.id}`,
      contactExternalId: from, contactName: message.from.emailAddress.name || from,
      subject: message.subject || '', text: message.body?.content || message.subject || '', timestamp: message.receivedDateTime || null };
  }

  async sendMessage({ to, subject, text }) {
    try {
      const draft = await this.graph(`${this.mailboxPath()}/messages`, { method: 'POST',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subject,
          body: { contentType: 'Text', content: text }, toRecipients: [{ emailAddress: { address: to } }] }) });
      if (!draft.ok) return { status: 'failed', error: `Microsoft draft rejected (${draft.status})` };
      const { id } = await draft.json();
      if (!id) return { status: 'pending', error: 'Microsoft draft identity unconfirmed' };
      const sent = await this.graph(`${this.mailboxPath()}/messages/${encodeURIComponent(id)}/send`, { method: 'POST' });
      if (!sent.ok) return { status: 'failed', error: `Microsoft send rejected (${sent.status})` };
      return { status: 'sent', providerMessageId: `outlook:${this.config.mailbox.toLowerCase()}:${id}` };
    } catch {
      return { status: 'pending', error: 'Microsoft acceptance unconfirmed' };
    }
  }
}
