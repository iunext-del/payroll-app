export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getDb } from '../../../lib/db.js';
import { calculatePayroll } from '../../../lib/calculations.js';
import { syncToGoogleSheets } from '../../../lib/googleSheets.js';

/**
 * 특정 년/월의 급여 입력 목록 및 연산 대장을 조회합니다.
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const year = parseInt(searchParams.get('year'), 10);
    const month = parseInt(searchParams.get('month'), 10);
    
    if (!year || !month) {
      return NextResponse.json({ success: false, error: '년(year)과 월(month) 파라미터가 필요합니다.' }, { status: 400 });
    }
    
    const db = await getDb();
    
    // 모든 재직 사원 리스트 획득
    const employees = await db.all('SELECT id, name, department, position, dependents_count, exclude_insurance FROM employees ORDER BY name ASC');
    
    // 해당 년월의 급여 입력값 획득
    const inputs = await db.all('SELECT * FROM salary_inputs WHERE year = ? AND month = ?', [year, month]);
    const inputMap = new Map(inputs.map(i => [i.employee_id, i]));
    
    // 해당 년월의 계산 결과 대장 획득
    const sheets = await db.all('SELECT * FROM salary_sheets WHERE year = ? AND month = ?', [year, month]);
    const sheetMap = new Map(sheets.map(s => [s.employee_id, s]));
    
    // 사원별 급여 대장 조립
    const data = employees.map(emp => {
      const input = inputMap.get(emp.id) || null;
      const sheet = sheetMap.get(emp.id) || null;
      
      // 입력값이 없는 경우 20개 과세, 14개 비과세에 대한 기본 0 세팅 객체 생성
      const tCols = {};
      const ntCols = {};
      for (let i = 1; i <= 20; i++) tCols[`taxable_${i}`] = input ? input[`taxable_${i}`] : 0;
      for (let i = 1; i <= 14; i++) ntCols[`nontaxable_${i}`] = input ? input[`nontaxable_${i}`] : 0;
      
      return {
        employee_id: emp.id,
        employee_name: emp.name,
        department: emp.department,
        position: emp.position,
        dependents_count: emp.dependents_count,
        exclude_insurance: emp.exclude_insurance,
        payment_date: input ? input.payment_date : '',
        ...tCols,
        ...ntCols,
        // 계산 결과 매핑
        total_taxable: sheet ? sheet.total_taxable : 0,
        total_non_taxable: sheet ? sheet.total_non_taxable : 0,
        national_pension: sheet ? sheet.national_pension : 0,
        health_insurance: sheet ? sheet.health_insurance : 0,
        long_term_care: sheet ? sheet.long_term_care : 0,
        employment_insurance: sheet ? sheet.employment_insurance : 0,
        income_tax: sheet ? sheet.income_tax : 0,
        local_income_tax: sheet ? sheet.local_income_tax : 0,
        total_deductions: sheet ? sheet.total_deductions : 0,
        net_pay: sheet ? sheet.net_pay : 0,
        finalized: sheet ? sheet.finalized : 0,
        synced: sheet ? sheet.synced : 0
      };
    });
    
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('❌ GET Payroll API Error:', error);
    return NextResponse.json({ success: false, error: '급여 데이터 조회에 실패했습니다.' }, { status: 500 });
  }
}

/**
 * 특정 년/월의 사원별 급여 데이터를 저장하고 자동으로 계산을 돌려 대장을 생성합니다.
 * 또한, 확정(finalize) 및 구글 시트 동기화(sync) 액션을 처리합니다.
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { year, month, action, records } = body; // action: 'save' | 'finalize' | 'sync'
    
    if (!year || !month) {
      return NextResponse.json({ success: false, error: '년도와 월은 필수 항목입니다.' }, { status: 400 });
    }
    
    const db = await getDb();
    
    // 1. 단순 저장 (save) 또는 확정 (finalize) 프로세스
    if (action === 'save' || action === 'finalize') {
      if (!records || !Array.isArray(records)) {
        return NextResponse.json({ success: false, error: '급여 레코드 배열이 전달되지 않았습니다.' }, { status: 400 });
      }
      
      await db.run('BEGIN TRANSACTION');
      try {
        for (const rec of records) {
          const empId = rec.employee_id;
          
          // 4대보험 계산 및 소득세 자동 엔진 실행
          // 각 과세1~20 합산 및 비과세1~14 합산 계산
          let sumTaxable = 0;
          let sumNonTaxable = 0;
          
          const tVals = [];
          const ntVals = [];
          
          for (let i = 1; i <= 20; i++) {
            const v = Math.max(0, parseInt(rec[`taxable_${i}`], 10) || 0);
            sumTaxable += v;
            tVals.push(v);
          }
          for (let i = 1; i <= 14; i++) {
            const v = Math.max(0, parseInt(rec[`nontaxable_${i}`], 10) || 0);
            sumNonTaxable += v;
            ntVals.push(v);
          }
          
          // 자동 연산 엔진 호출
          const calcResult = calculatePayroll(
            sumTaxable,
            sumNonTaxable,
            rec.dependents_count || 1,
            rec.exclude_insurance === 1
          );
          
          // payment_date 기본값 세팅
          const defaultPaymentDate = rec.payment_date || `${year}-${String(month === 12 ? 1 : month + 1).padStart(2, '0')}-10`;
          
          // salary_inputs 테이블 적재
          const tCols = Array.from({ length: 20 }, (_, i) => `taxable_${i + 1}`).join(', ');
          const ntCols = Array.from({ length: 14 }, (_, i) => `nontaxable_${i + 1}`).join(', ');
          const tPlaceholders = Array.from({ length: 20 }, () => '?').join(', ');
          const ntPlaceholders = Array.from({ length: 14 }, () => '?').join(', ');
          
          await db.run(
            `INSERT OR REPLACE INTO salary_inputs (
              year, month, employee_id, payment_date, ${tCols}, ${ntCols}
            ) VALUES (?, ?, ?, ?, ${tPlaceholders}, ${ntPlaceholders})`,
            [year, month, empId, defaultPaymentDate, ...tVals, ...ntVals]
          );
          
          // salary_sheets 테이블 적재 (계산 완료 데이터)
          const isFinalized = action === 'finalize' ? 1 : 0;
          await db.run(
            `INSERT OR REPLACE INTO salary_sheets (
              year, month, employee_id, total_taxable, total_non_taxable,
              national_pension, health_insurance, long_term_care, employment_insurance,
              income_tax, local_income_tax, total_deductions, net_pay, finalized
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              year, month, empId,
              calcResult.totalTaxable, calcResult.totalNonTaxable,
              calcResult.nationalPension, calcResult.healthInsurance,
              calcResult.longTermCare, calcResult.employmentInsurance,
              calcResult.incomeTax, calcResult.localIncomeTax,
              calcResult.totalDeductions, calcResult.netPay,
              isFinalized
            ]
          );
        }
        await db.run('COMMIT');
        
        return NextResponse.json({ 
          success: true, 
          message: action === 'finalize' ? '급여대장이 성공적으로 확정되었습니다.' : '급여 데이터가 성공적으로 저장되었습니다.'
        });
      } catch (err) {
        await db.run('ROLLBACK');
        console.error('Save Transaction Error:', err);
        return NextResponse.json({ success: false, error: `저장 작업 중 오류: ${err.message}` }, { status: 500 });
      }
    }
    
    // 2. 구글 스프레드시트 동기화 백업 (sync)
    if (action === 'sync') {
      // 해당 년월의 확정(finalized = 1)된 급여 결과 데이터 조회
      const query = `
        SELECT 
          s.*, 
          e.name as employee_name, 
          e.department, 
          e.position 
        FROM salary_sheets s
        JOIN employees e ON s.employee_id = e.id
        WHERE s.year = ? AND s.month = ?
      `;
      
      const salaryRecords = await db.all(query, [year, month]);
      
      if (!salaryRecords || salaryRecords.length === 0) {
        return NextResponse.json({ success: false, error: '해당 년월에 동기화할 수 있는 확정된 급여 데이터가 없습니다. 먼저 저장 또는 확정을 진행해 주세요.' }, { status: 400 });
      }
      
      // 설정 테이블에서 구글 시트 ID 획득
      const sheetIdConfig = await db.get('SELECT value FROM payroll_configs WHERE key = "google_sheet_id"');
      const googleSheetId = sheetIdConfig ? sheetIdConfig.value : process.env.GOOGLE_SHEET_ID;
      
      if (!googleSheetId) {
        return NextResponse.json({ success: false, error: '동기화할 구글 스프레드시트 ID가 등록되어 있지 않습니다. 설정 화면에서 설정해 주세요.' }, { status: 400 });
      }
      
      const tabName = `${year}-${String(month).padStart(2, '0')}`;
      
      // 구글 시트 API 연동 백업 모듈 실행
      await syncToGoogleSheets(googleSheetId, tabName, salaryRecords);
      
      // DB에 동기화 상태 기록 업데이트
      await db.run(
        'UPDATE salary_sheets SET synced = 1 WHERE year = ? AND month = ?',
        [year, month]
      );
      
      return NextResponse.json({ success: true, message: `구글 스프레드시트(${tabName} 탭)에 백업 동기화가 완료되었습니다.` });
    }
    
    return NextResponse.json({ success: false, error: '유효하지 않은 액션(action) 요청입니다.' }, { status: 400 });
  } catch (error) {
    console.error('❌ POST Payroll API Error:', error);
    return NextResponse.json({ success: false, error: error.message || '급여대장 처리 중 오류가 발생했습니다.' }, { status: 500 });
  }
}
