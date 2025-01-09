import { NextResponse } from 'next/server';
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

export async function POST(request: Request) {
  try {
    const { items } = await request.json();
    
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: '参数错误' },
        { status: 400 }
      );
    }

    const filePath = join(process.cwd(), 'console.offline.en-us.js');
    let content = readFileSync(filePath, 'utf-8');

    for (const { chinese, english } of items) {
      const escapeRegExp = (str: string) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const escapedChinese = escapeRegExp(chinese);
      const regex = new RegExp(`"${escapedChinese}"\\s*:\\s*"[^"]*"`, 'g');
      const replacement = `"${chinese}": "${english}"`;
      content = content.replace(regex, replacement);
    }

    writeFileSync(filePath, content, 'utf-8');

    return NextResponse.json({ 
      message: '更新成功',
      count: items.length
    });
  } catch (error) {
    console.error('批量更新失败:', error);
    return NextResponse.json(
      { error: '批量更新失败' },
      { status: 500 }
    );
  }
} 