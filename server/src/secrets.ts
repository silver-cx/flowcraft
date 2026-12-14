import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(__dirname, '..', 'data');
const SECRETS_PATH = path.join(DATA_DIR, 'secrets.json');

type SecretName = 'JWT_SECRET' | 'ENC_PASSWORD';

/**
 * 优先用环境变量；没有设置时，首次启动随机生成并存到 server/data/secrets.json。
 * 这个文件和数据库一样不要提交或外传；删掉它后，需要重新登录并重新填写 API Key。
 */
export function getSecret(name: SecretName): string {
  const fromEnv = process.env[name];
  if (fromEnv) return fromEnv;

  const saved: Partial<Record<SecretName, string>> = fs.existsSync(SECRETS_PATH)
    ? JSON.parse(fs.readFileSync(SECRETS_PATH, 'utf8'))
    : {};
  const existing = saved[name];
  if (existing) return existing;

  const created = crypto.randomBytes(32).toString('hex');
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(SECRETS_PATH, JSON.stringify({ ...saved, [name]: created }, null, 2), { mode: 0o600 });
  return created;
}
