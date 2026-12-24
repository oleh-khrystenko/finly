import { Schema, model } from 'mongoose';

export interface ChatHistoryImport {
    status: 'requested' | 'done';
    /** Найстаріше вже опрацьоване повідомлення. 0: ще не починали. */
    beforeMessageId: number;
}

/**
 * Білий список чатів. Ядро читає і зберігає повідомлення ТІЛЬКИ з цих чатів.
 * Telegram віддає акаунту всі його чати, тому обмеження живе тут.
 */
export interface AllowedChat {
    /** Telegram chat id як рядок (групи і канали мають мінус на початку). */
    chatId: string;
    title: string;
    addedAt: Date;
    /** Завантаження старих повідомлень. Немає поля: тільки нові. */
    history?: ChatHistoryImport;
}

const allowedChatSchema = new Schema<AllowedChat>(
    {
        chatId: { type: String, required: true, unique: true },
        title: { type: String, required: true },
        addedAt: { type: Date, required: true },
        history: {
            type: new Schema<ChatHistoryImport>(
                {
                    status: {
                        type: String,
                        enum: ['requested', 'done'],
                        required: true,
                    },
                    beforeMessageId: { type: Number, required: true },
                },
                { _id: false }
            ),
            required: false,
        },
    },
    { collection: 'allowed_chats', versionKey: false }
);

export const AllowedChatModel = model<AllowedChat>(
    'AllowedChat',
    allowedChatSchema
);
