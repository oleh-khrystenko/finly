// Додає чат у білий список або прибирає з нього.
//   pnpm --filter ai-core chats:allow <chatId> "<назва>"
//   pnpm --filter ai-core chats:deny <chatId>
// Ядро підхоплює зміну без перезапуску (див. Allowlist).
import { loadDbEnv } from '../config/env';
import { connectDb } from '../db/connect';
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
    } else {
        throw new Error('Дія: allow або deny');
    }

    await db.disconnect();
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
