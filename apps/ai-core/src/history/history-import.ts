import type { StoredMessage } from '../messages/message.model';

export interface HistoryTask {
    chatId: string;
    /** 0: починаємо з найновішого. */
    beforeMessageId: number;
}

export interface HistoryPage {
    messages: StoredMessage[];
    /** Найстаріше повідомлення сторінки. null: старіших немає. */
    oldestId: number | null;
}

export interface HistoryDeps {
    pendingTasks(): Promise<HistoryTask[]>;
    /** Чат досі дозволений і його історію досі замовлено. */
    isPending(chatId: string): Promise<boolean>;
    fetchPage(chatId: string, beforeMessageId: number): Promise<HistoryPage>;
    savePage(messages: StoredMessage[]): Promise<void>;
    saveProgress(chatId: string, beforeMessageId: number): Promise<void>;
    markDone(chatId: string): Promise<void>;
    pause(): Promise<void>;
}

/**
 * Забирає стару переписку замовлених чатів, від нових до старих.
 * Місце зберігається після кожної сторінки, тому збій чи перезапуск
 * не починає все спочатку.
 *
 * Ніколи не кидає помилку: збій історії не має валити ядро. Повертає, скільки
 * мс Telegram просить зачекати перед наступною спробою (0: не просить).
 */
export async function runHistoryImports(deps: HistoryDeps): Promise<number> {
    try {
        for (const task of await deps.pendingTasks()) {
            await importChat(deps, task);
        }
        return 0;
    } catch (err) {
        console.error('History import failed', err);
        // FloodWaitError з GramJS несе паузу в секундах.
        const seconds = (err as { seconds?: unknown } | null)?.seconds;
        return typeof seconds === 'number' ? seconds * 1000 : 0;
    }
}

async function importChat(deps: HistoryDeps, task: HistoryTask): Promise<void> {
    const { chatId } = task;
    let before = task.beforeMessageId;

    while (await deps.isPending(chatId)) {
        const page = await deps.fetchPage(chatId, before);
        if (page.oldestId === null) {
            await deps.markDone(chatId);
            console.log(`Історію чату ${chatId} завантажено`);
            return;
        }
        // Чат могли прибрати зі списку, поки Telegram відповідав.
        if (!(await deps.isPending(chatId))) return;

        await deps.savePage(page.messages);
        await deps.saveProgress(chatId, page.oldestId);
        before = page.oldestId;
        await deps.pause();
    }
}
