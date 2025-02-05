import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import { getConfig } from '@/utils/config';

export async function POST(request: Request) {
  try {
    const { text } = await request.json();
    
    if (!text) {
      return NextResponse.json(
        { error: 'Text is required' },
        { status: 400 }
      );
    }

    const config = getConfig();
    const openai = new OpenAI({
      baseURL: config.baseURL,
      apiKey: config.apiKey,
    });

    const completion = await openai.chat.completions.create({
      messages: [
        {
          role: "system",
          content: "你是一个专业的翻译助手，负责将中文翻译成英文。请保持翻译的准确性和专业性。"
        },
        {
          role: "user",
          content: `请将以下中文翻译成英文：\n\n${text}`
        }
      ],
      model: config.model,
    });

    const translation = completion.choices[0].message.content || '';

    return NextResponse.json({ 
      translation,
      usage: completion.usage 
    });
  } catch (error) {
    console.error('Translation error:', error);
    return NextResponse.json(
      { 
        error: 'Translation failed', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}
