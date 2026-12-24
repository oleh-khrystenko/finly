import type { StoredMessage } from '../messages/message.model';
import { runHistoryImports, type HistoryDeps } from './history-import';

const msg = (messageId: number) =>
    ({ chatId: '1', messageId }) as StoredMessage;

/** Чат з повідомленнями 1..total, сторінка по 2. */
function setup(total: number, startBefore = 0) {
    const state = { before: startBefore, status: 'requested', allowed: true };
    const saved: number[] = [];
    const isPending = () => state.allowed && state.status === 'requested';
    const deps: HistoryDeps = {
        pendingTasks: async () =>
            isPending() ? [{ chatId: '1', beforeMessageId: state.before }] : [],
        isPending: async () => isPending(),
        fetchPage: jest.fn(async (_chatId: string, before: number) => {
            const top = before ? before - 1 : total;
            const ids = [top, top - 1].filter((id) => id > 0);
            return {
                messages: ids.map(msg),
                oldestId: ids.length ? Math.min(...ids) : null,
            };
        }),
        savePage: async (messages) => {
            saved.push(...messages.map((m) => m.messageId));
        },
        saveProgress: async (_chatId, before) => {
            state.before = before;
        },
        markDone: async () => {
            state.status = 'done';
        },
        pause: async () => undefined,
    };
    return { state, saved, deps };
}

describe('runHistoryImports', () => {
    beforeEach(() => {
        jest.spyOn(console, 'log').mockImplementation();
        jest.spyOn(console, 'error').mockImplementation();
    });
    afterEach(() => jest.restoreAllMocks());

    it('забирає всю історію і позначає завершення', async () => {
        const { state, saved, deps } = setup(5);
        expect(await runHistoryImports(deps)).toBe(0);
        expect(saved).toEqual([5, 4, 3, 2, 1]);
        expect(state.status).toBe('done');
    });

    it('після збою продовжує з того ж місця', async () => {
        const { state, saved, deps } = setup(5);
        const fetchPage = deps.fetchPage;
        deps.fetchPage = async (chatId, before) => {
            if (before === 4) throw new Error('network');
            return fetchPage(chatId, before);
        };
        expect(await runHistoryImports(deps)).toBe(0);
        expect(state).toMatchObject({ before: 4, status: 'requested' });

        deps.fetchPage = fetchPage;
        await runHistoryImports(deps);
        expect(saved).toEqual([5, 4, 3, 2, 1]);
    });

    it('не зберігає сторінку, якщо чат прибрали під час запиту', async () => {
        const { state, saved, deps } = setup(5);
        const fetchPage = deps.fetchPage;
        deps.fetchPage = async (chatId, before) => {
            state.allowed = false;
            return fetchPage(chatId, before);
        };
        await runHistoryImports(deps);
        expect(saved).toEqual([]);
        expect(state.status).toBe('requested');
    });

    it('сторінка лише зі службових записів не зупиняє завантаження', async () => {
        const { state, saved, deps } = setup(4);
        const fetchPage = deps.fetchPage;
        deps.fetchPage = async (chatId, before) => {
            const page = await fetchPage(chatId, before);
            return before === 0 ? { ...page, messages: [] } : page;
        };
        await runHistoryImports(deps);
        expect(saved).toEqual([2, 1]);
        expect(state.status).toBe('done');
    });

    it('повертає паузу, яку просить Telegram', async () => {
        const { deps } = setup(5);
        deps.fetchPage = async () => {
            throw Object.assign(new Error('FLOOD_WAIT'), { seconds: 300 });
        };
        expect(await runHistoryImports(deps)).toBe(300_000);
    });
});
