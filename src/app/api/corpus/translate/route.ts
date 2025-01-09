import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import { readFileSync } from 'fs';
import { join } from 'path';

// 动态导入根目录的配置文件
const configPath = join(process.cwd(), 'i18n-helper.config.ts');
const configContent = readFileSync(configPath, 'utf-8');
// 从配置内容中提取配置对象
const configMatch = configContent.match(/export\s+const\s+config\s*=\s*({[\s\S]*?});/);
const config = configMatch ? eval(`(${configMatch[1]})`) : {
  baseURL: 'https://api.deepseek.com',
  apiKey: 'default-key'
};

const openai = new OpenAI({
  baseURL: config.baseURL,
  apiKey: config.apiKey,
});

export async function POST(request: Request) {
  try {
    const { text } = await request.json();
    
    if (!text) {
      return NextResponse.json(
        { error: 'Text is required' },
        { status: 400 }
      );
    }

    const completion = await openai.chat.completions.create({
      messages: [
        {
          role: "system",
          content: "你是一个专业的翻译助手，负责将中文翻译成英文。请保持翻译的准确性和专业性。"
        },
        {
          role: "user",
          content: `请将以下中文翻译成英文：\n\n${text}`
        }
      ],
      model: "deepseek-chat",
    });

    const translation = completion.choices[0].message.content || '';

    return NextResponse.json({ 
      translation,
      usage: completion.usage 
    });
  } catch (error) {
    console.error('Translation error:', error);
    return NextResponse.json(
      { 
        error: 'Translation failed', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}
