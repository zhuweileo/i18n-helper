import { NextResponse } from 'next/server';
import { parseCorpusFile } from '@/utils/corpus';
import * as XLSX from 'xlsx';

export async function GET() {
  try {
    // 获取所有语料数据
    const corpus = parseCorpusFile();
    
    // 将语料数据转换为表格格式
    const data = Object.entries(corpus).map(([chinese, english]) => ({
      '中文语料': chinese,
      '英文语料': english || '',
      '修订': ''
    }));

    // 创建工作簿和工作表
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(data);

    // 设置列宽
    const colWidths = [
      { wch: 50 }, // 中文语料列宽
      { wch: 50 }, // 英文语料列宽
      { wch: 30 }  // 修订列宽
    ];
    ws['!cols'] = colWidths;

    // 将工作表添加到工作簿
    XLSX.utils.book_append_sheet(wb, ws, '语料库');

    // 生成Excel文件的Buffer
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    // 设置响应头
    const headers = new Headers();
    headers.append('Content-Disposition', `attachment; filename=corpus_${new Date().toISOString().split('T')[0]}.xlsx`);
    headers.append('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');

    return new NextResponse(buf, { headers });
  } catch (error) {
    console.error('导出Excel失败:', error);
    return NextResponse.json(
      { error: '导出Excel失败' },
      { status: 500 }
    );
  }
}