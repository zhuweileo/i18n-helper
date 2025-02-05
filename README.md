# bigdata-i18n-helper

一个强大的国际化辅助工具，帮助你高效管理和翻译项目中的文案。

## 主要功能

- 自动导入未翻译的文案：从.po文件中提取未翻译的中文文案
- 文案管理：集中管理所有需要翻译的文案
- 在线翻译：支持通过API进行自动翻译
- 友好的Web界面：提供直观的操作界面

## 安装

```bash
npm install bigdata-i18n-helper
# 或
yarn add bigdata-i18n-helper
# 或
pnpm add bigdata-i18n-helper
```

## 配置

1. 在项目根目录创建配置文件 `i18n-helper.config.ts`：

```typescript
export const config = {
  baseURL: 'your-api-base-url',  // API基础URL
  apiKey: 'your-api-key'         // API密钥
};
```

## 使用方法

1. 启动开发服务器：

```bash
npm run dev
# 或
yarn dev
# 或
pnpm dev
```

2. 在浏览器中打开 [http://localhost:3000](http://localhost:3000) 访问Web界面

3. 主要功能：
   - 导入文案：自动从.po文件中提取未翻译的文案
   - 管理文案：查看和编辑所有待翻译的文案
   - 在线翻译：使用配置的API进行自动翻译

## 技术栈

- [Next.js](https://nextjs.org) - React框架
- [Ant Design](https://ant.design) - UI组件库
- [OpenAI](https://openai.com) - AI翻译支持

## 开发

1. 克隆项目：

```bash
git clone <repository-url>
cd i18n-helper
```

2. 安装依赖：

```bash
npm install
# 或
yarn
# 或
pnpm install
```

3. 复制配置文件：

```bash
cp i18n-helper.config.example.ts i18n-helper.config.ts
```

4. 修改配置文件中的API设置

5. 启动开发服务器：

```bash
npm run dev
```

## 部署

推荐使用 [Vercel平台](https://vercel.com/new) 进行部署。详细部署说明请参考 [Next.js部署文档](https://nextjs.org/docs/app/building-your-application/deploying)。

## 许可证

MIT
