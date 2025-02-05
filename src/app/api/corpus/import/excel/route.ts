import { NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import { parseCorpusFile, writeCorpusFile } from '@/utils/corpus';

export async function POST(request: Request) {
  try {
    // 获取上传的文件数据
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { error: '请上传Excel文件' },
        { status: 400 }
      );
    }

    // 将文件转换为Buffer
    const buffer = await file.arrayBuffer();

    // 读取Excel文件
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json(worksheet) as Array<{
      '中文语料': string;
      '英文语料': string;
      '修订': string;
    }>;

    // 获取现有语料数据
    const corpus = parseCorpusFile();
    let updateCount = 0;

    // 更新语料数据
    data.forEach(row => {
      const chinese = row['中文语料'];
      const english = row['英文语料'];
      const revision = row['修订'];

      if (chinese && (english || revision)) {
        // 如果修订列有内容，使用修订内容，否则使用英文语料列的内容
        corpus[chinese] = revision || english;
        updateCount++;
      }
    });

    // 保存更新后的语料数据
    writeCorpusFile(corpus);

    return NextResponse.json({
      success: true,
      message: `成功更新${updateCount}条语料数据`,
      updateCount
    });
  } catch (error) {
    console.error('导入Excel失败:', error);
    return NextResponse.json(
      { error: '导入Excel文件失败' },
      { status: 500 }
    );
  }
}