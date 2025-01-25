import { readFileSync, writeFileSync } from 'fs';
import { getCorpusPath } from './config';

export interface CorpusEntry {
  id: number;
  chinese: string;
  english: string;
  key: string;
}

export function parseCorpusFile(): Record<string, string> {
  try {
    const filePath = getCorpusPath();
    const content = readFileSync(filePath, 'utf-8');
    
    const result: { umdModule: Record<string, string> } = { umdModule: {} };
    new Function(content).call(result);
    
    // 尝试从不同的可能位置获取结果
    return result.umdModule;
  } catch (error) {
    console.error('解析语料文件失败:', error);
    return {};
  }
}

export function writeCorpusFile(corpus: Record<string, string>): void {
  try {
    const filePath = getCorpusPath();
    // 写入完整的 UMD 模块格式
    const content = `/* eslint-disable */
(function(root, factory) {
    if (typeof module === 'object' && typeof module.exports === 'object') {
        module.exports = factory();
    } else if (typeof define === 'function' && define.amd) {
        define(factory)
    } else if (typeof define === 'function' && define.cmd) {
        define(function(require, exports, module) {
            module.exports = factory()
        })
    } else {
        root.umdModule = factory();
    }
}(this, function() {
    return ${JSON.stringify(corpus, null, 4)}
}))`;
    writeFileSync(filePath, content, 'utf-8');
  } catch (error) {
    console.error('写入语料文件失败:', error);
    throw error;
  }
}

export function corpusToEntries(corpus: Record<string, string>): CorpusEntry[] {
  return Object.entries(corpus).map(([chinese, english], index) => ({
    id: index + 1,
    chinese,
    english,
    key: (index + 1).toString()
  }));
}

export function findCorpusEntryById(corpus: Record<string, string>, id: number): [string, string] | undefined {
  const entries = Object.entries(corpus);
  const index = id - 1; // 因为客户端的 ID 是从 1 开始的
  return entries[index];
} 