import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { getDb } from '../../../lib/db.js';
import { decrypt } from '../../../lib/crypto.js';

/**
 * 사원들에게 급여명세서를 미려한 HTML 이메일로 전송하는 API입니다.
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { year, month, employeeIds } = body;
    
    if (!year || !month || !employeeIds || !Array.isArray(employeeIds)) {
      return NextResponse.json({ success: false, error: '귀속년월과 전송할 사원 ID 리스트가 필요합니다.' }, { status: 400 });
    }
    
    const db = await getDb();
    
    // 1. SMTP 환경 설정 조회
    const smtpConfigs = await db.all('SELECT * FROM payroll_configs WHERE key LIKE "smtp_%"');
    const configMap = new Map(smtpConfigs.map(c => [c.key, c.value]));
    
    const host = configMap.get('smtp_host') || process.env.SMTP_HOST;
    const port = parseInt(configMap.get('smtp_port') || process.env.SMTP_PORT, 10) || 587;
    const user = configMap.get('smtp_user') || process.env.SMTP_USER;
    const pass = configMap.get('smtp_pass') || process.env.SMTP_PASS;
    const from = configMap.get('smtp_from') || process.env.SMTP_FROM || `"급여담당자" <${user}>`;
    
    if (!host || !user || !pass) {
      return NextResponse.json({ 
        success: false, 
        error: 'SMTP 이메일 서버 연결 정보가 설정되지 않았습니다. 설정 화면에서 입력해 주세요.' 
      }, { status: 400 });
    }
    
    // SMTP 트랜스포터 생성
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465, // SSL
      auth: { user, pass },
      tls: {
        rejectUnauthorized: false
      }
    });
    
    // 2. 급여 항목 라벨 설정 조회
    const labelConfigs = await db.all('SELECT * FROM payroll_configs WHERE key LIKE "label_%"');
    const labelMap = new Map(labelConfigs.map(c => [c.key, c.value]));
    
    const sentList = [];
    
    // 3. 사원별로 루프를 돌며 개별 HTML 명세서 메일 발송
    for (const empId of employeeIds) {
      const emp = await db.get('SELECT * FROM employees WHERE id = ?', [empId]);
      if (!emp) continue;
      
      const email = emp.email;
      if (!email || email.includes('noemail') || email.includes('company.com') && emp.id.startsWith('emp_temp')) {
        // 실제 유효한 이메일이 아닌 경우 전송 건너뜀
        continue;
      }
      
      // 암호화된 계좌 정보 복호화
      const bankName = decrypt(emp.bank_encrypted);
      const accountNumber = decrypt(emp.account_number_encrypted);
      
      // 급여 원장 데이터 획득
      const input = await db.get('SELECT * FROM salary_inputs WHERE year = ? AND month = ? AND employee_id = ?', [year, month, empId]);
      const sheet = await db.get('SELECT * FROM salary_sheets WHERE year = ? AND month = ? AND employee_id = ?', [year, month, empId]);
      
      if (!input || !sheet) {
        continue; // 급여 입력 및 대장이 존재하지 않으면 스킵
      }
      
      // HTML 이메일 템플릿 마크업 조립
      const emailHtml = buildEmailPayslipMarkup(year, month, emp, bankName, accountNumber, input, sheet, labelMap);
      
      await transporter.sendMail({
        from,
        to: email,
        subject: `[급여명세서] ${year}년 ${month}월 귀속 급여명세서 (${emp.name} 귀하)`,
        html: emailHtml
      });
      
      sentList.push(emp.name);
    }
    
    return NextResponse.json({ 
      success: true, 
      message: `${sentList.length}명의 사원에게 급여명세서 메일을 성공적으로 발송했습니다.`,
      sentList
    });
  } catch (error) {
    console.error('❌ POST Email API Error:', error);
    return NextResponse.json({ 
      success: false, 
      error: error.message || '이메일을 발송하는 중 서버 오류가 발생했습니다.' 
    }, { status: 500 });
  }
}

/**
 * 이메일 명세서용 미려한 Inline CSS HTML 마크업을 생성합니다.
 */
function buildEmailPayslipMarkup(year, month, emp, bankName, accountNumber, input, sheet, labelMap) {
  // 숫자 천단위 콤마 포맷팅 헬퍼
  const fmt = (num) => Number(num || 0).toLocaleString('ko-KR');
  
  // 지급 항목 리스트 필터링 (금액이 0보다 큰 것들만 추출)
  const payItems = [];
  for (let i = 1; i <= 20; i++) {
    const val = input[`taxable_${i}`];
    if (val > 0) {
      const label = labelMap.get(`label_taxable_${i}`) || `과세 수당 ${i}`;
      payItems.push({ label, amount: val });
    }
  }
  for (let i = 1; i <= 14; i++) {
    const val = input[`nontaxable_${i}`];
    if (val > 0) {
      const label = labelMap.get(`label_nontaxable_${i}`) || `비과세 수당 ${i}`;
      payItems.push({ label, amount: val });
    }
  }
  
  // 공제 항목 리스트 필터링
  const deductionItems = [
    { label: '국민연금', amount: sheet.national_pension },
    { label: '건강보험', amount: sheet.health_insurance },
    { label: '장기요양', amount: sheet.long_term_care },
    { label: '고용보험', amount: sheet.employment_insurance },
    { label: '소득세', amount: sheet.income_tax },
    { label: '지방소득세', amount: sheet.local_income_tax }
  ].filter(item => item.amount > 0);

  // 테이블 행 구성
  const maxRows = Math.max(payItems.length, deductionItems.length);
  let rowsHtml = '';
  
  for (let i = 0; i < maxRows; i++) {
    const pay = payItems[i] || { label: '', amount: '' };
    const ded = deductionItems[i] || { label: '', amount: '' };
    
    rowsHtml += `
      <tr>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 14px; color: #475569;">${pay.label}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 14px; text-align: right; color: #0f172a; font-weight: 500;">${pay.amount !== '' ? fmt(pay.amount) + ' 원' : ''}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 14px; color: #475569; border-left: 1px solid #e2e8f0;">${ded.label}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 14px; text-align: right; color: #0f172a; font-weight: 500;">${ded.amount !== '' ? fmt(ded.amount) + ' 원' : ''}</td>
      </tr>
    `;
  }

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>급여명세서</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
      <div style="max-width: 650px; margin: 30px auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05); overflow: hidden;">
        
        <!-- 상단 헤더 -->
        <div style="background-color: #0f172a; padding: 30px; text-align: center;">
          <h2 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: 600; letter-spacing: -0.5px;">급 여 명 세 서</h2>
          <p style="color: #94a3b8; margin: 5px 0 0 0; font-size: 14px;">${year}년 ${month}월 귀속 급여지급 내역</p>
        </div>
        
        <!-- 사원 기본 정보 -->
        <div style="padding: 24px; border-bottom: 1px solid #e2e8f0; background-color: #f8fafc;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="width: 15%; padding: 4px 0; font-size: 14px; color: #64748b; font-weight: 500;">성 명</td>
              <td style="width: 35%; padding: 4px 0; font-size: 14px; color: #0f172a; font-weight: 600;">${emp.name}</td>
              <td style="width: 15%; padding: 4px 0; font-size: 14px; color: #64748b; font-weight: 500;">부 서</td>
              <td style="width: 35%; padding: 4px 0; font-size: 14px; color: #0f172a; font-weight: 500;">${emp.department || '미배정'}</td>
            </tr>
            <tr>
              <td style="padding: 4px 0; font-size: 14px; color: #64748b; font-weight: 500;">직 책</td>
              <td style="padding: 4px 0; font-size: 14px; color: #0f172a; font-weight: 500;">${emp.position || '미지정'}</td>
              <td style="padding: 4px 0; font-size: 14px; color: #64748b; font-weight: 500;">지급은행</td>
              <td style="padding: 4px 0; font-size: 14px; color: #0f172a; font-weight: 500;">${bankName} (${accountNumber ? accountNumber.slice(0, 4) + '-***-****' : '계좌 없음'})</td>
            </tr>
          </table>
        </div>
        
        <!-- 급여 상세 대조 테이블 -->
        <div style="padding: 24px;">
          <table style="width: 100%; border-collapse: collapse; border: 1px solid #e2e8f0; border-radius: 8px;">
            <thead>
              <tr style="background-color: #f1f5f9;">
                <th style="width: 30%; padding: 12px 10px; border-bottom: 2px solid #e2e8f0; text-align: left; font-size: 14px; color: #0f172a; font-weight: 600;">지급 항목</th>
                <th style="width: 20%; padding: 12px 10px; border-bottom: 2px solid #e2e8f0; text-align: right; font-size: 14px; color: #0f172a; font-weight: 600;">금액</th>
                <th style="width: 30%; padding: 12px 10px; border-bottom: 2px solid #e2e8f0; text-align: left; font-size: 14px; color: #0f172a; font-weight: 600; border-left: 1px solid #e2e8f0;">공제 항목</th>
                <th style="width: 20%; padding: 12px 10px; border-bottom: 2px solid #e2e8f0; text-align: right; font-size: 14px; color: #0f172a; font-weight: 600;">금액</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
              <!-- 합계 행 -->
              <tr style="background-color: #f8fafc; font-weight: 600;">
                <td style="padding: 12px 10px; border-top: 2px solid #e2e8f0; font-size: 14px; color: #0f172a;">지급 합계</td>
                <td style="padding: 12px 10px; border-top: 2px solid #e2e8f0; font-size: 14px; text-align: right; color: #2563eb;">${fmt(sheet.total_taxable + sheet.total_non_taxable)} 원</td>
                <td style="padding: 12px 10px; border-top: 2px solid #e2e8f0; font-size: 14px; color: #0f172a; border-left: 1px solid #e2e8f0;">공제 합계</td>
                <td style="padding: 12px 10px; border-top: 2px solid #e2e8f0; font-size: 14px; text-align: right; color: #ef4444;">${fmt(sheet.total_deductions)} 원</td>
              </tr>
            </tbody>
          </table>
        </div>
        
        <!-- 실 수령액 대형 강조 박스 -->
        <div style="margin: 0 24px 24px 24px; padding: 24px; background-color: rgba(37, 99, 235, 0.05); border: 1px dashed #2563eb; border-radius: 8px; text-align: center;">
          <span style="font-size: 14px; color: #4b5563; font-weight: 500; display: block; margin-bottom: 6px;">차인지급액 (실제 수령액)</span>
          <span style="font-size: 26px; color: #2563eb; font-weight: 700; letter-spacing: -0.5px;">${fmt(sheet.net_pay)} 원</span>
        </div>
        
        <!-- 푸터 -->
        <div style="background-color: #f8fafc; padding: 20px; border-top: 1px solid #e2e8f0; text-align: center; font-size: 12px; color: #64748b;">
          본 명세서는 근로기준법 제48조제2항에 근거하여 발송된 전자명세서입니다.<br>
          급여 관련 문의사항은 경영지원팀 경리담당자에게 연락 주시기 바랍니다.<br>
          <strong style="color: #475569; display: block; margin-top: 8px;">제 일 환 경 주 식 회 사</strong>
        </div>
        
      </div>
    </body>
    </html>
  `;
}
