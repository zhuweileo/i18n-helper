import { NextResponse } from 'next/server';
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import { getConfig } from '@/utils/config';
import { parseCorpusFile, writeCorpusFile } from '@/utils/corpus';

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
    const corpus = parseCorpusFile();
    return Object.keys(corpus);
  } catch (error) {
    console.error('读取现有文案失败:', error);
    return [];
  }
}

// 将新文案添加到 js 文件
function appendNewTexts(newTexts: string[]): number {
  try {
    const corpus = parseCorpusFile();
    
    // 获取现有文案并去重
    const existingTexts = new Set(getExistingTexts());
    
    // 过滤掉已存在的文案
    const uniqueNewTexts = newTexts.filter(text => !existingTexts.has(text));

    if (uniqueNewTexts.length === 0) {
      return 0;
    }

    // 创建一个新的对象，先放入新文案，再放入原有文案
    const newCorpus: Record<string, string> = {};
    
    // 添加新文案到头部
    for (const text of uniqueNewTexts) {
      newCorpus[text] = '';
    }

    // 添加原有文案
    for (const [key, value] of Object.entries(corpus)) {
      newCorpus[key] = value;
    }

    writeCorpusFile(newCorpus);
    return uniqueNewTexts.length;
  } catch (error) {
    console.error('添加新文案失败:', error);
    throw error;
  }
}

export async function POST() {
  try {
    // 1. 获取所有 .po 文件
    const i18nDir = join(process.cwd(), getConfig().i18nDir);
    const files = readdirSync(i18nDir)
      .filter(file => file.endsWith('.po'));

    // 2. 收集所有未翻译的文案
    const allTexts = new Set<string>();
    for (const file of files) {
      const content = readFileSync(join(i18nDir, file), 'utf-8');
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