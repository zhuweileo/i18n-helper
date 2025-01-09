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
      currentMsgId = line.slice(7, -1); // 移除 msgid " 和结尾的 "
    } else if (line.startsWith('msgstr "')) {
      const msgStr = line.slice(8, -1); // 移除 msgstr " 和结尾的 "
      // 只收集未翻译且非空的文案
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
    const regex = /"([^"]+)"\s*:\s*"[^"]*"/g;
    const matches = Array.from(content.matchAll(regex));
    
    // 使用 Set 去重后再转回数组
    return Array.from(new Set(matches.map(match => match[1])));
  } catch (error) {
    console.error('读取现有文案失败:', error);
    return [];
  }
}

// 将新文案添加到 js 文件
function appendNewTexts(newTexts: string[]): number {
  try {
    const filePath = path.join(process.cwd(), 'console.offline.en-us.js');
    let content = fs.readFileSync(filePath, 'utf-8');

    // 获取现有文案并去重
    const existingTexts = new Set(getExistingTexts());
    
    // 过滤掉已存在的文案
    const uniqueNewTexts = newTexts.filter(text => !existingTexts.has(text));

    if (uniqueNewTexts.length === 0) {
      return 0;
    }

    // 找到最后一个有效的文案位置
    const regex = /"[^"]+"\s*:\s*"[^"]*"/g;
    let lastMatch;
    let match;
    
    while ((match = regex.exec(content)) !== null) {
      lastMatch = match;
    }

    if (!lastMatch) throw new Error('No existing entries found');

    // 在最后一个文案后插入新文案
    const insertPosition = lastMatch.index + lastMatch[0].length;
    
    // 构建新的文案条目，值设置为空字符串
    const newEntries = uniqueNewTexts
      .map(text => `,\n    "${text}": ""`)
      .join('');

    // 插入新文案
    content = content.slice(0, insertPosition) +
      newEntries +
      content.slice(insertPosition);

    fs.writeFileSync(filePath, content, 'utf-8');
    return uniqueNewTexts.length;
  } catch (error) {
    console.error('添加新文案失败:', error);
    throw error;
  }
}

export async function POST() {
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

    // 5. 如果有新文案，添加到文件
    if (newTexts.length > 0) {
      const importCount = appendNewTexts(newTexts);
      return NextResponse.json({ 
        message: '导入成功',
        importCount 
      });
    }

    return NextResponse.json({ 
      message: '没有新的文案需要导入',
      importCount: 0 
    });

  } catch (error) {
    console.error('导入处理失败:', error);
    return NextResponse.json(
      { error: '导入文案失败' },
      { status: 500 }
    );
  }
} 