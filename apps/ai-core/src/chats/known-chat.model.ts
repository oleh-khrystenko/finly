import { Schema, model } from 'mongoose';

/**
 * Довідник усіх чатів акаунта: id, назва, тип. Його пише сам ядро при старті
 * і раз на годину. Потрібен, щоб обирати чати для білого списку без другого
 * підключення до Telegram: одна сесія з двох місць одночасно ризикує бути
 * відкликаною Telegram-ом.
 */
export interface KnownChat {
    chatId: string;
    title: string;
    kind: 'user' | 'group' | 'channel';
    syncedAt: Date;
}

const knownChatSchema = new Schema<KnownChat>(
    {
        chatId: { type: String, required: true, unique: true },
        title: { type: String, required: true },
        kind: {
            type: String,
            enum: ['user', 'group', 'channel'],
            required: true,
        },
        syncedAt: { type: Date, required: true },
    },
    { collection: 'known_chats', versionKey: false }
);

export const KnownChatModel = model<KnownChat>('KnownChat', knownChatSchema);
