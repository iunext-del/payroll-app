import { read, utils } from 'xlsx';
import { encrypt } from './crypto.js';
import { getDb } from './db.js';

/**
 * 엑셀 날짜 일련번호를 YYYY-MM-DD 문자열로 변환합니다.
 */
function parseExcelDate(val) {
  if (!val) return null;
  if (typeof val === 'string') {
    // 이미 YYYY-MM-DD 형식이거나 날짜 문자열인 경우 그대로 반환
    const match = val.match(/^(\d{4})[-/.]?(\d{2})[-/.]?(\d{2})/);
    if (match) {
      return `${match[1]}-${match[2]}-${match[3]}`;
    }
    return val.split(' ')[0];
  }
  
  if (typeof val === 'number') {
    // 엑셀 기준시(1899-12-30) 대비 일수 계산
    const date = new Date(Math.round((val - 25569) * 86400 * 1000));
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  
  return null;
}

/**
 * .xlsm 급여대장 파일을 파싱하고 데이터를 SQLite 데이터베이스에 이식합니다.
 * @param {Buffer} fileBuffer 업로드된 엑셀 파일 버퍼
 */
export async function migrateExcelData(fileBuffer) {
  const db = await getDb();
  const workbook = read(fileBuffer, { type: 'buffer', cellDates: false });
  
  // 1. 사원정보 시트 파싱
  const empSheetName = workbook.SheetNames.find(name => name.includes('사원정보'));
  if (!empSheetName) {
    throw new Error('사원정보 시트를 찾을 수 없습니다.');
  }
  const empSheet = workbook.Sheets[empSheetName];
  
  // 사원정보 시트 범위 파악 (보통 B9 헤더, B10부터 데이터)
  const empRange = utils.decode_range(empSheet['!ref']);
  const employees = [];
  const nameToIdMap = new Map(); // 누적 급여 이력 매핑용 성명-ID 맵
  
  // B10부터 행 끝까지 순회
  for (let r = 9; r <= empRange.e.r; r++) {
    // B열: 성명
    const nameCell = empSheet[utils.encode_cell({ r, c: 1 })]; // Col B (index 1)
    const name = nameCell ? String(nameCell.v).trim() : null;
    
    if (!name || name === '성 명' || name === '합계' || name.startsWith('■')) {
      continue;
    }
    
    // C열: 부서, D열: 직책, E열: 생년월일
    const deptCell = empSheet[utils.encode_cell({ r, c: 2 })];
    const posCell = empSheet[utils.encode_cell({ r, c: 3 })];
    const birthCell = empSheet[utils.encode_cell({ r, c: 4 })];
    
    const department = deptCell ? String(deptCell.v).trim() : '';
    const position = posCell ? String(posCell.v).trim() : '';
    const birthDate = parseExcelDate(birthCell ? birthCell.v : null);
    
    // Q열: 주민번호 (index 16)
    const residentCell = empSheet[utils.encode_cell({ r, c: 16 })];
    let residentId = residentCell ? String(residentCell.v).trim() : '';
    if (!residentId) {
      // 주민번호가 비어있다면 임시 값 매핑
      residentId = `000000-0000000`;
    }
    
    // N열: 급여지급은행 (index 13), O열: 계좌번호 (index 14)
    const bankCell = empSheet[utils.encode_cell({ r, c: 13 })];
    const accountCell = empSheet[utils.encode_cell({ r, c: 14 })];
    const bankName = bankCell ? String(bankCell.v).trim() : '미지정';
    const accountNumber = accountCell ? String(accountCell.v).trim() : '';
    
    // S열: 부양가족수 (index 18)
    const dependentsCell = empSheet[utils.encode_cell({ r, c: 18 })];
    const dependentsCount = dependentsCell ? parseInt(dependentsCell.v, 10) || 1 : 1;
    
    // U열 고용보험, V열 국민연금 제외 대상 체크 (index 20, 21)
    const uCell = empSheet[utils.encode_cell({ r, c: 20 })];
    const vCell = empSheet[utils.encode_cell({ r, c: 21 })];
    const excludeInsurance = (
      (uCell && String(uCell.v).includes('제외')) || 
      (vCell && String(vCell.v).includes('제외'))
    ) ? 1 : 0;
    
    // H열: 연락처 (index 7) -> 이메일 대용 키값 및 ID 발급에 조합
    const phoneCell = empSheet[utils.encode_cell({ r, c: 7 })];
    const phone = phoneCell ? String(phoneCell.v).replace(/[^0-9]/g, '') : '';
    
    // 고유 ID 발급 (이름_전화번호 뒷자리 조합 등)
    const suffix = phone.length >= 4 ? phone.slice(-4) : Math.floor(1000 + Math.random() * 9000);
    const empId = `emp_${name}_${suffix}`;
    const email = `${empId}@company.com`; // UNIQUE NOT NULL 만족용 이메일 자동 생성
    
    // 암호화 처리
    const resident_id_encrypted = encrypt(residentId);
    const bank_encrypted = encrypt(bankName);
    const account_number_encrypted = encrypt(accountNumber);
    
    const employeeData = {
      id: empId,
      name,
      department,
      position,
      email,
      birth_date: birthDate || '',
      resident_id_encrypted,
      bank_encrypted,
      account_number_encrypted,
      dependents_count: dependentsCount,
      exclude_insurance: excludeInsurance
    };
    
    employees.push(employeeData);
    nameToIdMap.set(name, empId);
  }
  
  // 2. 사원 정보 DB 인서트 (트랜잭션 처리)
  await db.run('BEGIN TRANSACTION');
  try {
    for (const emp of employees) {
      await db.run(
        `INSERT OR REPLACE INTO employees (
          id, name, department, position, email, birth_date, 
          resident_id_encrypted, bank_encrypted, account_number_encrypted, 
          dependents_count, exclude_insurance
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          emp.id, emp.name, emp.department, emp.position, emp.email, emp.birth_date,
          emp.resident_id_encrypted, emp.bank_encrypted, emp.account_number_encrypted,
          emp.dependents_count, emp.exclude_insurance
        ]
      );
    }
    await db.run('COMMIT');
  } catch (err) {
    await db.run('ROLLBACK');
    throw new Error(`사원 정보 마이그레이션 실패: ${err.message}`);
  }
  
  // 3. h_급여누적 시트 파싱
  const accumSheetName = workbook.SheetNames.find(name => name.includes('h_급여누적') || name.includes('급여누적'));
  if (!accumSheetName) {
    // 급여누적이 없으면 사원정보만 적재하고 종료
    return { employeeCount: employees.length, salaryCount: 0 };
  }
  
  const accumSheet = workbook.Sheets[accumSheetName];
  const accumRange = utils.decode_range(accumSheet['!ref']);
  const salaryRecords = [];
  
  // B14부터 행 끝까지 순회 (보통 헤더는 13행, 데이터는 14행부터)
  for (let r = 13; r <= accumRange.e.r; r++) {
    // B열: 년, C열: 월, D열: 성명
    const yearCell = accumSheet[utils.encode_cell({ r, c: 1 })]; // B
    const monthCell = accumSheet[utils.encode_cell({ r, c: 2 })]; // C
    const nameCell = accumSheet[utils.encode_cell({ r, c: 3 })]; // D
    
    const year = yearCell ? parseInt(yearCell.v, 10) : null;
    const month = monthCell ? parseInt(monthCell.v, 10) : null;
    const name = nameCell ? String(nameCell.v).trim() : null;
    
    if (!year || !month || !name || name === '성명' || name === '합계') {
      continue;
    }
    
    // 성명으로 등록된 사원 ID 조회
    const employee_id = nameToIdMap.get(name);
    if (!employee_id) {
      // 사원정보에 없는 사람의 급여정보는 스킵하거나 로그 출력
      continue;
    }
    
    // 과세 1~20: Col G ~ Z (index 6 ~ 25)
    const taxables = [];
    for (let c = 6; c <= 25; c++) {
      const cell = accumSheet[utils.encode_cell({ r, c })];
      taxables.push(cell ? Math.max(0, parseInt(cell.v, 10) || 0) : 0);
    }
    
    // 비과세 1~14: Col AA ~ AN (index 26 ~ 39)
    const nontaxables = [];
    for (let c = 26; c <= 39; c++) {
      const cell = accumSheet[utils.encode_cell({ r, c })];
      nontaxables.push(cell ? Math.max(0, parseInt(cell.v, 10) || 0) : 0);
    }
    
    // 기본 지급일은 귀속월의 다음 달 10일
    const nextMonth = month === 12 ? 1 : month + 1;
    const nextYear = month === 12 ? year + 1 : year;
    const payment_date = `${nextYear}-${String(nextMonth).padStart(2, '0')}-10`;
    
    salaryRecords.push({
      year,
      month,
      employee_id,
      payment_date,
      taxables,
      nontaxables
    });
  }
  
  // 4. 급여 데이터 DB 인서트
  await db.run('BEGIN TRANSACTION');
  try {
    for (const record of salaryRecords) {
      const cols = [
        'year', 'month', 'employee_id', 'payment_date',
        ...Array.from({ length: 20 }, (_, i) => `taxable_${i + 1}`),
        ...Array.from({ length: 14 }, (_, i) => `nontaxable_${i + 1}`)
      ].join(', ');
      
      const placeholders = Array.from({ length: 38 }, () => '?').join(', ');
      
      const values = [
        record.year, record.month, record.employee_id, record.payment_date,
        ...record.taxables,
        ...record.nontaxables
      ];
      
      await db.run(
        `INSERT OR REPLACE INTO salary_inputs (${cols}) VALUES (${placeholders})`,
        values
      );
      
      // 급여대장 결과 테이블도 초기 동기화용 더미 적재 (실지급액 합산 등 계산 처리)
      const sumTaxable = record.taxables.reduce((a, b) => a + b, 0);
      const sumNonTaxable = record.nontaxables.reduce((a, b) => a + b, 0);
      
      // 대장에 과세/비과세 실지급액 초기값 매핑 (공제액은 추후 계산 트리거 가능하도록 0 세팅)
      await db.run(
        `INSERT OR REPLACE INTO salary_sheets (
          year, month, employee_id, total_taxable, total_non_taxable, 
          national_pension, health_insurance, long_term_care, employment_insurance,
          income_tax, local_income_tax, total_deductions, net_pay, finalized
        ) VALUES (?, ?, ?, ?, ?, 0, 0, 0, 0, 0, 0, 0, ?, 1)`,
        [
          record.year, record.month, record.employee_id, 
          sumTaxable, sumNonTaxable, (sumTaxable + sumNonTaxable)
        ]
      );
    }
    await db.run('COMMIT');
  } catch (err) {
    await db.run('ROLLBACK');
    throw new Error(`급여 누적 정보 마이그레이션 실패: ${err.message}`);
  }
  
  return {
    employeeCount: employees.length,
    salaryCount: salaryRecords.length
  };
}
