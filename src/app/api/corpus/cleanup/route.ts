import { NextResponse } from 'next/server';
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import { getConfig } from '@/utils/config';
import { parseCorpusFile, writeCorpusFile } from '@/utils/corpus';

// 从 .po 文件中提取所有中文文案
function extractAllTexts(): Set<string> {
  const texts = new Set<string>();
  const i18nDir = join(process.cwd(), getConfig().i18nDir);
  
  try {
    const files = readdirSync(i18nDir)
      .filter(file => file.endsWith('.po'));

    for (const file of files) {
      const content = readFileSync(join(i18nDir, file), 'utf-8');
      const lines = content.split('\n');
      
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line.startsWith('msgid "') && line !== 'msgid ""') {
          const text = line.slice(7, -1); // 移除 msgid " 和结尾的 "
          texts.add(text);
        }
      }
    }
  } catch (error) {
    console.error('读取 i18n 文件失败:', error);
  }

  return texts;
}

function cleanupCorpus() {
  // 获取当前所有有效的语料
  const validTexts = extractAllTexts();
  
  // 获取语料文件中的所有文案
  const corpus = parseCorpusFile();
  
  // 创建新的语料对象，只保留有效的文案
  const cleanedCorpus: Record<string, string> = {};
  let removedCount = 0;

  for (const [key, value] of Object.entries(corpus)) {
    if (validTexts.has(key)) {
      cleanedCorpus[key] = value;
    } else {
      removedCount++;
    }
  }
  
  // 写入清理后的语料
  writeCorpusFile(cleanedCorpus);
  
  return {
    originalCount: Object.keys(corpus).length,
    cleanedCount: Object.keys(cleanedCorpus).length,
    removedCount
  };
}

export async function POST() {
  try {
    const result = cleanupCorpus();
    return NextResponse.json(result);
  } catch (error) {
    console.error('清理失败:', error);
    return NextResponse.json(
      { error: '清理语料失败' },
      { status: 500 }
    );
  }
} 