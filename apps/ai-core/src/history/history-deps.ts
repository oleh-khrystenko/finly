import { setTimeout as sleep } from 'timers/promises';
import { Api, type TelegramClient } from 'telegram';
import { AllowedChatModel } from '../chats/allowed-chat.model';
import { mapMessage } from '../messages/map-message';
import { MessageModel, type StoredMessage } from '../messages/message.model';
import type { HistoryDeps } from './history-import';

/** Найбільше, що Telegram віддає за один запит. */
const PAGE_SIZE = 100;
/** Пауза між сторінками, щоб Telegram не обмежив акаунт Тані. */
const PAGE_PAUSE_MS = 2_000;

const pending = (chatId: string) => ({
    chatId,
    'history.status': 'requested' as const,
});

export function createHistoryDeps(client: TelegramClient): HistoryDeps {
    return {
        async pendingTasks() {
            const chats = await AllowedChatModel.find({
                'history.status': 'requested',
            }).lean();
            return chats.map((c) => ({
                chatId: c.chatId,
                beforeMessageId: c.history?.beforeMessageId ?? 0,
            }));
        },
        async isPending(chatId) {
            return (await AllowedChatModel.exists(pending(chatId))) !== null;
        },
        async fetchPage(chatId, beforeMessageId) {
            const page = await client.getMessages(chatId, {
                limit: PAGE_SIZE,
                offsetId: beforeMessageId,
            });
            const now = new Date();
            return {
                // Службові записи («додав учасника», дзвінки) пропускаємо,
                // як і для нових повідомлень.
                messages: page
                    .filter((m) => m instanceof Api.Message)
                    .map((m) => mapMessage(m, now))
                    .filter((m): m is StoredMessage => m !== null),
                oldestId: page.length
                    ? Math.min(...page.map((m) => m.id))
                    : null,
            };
        },
        async savePage(messages) {
            if (!messages.length) return;
            await MessageModel.bulkWrite(
                messages.map((msg) => ({
                    updateOne: {
                        filter: {
                            chatId: msg.chatId,
                            messageId: msg.messageId,
                        },
                        update: { $setOnInsert: msg },
                        upsert: true,
                    },
                })),
                { ordered: false }
            );
        },
        async saveProgress(chatId, beforeMessageId) {
            await AllowedChatModel.updateOne(pending(chatId), {
                $set: { 'history.beforeMessageId': beforeMessageId },
            });
        },
        async markDone(chatId) {
            await AllowedChatModel.updateOne(pending(chatId), {
                $set: { 'history.status': 'done' },
            });
        },
        pause: () => sleep(PAGE_PAUSE_MS),
    };
}
