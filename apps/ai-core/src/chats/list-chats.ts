// Показує всі чати акаунта з їх id і позначкою, чи чат у білому списку.
// Читає тільки базу (довідник пише запущене ядро), до Telegram не підключається.
//   pnpm --filter ai-core chats:list
import { loadDbEnv } from '../config/env';
import { connectDb } from '../db/connect';
import { AllowedChatModel } from './allowed-chat.model';
import { KnownChatModel } from './known-chat.model';

const KIND_LABEL = { user: 'особистий', group: 'група', channel: 'канал' };

async function main(): Promise<void> {
    const db = await connectDb(loadDbEnv().AI_CORE_MONGODB_URI);

    const allowed = new Set(
        (await AllowedChatModel.find({}, { chatId: 1 }).lean()).map(
            (c) => c.chatId
        )
    );
    const chats = await KnownChatModel.find().sort({ title: 1 }).lean();
    if (!chats.length) {
        console.log('Довідник порожній: ядро ще не запускалось з цією базою.');
    }
    for (const c of chats) {
        const mark = allowed.has(c.chatId) ? '✅' : '  ';
        console.log(
            `${mark} ${c.chatId.padEnd(16)} ${KIND_LABEL[c.kind].padEnd(10)} ${c.title}`
        );
    }

    await db.disconnect();
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
