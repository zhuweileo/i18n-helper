import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

// 从 .po 文件中提取未翻译的中文文案
function extractUntranslatedTexts(content: string): string[] {
  const texts: string[] = [];
  const lines = content.split('\n');
  let currentMsgId = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    if (line.startsWith('msgid "')) {
      currentMsgId = line.slice(7, -1);
    } else if (line.startsWith('msgstr "')) {
      const msgStr = line.slice(8, -1);
      if (msgStr === '' && currentMsgId !== '') {
        texts.push(currentMsgId);
      }
      currentMsgId = '';
    }
  }

  return texts;
}

// 从现有的 js 文件中获取已有的文案
function getExistingTexts(): string[] {
  try {
    const filePath = path.join(process.cwd(), 'console.offline.en-us.js');
    const content = fs.readFileSync(filePath, 'utf-8');
    const regex = /"([^"]+)":\s*"[^"]*"/g;
    const matches = Array.from(content.matchAll(regex));
    return matches.map(match => match[1]);
  } catch (error) {
    console.error('读取现有文案失败:', error);
    return [];
  }
}

export async function GET() {
  try {
    // 1. 获取所有 .po 文件
    const i18nDir = path.join(process.cwd(), 'i18n');
    const files = fs.readdirSync(i18nDir)
      .filter(file => file.endsWith('.po'));

    // 2. 收集所有未翻译的文案
    const allTexts = new Set<string>();
    for (const file of files) {
      const content = fs.readFileSync(path.join(i18nDir, file), 'utf-8');
      const texts = extractUntranslatedTexts(content);
      texts.forEach(text => allTexts.add(text));
    }

    // 3. 获取已存在的文案
    const existingTexts = new Set(getExistingTexts());

    // 4. 找出新文案
    const newTexts = Array.from(allTexts)
      .filter(text => !existingTexts.has(text));

    return NextResponse.json({ 
      texts: newTexts,
      count: newTexts.length
    });
  } catch (error) {
    console.error('预览失败:', error);
    return NextResponse.json(
      { error: '获取预览数据失败' },
      { status: 500 }
    );
  }
} 