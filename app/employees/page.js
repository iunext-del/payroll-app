'use client';

import { useState, useEffect } from 'react';

export default function EmployeesManager() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // 'create' | 'edit'
  
  const [formData, setFormData] = useState({
    id: '',
    name: '',
    department: '',
    position: '',
    email: '',
    birth_date: '',
    resident_id: '',
    bank_name: '',
    account_number: '',
    dependents_count: 1,
    exclude_insurance: 0
  });

  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchEmployees();
  }, []);

  async function fetchEmployees() {
    try {
      const res = await fetch('/api/employees');
      const data = await res.json();
      if (data.success) {
        setEmployees(data.data || []);
      } else {
        showAlert('danger', data.error);
      }
      setLoading(false);
    } catch (err) {
      console.error(err);
      showAlert('danger', '사원 목록 로드에 실패했습니다.');
      setLoading(false);
    }
  }

  function showAlert(type, text) {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  }

  function handleInputChange(e) {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (checked ? 1 : 0) : value
    }));
  }

  function openCreateModal() {
    setModalMode('create');
    setFormData({
      id: `emp_${Math.random().toString(36).substr(2, 9)}`, // 임시 ID 발급
      name: '',
      department: '',
      position: '',
      email: '',
      birth_date: '',
      resident_id: '',
      bank_name: '',
      account_number: '',
      dependents_count: 1,
      exclude_insurance: 0
    });
    setIsModalOpen(true);
  }

  function openEditModal(emp) {
    setModalMode('edit');
    setFormData({
      id: emp.id,
      name: emp.name,
      department: emp.department || '',
      position: emp.position || '',
      email: emp.email || '',
      birth_date: emp.birth_date || '',
      resident_id: emp.resident_id || '',
      bank_name: emp.bank_name || '',
      account_number: emp.account_number || '',
      dependents_count: emp.dependents_count || 1,
      exclude_insurance: emp.exclude_insurance || 0
    });
    setIsModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const url = modalMode === 'create' ? '/api/employees' : `/api/employees/${formData.id}`;
      const method = modalMode === 'create' ? 'POST' : 'PUT';
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      
      const data = await res.json();
      if (data.success) {
        showAlert('success', data.message);
        setIsModalOpen(false);
        fetchEmployees();
      } else {
        showAlert('danger', data.error);
      }
    } catch (err) {
      console.error(err);
      showAlert('danger', '작업 도중 오류가 발생했습니다.');
    }
  }

  async function handleDelete(id, name) {
    if (!confirm(`정말로 ${name} 사원을 삭제하시겠습니까?\n삭제 시 해당 사원의 급여대장 내역도 함께 모두 영구 삭제됩니다.`)) {
      return;
    }
    
    try {
      const res = await fetch(`/api/employees/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        showAlert('success', data.message);
        fetchEmployees();
      } else {
        showAlert('danger', data.error);
      }
    } catch (err) {
      console.error(err);
      showAlert('danger', '사원 삭제 중 오류가 발생했습니다.');
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">👥 사원 관리</h1>
          <p className="page-subtitle">급여 이체 대상 사원의 인사정보와 계좌, 공제 설정을 관리합니다.</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>
          ➕ 신규 사원 등록
        </button>
      </div>

      {/* 알림 메시지 배너 */}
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
          사원 정보를 불러오는 중입니다...
        </div>
      ) : (
        <div className="table-container">
          <table className="premium-table">
            <thead>
              <tr>
                <th>사원ID</th>
                <th>성명</th>
                <th>부서</th>
                <th>직책</th>
                <th>주민등록번호</th>
                <th>급여지급은행</th>
                <th>계좌번호</th>
                <th>부양가족수</th>
                <th>4대보험</th>
                <th>관리</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => (
                <tr key={emp.id}>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>{emp.id}</td>
                  <td style={{ fontWeight: 600, color: 'var(--primary-color)' }}>{emp.name}</td>
                  <td>{emp.department || '-'}</td>
                  <td>{emp.position || '-'}</td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>{emp.resident_id}</td>
                  <td>{emp.bank_name}</td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>{emp.account_number}</td>
                  <td style={{ textAlign: 'center' }}>{emp.dependents_count} 명</td>
                  <td>
                    <span className={`badge ${emp.exclude_insurance === 1 ? 'badge-danger' : 'badge-success'}`}>
                      {emp.exclude_insurance === 1 ? '계산 제외' : '자동 계산'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }} onClick={() => openEditModal(emp)}>
                        수정
                      </button>
                      <button className="btn btn-danger" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }} onClick={() => handleDelete(emp.id, emp.name)}>
                        삭제
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {employees.length === 0 && (
                <tr>
                  <td colSpan="10" style={{ textAlign: 'center', padding: '3rem', color: 'var(--secondary-color)' }}>
                    등록된 사원이 없습니다. 상단의 버튼을 통해 신규 사원을 추가해 주세요.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* 등록 및 수정 팝업 모달 */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2 style={{ fontFamily: 'Outfit', fontSize: '1.25rem', fontWeight: 700 }}>
                {modalMode === 'create' ? '➕ 신규 사원 등록' : '✏️ 사원 정보 수정'}
              </h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--secondary-color)' }}
              >
                &times;
              </button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label>사원 고유 ID</label>
                    <input 
                      type="text" 
                      name="id" 
                      className="form-control" 
                      value={formData.id} 
                      onChange={handleInputChange} 
                      disabled={modalMode === 'edit'}
                      required 
                    />
                  </div>
                  
                  <div className="form-group">
                    <label>성명</label>
                    <input 
                      type="text" 
                      name="name" 
                      className="form-control" 
                      value={formData.name} 
                      onChange={handleInputChange} 
                      required 
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label>부서</label>
                    <input 
                      type="text" 
                      name="department" 
                      className="form-control" 
                      value={formData.department} 
                      onChange={handleInputChange} 
                    />
                  </div>
                  
                  <div className="form-group">
                    <label>직책</label>
                    <input 
                      type="text" 
                      name="position" 
                      className="form-control" 
                      value={formData.position} 
                      onChange={handleInputChange} 
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label>이메일 주소 (명세서 발송용)</label>
                    <input 
                      type="email" 
                      name="email" 
                      className="form-control" 
                      value={formData.email} 
                      onChange={handleInputChange} 
                      required 
                    />
                  </div>
                  
                  <div className="form-group">
                    <label>생년월일 (YYYY-MM-DD)</label>
                    <input 
                      type="text" 
                      name="birth_date" 
                      className="form-control" 
                      placeholder="1980-01-01"
                      value={formData.birth_date} 
                      onChange={handleInputChange} 
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>주민등록번호 (AES-256 암호화 저장됨)</label>
                  <input 
                    type="text" 
                    name="resident_id" 
                    className="form-control" 
                    placeholder="800101-1234567"
                    value={formData.resident_id} 
                    onChange={handleInputChange} 
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '0.8fr 1.2fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label>급여 은행명</label>
                    <input 
                      type="text" 
                      name="bank_name" 
                      className="form-control" 
                      placeholder="신한은행"
                      value={formData.bank_name} 
                      onChange={handleInputChange} 
                    />
                  </div>
                  
                  <div className="form-group">
                    <label>계좌번호 (AES-256 암호화 저장됨)</label>
                    <input 
                      type="text" 
                      name="account_number" 
                      className="form-control" 
                      placeholder="110-379-516031"
                      value={formData.account_number} 
                      onChange={handleInputChange} 
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', alignItems: 'center', marginTop: '0.5rem' }}>
                  <div className="form-group">
                    <label>부양가족수 (본인 포함)</label>
                    <input 
                      type="number" 
                      name="dependents_count" 
                      className="form-control" 
                      min="1"
                      value={formData.dependents_count} 
                      onChange={handleInputChange} 
                    />
                  </div>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '1.2rem' }}>
                    <input 
                      type="checkbox" 
                      id="exclude_insurance" 
                      name="exclude_insurance" 
                      checked={formData.exclude_insurance === 1} 
                      onChange={handleInputChange}
                      style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                    />
                    <label htmlFor="exclude_insurance" style={{ cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600 }}>
                      4대보험 자동계산 제외
                    </label>
                  </div>
                </div>
              </div>
              
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>
                  취소
                </button>
                <button type="submit" className="btn btn-primary">
                  {modalMode === 'create' ? '등록하기' : '수정완료'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
