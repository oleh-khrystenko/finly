import { runLogin, type AuthState, type LoginApi } from './login-flow';

const rpc = (errorMessage: string) =>
    Object.assign(new Error(errorMessage), { errorMessage });

function setup(answers: string[], state: AuthState = 'none') {
    const api = {
        sendCode: jest.fn().mockResolvedValue('hash'),
        signIn: jest.fn().mockResolvedValue(undefined),
        checkPassword: jest.fn().mockResolvedValue(undefined),
        authState: jest.fn().mockResolvedValue(state),
    } satisfies LoginApi;
    const io = {
        ask: jest.fn(async () => {
            const next = answers.shift();
            if (next === undefined) throw new Error('зайве питання');
            return next;
        }),
        say: jest.fn(),
    };
    return { api, io };
}

describe('runLogin', () => {
    it('перепитує номер без + і прибирає пробіли', async () => {
        const { api, io } = setup(['501112233', '+380 50 111 22 33', '12345']);
        await runLogin(api, io);
        expect(api.sendCode).toHaveBeenCalledTimes(1);
        expect(api.sendCode).toHaveBeenCalledWith('+380501112233');
        expect(api.checkPassword).not.toHaveBeenCalled();
    });

    it('невірні код і пароль перепитує без нового запиту коду', async () => {
        const { api, io } = setup(['+380501112233', '1', '2', 'bad', ' good ']);
        api.signIn
            .mockRejectedValueOnce(rpc('PHONE_CODE_INVALID'))
            .mockRejectedValueOnce(rpc('SESSION_PASSWORD_NEEDED'));
        api.checkPassword.mockRejectedValueOnce(rpc('PASSWORD_HASH_INVALID'));
        await runLogin(api, io);
        expect(api.sendCode).toHaveBeenCalledTimes(1);
        expect(api.checkPassword).toHaveBeenLastCalledWith(' good ');
    });

    it('код спрацював, але відповідь загубилась: переходить до пароля', async () => {
        const { api, io } = setup(
            ['+380501112233', '12345', 'pass'],
            'password-needed'
        );
        api.signIn.mockRejectedValueOnce(rpc('PHONE_CODE_EXPIRED'));
        await runLogin(api, io);
        expect(api.checkPassword).toHaveBeenCalledWith('pass');
    });

    it('справді прострочений код зупиняє вхід', async () => {
        const { api, io } = setup(['+380501112233', '12345']);
        api.signIn.mockRejectedValueOnce(rpc('PHONE_CODE_EXPIRED'));
        await expect(runLogin(api, io)).rejects.toThrow('PHONE_CODE_EXPIRED');
    });

    it('пароль прийнято, але відповідь загубилась: вхід успішний', async () => {
        const { api, io } = setup(
            ['+380501112233', '12345', 'pass'],
            'authorized'
        );
        api.signIn.mockRejectedValueOnce(rpc('SESSION_PASSWORD_NEEDED'));
        api.checkPassword.mockRejectedValueOnce(new Error('timeout'));
        await expect(runLogin(api, io)).resolves.toBeUndefined();
    });
});
