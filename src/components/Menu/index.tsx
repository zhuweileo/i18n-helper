'use client';

import { useState } from "react";
import { Menu } from "antd";
import Link from 'next/link';
import { usePathname } from 'next/navigation';
const menus = [
    {label: <Link href="/">语料</Link>, key: '/', },
    {label: <Link href="/config">配置</Link>, key: '/config'},
];

export default function MyMenu() {
    const pathname = usePathname();
    const [selectedKeys, setSelectedKeys] = useState([pathname]);

    return (
        <Menu
            selectedKeys={selectedKeys}
            theme="dark"
            mode="horizontal"
            items={menus}
            style={{ flex: 1, minWidth: 0 }}
            onSelect={(e) => {
                setSelectedKeys([e.key]);
            }}
      />
    );
}