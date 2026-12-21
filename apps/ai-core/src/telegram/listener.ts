import type { TelegramClient } from 'telegram';
import { NewMessage, type NewMessageEvent } from 'telegram/events';
import type { Allowlist } from '../chats/allowlist';
import { mapMessage } from '../messages/map-message';
import type { StoredMessage } from '../messages/message.model';

export type SaveMessage = (msg: StoredMessage) => Promise<void>;

/**
 * Слухає нові повідомлення акаунта. Повідомлення з чатів поза білим списком
 * відкидаються ДО будь-якої обробки: не логуються і не зберігаються.
 * Ядро нічого не надсилає в Telegram.
 */
export function attachListener(
    client: TelegramClient,
    allowlist: Allowlist,
    save: SaveMessage
): void {
    client.addEventHandler(async (event: NewMessageEvent) => {
        const chatId = event.message.chatId?.toString();
        if (!allowlist.has(chatId)) return;

        const stored = mapMessage(event.message, new Date());
        if (!stored) return;
        try {
            await save(stored);
        } catch (err) {
            console.error(`Save failed: chat ${chatId}`, err);
        }
    }, new NewMessage({}));
}
