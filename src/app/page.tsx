'use client';
import { Table, Space, Button, Modal, Form, Input, message, Upload } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useState } from 'react';
import { UploadOutlined } from '@ant-design/icons';
import '@ant-design/v5-patch-for-react-19';

interface DataType {
  key: string;
  id: number;
  chinese: string;
  english: string;
}

interface PaginationType {
  current: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

interface BatchTranslateItem {
  id: number;
  chinese: string;
  english: string;
}

export default function Home() {
  const [data, setData] = useState<DataType[]>([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState<PaginationType>({
    current: 1,
    pageSize: 10,
    total: 0,
    totalPages: 0
  });
  const [searchText, setSearchText] = useState('');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<DataType | null>(null);
  const [form] = Form.useForm();
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [previewTexts, setPreviewTexts] = useState<string[]>([]);
  const [isCleanupModalOpen, setIsCleanupModalOpen] = useState(false);
  const [cleanupTexts, setCleanupTexts] = useState<string[]>([]);
  const [isTranslateModalOpen, setIsTranslateModalOpen] = useState(false);
  const [translatingRecord, setTranslatingRecord] = useState<DataType | null>(null);
  const [translatedText, setTranslatedText] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [isBatchTranslateModalOpen, setIsBatchTranslateModalOpen] = useState(false);
  const [batchTranslateItems, setBatchTranslateItems] = useState<BatchTranslateItem[]>([]);
  const [isBatchTranslating, setIsBatchTranslating] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingRecord, setDeletingRecord] = useState<DataType | null>(null);

  const fetchData = async (page: number = 1, pageSize: number = 10, search: string = searchText) => {
    try {
      setLoading(true);
      const searchParams = new URLSearchParams({
        page: page.toString(),
        pageSize: pageSize.toString(),
      });
      
      if (search) {
        searchParams.append('search', search);
      }

      const response = await fetch(`/api/corpus?${searchParams.toString()}`);
      const result = await response.json();
      
      
      if (result.data) {
        const formattedData = result.data.map((item: DataType) => ({
          ...item,
          key: item.id.toString()
        }));
        
        setData(formattedData);
        setPagination(prev => ({
          ...prev,
          ...result.pagination
        }));
      }
    } catch (error) {
      console.error('获取数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleEdit = (record: DataType) => {
    setEditingRecord(record);
    form.setFieldsValue({
      chinese: record.chinese,
      english: record.english,
    });
    setIsEditModalOpen(true);
  };

  const handleEditSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (!editingRecord) return;

      const response = await fetch(`/api/corpus`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: editingRecord.id,
          ...values,
        }),
      });

      if (response.ok) {
        // 更新本地数据
        const newData = data.map(item => 
          item.id === editingRecord.id ? { ...item, ...values } : item
        );
        setData(newData);
        setIsEditModalOpen(false);
        form.resetFields();
        message.success('更新成功');
      } else {
        message.error('无法更新语料数据');
      }
    } catch (error) {
      console.error('更新失败:', error);
      message.error('更新失败');
    }
  };

  const handleDelete = (record: DataType) => {
    setDeletingRecord(record);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteSubmit = async () => {
    if (!deletingRecord) return;

    try {
      const response = await fetch(`/api/corpus?id=${deletingRecord.id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        // 更新本地数据
        const newData = data.filter(item => item.id !== deletingRecord.id);
        setData(newData);
        setIsDeleteModalOpen(false);
        message.success('删除成功');
        
        // 如果当前页没有数据了，加载上一页
        if (newData.length === 0 && pagination.current > 1) {
          fetchData(pagination.current - 1, pagination.pageSize);
        } else {
          // 重新加载当前页
          fetchData(pagination.current, pagination.pageSize);
        }
      } else {
        message.error('无法删除语料数据');
      }
    } catch (error) {
      console.error('删除失败:', error);
      message.error('删除语料数据时发生错误');
    }
  };

  const handleImportClick = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/corpus/import/preview');
      
      if (response.ok) {
        const result = await response.json();
        if (result.count === 0) {
          message.info('i18n 目录下的所有文案都已经导入，没有新的文案需要导入。');
          return;
        }
        setPreviewTexts(result.texts);
        setIsPreviewModalOpen(true);
      } else {
        message.error('获取预览数据时发生错误');
      }
    } catch (error) {
      console.error('预览失败:', error);
      message.error('获取预览数据时发生错误');
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/corpus/import', {
        method: 'POST',
      });

      if (response.ok) {
        const result = await response.json();
        message.success(`成功导入 ${result.importCount} 条新文案`);
        setIsPreviewModalOpen(false);
        // 导入成功后，重置到第一页并刷新数据
        setPagination(prev => ({
          ...prev,
          current: 1
        }));
        fetchData(1, pagination.pageSize);
      } else {
        message.error('导入文案时发生错误');
      }
    } catch (error) {
      console.error('导入失败:', error);
      message.error('导入文案时发生错误');
    } finally {
      setLoading(false);
    }
  };

  const handleCleanupClick = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/corpus/cleanup/preview');
      
      if (response.ok) {
        const result = await response.json();
        if (result.count === 0) {
          message.info('当前语料库是最新的，没有需要清理的旧文案。');
          return;
        }
        setCleanupTexts(result.texts);
        setIsCleanupModalOpen(true);
      } else {
        message.error('获取预览数据时发生错误');
      }
    } catch (error) {
      console.error('预览失败:', error);
      message.error('获取预览数据时发生错误');
    } finally {
      setLoading(false);
    }
  };

  const handleCleanup = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/corpus/cleanup', {
        method: 'POST',
      });

      if (response.ok) {
        const result = await response.json();
        setIsCleanupModalOpen(false);
        message.success(`成功清理 ${result.removedCount} 条旧文案`);
        // 刷新数据
        setPagination(prev => ({
          ...prev,
          current: 1
        }));
        fetchData(1, pagination.pageSize);
      } else {
        message.error('清理旧语料时发生错误');
      }
    } catch (error) {
      console.error('清理失败:', error);
      message.error('清理旧语料时发生错误');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    setPagination(prev => ({ ...prev, current: 1 }));
    fetchData(1, pagination.pageSize);
  };

  const handleTranslate = async (record: DataType) => {
    try {
      setTranslatingRecord(record);
      setIsTranslating(true);
      
      const response = await fetch('/api/corpus/translate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: record.chinese
        }),
      });

      const result = await response.json();
      
      if (response.ok) {
        setTranslatedText(result.translation);
        setIsTranslateModalOpen(true);
      } else {
        throw new Error(result.error || '翻译失败');
      }
    } catch (error) {
      console.error('翻译失败:', error);
      message.error('翻译失败');
    } finally {
      setIsTranslating(false);
    }
  };

  const handleTranslateSubmit = async () => {
    if (!translatingRecord) return;
    
    try {
      setIsTranslating(true);
      
      // 调用更新 API
      const response = await fetch('/api/corpus/translate/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: translatingRecord.chinese,
          translation: translatedText
        }),
      });
      
      if (response.ok) {
        message.success('更新成功');
        setIsTranslateModalOpen(false);
        // 刷新数据
        fetchData(pagination.current, pagination.pageSize);
      } else {
        throw new Error('更新失败');
      }
    } catch (error) {
      console.error('更新失败:', error);
      message.error('更新失败');
    } finally {
      setIsTranslating(false);
    }
  };

  const handleBatchTranslateClick = async () => {
    try {
      setLoading(true);
      // 获取未翻译的语料列表
      const response = await fetch('/api/corpus/translate/batch/preview');
      
      if (response.ok) {
        const result = await response.json();
        if (result.items.length === 0) {
          message.info('没有需要翻译的语料');
          return;
        }
        setBatchTranslateItems(result.items);
        setIsBatchTranslateModalOpen(true);
      } else {
        throw new Error('获取未翻译语料失败');
      }
    } catch (error) {
      console.error('获取未翻译语料失败:', error);
      message.error('获取未翻译语料失败');
    } finally {
      setLoading(false);
    }
  };

  const handleBatchTranslate = async () => {
    try {
      setIsBatchTranslating(true);
      
      // 调用批量翻译接口
      const response = await fetch('/api/corpus/translate/batch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          texts: batchTranslateItems.map(item => item.chinese)
        }),
      });

      if (response.ok) {
        const result = await response.json();
        // 更新翻译结果到状态
        setBatchTranslateItems(prev => 
          prev.map((item, index) => ({
            ...item,
            english: result.translations[index]
          }))
        );
        message.success('翻译完成，请检查翻译结果后点击"确认更新"进行保存');
      } else {
        throw new Error('批量翻译失败');
      }
    } catch (error) {
      console.error('批量翻译失败:', error);
      message.error('批量翻译失败');
    } finally {
      setIsBatchTranslating(false);
    }
  };

  const handleBatchTranslateSubmit = async () => {
    try {
      setIsBatchTranslating(true);
      
      // 调用更新接口
      const response = await fetch('/api/corpus/translate/batch/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          items: batchTranslateItems
        }),
      });

      if (response.ok) {
        message.success('更新成功');
        setIsBatchTranslateModalOpen(false);
        setBatchTranslateItems([]);
        // 刷新数据
        fetchData(pagination.current, pagination.pageSize);
      } else {
        throw new Error('更新失败');
      }
    } catch (error) {
      console.error('更新失败:', error);
      message.error('更新失败');
    } finally {
      setIsBatchTranslating(false);
    }
  };

  const handleExportClick = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/corpus/export', {
        method: 'GET',
      });
  
      if (!response.ok) {
        throw new Error('导出失败');
      }
  
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `语料库_${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      message.success('导出成功');
    } catch (error) {
      console.error('导出失败:', error);
      message.error('导出Excel失败');
    } finally {
      setLoading(false);
    }
  };

  const columns: ColumnsType<DataType> = [
    {
      title: '中文语料',
      dataIndex: 'chinese',
      key: 'chinese',
    },
    {
      title: '英文语料',
      dataIndex: 'english',
      key: 'english',
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space size="middle">
          <Button type="primary" onClick={() => handleEdit(record)}>编辑</Button>
          <Button onClick={() => handleTranslate(record)}>翻译</Button>
          <Button danger onClick={() => handleDelete(record)}>删除</Button>
        </Space>
      ),
    }
  ];

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Space>
          <Button type="primary" onClick={handleImportClick}>
            导入新文案
          </Button>
          <Button onClick={handleCleanupClick}>
            清理旧文案
          </Button>
          <Button onClick={handleBatchTranslateClick}>
            批量翻译
          </Button>
          <Button onClick={handleExportClick}>
            导出Excel
          </Button>
          <Upload
            accept=".xlsx,.xls"
            showUploadList={false}
            beforeUpload={async (file) => {
              try {
                setLoading(true);
                const formData = new FormData();
                formData.append('file', file);

                const response = await fetch('/api/corpus/import/excel', {
                  method: 'POST',
                  body: formData,
                });

                if (response.ok) {
                  const result = await response.json();
                  message.success(`成功导入 ${result.updateCount} 条文案`);
                  // 刷新数据
                  setPagination(prev => ({
                    ...prev,
                    current: 1
                  }));
                  fetchData(1, pagination.pageSize);
                } else {
                  const result = await response.json();
                  message.error(result.error || '导入失败');
                }
              } catch (error) {
                console.error('导入Excel失败:', error);
                message.error('导入Excel文件失败');
              } finally {
                setLoading(false);
              }
              return false;
            }}
          >
            <Button icon={<UploadOutlined />}>导入Excel</Button>
          </Upload>
          <Input.Search
            placeholder="搜索中英文语料..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            onSearch={handleSearch}
            style={{ width: 300 }}
            enterButton
          />
        </Space>
      </div>

      <Table 
        columns={columns} 
        dataSource={data} 
        loading={loading}
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: pagination.total,
          onChange: (page, pageSize) => fetchData(page, pageSize),
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条`,
        }}
      />

      <Modal
        title="编辑语料"
        open={isEditModalOpen}
        onOk={handleEditSubmit}
        onCancel={() => {
          setIsEditModalOpen(false);
          form.resetFields();
        }}
      >
        <Form
          form={form}
          layout="vertical"
        >
          <Form.Item
            name="chinese"
            label="中文语料"
            rules={[{ required: true, message: '请输入中文语料' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item
            name="english"
            label="英文语料"
            rules={[{ required: true, message: '请输入英文语料' }]}
          >
            <Input />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="删除语料"
        open={isDeleteModalOpen}
        onOk={handleDeleteSubmit}
        onCancel={() => setIsDeleteModalOpen(false)}
        okText="确认"
        cancelText="取消"
        okType="danger"
      >
        <p>确定要删除这条语料吗？</p>
        {deletingRecord && (
          <div style={{ marginTop: '16px' }}>
            <p><strong>中文语料：</strong>{deletingRecord.chinese}</p>
            <p><strong>英文语料：</strong>{deletingRecord.english}</p>
          </div>
        )}
      </Modal>

      <Modal
        title="待导入的文案"
        open={isPreviewModalOpen}
        onOk={handleImport}
        onCancel={() => setIsPreviewModalOpen(false)}
        width={800}
        okText="确认导入"
        cancelText="取消"
      >
        <div style={{ maxHeight: '400px', overflow: 'auto' }}>
          {previewTexts.map((text, index) => (
            <div key={index} style={{ padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
              {text}
            </div>
          ))}
        </div>
        <div style={{ marginTop: '16px', fontWeight: 'bold' }}>
          共 {previewTexts.length} 条文案
        </div>
      </Modal>

      <Modal
        title="待清理的文案"
        open={isCleanupModalOpen}
        onOk={handleCleanup}
        onCancel={() => setIsCleanupModalOpen(false)}
        width={800}
        okText="确认清理"
        cancelText="取消"
        okType="danger"
      >
        <div>以下文案将被清理：</div>
        <div style={{ maxHeight: '400px', overflow: 'auto', margin: '16px 0' }}>
          {cleanupTexts.map((text, index) => (
            <div key={index} style={{ padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
              {text}
            </div>
          ))}
        </div>
        <div style={{ fontWeight: 'bold' }}>
          共 {cleanupTexts.length} 条文案
        </div>
      </Modal>

      <Modal
        title="翻译语料"
        open={isTranslateModalOpen}
        onOk={handleTranslateSubmit}
        onCancel={() => setIsTranslateModalOpen(false)}
        okText="确认"
        cancelText="取消"
        confirmLoading={isTranslating}
      >
        {translatingRecord && (
          <div style={{ margin: '24px 0' }}>
            <div style={{ marginBottom: 16 }}>
              <strong>原文：</strong>
              <div style={{ marginTop: 8 }}>{translatingRecord.chinese}</div>
            </div>
            <div>
              <strong>翻译：</strong>
              <Input.TextArea
                value={translatedText}
                onChange={(e) => setTranslatedText(e.target.value)}
                autoSize={{ minRows: 3, maxRows: 6 }}
                style={{ marginTop: 8 }}
              />
            </div>
          </div>
        )}
      </Modal>

      <Modal
        title="批量翻译"
        open={isBatchTranslateModalOpen}
        onOk={handleBatchTranslateSubmit}
        onCancel={() => {
          setIsBatchTranslateModalOpen(false);
          setBatchTranslateItems([]);
        }}
        width={800}
        okText="确认更新"
        cancelText="取消"
        confirmLoading={isBatchTranslating}
      >
        <div style={{ marginBottom: 16 }}>
          <Button 
            type="primary" 
            onClick={handleBatchTranslate}
            loading={isBatchTranslating}
            disabled={batchTranslateItems.length === 0}
          >
            开始翻译
          </Button>
        </div>
        <div style={{ maxHeight: '500px', overflow: 'auto' }}>
          {batchTranslateItems.map((item, index) => (
            <div key={item.id} style={{ marginBottom: 16, padding: 16, border: '1px solid #f0f0f0' }}>
              <div style={{ marginBottom: 8 }}>
                <strong>原文：</strong>
                <div>{item.chinese}</div>
              </div>
              <div>
                <strong>翻译：</strong>
                <Input.TextArea
                  value={item.english}
                  onChange={(e) => {
                    const newItems = [...batchTranslateItems];
                    newItems[index].english = e.target.value;
                    setBatchTranslateItems(newItems);
                  }}
                  autoSize={{ minRows: 2, maxRows: 4 }}
                  style={{ marginTop: 8 }}
                />
              </div>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
