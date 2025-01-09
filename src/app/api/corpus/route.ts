import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

function parseCorpusFile() {
  try {
    const filePath = path.join(process.cwd(), 'console.offline.en-us.js');
    
    if (!fs.existsSync(filePath)) {
      console.error('语料文件不存在:', filePath);
      return [];
    }

    const content = fs.readFileSync(filePath, 'utf-8');
    
    // 使用正则表达式直接匹配所有的键值对，包括值为空的
    const regex = /"([^"]+)"\s*:\s*"([^"]*)"/g;
    const matches = Array.from(content.matchAll(regex));
    
    // 转换匹配结果为所需格式，保留空值
    const result = matches.map((match, index) => ({
      id: index + 1,
      chinese: match[1],
      english: match[2]  // 即使是空字符串也保留
    }));

    return result;
  } catch (error) {
    console.error('读取或解析语料文件失败:', error);
    return [];
  }
}

function updateCorpusFile(id: number, chinese: string, english: string): boolean {
  try {
    const filePath = path.join(process.cwd(), 'console.offline.en-us.js');
    let content = fs.readFileSync(filePath, 'utf-8');

    // 获取所有数据以找到正确的键值对
    const allData = parseCorpusFile();
    const targetItem = allData[id - 1]; // id 是 1-based

    if (!targetItem) {
      console.error('未找到目标记录:', id);
      return false;
    }

    // 转义特殊字符，防止正则表达式匹配出错
    const escapeRegExp = (str: string) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    
    // 创建匹配原始键值对的正则表达式
    const pattern = new RegExp(
      `"${escapeRegExp(targetItem.chinese)}"\\s*:\\s*"${escapeRegExp(targetItem.english)}"`,
      'g'
    );

    // 替换为新的键值对
    const replacement = `"${chinese}": "${english}"`;
    
    // 执行替换
    const newContent = content.replace(pattern, replacement);

    // 检查是否发生了替换
    if (newContent === content) {
      console.error('未找到匹配的键值对');
      return false;
    }

    // 写回文件
    fs.writeFileSync(filePath, newContent, 'utf-8');
    return true;
  } catch (error) {
    console.error('更新文件失败:', error);
    return false;
  }
}

function deleteCorpusEntry(id: number): boolean {
  try {
    const filePath = path.join(process.cwd(), 'console.offline.en-us.js');
    const content = fs.readFileSync(filePath, 'utf-8');

    // 获取所有数据以找到正确的键值对
    const allData = parseCorpusFile();
    const targetItem = allData[id - 1]; // id 是 1-based

    if (!targetItem) {
      console.error('未找到目标记录:', id);
      return false;
    }

    // 转义特殊字符，防止正则表达式匹配出错
    const escapeRegExp = (str: string) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    
    // 创建匹配整个键值对（包括可能的逗号）的正则表达式
    const pattern = new RegExp(
      `\\s*"${escapeRegExp(targetItem.chinese)}"\\s*:\\s*"${escapeRegExp(targetItem.english)}"\\s*,?`,
      'g'
    );

    // 执行删除（替换为空字符串）
    const newContent = content.replace(pattern, '');

    // 检查是否发生了删除
    if (newContent === content) {
      console.error('未找到匹配的键值对');
      return false;
    }

    // 写回文件
    fs.writeFileSync(filePath, newContent, 'utf-8');
    return true;
  } catch (error) {
    console.error('删除失败:', error);
    return false;
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '10');
    const searchText = searchParams.get('search') || '';

    const allData = parseCorpusFile();
    
    if (!Array.isArray(allData) || allData.length === 0) {
      return NextResponse.json(
        { error: '未能获取到有效的语料数据' },
        { status: 500 }
      );
    }

    // 如果有搜索文本，过滤数据
    let filteredData = allData;
    if (searchText) {
      const searchLower = searchText.toLowerCase();
      filteredData = allData.filter(item => 
        item.chinese.toLowerCase().includes(searchLower) ||
        item.english.toLowerCase().includes(searchLower)
      );
    }

    // 计算分页数据
    const total = filteredData.length;
    const totalPages = Math.ceil(total / pageSize);
    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const data = filteredData.slice(startIndex, endIndex);

    return NextResponse.json({
      data,
      pagination: {
        current: page,
        pageSize,
        total,
        totalPages
      }
    });
  } catch (error) {
    console.error('API处理失败:', error);
    return NextResponse.json(
      { error: '获取语料数据失败' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const body = await request.json();
  
  return NextResponse.json({ 
    message: '添加成功',
    data: body 
  });
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const idStr = searchParams.get('id');
    
    if (!idStr) {
      return NextResponse.json(
        { error: '缺少必要的参数' },
        { status: 400 }
      );
    }

    const id = parseInt(idStr);
    const success = deleteCorpusEntry(id);
    
    if (!success) {
      return NextResponse.json(
        { error: '删除失败' },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ 
      message: '删除成功',
      id 
    });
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
    const body = await request.json();
    const { id, chinese, english } = body;

    if (!id || !chinese || !english) {
      return NextResponse.json(
        { error: '缺少必要的参数' },
        { status: 400 }
      );
    }

    const success = updateCorpusFile(id, chinese, english);
    
    if (!success) {
      return NextResponse.json(
        { error: '更新文件失败' },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ 
      message: '更新成功',
      data: { id, chinese, english }
    });
  } catch (error) {
    console.error('更新失败:', error);
    return NextResponse.json(
      { error: '更新语料数据失败' },
      { status: 500 }
    );
  }
}