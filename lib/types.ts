export type DeliveryChannel = "email" | "sms";

export type ServiceStatus = "draft" | "sent" | "delivered" | "opened" | "clicked";
export type PaymentStatus = "unpaid" | "pending" | "paid";

export type EventType =
  | "queued"
  | "sent"
  | "delivered"
  | "opened"
  | "clicked"
  | "reminder_scheduled"
  | "report_ready";

export interface ServiceEvent {
  id: string;
  serviceId: string;
  type: EventType;
  timestamp: string;
  ipAddress?: string;
  city?: string;
  postalCode?: string;
  userAgent?: string;
  device?: string;
  os?: string;
}

export interface ServiceRecord {
  id: string;
  ownerEmail: string;
  attorneyEmail: string;
  caseName: string;
  subjectLine: string;
  shortToken?: string;
  recipientName: string;
  recipientEmail?: string;
  recipientPhone?: string;
  channels: DeliveryChannel[];
  subpoenaText?: string;
  subpoenaFileName?: string;
  trackingEnabled: boolean;
  ironcladReport: boolean;
  pricing: {
    emailCents: number;
    smsCents: number;
    reportCents: number;
    totalCents: number;
    currency: "usd";
  };
  paymentStatus: PaymentStatus;
  stripeCheckoutSessionId?: string;
  paidAt?: string;
  status: ServiceStatus;
  reportReadyAt: string;
  createdAt: string;
  updatedAt: string;
  events: ServiceEvent[];
}

export interface CreateServiceInput {
  attorneyEmail: string;
  caseName: string;
  recipientName: string;
  recipientEmail?: string;
  recipientPhone?: string;
  channels: DeliveryChannel[];
  subpoenaText?: string;
  subpoenaFileName?: string;
  trackingEnabled: boolean;
  ironcladReport: boolean;
  subjectLine?: string;
}
