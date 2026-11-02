export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'payment' | 'claim' | 'system' | 'reminder';
  isRead: boolean;
  createdAt: string;
}
