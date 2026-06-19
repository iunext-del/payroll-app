'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Navigation() {
  const pathname = usePathname();

  const menuItems = [
    { name: '대시보드', path: '/', icon: '📊' },
    { name: '사원 관리', path: '/employees', icon: '👥' },
    { name: '급여 입력/대장', path: '/payroll', icon: '💰' },
    { name: '환경 설정', path: '/config', icon: '⚙️' }
  ];

  return (
    <nav className="sidebar">
      <div className="brand">
        <span>🏢</span> 제일환경 급여
      </div>
      <ul className="nav-links">
        {menuItems.map((item) => {
          const isActive = pathname === item.path;
          return (
            <li key={item.path} className={`nav-item ${isActive ? 'active' : ''}`}>
              <Link href={item.path}>
                <span style={{ fontSize: '1.2rem' }}>{item.icon}</span>
                {item.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
