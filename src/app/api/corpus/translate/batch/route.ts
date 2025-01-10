import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import { getConfig } from '@/utils/config';

const config = getConfig();
const openai = new OpenAI({
  baseURL: config.baseURL,
  apiKey: config.apiKey,
});

interface CompletionUsage {
  completion_tokens: number;
  prompt_tokens: number;
  total_tokens: number;
}

async function translateTexts(texts: string[]): Promise<{ translations: string[], usage: CompletionUsage }> {
  const DELIMITER = '-----';
  
  // 记录每个文本的空白符信息
  const whitespaceInfo = texts.map(text => ({
    leadingSpace: text.match(/^\s*/)?.[0] || '',
    trailingSpace: text.match(/\s*$/)?.[0] || ''
  }));
  
  // 去除首尾空白后的文本用于翻译
  const trimmedTexts = texts.map(t => t.trim());
  const batchText = trimmedTexts.join(DELIMITER);
  
  const completion = await openai.chat.completions.create({
    messages: [
      {
        role: "system",
        content: `你是一个专业的翻译助手，负责将中文翻译成英文。请保持翻译的准确性和专业性。翻译结果之间使用${DELIMITER}分隔。`
      },
      {
        role: "user",
        content: `请将以下中文文本翻译成英文，翻译结果之间使用${DELIMITER}分隔：\n\n${batchText}`
      }
    ],
    model: "deepseek-chat",
  });

  const translation = completion.choices[0].message.content || '';
  const usage = completion.usage || {
    completion_tokens: 0,
    prompt_tokens: 0,
    total_tokens: 0
  };

  console.log(translation);
  // 分割并还原空白符格式
  const translations = translation
    .split(DELIMITER)
    .map((t, i) => {
      const trimmed = t.trim(); // 去除AI可能添加的空白符
      return whitespaceInfo[i].leadingSpace + trimmed + whitespaceInfo[i].trailingSpace;
    });

  if (translations.length !== texts.length) {
    throw new Error('Translation count mismatch');
  }

  return {
    translations,
    usage
  };
}

export async function POST(request: Request) {
  try {
    const { texts } = await request.json();
    
    if (!Array.isArray(texts) || texts.length === 0) {
      return NextResponse.json(
        { error: 'Texts array is required' },
        { status: 400 }
      );
    }

    const { translations, usage } = await translateTexts(texts);

    if (translations.length !== texts.length) {
      throw new Error('Translation count mismatch');
    }

    return NextResponse.json({ 
      success: true,
      translations,
      usage
    });
  } catch (error) {
    console.error('批量翻译失败:', error);
    return NextResponse.json(
      { error: '批量翻译失败' },
      { status: 500 }
    );
  }
} 