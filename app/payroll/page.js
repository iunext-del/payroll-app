'use client';

import { useState, useEffect } from 'react';

export default function PayrollSheet() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  
  const [records, setRecords] = useState([]);
  const [labels, setLabels] = useState({});
  const [activeColumns, setActiveColumns] = useState({ taxables: [], nontaxables: [] });
  
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [selectedEmployees, setSelectedEmployees] = useState([]);

  // 명세서 보기 모달 관련
  const [isPayslipOpen, setIsPayslipOpen] = useState(false);
  const [selectedPayslipRecord, setSelectedPayslipRecord] = useState(null);

  useEffect(() => {
    fetchLabelsAndPayroll();
  }, [year, month]);

  function showAlert(type, text) {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4500);
  }

  // 설정된 라벨과 급여 기록 조회
  async function fetchLabelsAndPayroll() {
    setLoading(true);
    try {
      // 1. 라벨 조회
      const configRes = await fetch('/api/config');
      const configData = await configRes.json();
      const configMap = configData.data || {};
      
      const labelMap = {};
      const activeTax = [];
      const activeNonTax = [];
      
      // 과세 라벨 파싱 (과세_X 형태가 아닌 커스텀 라벨만 액티브 칼럼으로 분류)
      for (let i = 1; i <= 20; i++) {
        const key = `label_taxable_${i}`;
        const val = configMap[key] || `과세_${i}`;
        labelMap[key] = val;
        
        if (configMap[key] && !val.startsWith('과세_')) {
          activeTax.push({ key: `taxable_${i}`, label: val });
        }
      }
      // 만약 하나도 세팅 안되어 있으면 기본 과세_1 노출
      if (activeTax.length === 0) activeTax.push({ key: 'taxable_1', label: '과세_1(기본급)' });

      // 비과세 라벨 파싱
      for (let i = 1; i <= 14; i++) {
        const key = `label_nontaxable_${i}`;
        const val = configMap[key] || `비과세_${i}`;
        labelMap[key] = val;
        
        if (configMap[key] && !val.startsWith('비과세_')) {
          activeNonTax.push({ key: `nontaxable_${i}`, label: val });
        }
      }
      if (activeNonTax.length === 0) activeNonTax.push({ key: 'nontaxable_1', label: '비과세_1(식대)' });

      setLabels(labelMap);
      setActiveColumns({ taxables: activeTax, nontaxables: activeNonTax });

      // 2. 급여대장 데이터 조회
      const payrollRes = await fetch(`/api/payroll?year=${year}&month=${month}`);
      const payrollData = await payrollRes.json();
      if (payrollData.success) {
        setRecords(payrollData.data || []);
        setSelectedEmployees([]); // 귀속월 변경 시 선택 리스트 초기화
      } else {
        showAlert('danger', payrollData.error);
      }
      setLoading(false);
    } catch (err) {
      console.error(err);
      showAlert('danger', '급여 대장 정보를 조회하는데 실패했습니다.');
      setLoading(false);
    }
  }

  // 테이블 내 입력창 변경 핸들링
  function handleCellChange(empId, field, val) {
    setRecords(prev => prev.map(rec => {
      if (rec.employee_id === empId) {
        return {
          ...rec,
          [field]: Math.max(0, parseInt(val, 10) || 0)
        };
      }
      return rec;
    }));
  }

  // 급여 저장(임시저장) 및 확정 처리
  async function handleSaveOrFinalize(actionType) {
    if (actionType === 'finalize' && !confirm('급여대장을 최종 확정하시겠습니까? 확정 후에는 데이터를 수정할 수 없으며, 구글 시트 백업 및 이체 파일 생성이 가능합니다.')) {
      return;
    }
    
    setLoading(true);
    try {
      const res = await fetch('/api/payroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          year,
          month,
          action: actionType,
          records
        })
      });
      
      const data = await res.json();
      if (data.success) {
        showAlert('success', data.message);
        fetchLabelsAndPayroll();
      } else {
        showAlert('danger', data.error);
        setLoading(false);
      }
    } catch (err) {
      console.error(err);
      showAlert('danger', '저장 중 서버 예외가 발생했습니다.');
      setLoading(false);
    }
  }

  // 구글 스프레드시트 동기화 백업
  async function handleGoogleSheetsSync() {
    setLoading(true);
    try {
      const res = await fetch('/api/payroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          year,
          month,
          action: 'sync'
        })
      });
      const data = await res.json();
      if (data.success) {
        showAlert('success', data.message);
        fetchLabelsAndPayroll();
      } else {
        showAlert('danger', data.error);
        setLoading(false);
      }
    } catch (err) {
      console.error(err);
      showAlert('danger', '구글 시트 백업 중 오류가 발생했습니다.');
      setLoading(false);
    }
  }

  // 신한은행 대량이체 파일 다운로드 트리거
  function handleDownloadTransfer(type) {
    const url = `/api/transfer?year=${year}&month=${month}&type=${type}`;
    window.open(url, '_blank');
  }

  // 선택된 사원들에게 급여명세서 메일 일괄 발송
  async function handleSendEmailPayslips() {
    if (selectedEmployees.length === 0) {
      alert('이메일을 발송할 사원을 왼쪽 체크박스로 선택해 주세요.');
      return;
    }
    
    if (!confirm(`선택된 ${selectedEmployees.length}명의 사원에게 급여명세서 이메일을 발송하시겠습니까?`)) {
      return;
    }
    
    setLoading(true);
    try {
      const res = await fetch('/api/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          year,
          month,
          employeeIds: selectedEmployees
        })
      });
      
      const data = await res.json();
      if (data.success) {
        showAlert('success', data.message);
      } else {
        showAlert('danger', data.error);
      }
      setLoading(false);
    } catch (err) {
      console.error(err);
      showAlert('danger', '이메일 일괄 전송 중 오류가 발생했습니다.');
      setLoading(false);
    }
  }

  // 명세서 인쇄 창 및 팝업 띄우기
  function openPayslipPreview(rec) {
    setSelectedPayslipRecord(rec);
    setIsPayslipOpen(true);
  }

  // window.print()를 활용한 프린터 인쇄
  function handlePrintPayslip() {
    const printContent = document.getElementById('payslip-print-area').innerHTML;
    const originalContent = document.body.innerHTML;
    
    // 임시 인쇄 팝업 창 생성 및 인쇄 실행
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
      <head>
        <title>급여명세서 인쇄</title>
        <style>
          body { font-family: sans-serif; padding: 40px; background: #fff; }
          .print-btn-group { display: none; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; }
          th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
          th { background: #f2f2f2; }
          .center { text-align: center; }
          .right { text-align: right; }
          .total-box { margin-top: 20px; padding: 15px; border: 2px dashed #000; text-align: center; font-size: 1.2rem; font-weight: bold; }
        </style>
      </head>
      <body>
        ${printContent}
        <script>
          window.onload = function() {
            window.print();
            window.close();
          }
        </script>
      </body>
      </html>
    `);
    printWindow.document.close();
  }

  // 체크박스 제어
  function handleSelectAll(e) {
    if (e.target.checked) {
      setSelectedEmployees(records.map(r => r.employee_id));
    } else {
      setSelectedEmployees([]);
    }
  }

  function handleSelectRow(empId, checked) {
    if (checked) {
      setSelectedEmployees(prev => [...prev, empId]);
    } else {
      setSelectedEmployees(prev => prev.filter(id => id !== empId));
    }
  }

  const fmt = (num) => Number(num || 0).toLocaleString('ko-KR');

  // 대장 확정 여부 파악
  const isAllFinalized = records.length > 0 && records.every(r => r.finalized === 1);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">💰 급여 입력 및 계산대장</h1>
          <p className="page-subtitle">귀속월을 선택하고 각 사원의 수당을 입력하여 세금 및 실지급액을 자동 계산·관리합니다.</p>
        </div>
        
        {/* 귀속월 선택기 */}
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', backgroundColor: 'var(--bg-card)', padding: '0.5rem 1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
          <select 
            className="form-control" 
            style={{ width: '100px', padding: '0.4rem' }}
            value={year}
            onChange={(e) => setYear(parseInt(e.target.value, 10))}
          >
            {Array.from({ length: 15 }, (_, i) => 2020 + i).map(y => (
              <option key={y} value={y}>{y}년</option>
            ))}
          </select>
          <select 
            className="form-control" 
            style={{ width: '80px', padding: '0.4rem' }}
            value={month}
            onChange={(e) => setMonth(parseInt(e.target.value, 10))}
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
              <option key={m} value={m}>{m}월</option>
            ))}
          </select>
        </div>
      </div>

      {/* 알림 배너 */}
      {message.text && (
        <div style={{
          padding: '1rem',
          borderRadius: 'var(--radius-sm)',
          marginBottom: '1.5rem',
          fontWeight: 600,
          backgroundColor: message.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
          color: message.type === 'success' ? 'var(--success)' : 'var(--danger)',
          border: `1px solid ${message.type === 'success' ? 'var(--success)' : 'var(--danger)'}`
        }}>
          {message.text}
        </div>
      )}

      {/* 작업 컨트롤 바 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-secondary" 
            onClick={() => handleSaveOrFinalize('save')}
            disabled={loading || isAllFinalized}
          >
            💾 임시 저장 & 계산
          </button>
          <button 
            className="btn btn-primary" 
            style={{ backgroundColor: 'var(--success)' }}
            onClick={() => handleSaveOrFinalize('finalize')}
            disabled={loading || isAllFinalized || records.length === 0}
          >
            🔒 급여대장 최종 확정
          </button>
        </div>

        {/* 확정 시에만 열리는 부가 연동 메뉴 */}
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-secondary" 
            onClick={handleSendEmailPayslips}
            disabled={loading || selectedEmployees.length === 0}
          >
            ✉️ 명세서 메일 발송 ({selectedEmployees.length}명)
          </button>
          
          <button 
            className="btn btn-secondary" 
            onClick={handleGoogleSheetsSync}
            disabled={loading || !isAllFinalized}
          >
            ☁️ 구글 시트 백업
          </button>

          <div style={{ display: 'relative' }}>
            <button 
              className="btn btn-secondary" 
              onClick={() => handleDownloadTransfer('salary')}
              disabled={!isAllFinalized}
            >
              🏦 급여 이체 파일 (.txt)
            </button>
            <button 
              className="btn btn-secondary" 
              style={{ marginLeft: '0.25rem' }}
              onClick={() => handleDownloadTransfer('meal')}
              disabled={!isAllFinalized}
            >
              🍱 식대 이체 파일 (.txt)
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '5rem', fontSize: '1.2rem', color: 'var(--secondary-color)' }}>
          급여대장 로딩 중...
        </div>
      ) : (
        <div className="table-container" style={{ maxHeight: '65vh', overflowY: 'auto' }}>
          <table className="premium-table">
            <thead style={{ position: 'sticky', top: 0, zIndex: 5 }}>
              <tr>
                <th style={{ width: '40px' }}>
                  <input 
                    type="checkbox" 
                    onChange={handleSelectAll} 
                    checked={records.length > 0 && selectedEmployees.length === records.length}
                  />
                </th>
                <th>성명</th>
                <th>부서/직책</th>
                
                {/* 액티브 과세 수당 칼럼 출력 */}
                {activeColumns.taxables.map(col => (
                  <th key={col.key} style={{ color: 'var(--primary-accent)' }}>{col.label}</th>
                ))}
                
                {/* 액티브 비과세 수당 칼럼 출력 */}
                {activeColumns.nontaxables.map(col => (
                  <th key={col.key} style={{ color: 'var(--success)' }}>{col.label}</th>
                ))}

                <th style={{ borderLeft: '2px solid var(--border-color)', fontWeight: 700 }}>지급총액</th>
                <th>국민연금</th>
                <th>건강보험</th>
                <th>장기요양</th>
                <th>고용보험</th>
                <th>소득세</th>
                <th>지방소득세</th>
                <th style={{ fontWeight: 700 }}>공제총액</th>
                <th style={{ fontWeight: 700, color: 'var(--primary-accent)' }}>차인지급액</th>
                <th>명세서</th>
              </tr>
            </thead>
            <tbody>
              {records.map((rec) => {
                const totalPay = rec.total_taxable + rec.total_non_taxable;
                const isSelected = selectedEmployees.includes(rec.employee_id);
                
                return (
                  <tr key={rec.employee_id} style={{ backgroundColor: isAllFinalized ? 'rgba(248, 250, 252, 0.5)' : 'inherit' }}>
                    <td>
                      <input 
                        type="checkbox" 
                        checked={isSelected}
                        onChange={(e) => handleSelectRow(rec.employee_id, e.target.checked)}
                      />
                    </td>
                    <td style={{ fontWeight: 600, color: 'var(--primary-color)' }}>{rec.employee_name}</td>
                    <td style={{ fontSize: '0.8rem' }}>{rec.department} / {rec.position}</td>
                    
                    {/* 과세 항목 입력창 */}
                    {activeColumns.taxables.map(col => (
                      <td key={col.key}>
                        <input 
                          type="number"
                          className="form-control"
                          style={{ width: '90px', padding: '0.25rem 0.5rem', textAlign: 'right', fontSize: '0.85rem' }}
                          value={rec[col.key] || 0}
                          onChange={(e) => handleCellChange(rec.employee_id, col.key, e.target.value)}
                          disabled={isAllFinalized}
                        />
                      </td>
                    ))}

                    {/* 비과세 항목 입력창 */}
                    {activeColumns.nontaxables.map(col => (
                      <td key={col.key}>
                        <input 
                          type="number"
                          className="form-control"
                          style={{ width: '90px', padding: '0.25rem 0.5rem', textAlign: 'right', fontSize: '0.85rem' }}
                          value={rec[col.key] || 0}
                          onChange={(e) => handleCellChange(rec.employee_id, col.key, e.target.value)}
                          disabled={isAllFinalized}
                        />
                      </td>
                    ))}

                    {/* 계산 결과 노출 */}
                    <td style={{ borderLeft: '2px solid var(--border-color)', fontWeight: 600, textAlign: 'right' }}>
                      {fmt(totalPay)}
                    </td>
                    <td style={{ textAlign: 'right', color: 'var(--secondary-color)' }}>{fmt(rec.national_pension)}</td>
                    <td style={{ textAlign: 'right', color: 'var(--secondary-color)' }}>{fmt(rec.health_insurance)}</td>
                    <td style={{ textAlign: 'right', color: 'var(--secondary-color)' }}>{fmt(rec.long_term_care)}</td>
                    <td style={{ textAlign: 'right', color: 'var(--secondary-color)' }}>{fmt(rec.employment_insurance)}</td>
                    <td style={{ textAlign: 'right', color: 'var(--secondary-color)' }}>{fmt(rec.income_tax)}</td>
                    <td style={{ textAlign: 'right', color: 'var(--secondary-color)' }}>{fmt(rec.local_income_tax)}</td>
                    <td style={{ fontWeight: 600, textAlign: 'right', color: 'var(--danger)' }}>{fmt(rec.total_deductions)}</td>
                    <td style={{ fontWeight: 700, textAlign: 'right', color: 'var(--primary-accent)' }}>{fmt(rec.net_pay)}</td>
                    <td>
                      <button 
                        className="btn btn-secondary" 
                        style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                        onClick={() => openPayslipPreview(rec)}
                      >
                        🔍 조회
                      </button>
                    </td>
                  </tr>
                );
              })}
              {records.length === 0 && (
                <tr>
                  <td colSpan={10 + activeColumns.taxables.length + activeColumns.nontaxables.length} style={{ textAlign: 'center', padding: '3rem', color: 'var(--secondary-color)' }}>
                    급여대장을 생성할 사원 정보가 존재하지 않습니다. 먼저 [사원 관리]에서 사원을 등록하거나 [설정]에서 기존 엑셀 대장을 업로드해 주세요.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* 명세서 팝업 미리보기 모달 */}
      {isPayslipOpen && selectedPayslipRecord && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h2 style={{ fontFamily: 'Outfit', fontSize: '1.2rem', fontWeight: 700 }}>급여명세서 미리보기</h2>
              <button onClick={() => setIsPayslipOpen(false)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer' }}>&times;</button>
            </div>
            
            <div className="modal-body" id="payslip-print-area">
              <div style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '1.5rem', backgroundColor: '#fff', color: '#000' }}>
                <h2 style={{ textAlign: 'center', margin: '0 0 1rem 0', letterSpacing: '4px' }}>급여명세서</h2>
                <div style={{ textAlign: 'center', fontSize: '0.9rem', color: '#555', marginBottom: '1.5rem' }}>
                  {year}년 {month}월 귀속 급여지급분
                </div>
                
                <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '1.5rem' }}>
                  <tbody>
                    <tr>
                      <td style={{ border: '1px solid #ccc', padding: '6px', fontWeight: 'bold', background: '#f5f5f5', width: '20%' }}>성 명</td>
                      <td style={{ border: '1px solid #ccc', padding: '6px', width: '30%' }}>{selectedPayslipRecord.employee_name}</td>
                      <td style={{ border: '1px solid #ccc', padding: '6px', fontWeight: 'bold', background: '#f5f5f5', width: '20%' }}>부 서</td>
                      <td style={{ border: '1px solid #ccc', padding: '6px' }}>{selectedPayslipRecord.department || '-'}</td>
                    </tr>
                    <tr>
                      <td style={{ border: '1px solid #ccc', padding: '6px', fontWeight: 'bold', background: '#f5f5f5' }}>직 책</td>
                      <td style={{ border: '1px solid #ccc', padding: '6px' }}>{selectedPayslipRecord.position || '-'}</td>
                      <td style={{ border: '1px solid #ccc', padding: '6px', fontWeight: 'bold', background: '#f5f5f5' }}>지급일자</td>
                      <td style={{ border: '1px solid #ccc', padding: '6px' }}>{selectedPayslipRecord.payment_date || '-'}</td>
                    </tr>
                  </tbody>
                </table>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '1.5rem' }}>
                  {/* 지급 항목 내역 */}
                  <div>
                    <h4 style={{ margin: '0 0 0.5rem 0' }}>■ 지급 내역</h4>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr style={{ background: '#f5f5f5' }}>
                          <th style={{ border: '1px solid #ccc', padding: '6px', fontSize: '0.85rem' }}>항목명</th>
                          <th style={{ border: '1px solid #ccc', padding: '6px', fontSize: '0.85rem', textAlign: 'right' }}>금액</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeColumns.taxables.map(col => {
                          const amt = selectedPayslipRecord[col.key];
                          if (!amt) return null;
                          return (
                            <tr key={col.key}>
                              <td style={{ border: '1px solid #ccc', padding: '6px', fontSize: '0.85rem' }}>{col.label}</td>
                              <td style={{ border: '1px solid #ccc', padding: '6px', fontSize: '0.85rem', textAlign: 'right' }}>{fmt(amt)} 원</td>
                            </tr>
                          );
                        })}
                        {activeColumns.nontaxables.map(col => {
                          const amt = selectedPayslipRecord[col.key];
                          if (!amt) return null;
                          return (
                            <tr key={col.key}>
                              <td style={{ border: '1px solid #ccc', padding: '6px', fontSize: '0.85rem' }}>{col.label}</td>
                              <td style={{ border: '1px solid #ccc', padding: '6px', fontSize: '0.85rem', textAlign: 'right' }}>{fmt(amt)} 원</td>
                            </tr>
                          );
                        })}
                        <tr style={{ fontWeight: 'bold', background: '#fafafa' }}>
                          <td style={{ border: '1px solid #ccc', padding: '6px', fontSize: '0.85rem' }}>지급 총액</td>
                          <td style={{ border: '1px solid #ccc', padding: '6px', fontSize: '0.85rem', textAlign: 'right' }}>
                            {fmt(selectedPayslipRecord.total_taxable + selectedPayslipRecord.total_non_taxable)} 원
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* 공제 항목 내역 */}
                  <div>
                    <h4 style={{ margin: '0 0 0.5rem 0' }}>■ 공제 내역</h4>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr style={{ background: '#f5f5f5' }}>
                          <th style={{ border: '1px solid #ccc', padding: '6px', fontSize: '0.85rem' }}>항목명</th>
                          <th style={{ border: '1px solid #ccc', padding: '6px', fontSize: '0.85rem', textAlign: 'right' }}>금액</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          { label: '국민연금', amount: selectedPayslipRecord.national_pension },
                          { label: '건강보험', amount: selectedPayslipRecord.health_insurance },
                          { label: '장기요양', amount: selectedPayslipRecord.long_term_care },
                          { label: '고용보험', amount: selectedPayslipRecord.employment_insurance },
                          { label: '소득세', amount: selectedPayslipRecord.income_tax },
                          { label: '지방소득세', amount: selectedPayslipRecord.local_income_tax }
                        ].map((item, idx) => {
                          if (!item.amount) return null;
                          return (
                            <tr key={idx}>
                              <td style={{ border: '1px solid #ccc', padding: '6px', fontSize: '0.85rem' }}>{item.label}</td>
                              <td style={{ border: '1px solid #ccc', padding: '6px', fontSize: '0.85rem', textAlign: 'right' }}>{fmt(item.amount)} 원</td>
                            </tr>
                          );
                        })}
                        <tr style={{ fontWeight: 'bold', background: '#fafafa' }}>
                          <td style={{ border: '1px solid #ccc', padding: '6px', fontSize: '0.85rem' }}>공제 총액</td>
                          <td style={{ border: '1px solid #ccc', padding: '6px', fontSize: '0.85rem', textAlign: 'right' }}>
                            {fmt(selectedPayslipRecord.total_deductions)} 원
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="total-box">
                  차인지급액 (실제 수령액): &nbsp; {fmt(selectedPayslipRecord.net_pay)} 원
                </div>
              </div>
            </div>
            
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setIsPayslipOpen(false)}>닫기</button>
              <button className="btn btn-primary" onClick={handlePrintPayslip}>🖨️ 명세서 인쇄 (PDF 저장)</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
