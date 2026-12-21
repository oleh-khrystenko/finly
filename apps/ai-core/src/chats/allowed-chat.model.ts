import { Schema, model } from 'mongoose';

/**
 * Білий список чатів. Ядро читає і зберігає повідомлення ТІЛЬКИ з цих чатів.
 * Telegram віддає акаунту всі його чати, тому обмеження живе тут.
 */
export interface AllowedChat {
    /** Telegram chat id як рядок (групи і канали мають мінус на початку). */
    chatId: string;
    title: string;
    addedAt: Date;
}

const allowedChatSchema = new Schema<AllowedChat>(
    {
        chatId: { type: String, required: true, unique: true },
        title: { type: String, required: true },
        addedAt: { type: Date, required: true },
    },
    { collection: 'allowed_chats', versionKey: false }
);

export const AllowedChatModel = model<AllowedChat>(
    'AllowedChat',
    allowedChatSchema
);
