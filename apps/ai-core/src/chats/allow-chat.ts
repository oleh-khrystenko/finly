// Додає чат у білий список або прибирає з нього.
//   pnpm --filter ai-core chats:allow <chatId> "<назва>"
//   pnpm --filter ai-core chats:deny <chatId>
//   pnpm --filter ai-core chats:history <chatId>
// history: забрати всі старі повідомлення дозволеного чату. Тягне саме ядро,
// команда лише ставить завдання; повторний виклик показує стан.
// Ядро підхоплює зміну без перезапуску (див. Allowlist).
import { loadDbEnv } from '../config/env';
import { connectDb } from '../db/connect';
import { MessageModel } from '../messages/message.model';
import { AllowedChatModel } from './allowed-chat.model';

async function main(): Promise<void> {
    const [action, chatId, title] = process.argv.slice(2);
    if (!chatId || !/^-?\d+$/.test(chatId)) {
        throw new Error('Потрібен числовий chatId (див. chats:list)');
    }
    const db = await connectDb(loadDbEnv().AI_CORE_MONGODB_URI);

    if (action === 'allow') {
        if (!title) throw new Error('Потрібна назва чату');
        await AllowedChatModel.updateOne(
            { chatId },
            { $set: { title }, $setOnInsert: { addedAt: new Date() } },
            { upsert: true }
        );
        console.log(`Додано: ${chatId} ${title}`);
    } else if (action === 'deny') {
        const res = await AllowedChatModel.deleteOne({ chatId });
        console.log(res.deletedCount ? `Прибрано: ${chatId}` : 'Чату не було');
    } else if (action === 'history') {
        await requestHistory(chatId);
    } else {
        throw new Error('Дія: allow, deny або history');
    }

    await db.disconnect();
}

async function requestHistory(chatId: string): Promise<void> {
    const chat = await AllowedChatModel.findOne({ chatId }).lean();
    if (!chat) throw new Error('Чату немає в білому списку, спершу allow');

    if (!chat.history) {
        await AllowedChatModel.updateOne(
            { chatId, history: { $exists: false } },
            { $set: { history: { status: 'requested', beforeMessageId: 0 } } }
        );
        console.log(`Історію замовлено: ${chatId} ${chat.title}`);
        return;
    }
    const saved = await MessageModel.countDocuments({ chatId });
    const state =
        chat.history.status === 'done' ? 'завантажено всю' : 'завантажується';
    console.log(`Історія: ${state}, повідомлень у базі ${saved}`);
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
