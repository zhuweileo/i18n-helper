'use client';
import { Table, Space, Button, Modal, Form, Input } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useState } from 'react';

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

export default function Home() {
  const [data, setData] = useState<DataType[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<DataType | null>(null);
  const [form] = Form.useForm();
  const [pagination, setPagination] = useState<PaginationType>({
    current: 1,
    pageSize: 10,
    total: 0,
    totalPages: 0
  });
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingRecord, setDeletingRecord] = useState<DataType | null>(null);

  const fetchData = async (page: number = 1, pageSize: number = 10) => {
    try {
      setLoading(true);
      const response = await fetch(`/api/corpus?page=${page}&pageSize=${pageSize}`);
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
      } else {
        Modal.error({
          title: '更新失败',
          content: '无法更新语料数据',
        });
      }
    } catch (error) {
      console.error('更新失败:', error);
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
        
        // 如果当前页没有数据了，加载上一页
        if (newData.length === 0 && pagination.current > 1) {
          fetchData(pagination.current - 1, pagination.pageSize);
        } else {
          // 重新加载当前页
          fetchData(pagination.current, pagination.pageSize);
        }
      } else {
        Modal.error({
          title: '删除失败',
          content: '无法删除语料数据',
        });
      }
    } catch (error) {
      console.error('删除失败:', error);
      Modal.error({
        title: '删除失败',
        content: '删除语料数据时发生错误',
      });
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
          <Button danger onClick={() => handleDelete(record)}>删除</Button>
        </Space>
      ),
    }
  ];

  return (
    <div>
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
    </div>
  );
}
