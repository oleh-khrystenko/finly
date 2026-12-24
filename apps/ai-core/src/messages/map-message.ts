import type { StoredMessage } from './message.model';

/** Мінімум полів Telegram-повідомлення, які нам потрібні. */
export interface IncomingTelegramMessage {
    id: number;
    chatId?: { toString(): string };
    senderId?: { toString(): string };
    out?: boolean;
    message?: string;
    media?: unknown;
    date: number;
    replyTo?: { replyToMsgId?: number };
}

export function mapMessage(
    msg: IncomingTelegramMessage,
    now: Date
): StoredMessage | null {
    const chatId = msg.chatId?.toString();
    if (!chatId) return null;
    return {
        chatId,
        messageId: msg.id,
        senderId: msg.senderId?.toString() ?? null,
        out: msg.out === true,
        text: msg.message ?? '',
        hasMedia: msg.media != null,
        replyToMessageId: msg.replyTo?.replyToMsgId ?? null,
        sentAt: new Date(msg.date * 1000),
        receivedAt: now,
    };
}
