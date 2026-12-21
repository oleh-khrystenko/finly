import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions';

export interface TelegramClientOptions {
    apiId: number;
    apiHash: string;
    /** Порожній рядок: нова сесія (тільки для входу). */
    session: string;
}

export function createTelegramClient(opts: TelegramClientOptions) {
    const client = new TelegramClient(
        new StringSession(opts.session),
        opts.apiId,
        opts.apiHash,
        { connectionRetries: 5 }
    );
    // GramJS за замовчуванням пише багато службових логів.
    client.setLogLevel('error' as never);
    return client;
}
