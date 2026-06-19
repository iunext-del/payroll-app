import { NextResponse } from 'next/server';
import { getDb } from '../../../../lib/db.js';
import { encrypt } from '../../../../lib/crypto.js';

/**
 * 특정 사원 정보를 수정합니다.
 */
export async function PUT(request, { params }) {
  try {
    const { id } = params;
    const body = await request.json();
    const {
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
    
    if (!name || !email) {
      return NextResponse.json({ success: false, error: '성명과 이메일은 필수 입력 항목입니다.' }, { status: 400 });
    }
    
    const db = await getDb();
    
    // 타 사원과의 이메일 중복 검증
    const existing = await db.get('SELECT id FROM employees WHERE email = ? AND id != ?', [email, id]);
    if (existing) {
      return NextResponse.json({ success: false, error: '이미 타 사원이 사용 중인 이메일 주소입니다.' }, { status: 400 });
    }
    
    // 개인정보 재암호화 처리
    const resident_id_encrypted = encrypt(resident_id || '');
    const bank_encrypted = encrypt(bank_name || '미지정');
    const account_number_encrypted = encrypt(account_number || '');
    
    await db.run(
      `UPDATE employees SET
        name = ?,
        department = ?,
        position = ?,
        email = ?,
        birth_date = ?,
        resident_id_encrypted = ?,
        bank_encrypted = ?,
        account_number_encrypted = ?,
        dependents_count = ?,
        exclude_insurance = ?
      WHERE id = ?`,
      [
        name.trim(),
        department ? department.trim() : '',
        position ? position.trim() : '',
        email.trim(),
        birth_date || '',
        resident_id_encrypted,
        bank_encrypted,
        account_number_encrypted,
        parseInt(dependents_count, 10) || 1,
        parseInt(exclude_insurance, 10) || 0,
        id
      ]
    );
    
    return NextResponse.json({ success: true, message: '사원 정보가 성공적으로 수정되었습니다.' });
  } catch (error) {
    console.error('❌ PUT Employee API Error:', error);
    return NextResponse.json({ success: false, error: '사원 정보 수정에 실패했습니다.' }, { status: 500 });
  }
}

/**
 * 특정 사원을 시스템에서 영구 삭제합니다 (외래키 제약조건에 의해 급여 내역도 자동 삭제됩니다).
 */
export async function DELETE(request, { params }) {
  try {
    const { id } = params;
    const db = await getDb();
    
    await db.run('DELETE FROM employees WHERE id = ?', [id]);
    
    return NextResponse.json({ success: true, message: '사원이 정상적으로 삭제되었습니다.' });
  } catch (error) {
    console.error('❌ DELETE Employee API Error:', error);
    return NextResponse.json({ success: false, error: '사원 삭제에 실패했습니다.' }, { status: 500 });
  }
}
