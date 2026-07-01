export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getDb } from '../../../lib/db.js';
import { encrypt, decrypt } from '../../../lib/crypto.js';

/**
 * 모든 사원 목록을 조회합니다. 민감 정보는 복호화하여 안전하게 제공합니다.
 */
export async function GET() {
  try {
    const db = await getDb();
    const employees = await db.all('SELECT * FROM employees ORDER BY name ASC');
    
    // 민감 개인정보 복호화 매핑
    const decryptedEmployees = employees.map(emp => ({
      id: emp.id,
      name: emp.name,
      department: emp.department,
      position: emp.position,
      email: emp.email,
      birth_date: emp.birth_date,
      dependents_count: emp.dependents_count,
      exclude_insurance: emp.exclude_insurance,
      resident_id: decrypt(emp.resident_id_encrypted),
      bank_name: decrypt(emp.bank_encrypted),
      account_number: decrypt(emp.account_number_encrypted),
      created_at: emp.created_at
    }));
    
    return NextResponse.json({ success: true, data: decryptedEmployees });
  } catch (error) {
    console.error('❌ GET Employees API Error:', error);
    return NextResponse.json({ success: false, error: '사원 목록 조회에 실패했습니다.' }, { status: 500 });
  }
}

/**
 * 신규 사원을 추가 등록합니다. 개인정보는 암호화하여 적재합니다.
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const {
      id,
      name,
      department,
      position,
      email,
      birth_date,
      resident_id,
      bank_name,
      account_number,
      dependents_count,
      exclude_insurance
    } = body;
    
    if (!id || !name || !email) {
      return NextResponse.json({ success: false, error: '사원ID, 성명, 이메일은 필수 입력 항목입니다.' }, { status: 400 });
    }
    
    const db = await getDb();
    
    // 이메일 중복 체크
    const existing = await db.get('SELECT id FROM employees WHERE email = ?', [email]);
    if (existing) {
      return NextResponse.json({ success: false, error: '이미 사용 중인 이메일 주소입니다.' }, { status: 400 });
    }
    
    // 개인정보 암호화 처리
    const resident_id_encrypted = encrypt(resident_id || '');
    const bank_encrypted = encrypt(bank_name || '미지정');
    const account_number_encrypted = encrypt(account_number || '');
    
    await db.run(
      `INSERT INTO employees (
        id, name, department, position, email, birth_date,
        resident_id_encrypted, bank_encrypted, account_number_encrypted,
        dependents_count, exclude_insurance
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id.trim(),
        name.trim(),
        department ? department.trim() : '',
        position ? position.trim() : '',
        email.trim(),
        birth_date || '',
        resident_id_encrypted,
        bank_encrypted,
        account_number_encrypted,
        parseInt(dependents_count, 10) || 1,
        parseInt(exclude_insurance, 10) || 0
      ]
    );
    
    return NextResponse.json({ success: true, message: '사원이 정상적으로 등록되었습니다.' });
  } catch (error) {
    console.error('❌ POST Employee API Error:', error);
    return NextResponse.json({ success: false, error: error.message || '사원 등록에 실패했습니다.' }, { status: 500 });
  }
}
