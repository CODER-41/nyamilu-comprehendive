import { api } from "./client";

export type MessageType = "broadcast" | "individual";
export type Channel = "in_app" | "email" | "sms";
export type DeliveryStatus = "pending" | "sent" | "failed";

export interface BroadcastCreate {
  subject: string;
  body: string;
}

export interface IndividualMessageCreate {
  learner_id: string;
  subject: string;
  body: string;
}

export interface MessageOut {
  id: string;
  type: MessageType;
  learner_id: string | null;
  subject: string;
  body: string;
  sent_by: string;
  created_at: string;
}

export interface InboxItemOut {
  message_id: string;
  type: MessageType;
  subject: string;
  body: string;
  sent_by: string;
  created_at: string;
  read_at: string | null;
  channel: Channel;
  delivery_status: DeliveryStatus;
}

export function fetchInbox() {
  return api.get<InboxItemOut[]>("/api/v1/communication/inbox");
}

export function sendBroadcast(payload: BroadcastCreate) {
  return api.post<MessageOut>("/api/v1/communication/broadcast", payload);
}

export function sendIndividualMessage(payload: IndividualMessageCreate) {
  return api.post<MessageOut>("/api/v1/communication/individual", payload);
}

export function markMessageRead(messageId: string) {
  return api.post<{ status: string; read_at: string }>(`/api/v1/communication/${messageId}/read`);
}
