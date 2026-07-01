import { google } from 'googleapis';

/**
 * 급여 정산 데이터를 구글 스프레드시트의 특정 월 탭(예: "2026-04")에 저장/백업합니다.
 * @param {string} sheetId 스프레드시트 고유 ID
 * @param {string} tabName 타겟 시트 탭 이름
 * @param {Array<Object>} salaryRecords 급여 정산 목록 데이터
 */
export async function syncToGoogleSheets(sheetId, tabName, salaryRecords) {
  if (!process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || !process.env.GOOGLE_PRIVATE_KEY) {
    throw new Error('구글 API 서비스 계정 및 프라이빗 키 환경 변수가 설정되지 않았습니다.');
  }

  // 1. 구글 클라우드 서비스 계정 인증 객체 생성
  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      private_key: process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n')
    },
    scopes: ['https://www.googleapis.com/auth/spreadsheets']
  });

  const sheets = google.sheets({ version: 'v4', auth });

  // 2. 기록할 2차원 데이터 구조 정의
  const headers = [
    '귀속년도', '귀속월', '사원ID', '성명', '부서', '직책', 
    '과세급여', '비과세급여', '지급총액',
    '국민연금', '건강보험', '장기요양', '고용보험', '소득세', '지방소득세', '공제총액',
    '차인지급액(실수령액)', '동기화일시'
  ];

  const syncTime = new Date().toLocaleString('ko-KR');

  const rows = salaryRecords.map(rec => [
    rec.year,
    rec.month,
    rec.employee_id,
    rec.employee_name,
    rec.department,
    rec.position,
    rec.total_taxable,
    rec.total_non_taxable,
    (rec.total_taxable + rec.total_non_taxable),
    rec.national_pension,
    rec.health_insurance,
    rec.long_term_care,
    rec.employment_insurance,
    rec.income_tax,
    rec.local_income_tax,
    rec.total_deductions,
    rec.net_pay,
    syncTime
  ]);

  const values = [headers, ...rows];

  try {
    // 3. 스프레드시트에 대상 탭이 존재하는지 메타데이터 확인
    const spreadsheet = await sheets.spreadsheets.get({ spreadsheetId: sheetId });
    const tabExists = spreadsheet.data.sheets.some(s => s.properties.title === tabName);

    // 탭이 존재하지 않는다면 신규 생성
    if (!tabExists) {
      await sheets.spreadsheets.batchUpdate({
        spreadsheetId: sheetId,
        requestBody: {
          requests: [{
            addSheet: {
              properties: { title: tabName }
            }
          }]
        }
      });
    }

    // 4. 데이터를 시트의 A1 셀 기준으로 덮어쓰기 업데이트
    await sheets.spreadsheets.values.update({
      spreadsheetId: sheetId,
      range: `${tabName}!A1`,
      valueInputOption: 'USER_ENTERED',
      requestBody: { values }
    });

    return { success: true };
  } catch (error) {
    console.error("❌ Google Sheets Sync Module Error:", error);
    throw new Error(`Google Sheets API 연동 실패: ${error.message}`);
  }
}
