import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

function updateTranslationInFile(chinese: string, english: string): boolean {
  try {
    const filePath = path.join(process.cwd(), 'console.offline.en-us.js');
    let content = fs.readFileSync(filePath, 'utf-8');

    // 转义特殊字符，防止正则表达式匹配出错
    const escapeRegExp = (str: string) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const escapedChinese = escapeRegExp(chinese);
    
    // 匹配任意值的键值对（包括空值）
    const regex = new RegExp(`"${escapedChinese}"\\s*:\\s*"[^"]*"`, 'g');
    const replacement = `"${chinese}": "${english}"`;

    if (!regex.test(content)) {
      console.error('未找到匹配的键值对');
      return false;
    }

    content = content.replace(regex, replacement);
    fs.writeFileSync(filePath, content, 'utf-8');
    return true;
  } catch (error) {
    console.error('更新文件失败:', error);
    return false;
  }
}

export async function POST(request: Request) {
  try {
    const { text, translation } = await request.json();
    
    if (!text || translation === undefined) {
      return NextResponse.json(
        { error: '参数不完整' },
        { status: 400 }
      );
    }

    const success = updateTranslationInFile(text, translation);

    if (!success) {
      return NextResponse.json(
        { error: '更新文件失败' },
        { status: 500 }
      );
    }

    return NextResponse.json({ 
      message: '更新成功'
    });
  } catch (error) {
    console.error('更新失败:', error);
    return NextResponse.json(
      { error: '更新失败' },
      { status: 500 }
    );
  }
} 