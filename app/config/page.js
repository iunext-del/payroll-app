'use client';

import { useState, useEffect } from 'react';

export default function ConfigPanel() {
  const [activeTab, setActiveTab] = useState('migration'); // 'migration' | 'labels' | 'credentials'
  
  // 1. 엑셀 마이그레이션 상태
  const [excelFile, setExcelFile] = useState(null);
  const [migrateResult, setMigrateResult] = useState('');
  const [migrating, setMigrating] = useState(false);

  // 2. 급여 항목 라벨 설정 상태 (과세 1~20, 비과세 1~14)
  const [labels, setLabels] = useState({});

  // 3. SMTP 및 구글 연동 상태
  const [credentials, setCredentials] = useState({
    smtp_host: '',
    smtp_port: '587',
    smtp_user: '',
    smtp_pass: '',
    smtp_from: '',
    google_sheet_id: ''
  });

  const [message, setMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchConfigs();
  }, []);

  async function fetchConfigs() {
    try {
      const res = await fetch('/api/config');
      const data = await res.json();
      if (data.success) {
        const configData = data.data || {};
        
        // 라벨 값 세팅
        const labelMap = {};
        for (let i = 1; i <= 20; i++) {
          labelMap[`label_taxable_${i}`] = configData[`label_taxable_${i}`] || `과세_${i}`;
        }
        for (let i = 1; i <= 14; i++) {
          labelMap[`label_nontaxable_${i}`] = configData[`label_nontaxable_${i}`] || `비과세_${i}`;
        }
        setLabels(labelMap);

        // 연동 정보 세팅
        setCredentials({
          smtp_host: configData.smtp_host || '',
          smtp_port: configData.smtp_port || '587',
          smtp_user: configData.smtp_user || '',
          smtp_pass: configData.smtp_pass || '',
          smtp_from: configData.smtp_from || '',
          google_sheet_id: configData.google_sheet_id || ''
        });
      }
      setLoading(false);
    } catch (err) {
      console.error(err);
      showAlert('danger', '설정을 불러오는데 실패했습니다.');
      setLoading(false);
    }
  }

  function showAlert(type, text) {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  }

  // 엑셀 업로드 처리
  async function handleMigrationSubmit(e) {
    e.preventDefault();
    if (!excelFile) {
      showAlert('danger', '업로드할 엑셀 파일을 선택해 주세요.');
      return;
    }

    setMigrating(true);
    setMigrateResult('엑셀 파일을 파싱하는 중입니다. 사원 수와 누적 급여량에 따라 수 초가 걸릴 수 있습니다...');
    
    const formData = new FormData();
    formData.append('file', excelFile);

    try {
      const res = await fetch('/api/payroll/migrate', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (data.success) {
        showAlert('success', '마이그레이션 성공!');
        setMigrateResult(`✅ 마이그레이션 완료\n\n- 이식된 사원 수: ${data.employeeCount}명\n- 이식된 급여 누적 이력: ${data.salaryCount}건`);
      } else {
        showAlert('danger', data.error);
        setMigrateResult(`❌ 마이그레이션 실패\n\n에러 메시지: ${data.error}`);
      }
      setMigrating(false);
    } catch (err) {
      console.error(err);
      showAlert('danger', '엑셀 이식 중 오류가 발생했습니다.');
      setMigrating(false);
      setMigrateResult('❌ 서버와 연결할 수 없거나 요청 처리 중 알 수 없는 예외가 발생했습니다.');
    }
  }

  // 설정 저장 처리
  async function handleSaveConfigs(type) {
    const payload = type === 'labels' ? labels : credentials;
    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        showAlert('success', '설정이 정상적으로 저장되었습니다.');
      } else {
        showAlert('danger', data.error);
      }
    } catch (err) {
      console.error(err);
      showAlert('danger', '설정 저장 중 오류가 발생했습니다.');
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">⚙️ 시스템 환경 설정</h1>
          <p className="page-subtitle">엑셀 데이터 가져오기, 수당 항목 라벨링 및 서버 외부 연동 자격 증명을 설정합니다.</p>
        </div>
      </div>

      {/* 알림 메시지 */}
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

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', fontSize: '1.2rem', color: 'var(--secondary-color)' }}>
          설정 패널을 준비 중입니다...
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* 탭 네비게이션 */}
          <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
            <button 
              className={`btn ${activeTab === 'migration' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setActiveTab('migration')}
            >
              📥 기존 엑셀 가져오기
            </button>
            <button 
              className={`btn ${activeTab === 'labels' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setActiveTab('labels')}
            >
              🏷️ 급여 항목 라벨 설정
            </button>
            <button 
              className={`btn ${activeTab === 'credentials' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setActiveTab('credentials')}
            >
              ☁️ 연동 정보 (Email/Sheets)
            </button>
          </div>

          {/* 탭 1: 엑셀 파일 가져오기 */}
          {activeTab === 'migration' && (
            <div className="dashboard-card" style={{ gap: '1.5rem' }}>
              <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>📥 기존 급여대장 엑셀 (.xlsm) 이식</h3>
                <p style={{ color: 'var(--secondary-color)', fontSize: '0.85rem', marginTop: '0.25rem' }}>
                  기존에 사용하던 엑셀 급여 템플릿 파일을 업로드하면 사원 정보 및 수년 치의 과거 급여 입력 이력을 자동으로 DB에 밀어 넣습니다.
                </p>
              </div>

              <form onSubmit={handleMigrationSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="form-group">
                  <label>엑셀 파일 선택 (.xlsm)</label>
                  <input 
                    type="file" 
                    accept=".xlsm"
                    className="form-control"
                    onChange={(e) => setExcelFile(e.target.files[0])}
                    disabled={migrating}
                    required
                  />
                </div>
                <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }} disabled={migrating}>
                  {migrating ? '⏳ 데이터 이식 진행 중...' : '📥 마이그레이션 실행'}
                </button>
              </form>

              {migrateResult && (
                <div style={{
                  padding: '1.25rem',
                  backgroundColor: 'var(--bg-app)',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-color)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.9rem',
                  whiteSpace: 'pre-wrap',
                  color: 'var(--primary-color)'
                }}>
                  {migrateResult}
                </div>
              )}
            </div>
          )}

          {/* 탭 2: 급여 항목 라벨 설정 */}
          {activeTab === 'labels' && (
            <div className="dashboard-card" style={{ gap: '1.5rem' }}>
              <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>🏷️ 급여 항목 화면 표시 라벨 설정</h3>
                  <p style={{ color: 'var(--secondary-color)', fontSize: '0.85rem', marginTop: '0.25rem' }}>
                    엑셀의 과세 1~20, 비과세 1~14 컬럼을 웹 앱 화면에 어떤 이름으로 표시할지 설정합니다 (예: 과세1 → 기본급, 비과세1 → 식대).
                  </p>
                </div>
                <button className="btn btn-primary" onClick={() => handleSaveConfigs('labels')}>
                  💾 라벨 설정 저장
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                {/* 과세 항목 20개 */}
                <div>
                  <h4 style={{ fontWeight: 600, color: 'var(--primary-accent)', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.25rem' }}>
                    과세 항목 (1 ~ 20)
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    {Array.from({ length: 20 }, (_, i) => i + 1).map((idx) => (
                      <div key={`taxable_${idx}`} className="form-group" style={{ marginBottom: '0.5rem' }}>
                        <label style={{ fontSize: '0.75rem' }}>과세_{idx} 라벨</label>
                        <input 
                          type="text"
                          className="form-control"
                          value={labels[`label_taxable_${idx}`] || ''}
                          onChange={(e) => setLabels(prev => ({ ...prev, [`label_taxable_${idx}`]: e.target.value }))}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* 비과세 항목 14개 */}
                <div>
                  <h4 style={{ fontWeight: 600, color: 'var(--success)', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.25rem' }}>
                    비과세 항목 (1 ~ 14)
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    {Array.from({ length: 14 }, (_, i) => i + 1).map((idx) => (
                      <div key={`nontaxable_${idx}`} className="form-group" style={{ marginBottom: '0.5rem' }}>
                        <label style={{ fontSize: '0.75rem' }}>비과세_{idx} 라벨</label>
                        <input 
                          type="text"
                          className="form-control"
                          value={labels[`label_nontaxable_${idx}`] || ''}
                          onChange={(e) => setLabels(prev => ({ ...prev, [`label_nontaxable_${idx}`]: e.target.value }))}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 탭 3: 연동 정보 설정 */}
          {activeTab === 'credentials' && (
            <div className="dashboard-card" style={{ gap: '1.5rem' }}>
              <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>☁️ 외부 서버 이메일 SMTP 및 구글 시트 백업 설정</h3>
                  <p style={{ color: 'var(--secondary-color)', fontSize: '0.85rem', marginTop: '0.25rem' }}>
                    이메일 명세서 일괄 발송용 SMTP 자격증명과 급여 이중 동기화 백업용 구글 스프레드시트 고유 ID를 관리합니다.
                  </p>
                </div>
                <button className="btn btn-primary" onClick={() => handleSaveConfigs('credentials')}>
                  💾 연동 설정 저장
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                
                {/* SMTP 설정 */}
                <div>
                  <h4 style={{ fontWeight: 600, color: 'var(--primary-accent)', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.25rem' }}>
                    이메일 발송 SMTP 서버 설정
                  </h4>
                  <div className="form-group">
                    <label>SMTP Host 주소</label>
                    <input 
                      type="text"
                      className="form-control"
                      placeholder="smtp.gmail.com"
                      value={credentials.smtp_host}
                      onChange={(e) => setCredentials(prev => ({ ...prev, smtp_host: e.target.value }))}
                    />
                  </div>
                  
                  <div className="form-group">
                    <label>SMTP 포트번호 (STARTTLS: 587 / SSL: 465)</label>
                    <input 
                      type="text"
                      className="form-control"
                      placeholder="587"
                      value={credentials.smtp_port}
                      onChange={(e) => setCredentials(prev => ({ ...prev, smtp_port: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label>SMTP 사용자 아이디 (이메일 주소)</label>
                    <input 
                      type="email"
                      className="form-control"
                      placeholder="your-email@gmail.com"
                      value={credentials.smtp_user}
                      onChange={(e) => setCredentials(prev => ({ ...prev, smtp_user: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label>SMTP 비밀번호 (또는 앱 전용 비밀번호)</label>
                    <input 
                      type="password"
                      className="form-control"
                      placeholder="••••••••••••••••"
                      value={credentials.smtp_pass}
                      onChange={(e) => setCredentials(prev => ({ ...prev, smtp_pass: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label>발송인 이메일 형식 (From)</label>
                    <input 
                      type="text"
                      className="form-control"
                      placeholder='제일환경 급여담당자 <your-email@gmail.com>'
                      value={credentials.smtp_from}
                      onChange={(e) => setCredentials(prev => ({ ...prev, smtp_from: e.target.value }))}
                    />
                  </div>
                </div>

                {/* 구글 시트 백업 설정 */}
                <div>
                  <h4 style={{ fontWeight: 600, color: 'var(--success)', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.25rem' }}>
                    구글 스프레드시트 연동 백업 설정
                  </h4>
                  <div className="form-group">
                    <label>구글 스프레드시트 고유 ID (Google Sheet ID)</label>
                    <input 
                      type="text"
                      className="form-control"
                      placeholder="1aBcDeFgHiJkLmNoPqRsTuVwXyZ"
                      value={credentials.google_sheet_id}
                      onChange={(e) => setCredentials(prev => ({ ...prev, google_sheet_id: e.target.value }))}
                    />
                    <span style={{ fontSize: '0.75rem', color: 'var(--secondary-color)' }}>
                      스프레드시트 URL 주소의 /d/ 와 /edit 사이에 있는 영문·숫자 조합 문자열입니다.
                    </span>
                  </div>

                  <div style={{
                    marginTop: '2rem',
                    padding: '1rem',
                    backgroundColor: 'rgba(37, 99, 235, 0.05)',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-color)',
                    fontSize: '0.85rem',
                    color: 'var(--secondary-color)',
                    lineHeight: '1.4'
                  }}>
                    <strong>💡 구글 스프레드시트 연동 팁:</strong><br/>
                    구글 시트 연동을 위해서는 서버의 서비스 계정 이메일(<code>.env.local</code>에 설정된 계정)에게 해당 스프레드시트에 대한 <strong>편집자 권한(공유)</strong>이 부여되어 있어야 합니다.
                  </div>
                </div>

              </div>
            </div>
          )}

        </div>
      )}
    </div>
  );
}
