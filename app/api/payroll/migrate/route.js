import { NextResponse } from 'next/server';
import { migrateExcelData } from '../../../../lib/excelParser.js';

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');
    
    if (!file) {
      return NextResponse.json({ error: '업로드된 파일이 없습니다.' }, { status: 400 });
    }
    
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    
    // 엑셀 파싱 및 DB 적재 실행
    const result = await migrateExcelData(buffer);
    
    return NextResponse.json({
      success: true,
      message: '기존 엑셀 급여대장 데이터 이식이 완료되었습니다.',
      employeeCount: result.employeeCount,
      salaryCount: result.salaryCount
    });
  } catch (error) {
    console.error('❌ Excel Migration API Error:', error);
    return NextResponse.json({
      success: false,
      error: error.message || '엑셀 파일을 파싱하는 도중 오류가 발생했습니다.'
    }, { status: 500 });
  }
}
