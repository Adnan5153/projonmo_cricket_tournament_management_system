export interface NotificationSendResult {
  delivered: boolean;
  provider: string;
}

export interface NotificationProviderPort {
  sendToTopic(params: {
    topic: string;
    title: string;
    body: string;
    data: Record<string, string>;
  }): Promise<NotificationSendResult>;
}

export const NOTIFICATION_PROVIDER = Symbol('NOTIFICATION_PROVIDER');

/**
 * Default adapter used until push provider (e.g. FCM) is approved & configured.
 * Records events truthfully without claiming external push delivery occurred.
 */
export class NoopNotificationProvider implements NotificationProviderPort {
  async sendToTopic(): Promise<NotificationSendResult> {
    return { delivered: false, provider: 'unconfigured' };
  }
}
