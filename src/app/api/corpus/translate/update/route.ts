import { NextResponse } from 'next/server';
import { parseCorpusFile, writeCorpusFile } from '@/utils/corpus';

export async function POST(request: Request) {
  try {
    const { text, translation } = await request.json();

    if (!text || translation === undefined) {
      return NextResponse.json(
        { error: 'Text and translation are required' },
        { status: 400 }
      );
    }

    const corpus = parseCorpusFile();
    
    // 创建一个新对象来保持顺序
    const newCorpus: Record<string, string> = {};
    let isUpdated = false;

    // 遍历原对象，保持顺序
    for (const [key, value] of Object.entries(corpus)) {
      if (key === text) {
        newCorpus[key] = translation;
        isUpdated = true;
      } else {
        newCorpus[key] = value;
      }
    }

    // 如果是新的文本（不是更新），则添加到最后
    if (!isUpdated) {
      newCorpus[text] = translation;
    }

    writeCorpusFile(newCorpus);
    return NextResponse.json({ 
      success: true,
      chinese: text,
      english: translation
    });
  } catch (error) {
    console.error('更新翻译失败:', error);
    return NextResponse.json(
      { error: '更新翻译失败' },
      { status: 500 }
    );
  }
} 