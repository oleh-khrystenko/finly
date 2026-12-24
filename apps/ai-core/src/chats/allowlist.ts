/**
 * Кеш білого списку в памʼяті. Кожне нове повідомлення перевіряється тут,
 * без запиту в базу. Список перечитується з бази раз на `refreshMs`,
 * тому доданий чи прибраний чат підхоплюється без перезапуску.
 */
export class Allowlist {
    private ids = new Set<string>();
    private timer: NodeJS.Timeout | null = null;

    constructor(
        private readonly load: () => Promise<string[]>,
        private readonly refreshMs: number
    ) {}

    has(chatId: string | undefined): boolean {
        return chatId !== undefined && this.ids.has(chatId);
    }

    get size(): number {
        return this.ids.size;
    }

    async refresh(): Promise<void> {
        this.ids = new Set(await this.load());
    }

    async start(): Promise<void> {
        await this.refresh();
        this.timer = setInterval(() => {
            // Збій перечитування не валить ядро: лишається попередній список.
            this.refresh().catch((err) =>
                console.error('Allowlist refresh failed', err)
            );
        }, this.refreshMs);
    }

    stop(): void {
        if (this.timer) clearInterval(this.timer);
        this.timer = null;
    }
}
