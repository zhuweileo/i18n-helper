import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import {join} from 'path';

const CONFIG_FILE = join(process.env.USER_CONFIG_PATH || process.cwd(), 'i18n-helper.config.ts');

export async function GET() {
  try {
    const configContent = await fs.readFile(CONFIG_FILE, 'utf-8');
    // Simple regex to extract the configuration object
    const match = configContent.match(/export const config = ({[\s\S]*?});/);
    if (!match) {
      throw new Error('Invalid config file format');
    }
    const configObject = eval('(' + match[1] + ')');
    return NextResponse.json(configObject);
  } catch {
    return NextResponse.json(
      { error: '读取配置失败' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const config = await request.json();
    const configContent = `export const config = ${JSON.stringify(config, null, 2)};\n`;
    await fs.writeFile(CONFIG_FILE, configContent, 'utf-8');
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: '保存配置失败' },
      { status: 500 }
    );
  }
} 