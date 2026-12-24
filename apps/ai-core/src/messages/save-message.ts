import { MessageModel, type StoredMessage } from './message.model';

/** Ідемпотентно: повторна доставка того самого повідомлення не дублює запис. */
export async function saveMessage(msg: StoredMessage): Promise<void> {
    await MessageModel.updateOne(
        { chatId: msg.chatId, messageId: msg.messageId },
        { $setOnInsert: msg },
        { upsert: true }
    );
}
