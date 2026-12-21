import { loadEnv } from './config/env';

function bootstrap(): void {
    // Fail fast: без потрібних змінних процес падає одразу на старті.
    loadEnv();
    console.log('ai-core: конфіг завантажено');
}

bootstrap();
