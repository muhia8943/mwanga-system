export interface AuditLogEntry {
  id: string;
  actor: string;
  actorRole: 'member' | 'agent' | 'admin' | 'system';
  action: string;
  target: string;
  timestamp: string;
  ipAddress?: string;
}
