import type { TelegramClient } from 'telegram';
import { KnownChatModel, type KnownChat } from './known-chat.model';

export async function syncDialogs(client: TelegramClient): Promise<number> {
    const now = new Date();
    const dialogs = await client.getDialogs({});
    const ops = dialogs
        .filter((d) => d.id !== undefined)
        .map((d) => {
            const kind: KnownChat['kind'] = d.isUser
                ? 'user'
                : d.isGroup
                  ? 'group'
                  : 'channel';
            return {
                updateOne: {
                    filter: { chatId: d.id!.toString() },
                    update: {
                        $set: { title: d.title ?? '', kind, syncedAt: now },
                    },
                    upsert: true,
                },
            };
        });
    if (ops.length) await KnownChatModel.bulkWrite(ops);
    return ops.length;
}
