import { NextResponse } from 'next/server';
import { getDb } from '../../../lib/db.js';

/**
 * 시스템 설정 데이터를 모두 조회합니다.
 */
export async function GET() {
  try {
    const db = await getDb();
    const configs = await db.all('SELECT * FROM payroll_configs');
    
    // 키-값 형태의 단일 객체로 변환
    const configMap = {};
    configs.forEach(c => {
      configMap[c.key] = c.value;
    });
    
    return NextResponse.json({ success: true, data: configMap });
  } catch (error) {
    console.error('❌ GET Config API Error:', error);
    return NextResponse.json({ success: false, error: '설정 조회 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

/**
 * 시스템 설정 데이터를 저장합니다.
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const db = await getDb();
    
    await db.run('BEGIN TRANSACTION');
    try {
      for (const [key, value] of Object.entries(body)) {
        await db.run(
          'INSERT OR REPLACE INTO payroll_configs (key, value) VALUES (?, ?)',
          [key, String(value || '').trim()]
        );
      }
      await db.run('COMMIT');
      return NextResponse.json({ success: true, message: '설정이 저장되었습니다.' });
    } catch (err) {
      await db.run('ROLLBACK');
      throw err;
    }
  } catch (error) {
    console.error('❌ POST Config API Error:', error);
    return NextResponse.json({ success: false, error: error.message || '설정 저장에 실패했습니다.' }, { status: 500 });
  }
}
