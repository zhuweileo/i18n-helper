'use client';

import { useEffect, useState } from 'react';
import { Form, Input, Button, message } from 'antd';
import { SaveOutlined } from '@ant-design/icons';

interface ConfigForm {
  baseURL: string;
  apiKey: string;
  model: string;
  corpusPath: string;
  i18nDir: string;
}

export default function ConfigPage() {
  const [form] = Form.useForm<ConfigForm>();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Load initial config
    fetch('/api/config')
      .then(res => res.json())
      .then(config => {
        form.setFieldsValue(config);
      })
      .catch(() => {
        message.error('加载配置失败');
      });
  }, [form]);

  const handleSubmit = async (values: ConfigForm) => {
    setLoading(true);
    try {
      const response = await fetch('/api/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(values),
      });
      
      if (!response.ok) throw new Error('保存失败');
      
      message.success('配置已保存');
    } catch {
      message.error('保存配置失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1>配置设置</h1>
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        style={{ maxWidth: 600 }}
      >
        <Form.Item
          label="API 基础地址"
          name="baseURL"
          rules={[{ required: true, message: '请输入 API 基础地址' }]}
        >
          <Input placeholder="请输入 API 基础地址" />
        </Form.Item>

        <Form.Item
          label="API 密钥"
          name="apiKey"
          rules={[{ required: true, message: '请输入 API 密钥' }]}
        >
          <Input.Password placeholder="请输入 API 密钥" />
        </Form.Item>

        <Form.Item
          label="model"
          name="model"
          rules={[{ required: true, message: '请输入 model' }]}
        >
          <Input placeholder="请输入 model" />
        </Form.Item>

        <Form.Item
          label="语料文件路径"
          name="corpusPath"
          rules={[{ required: true, message: '请输入语料文件路径' }]}
        >
          <Input placeholder="请输入语料文件路径" />
        </Form.Item>

        <Form.Item
          label="i18n 目录"
          name="i18nDir"
          rules={[{ required: true, message: '请输入 i18n 目录' }]}
        >
          <Input placeholder="请输入 i18n 目录" />
        </Form.Item>

        <Form.Item>
          <Button 
            type="primary" 
            htmlType="submit" 
            loading={loading}
            icon={<SaveOutlined />}
          >
            保存配置
          </Button>
        </Form.Item>
      </Form>
    </div>
  );
} 