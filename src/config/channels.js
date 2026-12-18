export const conversationStatuses = [
  { id: 'open', label: 'Open', color: '#F5631E' },
  { id: 'pending', label: 'Pending', color: '#D8973E' },
  { id: 'closed', label: 'Closed', color: '#55B67A' },
];

export const channelMeta = {
  whatsapp: { label: 'WhatsApp', emoji: '💬', color: '#25D366', cls: 'whatsapp' },
  facebook: { label: 'Facebook', emoji: '📘', color: '#1877F2', cls: 'web' },
  instagram: { label: 'Instagram', emoji: '📸', color: '#E1306C', cls: 'counter' },
  tiktok: { label: 'TikTok', emoji: '🎵', color: '#F5631E', cls: 'counter' },
  email: { label: 'Email', emoji: '✉️', color: '#818CF8', cls: 'email' },
  webchat: { label: 'Web Chat', emoji: '🌐', color: '#3B82F6', cls: 'web' },
  phone: { label: 'Phone', emoji: '📞', color: '#F59E0B', cls: 'phone' },
  counter: { label: 'Walk-in', emoji: '🏪', color: '#F5631E', cls: 'counter' },
  web: { label: 'Online', emoji: '🌐', color: '#3B82F6', cls: 'web' },
  sms: { label: 'SMS', emoji: '📩', color: '#8B9BBD', cls: 'web' },
  system: { label: 'System', emoji: '⚙️', color: '#6B7683', cls: 'neutral' },
  auto: { label: 'Automation', emoji: '🤖', color: '#6B7CA0', cls: 'web' },
};
