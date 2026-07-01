export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getDb } from '../../../lib/db.js';
import { decrypt } from '../../../lib/crypto.js';
import { buildShinhanTransferText } from '../../../lib/shinhanTransfer.js';

/**
 * 신한은행 규격 대량이체 텍스트 파일(.txt)을 빌드하고 즉시 다운로드 처리하는 API입니다.
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const year = parseInt(searchParams.get('year'), 10);
    const month = parseInt(searchParams.get('month'), 10);
    const type = searchParams.get('type') || 'salary'; // 'salary'(급여) 또는 'meal'(식대)
    
    if (!year || !month) {
      return NextResponse.json({ success: false, error: '귀속년월 파라미터가 필요합니다.' }, { status: 400 });
    }
    
    const db = await getDb();
    
    // 식대 항목에 해당하는 비과세 컬럼 식별 (설정 테이블에서 '식대'가 포함된 라벨 탐색)
    let mealCol = 'nontaxable_1';
    const labelConfigs = await db.all('SELECT key, value FROM payroll_configs WHERE value LIKE "%식대%"');
    const mealConfig = labelConfigs.find(c => c.key.startsWith('label_nontaxable_'));
    if (mealConfig) {
      mealCol = mealConfig.key.replace('label_', ''); // 예: nontaxable_1
    }
    
    // 사원 정보, 급여 입력값, 급여 연산 결과대장을 JOIN하여 조회
    const query = `
      SELECT 
        e.name as employee_name,
        e.bank_encrypted,
        e.account_number_encrypted,
        s.net_pay,
        i.${mealCol} as meal_amount
      FROM salary_sheets s
      JOIN employees e ON s.employee_id = e.id
      JOIN salary_inputs i ON s.employee_id = i.employee_id AND s.year = i.year AND s.month = i.month
      WHERE s.year = ? AND s.month = ? AND s.finalized = 1
    `;
    
    const records = await db.all(query, [year, month]);
    
    if (!records || records.length === 0) {
      return NextResponse.json({ 
        success: false, 
        error: '해당 년월에 확정 완료된 급여대장 데이터가 존재하지 않습니다. 먼저 급여를 확정해 주세요.' 
      }, { status: 404 });
    }
    
    // 데이터 복호화 및 이체용 구조 매핑
    const transferRecords = records.map(r => {
      const bankName = decrypt(r.bank_encrypted);
      const accountNumber = decrypt(r.account_number_encrypted);
      
      return {
        employee_name: r.employee_name,
        bank_name: bankName,
        account_number: accountNumber,
        // 급여 이체면 실수령액(net_pay), 식대 이체면 식대 금액(meal_amount)
        amount: type === 'meal' ? (r.meal_amount || 0) : (r.net_pay || 0)
      };
    }).filter(r => r.amount > 0); // 이체 금액이 0원 초과인 사원만 포함
    
    if (transferRecords.length === 0) {
      return NextResponse.json({ success: false, error: '이체할 금액이 존재하는 대상자가 없습니다.' }, { status: 400 });
    }
    
    const memo = type === 'meal' ? '식대' : '급여';
    // 신한은행 탭 구분 대량이체 텍스트 생성
    const textData = buildShinhanTransferText(transferRecords, memo);
    
    const filename = `shinhan_${type}_transfer_${year}-${String(month).padStart(2, '0')}.txt`;
    
    // 브라우저 직접 다운로드 헤더 설정하여 Response 반환
    return new Response(textData, {
      status: 200,
      headers: {
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Type': 'text/plain; charset=utf-8'
      }
    });
  } catch (error) {
    console.error('❌ GET Transfer API Error:', error);
    return NextResponse.json({ success: false, error: '대량이체 파일 생성 중 오류가 발생했습니다.' }, { status: 500 });
  }
}
