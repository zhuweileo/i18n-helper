import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

// 从 .po 文件中提取所有中文文案
function extractAllTexts(): Set<string> {
  const texts = new Set<string>();
  const i18nDir = path.join(process.cwd(), 'i18n');
  
  try {
    const files = fs.readdirSync(i18nDir)
      .filter(file => file.endsWith('.po'));

    for (const file of files) {
      const content = fs.readFileSync(path.join(i18nDir, file), 'utf-8');
      const lines = content.split('\n');
      
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line.startsWith('msgid "') && line !== 'msgid ""') {
          const text = line.slice(7, -1);
          texts.add(text);
        }
      }
    }
  } catch (error) {
    console.error('读取 i18n 文件失败:', error);
  }

  return texts;
}

// 获取需要清理的语料
function getTextsToCleanup(): string[] {
  try {
    const filePath = path.join(process.cwd(), 'console.offline.en-us.js');
    const content = fs.readFileSync(filePath, 'utf-8');
    
    // 获取当前所有有效的语料
    const validTexts = extractAllTexts();
    
    // 从 js 文件中提取所有语料
    const regex = /"([^"]+)"\s*:\s*"[^"]*"/g;
    const matches = Array.from(content.matchAll(regex));
    const currentTexts = matches.map(match => match[1]);

    // 找出需要删除的语料
    return currentTexts.filter(text => !validTexts.has(text));
  } catch (error) {
    console.error('获取待清理语料失败:', error);
    throw error;
  }
}

export async function GET() {
  try {
    const textsToCleanup = getTextsToCleanup();
    
    return NextResponse.json({
      texts: textsToCleanup,
      count: textsToCleanup.length
    });
  } catch (error) {
    console.error('预览处理失败:', error);
    return NextResponse.json(
      { error: '获取预览数据失败' },
      { status: 500 }
    );
  }
} 