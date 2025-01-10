#!/usr/bin/env node
const { spawn } = require('child_process');
const path = require('path');

const runNextServer = () => {
  const projectDir = path.resolve(__dirname, '../');
  const userDir = process.cwd();
  process.env.USER_CONFIG_PATH = userDir;
  // 启动 Next.js 服务
  const nextProcess = spawn('npx', ['next', 'dev', '--turbopack'], {
    cwd: projectDir,
    stdio: 'inherit', // 继承主进程的输入输出流
    env: process.env, // 传递当前环境变量
  });

  // 监听子进程错误事件
  nextProcess.on('error', (error) => {
    console.error(`Failed to start Next.js server: ${error.message}`);
  });

  // 监听子进程退出事件
  nextProcess.on('exit', (code) => {
    console.log(`Next.js server exited with code ${code}`);
  });
};

runNextServer();
