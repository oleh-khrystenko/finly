import { mapMessage } from './map-message';

const now = new Date('2026-12-21T10:00:00Z');

describe('mapMessage', () => {
    it('переносить поля повідомлення', () => {
        expect(
            mapMessage(
                {
                    id: 10,
                    chatId: { toString: () => '-1001' },
                    senderId: { toString: () => '42' },
                    out: false,
                    message: 'Привіт',
                    media: { photo: true },
                    date: 1766311200,
                    replyTo: { replyToMsgId: 9 },
                },
                now
            )
        ).toEqual({
            chatId: '-1001',
            messageId: 10,
            senderId: '42',
            out: false,
            text: 'Привіт',
            hasMedia: true,
            replyToMessageId: 9,
            sentAt: new Date(1766311200 * 1000),
            receivedAt: now,
        });
    });

    it('заповнює відсутні поля нейтрально', () => {
        expect(
            mapMessage({ id: 1, chatId: { toString: () => '5' }, date: 0 }, now)
        ).toMatchObject({
            senderId: null,
            out: false,
            text: '',
            hasMedia: false,
            replyToMessageId: null,
        });
    });

    it('без chatId повертає null', () => {
        expect(mapMessage({ id: 1, date: 0 }, now)).toBeNull();
    });
});
