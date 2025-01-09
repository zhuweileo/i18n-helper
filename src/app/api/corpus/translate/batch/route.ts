import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import { readFileSync } from 'fs';
import { join } from 'path';

// 动态导入根目录的配置文件
const configPath = join(process.cwd(), 'i18n-helper.config.ts');
const configContent = readFileSync(configPath, 'utf-8');
const configMatch = configContent.match(/export\s+const\s+config\s*=\s*({[\s\S]*?});/);
const config = configMatch ? eval(`(${configMatch[1]})`) : {
  baseURL: 'https://api.deepseek.com',
  apiKey: 'default-key'
};

const openai = new OpenAI({
  baseURL: config.baseURL,
  apiKey: config.apiKey,
});

async function translateText(text: string): Promise<string> {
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

  return completion.choices[0].message.content || '';
}

function updateTranslationInFile(chinese: string, english: string): boolean {
  try {
    const filePath = join(process.cwd(), 'console.offline.en-us.js');
    let content = readFileSync(filePath, 'utf-8');

    const escapeRegExp = (str: string) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const escapedChinese = escapeRegExp(chinese);
    const regex = new RegExp(`"${escapedChinese}"\\s*:\\s*"[^"]*"`, 'g');
    const replacement = `"${chinese}": "${english}"`;

    content = content.replace(regex, replacement);
    writeFileSync(filePath, content, 'utf-8');
    return true;
  } catch (error) {
    console.error('更新文件失败:', error);
    return false;
  }
}

export async function POST(request: Request) {
  try {
    const { items } = await request.json();
    
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: '参数错误' },
        { status: 400 }
      );
    }

    // 将所有文本合并成一个请求
    const textsToTranslate = items.map(item => item.text).join('\n---\n');

    const completion = await openai.chat.completions.create({
      messages: [
        {
          role: "system",
          content: "你是一个专业的翻译助手。请将提供的中文文本翻译成英文。每个文本由 ---分隔，请保持相同的分隔并按顺序翻译。"
        },
        {
          role: "user",
          content: textsToTranslate
        }
      ],
      model: "deepseek-chat",
    });

    const translation = completion.choices[0].message.content || '';
    const translations = translation.split('---').map(t => t.trim());
    
    // 将翻译结果与ID对应
    const translationMap = items.reduce((acc, item, index) => {
      acc[item.id] = translations[index] || '';
      return acc;
    }, {} as Record<number, string>);

    return NextResponse.json({ translations: translationMap });
  } catch (error) {
    console.error('批量翻译失败:', error);
    return NextResponse.json(
      { error: '批量翻译失败' },
      { status: 500 }
    );
  }
} 