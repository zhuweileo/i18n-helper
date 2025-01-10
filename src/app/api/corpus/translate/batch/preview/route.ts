import { NextResponse } from 'next/server';
import { parseCorpusFile } from '@/utils/corpus';

export async function GET() {
  try {
    const corpus = parseCorpusFile();
    const emptyTranslations = Object.entries(corpus)
      .filter(([, value]) => !value || value.trim() === '')
      .map(([chinese], index) => ({
        id: index + 1,
        chinese,
        english: ''
      }));

    return NextResponse.json({ 
      items: emptyTranslations,
      count: emptyTranslations.length
    });
  } catch (error) {
    console.error('获取待翻译文本失败:', error);
    return NextResponse.json(
      { error: '获取待翻译文本失败' },
      { status: 500 }
    );
  }
} 