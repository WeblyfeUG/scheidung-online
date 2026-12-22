export const process = {
  env: {
    HQ_USERS: 'kanzlei:Demo-2026', HQ_ADMINS: '', HQ_SECRET: 'dummy-geheimnis-nur-fuer-die-demo-123456',
    SO_STORE_FILE: '/demo/store.json', SO_MAIL_DIR: '/demo/mails', MAIL_PROVIDER: 'log',
    LINK_BASE_URL: 'https://demo.local', ANTHROPIC_API_KEY: 'demo', KI_MODELL: 'demo'
  },
  cwd: () => '/', platform: 'browser', version: 'v20.0.0', versions: {}, nextTick: (f, ...a) => queueMicrotask(() => f(...a))
};
export { Buffer } from 'buffer';
export const setImmediate = (f, ...a) => setTimeout(f, 0, ...a);
