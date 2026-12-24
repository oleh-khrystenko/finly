import { Allowlist } from './allowlist';

describe('Allowlist', () => {
    afterEach(() => jest.useRealTimers());

    it('пропускає тільки чати зі списку', async () => {
        const list = new Allowlist(async () => ['-1001', '42'], 1000);
        await list.refresh();
        expect(list.has('-1001')).toBe(true);
        expect(list.has('42')).toBe(true);
        expect(list.has('7')).toBe(false);
        expect(list.has(undefined)).toBe(false);
    });

    it('порожній список не пропускає нічого', async () => {
        const list = new Allowlist(async () => [], 1000);
        await list.refresh();
        expect(list.has('42')).toBe(false);
    });

    it('перечитує список з бази по таймеру', async () => {
        jest.useFakeTimers();
        let ids = ['1'];
        const list = new Allowlist(async () => ids, 1000);
        await list.start();
        expect(list.has('2')).toBe(false);

        ids = ['2'];
        await jest.advanceTimersByTimeAsync(1000);
        expect(list.has('2')).toBe(true);
        expect(list.has('1')).toBe(false);
        list.stop();
    });

    it('при збої перечитування лишає попередній список', async () => {
        jest.useFakeTimers();
        const errSpy = jest.spyOn(console, 'error').mockImplementation();
        let fail = false;
        const list = new Allowlist(async () => {
            if (fail) throw new Error('db down');
            return ['1'];
        }, 1000);
        await list.start();

        fail = true;
        await jest.advanceTimersByTimeAsync(1000);
        expect(list.has('1')).toBe(true);
        expect(errSpy).toHaveBeenCalled();
        list.stop();
        errSpy.mockRestore();
    });
});
