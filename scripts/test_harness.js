import { encrypt, decrypt } from '../lib/crypto.js';
import { calculatePayroll } from '../lib/calculations.js';
import { buildShinhanTransferText } from '../lib/shinhanTransfer.js';

let totalTests = 0;
let passedTests = 0;

function runTest(name, fn) {
  totalTests++;
  try {
    fn();
    console.log(`\x1b[32m✓ PASS\x1b[0m - ${name}`);
    passedTests++;
  } catch (error) {
    console.error(`\x1b[31m✗ FAIL\x1b[0m - ${name}`);
    console.error(error);
  }
}

function assertEquals(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(`${message || 'Assertion failed'}: expected [${expected}], got [${actual}]`);
  }
}

console.log("\n==================================================");
console.log("       🛡️  급여관리 시스템 테스트 하네스 실행       ");
console.log("==================================================\n");

// 1. 개인정보 암호화 모듈 검증 (AES-256-GCM)
runTest('Crypto - 평문 암호화 및 복호화 정합성', () => {
  const original = '950718-1023456';
  const encrypted = encrypt(original);
  const decrypted = decrypt(encrypted);
  assertEquals(decrypted, original, '복호화 결과가 원본 평문과 일치해야 함');
});

runTest('Crypto - 일반 평문 입력 시 복호화 우회 우려 차단', () => {
  const plainText = 'normal-unencrypted-text';
  const decrypted = decrypt(plainText);
  assertEquals(decrypted, plainText, '암호화 포맷이 아닌 경우 원본 평문을 보존해야 함');
});

runTest('Crypto - 암호문 깨짐/변조 시 손상 경고 출력', () => {
  const corruptPayload = 'abc:def:ghi';
  const decrypted = decrypt(corruptPayload);
  assertEquals(decrypted.includes('[암호화 손상]'), true, '복호화 실패 시 손상 레이블이 표시되어 데이터 소실을 방지해야 함');
});

// 2. 급여 계산 엔진 검증 (2026 대한민국 요율)
runTest('Calculations - 표준 급여 모의 연산 (과세 300만원, 부양 1명)', () => {
  const result = calculatePayroll(3000000, 100000, 1, false);
  
  // 국민연금: 3,000,000 * 4.5% = 135,000
  assertEquals(result.nationalPension, 135000, '국민연금 계산');
  // 건강보험: 3,000,000 * 3.545% = 106,350
  assertEquals(result.healthInsurance, 106350, '건강보험 계산');
  // 장기요양: 106,350 * 12.95% = 13,770 (10원 미만 절사)
  assertEquals(result.longTermCare, 13770, '장기요양 계산');
  // 고용보험: 3,000,000 * 0.9% = 27,000
  assertEquals(result.employmentInsurance, 27000, '고용보험 계산');
});

runTest('Calculations - 국민연금 상한선 적용 검증 (과세 700만원)', () => {
  // 상한선 6,170,000원 기준 4.5% 적용 => 277,650원
  const result = calculatePayroll(7000000, 0, 1, false);
  assertEquals(result.nationalPension, 277650, '국민연금 상한액 초과 차단 확인');
});

runTest('Calculations - 4대보험 계산 제외 대상 필터링', () => {
  const result = calculatePayroll(2500000, 100000, 1, true); // excludeInsurance = true
  assertEquals(result.nationalPension, 0, '제외 대상자는 국민연금이 0원이어야 함');
  assertEquals(result.healthInsurance, 0, '제외 대상자는 건강보험이 0원이어야 함');
  assertEquals(result.longTermCare, 0, '제외 대상자는 장기요양이 0원이어야 함');
  assertEquals(result.employmentInsurance, 0, '제외 대상자는 고용보험이 0원이어야 함');
});

runTest('Calculations - 면세점 이하 급여 대상 소득세 면제', () => {
  const result = calculatePayroll(1000000, 100000, 1, false); // 과세 100만원 (< 106만원)
  assertEquals(result.incomeTax, 0, '면세점 이하일 경우 소득세는 0원이어야 함');
  assertEquals(result.localIncomeTax, 0, '지방소득세 역시 0원이어야 함');
});

// 3. 신한은행 대량이체 빌더 포맷 검증
runTest('Transfer - 신한은행 대량이체 탭 분리 포맷 규격', () => {
  const mockRecords = [
    { employee_name: '홍길동', bank_name: '신한은행', bank_code: '088', account_number: '110-123-456789', amount: 1250000 }
  ];
  const text = buildShinhanTransferText(mockRecords, '급여');
  const expectedLine = '1\t088\t110123456789\t1250000\t홍길동\t급여';
  assertEquals(text.trim(), expectedLine, '탭 구분 이체 규격 자릿수 일치');
});

console.log("\n==================================================");
console.log(` 실행 결과: 총 ${totalTests}개 중 ${passedTests}개 테스트 통과.`);
console.log("==================================================\n");

if (passedTests !== totalTests) {
  process.exit(1);
}
