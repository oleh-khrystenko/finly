import { loadEnv } from './config/env';
import { connectDb } from './db/connect';
import { AllowedChatModel } from './chats/allowed-chat.model';
import { Allowlist } from './chats/allowlist';
import { syncDialogs } from './chats/sync-dialogs';
import { runHistoryImports } from './history/history-import';
import { createHistoryDeps } from './history/history-deps';
import { saveMessage } from './messages/save-message';
import { createTelegramClient } from './telegram/client';
import { attachListener } from './telegram/listener';

const ALLOWLIST_REFRESH_MS = 30_000;
const DIALOGS_SYNC_MS = 60 * 60_000;
const HISTORY_POLL_MS = 30_000;

async function bootstrap(): Promise<void> {
    // Fail fast: без потрібних змінних процес падає одразу на старті.
    const env = loadEnv();
    const db = await connectDb(env.AI_CORE_MONGODB_URI);

    const allowlist = new Allowlist(
        async () =>
            (await AllowedChatModel.find({}, { chatId: 1 }).lean()).map(
                (c) => c.chatId
            ),
        ALLOWLIST_REFRESH_MS
    );
    await allowlist.start();

    const client = createTelegramClient({
        apiId: env.AI_CORE_TELEGRAM_API_ID,
        apiHash: env.AI_CORE_TELEGRAM_API_HASH,
        session: env.AI_CORE_TELEGRAM_SESSION,
    });
    await client.connect();
    if (!(await client.checkAuthorization())) {
        throw new Error(
            '❌ AI_CORE_TELEGRAM_SESSION недійсна. Потрібен новий вхід: telegram:login'
        );
    }
    attachListener(client, allowlist, saveMessage);

    const runSync = () =>
        syncDialogs(client).catch((err) =>
            console.error('Dialogs sync failed', err)
        );
    await runSync();
    const syncTimer = setInterval(runSync, DIALOGS_SYNC_MS);

    // Наступна перевірка лише після завершення попередньої: паралельних
    // запитів історії в Telegram бути не може.
    const historyDeps = createHistoryDeps(client);
    let historyTimer: NodeJS.Timeout;
    const pollHistory = async () => {
        const retryAfterMs = await runHistoryImports(historyDeps);
        historyTimer = setTimeout(
            pollHistory,
            Math.max(HISTORY_POLL_MS, retryAfterMs)
        );
    };
    void pollHistory();

    console.log(
        `ai-core: Telegram підключено, дозволених чатів ${allowlist.size}`
    );

    const shutdown = async () => {
        allowlist.stop();
        clearInterval(syncTimer);
        clearTimeout(historyTimer);
        await client.disconnect();
        await db.disconnect();
        process.exit(0);
    };
    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
}

bootstrap().catch((err) => {
    console.error(err);
    process.exit(1);
});
