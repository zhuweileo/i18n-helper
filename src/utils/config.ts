import { readFileSync } from 'fs';
import { join } from 'path';

interface Config {
  baseURL: string;
  apiKey: string;
  model: string;
  corpusPath: string;
  i18nDir: string;
}

export function getConfig(): Config {
  const configPath = join(process.env.USER_CONFIG_PATH || process.cwd(), 'i18n-helper.config.ts');
  const configContent = readFileSync(configPath, 'utf-8');
  const configMatch = configContent.match(/export\s+const\s+config\s*=\s*({[\s\S]*?});/);
  
  return configMatch ? eval(`(${configMatch[1]})`) : {
    baseURL: 'https://api.deepseek.com',
    apiKey: 'default-key',
    corpusPath: 'console.offline.en-us.js',
    i18nDir: 'i18n'
  };
}

export function getCorpusPath(): string {
  return join(process.env.USER_CONFIG_PATH || process.cwd(), getConfig().corpusPath);
} 

export function getI18nDir(): string {
  return join(process.env.USER_CONFIG_PATH || process.cwd(), getConfig().i18nDir);
}