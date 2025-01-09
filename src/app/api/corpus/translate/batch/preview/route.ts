import { NextResponse } from 'next/server';
import { readFileSync } from 'fs';
import { join } from 'path';

export async function GET() {
  try {
    const filePath = join(process.cwd(), 'console.offline.en-us.js');
    const content = readFileSync(filePath, 'utf-8');
    
    // 匹配值为空的键值对
    const regex = /"([^"]+)"\s*:\s*""/g;
    const matches = Array.from(content.matchAll(regex));
    
    const items = matches.map((match, index) => ({
      id: index + 1,
      chinese: match[1],
      english: ''
    }));

    return NextResponse.json({ items });
  } catch (error) {
    console.error('获取未翻译语料失败:', error);
    return NextResponse.json(
      { error: '获取未翻译语料失败' },
      { status: 500 }
    );
  }
} 