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

// 获取并清理旧语料
function cleanupOldTexts(): { removed: string[] } {
  try {
    const filePath = path.join(process.cwd(), 'console.offline.en-us.js');
    const content = fs.readFileSync(filePath, 'utf-8');
    
    // 获取当前所有有效的语料
    const validTexts = extractAllTexts();
    
    // 从 js 文件中提取所有语料
    const regex = /"([^"]+)"\s*:\s*"[^"]*"/g;
    const matches = Array.from(content.matchAll(regex));
    const currentTexts = matches.map(match => ({
      text: match[1],
      fullMatch: match[0]
    }));

    // 找出需要删除的语料
    const textsToRemove = currentTexts.filter(({ text }) => !validTexts.has(text));
    
    if (textsToRemove.length === 0) {
      return { removed: [] };
    }

    // 构建新的内容
    let newContent = content;
    for (const { fullMatch } of textsToRemove) {
      // 移除语料及其后面的逗号（如果有的话）
      newContent = newContent.replace(fullMatch + ',\n', '');
      newContent = newContent.replace(fullMatch + '\n', '');
      newContent = newContent.replace(fullMatch, '');
    }

    // 清理多余的空行和逗号
    newContent = newContent.replace(/,(\s*})/g, '$1');
    newContent = newContent.replace(/\n\s*\n/g, '\n');

    fs.writeFileSync(filePath, newContent, 'utf-8');
    
    return {
      removed: textsToRemove.map(({ text }) => text)
    };
  } catch (error) {
    console.error('清理旧语料失败:', error);
    throw error;
  }
}

export async function POST() {
  try {
    const result = cleanupOldTexts();
    
    if (result.removed.length === 0) {
      return NextResponse.json({
        message: '没有需要清理的旧语料',
        count: 0
      });
    }

    return NextResponse.json({
      message: '清理成功',
      count: result.removed.length,
      removed: result.removed
    });
  } catch (error) {
    console.error('清理处理失败:', error);
    return NextResponse.json(
      { error: '清理旧语料失败' },
      { status: 500 }
    );
  }
} 