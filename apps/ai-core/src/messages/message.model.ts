import { Schema, model } from 'mongoose';

/** Повідомлення з дозволеного чату. Один запис на (chatId, messageId). */
export interface StoredMessage {
    chatId: string;
    messageId: number;
    /** null: повідомлення від імені каналу чи анонімного адміна. */
    senderId: string | null;
    /** true: написала сама Таня (вихідне). Потрібно для пошуку невідповіданих. */
    out: boolean;
    text: string;
    hasMedia: boolean;
    replyToMessageId: number | null;
    sentAt: Date;
    receivedAt: Date;
}

const messageSchema = new Schema<StoredMessage>(
    {
        chatId: { type: String, required: true },
        messageId: { type: Number, required: true },
        senderId: { type: String, default: null },
        out: { type: Boolean, required: true },
        text: { type: String, default: '' },
        hasMedia: { type: Boolean, required: true },
        replyToMessageId: { type: Number, default: null },
        sentAt: { type: Date, required: true },
        receivedAt: { type: Date, required: true },
    },
    { collection: 'messages', versionKey: false }
);

messageSchema.index({ chatId: 1, messageId: 1 }, { unique: true });
messageSchema.index({ chatId: 1, sentAt: -1 });

export const MessageModel = model<StoredMessage>('Message', messageSchema);
