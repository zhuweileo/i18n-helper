import { NextResponse } from 'next/server';
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import { getConfig } from '@/utils/config';
import { parseCorpusFile } from '@/utils/corpus';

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

function previewCleanup() {
  // 获取当前所有有效的语料
  const validTexts = extractAllTexts();
  
  // 获取语料文件中的所有文案
  const corpus = parseCorpusFile();
  
  // 找出需要删除的语料（在语料文件中存在但在 i18n 文件中不存在的）
  const textsToClean = Object.keys(corpus).filter(text => !validTexts.has(text));
  
  return {
    texts: textsToClean,
    count: textsToClean.length,
    details: {
      totalCount: Object.keys(corpus).length,
      validCount: validTexts.size,
      cleanCount: textsToClean.length
    }
  };
}

export async function GET() {
  try {
    const result = previewCleanup();
    return NextResponse.json(result);
  } catch (error) {
    console.error('预览清理失败:', error);
    return NextResponse.json(
      { error: '预览清理语料失败' },
      { status: 500 }
    );
  }
} 