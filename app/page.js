'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

export default function Dashboard() {
  const [stats, setStats] = useState({
    activeEmployees: 0,
    totalEmployees: 0,
    currentPayrollMonth: '',
    totalMonthlyPay: 0,
    finalizedCount: 0,
    syncedCount: 0,
  });
  const [recentSheets, setRecentSheets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDashboardData() {
      try {
        // 1. 사원 통계 조회
        const empRes = await fetch('/api/employees');
        const empData = await empRes.json();
        const employees = empData.data || [];
        
        const active = employees.filter(e => !e.k15).length; // 퇴사일(k15/퇴사일)이 없는 경우 재직자
        
        // 2. 당해 연월의 급여 통계 임시 fetch (현재 월 기준)
        const now = new Date();
        const curYear = now.getFullYear();
        const curMonth = now.getMonth() + 1; // 0-indexed
        
        const payrollRes = await fetch(`/api/payroll?year=${curYear}&month=${curMonth}`);
        const payrollData = await payrollRes.json();
        const payrolls = payrollData.data || [];
        
        let monthlyPay = 0;
        let finalized = 0;
        let synced = 0;
        
        payrolls.forEach(p => {
          monthlyPay += p.net_pay || 0;
          if (p.finalized === 1) finalized++;
          if (p.synced === 1) synced++;
        });

        setStats({
          activeEmployees: active,
          totalEmployees: employees.length,
          currentPayrollMonth: `${curYear}년 ${curMonth}월`,
          totalMonthlyPay: monthlyPay,
          finalizedCount: finalized,
          syncedCount: synced
        });

        // 최근 5개 월의 결산 데이터를 가공해서 보여주거나 임시 매핑
        setRecentSheets([
          { year: curYear, month: curMonth, total: monthlyPay, finalized: finalized > 0 ? '확정' : '임시', synced: synced > 0 ? '동기화 완료' : '미동기화' }
        ]);

        setLoading(false);
      } catch (err) {
        console.error('Dash data fetch err:', err);
        setLoading(false);
      }
    }
    
    fetchDashboardData();
  }, []);

  const fmt = (num) => Number(num || 0).toLocaleString('ko-KR');

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">📊 급여관리 대시보드</h1>
          <p className="page-subtitle">제일환경(주) 급여 대장 및 명세서 현황을 한눈에 모니터링합니다.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Link href="/payroll" className="btn btn-primary">💰 급여 입력하러 가기</Link>
          <Link href="/config" className="btn btn-secondary">⚙️ 시스템 설정</Link>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', fontSize: '1.2rem', color: 'var(--secondary-color)' }}>
          대시보드 데이터를 불러오고 있습니다...
        </div>
      ) : (
        <>
          {/* 통계 카드 그리드 */}
          <div className="dashboard-grid">
            <div className="dashboard-card">
              <span className="card-title">👥 재직 사원수</span>
              <div className="card-value">{stats.activeEmployees} 명</div>
              <span className="card-desc">등록된 총 사원: {stats.totalEmployees}명</span>
            </div>
            
            <div className="dashboard-card">
              <span className="card-title">📅 당월 귀속급여 ({stats.currentPayrollMonth})</span>
              <div className="card-value" style={{ color: 'var(--primary-accent)' }}>
                {fmt(stats.totalMonthlyPay)} 원
              </div>
              <span className="card-desc">실수령액 합산액</span>
            </div>
            
            <div className="dashboard-card">
              <span className="card-title">🔒 급여대장 확정 현황</span>
              <div className="card-value">
                {stats.finalizedCount > 0 ? (
                  <span style={{ color: 'var(--success)' }}>확정 완료</span>
                ) : (
                  <span style={{ color: 'var(--warning)' }}>작업 중</span>
                )}
              </div>
              <span className="card-desc">확정 사원수: {stats.finalizedCount}명</span>
            </div>

            <div className="dashboard-card">
              <span className="card-title">☁️ 구글 시트 동기화</span>
              <div className="card-value">
                {stats.syncedCount > 0 ? (
                  <span style={{ color: 'var(--success)' }}>동기화 완료</span>
                ) : (
                  <span style={{ color: 'var(--danger)' }}>미동기화</span>
                )}
              </div>
              <span className="card-desc">백업 완료 사원수: {stats.syncedCount}명</span>
            </div>
          </div>

          {/* 최근 급여 작업 이력 테이블 */}
          <div style={{ marginTop: '2.5rem' }}>
            <h2 style={{ fontFamily: 'Outfit', fontSize: '1.5rem', fontWeight: 600, marginBottom: '1rem' }}>
              📅 최근 급여대장 요약
            </h2>
            
            <div className="table-container">
              <table className="premium-table">
                <thead>
                  <tr>
                    <th>지급 귀속년월</th>
                    <th>총 지급 실수령액</th>
                    <th>상태</th>
                    <th>구글 시트 백업</th>
                    <th>작업하기</th>
                  </tr>
                </thead>
                <tbody>
                  {recentSheets.map((sheet, idx) => (
                    <tr key={idx}>
                      <td style={{ fontWeight: 600, color: 'var(--primary-color)' }}>
                        {sheet.year}년 {sheet.month}월
                      </td>
                      <td style={{ fontWeight: 500 }}>{fmt(sheet.total)} 원</td>
                      <td>
                        <span className={`badge ${sheet.finalized === '확정' ? 'badge-success' : 'badge-warning'}`}>
                          {sheet.finalized}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${sheet.synced === '동기화 완료' ? 'badge-success' : 'badge-danger'}`}>
                          {sheet.synced}
                        </span>
                      </td>
                      <td>
                        <Link href={`/payroll?year=${sheet.year}&month=${sheet.month}`} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>
                          상세보기
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
