import { NextResponse } from 'next/server';
import { parseCorpusFile, writeCorpusFile, corpusToEntries, findCorpusEntryById } from '@/utils/corpus';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '10');
    const search = searchParams.get('search') || '';

    const corpus = parseCorpusFile();
    console.log('corpus',corpus);
    
    
    // 将对象转换为客户端期望的格式
    const entries = corpusToEntries(corpus);

    const filteredEntries = search
      ? entries.filter(entry => 
          entry.chinese.toLowerCase().includes(search.toLowerCase()) || 
          entry.english.toLowerCase().includes(search.toLowerCase())
        )
      : entries;

    const total = filteredEntries.length;
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    const paginatedEntries = filteredEntries.slice(start, end);

    return NextResponse.json({
      data: paginatedEntries,
      pagination: {
        current: page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize)
      }
    });
  } catch (error) {
    console.error('获取语料失败:', error);
    return NextResponse.json(
      { error: '获取语料数据失败' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const corpus = parseCorpusFile();
    
    // 将客户端的数据格式转换为语料文件格式
    const { chinese, english } = body;
    corpus[chinese] = english;
    
    writeCorpusFile(corpus);

    return NextResponse.json({ 
      success: true,
      data: { chinese, english }
    });
  } catch (error) {
    console.error('添加失败:', error);
    return NextResponse.json(
      { error: '添加语料数据失败' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const idStr = searchParams.get('id');
    
    if (!idStr) {
      return NextResponse.json(
        { error: 'ID is required' },
        { status: 400 }
      );
    }

    const corpus = parseCorpusFile();
    const id = parseInt(idStr);
    const entry = findCorpusEntryById(corpus, id);

    if (entry) {
      const [chinese] = entry;
      delete corpus[chinese];
      writeCorpusFile(corpus);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('删除失败:', error);
    return NextResponse.json(
      { error: '删除语料数据失败' },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const { id, chinese, english } = await request.json();
    
    if (!id || !chinese || !english) {
      return NextResponse.json(
        { error: 'ID, Chinese and English texts are required' },
        { status: 400 }
      );
    }

    const corpus = parseCorpusFile();
    const oldEntry = findCorpusEntryById(corpus, id);
    
    if (!oldEntry) {
      return NextResponse.json(
        { error: 'Entry not found' },
        { status: 404 }
      );
    }

    // 删除旧的中文键
    const [oldChinese] = oldEntry;
    delete corpus[oldChinese];

    // 添加新的键值对
    corpus[chinese] = english;
    
    writeCorpusFile(corpus);

    return NextResponse.json({ 
      success: true,
      data: { chinese, english }
    });
  } catch (error) {
    console.error('更新失败:', error);
    return NextResponse.json(
      { error: '更新语料数据失败' },
      { status: 500 }
    );
  }
}