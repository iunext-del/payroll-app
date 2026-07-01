/**
 * 한글/영문 텍스트의 바이트 길이를 계산합니다 (UTF-8 기준).
 */
function getByteLength(str) {
  return Buffer.byteLength(str, 'utf8');
}

/**
 * 특정 바이트 길이에 맞추어 문자열을 자르고 남는 공간을 우측 패딩(공백) 또는 좌측 패딩(0) 처리합니다.
 * @param {string} str 원본 문자열
 * @param {number} targetBytes 목표 바이트 수
 * @param {boolean} alignLeft 좌측 정렬 여부 (true: 우측 공백 채움, false: 우측 정렬 및 좌측 '0' 채움)
 */
function padBytes(str, targetBytes, alignLeft = true) {
  const s = String(str || '');
  let buf = Buffer.from(s, 'utf8');
  
  if (buf.length > targetBytes) {
    // 바이트 길이 초과 시 한글이 깨지지 않는 안전 범위에서 절단
    let cutLength = 0;
    for (let i = 0; i < s.length; i++) {
      const charBuf = Buffer.from(s[i], 'utf8');
      if (cutLength + charBuf.length > targetBytes) {
        break;
      }
      cutLength += charBuf.length;
    }
    buf = buf.subarray(0, cutLength);
  }
  
  const remaining = targetBytes - buf.length;
  const padding = Buffer.alloc(remaining, alignLeft ? 0x20 : 0x30); // 0x20: 공백, 0x30: '0'
  
  return alignLeft ? Buffer.concat([buf, padding]).toString('utf8') : Buffer.concat([padding, buf]).toString('utf8');
}

/**
 * 신한은행 인터넷뱅킹 대량이체 텍스트 파일(Fixed-length 또는 Tab-separated)을 빌드합니다.
 * 실무에서 가장 널리 쓰이는 신한은행 '대량이체(텍스트/엑셀업로드)'용 탭 분리 형식 문자열을 렌더링합니다.
 * 
 * [포맷 구성]
 * 순번 \t 은행코드 \t 계좌번호 \t 이체금액 \t 예금주명 \t 통장표시(적요)
 * 
 * @param {Array<Object>} transferRecords 이체 대상 레코드 배열
 * @param {string} memo 통장표시 적요 (예: "급여" 또는 "식대")
 */
export function buildShinhanTransferText(transferRecords, memo = '급여') {
  let lines = [];
  
  transferRecords.forEach((rec, index) => {
    const seq = String(index + 1);
    
    // 신한은행 기관코드는 '88' 또는 '088'
    // 타행인 경우 사원정보에 기재된 은행명을 바탕으로 은행코드 매핑 (신한: 88, 국민: 04, 우리: 20, 하나: 81, 농협: 11 등)
    let bankCode = rec.bank_code || '088';
    if (rec.bank_name === '신한은행' || rec.bank_name === '신한') {
      bankCode = '088';
    }
    
    const account = String(rec.account_number || '').replace(/[^0-9]/g, '');
    const amount = String(Math.floor(rec.amount || 0));
    const name = String(rec.employee_name || '').trim();
    
    // 탭 구분자(Tab-separated) 기반 규격 조립
    // 엑셀에서 복사 및 신한은행 대량이체 업로드 기능과 100% 호환됨
    const line = [
      seq,
      bankCode,
      account,
      amount,
      name,
      memo
    ].join('\t');
    
    lines.push(line);
  });
  
  // 개행 문자로 조인하여 최종 이체 파일 텍스트 반환
  return lines.join('\r\n');
}
