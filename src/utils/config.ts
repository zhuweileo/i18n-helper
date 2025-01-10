import { readFileSync } from 'fs';
import { join } from 'path';

interface Config {
  baseURL: string;
  apiKey: string;
  corpusPath: string;
  i18nDir: string;
}

export function getConfig(): Config {
  const configPath = join(process.cwd(), 'i18n-helper.config.ts');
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
  return join(process.cwd(), getConfig().corpusPath);
} 