import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';

let dbInstance = null;

/**
 * SQLite 데이터베이스 연결을 획득하고 필요한 스키마를 초기화합니다.
 * Next.js 핫 리로딩 시 커넥션 누수를 방지하기 위해 캐싱 인스턴스를 활용합니다.
 */
export async function getDb() {
  if (dbInstance) {
    return dbInstance;
  }

  // 로컬 파일 기반 SQLite 데이터베이스 경로 지정
  const dbPath = path.join(process.cwd(), 'database.db');
  
  dbInstance = await open({
    filename: dbPath,
    driver: sqlite3.Database
  });

  // 외래 키(Foreign Key) 활성화
  await dbInstance.run('PRAGMA foreign_keys = ON');

  // 스키마 자동 생성 및 테이블 세팅
  await initializeSchema(dbInstance);

  return dbInstance;
}

/**
 * 스키마 초기화 함수
 */
async function initializeSchema(db) {
  // 1. 사원 정보 테이블 (민감인적정보 및 계좌는 암호화하여 저장)
  await db.exec(`
    CREATE TABLE IF NOT EXISTS employees (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      department TEXT,
      position TEXT,
      email TEXT UNIQUE NOT NULL,
      birth_date TEXT,
      resident_id_encrypted TEXT NOT NULL,      -- 주민등록번호 암호화 저장
      bank_encrypted TEXT NOT NULL,             -- 급여 은행명 암호화 저장
      account_number_encrypted TEXT NOT NULL,   -- 계좌번호 암호화 저장
      dependents_count INTEGER DEFAULT 1,       -- 부양가족 수 (소득세 계산용)
      exclude_insurance INTEGER DEFAULT 0,      -- 4대보험 계산 제외 여부 (0: 포함, 1: 제외)
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    )
  `);

  // 2. 급여 입력 테이블 (귀속년월별 각 사원의 20개 과세 항목과 14개 비과세 항목 입력값)
  let taxableCols = Array.from({ length: 20 }, (_, i) => `taxable_${i + 1} INTEGER DEFAULT 0`).join(',\n');
  let nontaxableCols = Array.from({ length: 14 }, (_, i) => `nontaxable_${i + 1} INTEGER DEFAULT 0`).join(',\n');

  await db.exec(`
    CREATE TABLE IF NOT EXISTS salary_inputs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      year INTEGER NOT NULL,
      month INTEGER NOT NULL,
      employee_id TEXT NOT NULL,
      payment_date TEXT NOT NULL,
      ${taxableCols},
      ${nontaxableCols},
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
      UNIQUE(year, month, employee_id)
    )
  `);

  // 3. 급여대장 결과 테이블 (4대보험 공제액 및 소득세, 실지급액 연산 결과 적재)
  await db.exec(`
    CREATE TABLE IF NOT EXISTS salary_sheets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      year INTEGER NOT NULL,
      month INTEGER NOT NULL,
      employee_id TEXT NOT NULL,
      total_taxable INTEGER DEFAULT 0,
      total_non_taxable INTEGER DEFAULT 0,
      national_pension INTEGER DEFAULT 0,
      health_insurance INTEGER DEFAULT 0,
      long_term_care INTEGER DEFAULT 0,
      employment_insurance INTEGER DEFAULT 0,
      income_tax INTEGER DEFAULT 0,
      local_income_tax INTEGER DEFAULT 0,
      total_deductions INTEGER DEFAULT 0,
      net_pay INTEGER DEFAULT 0,
      finalized INTEGER DEFAULT 0,              -- 확정 여부 (0: 임시, 1: 확정)
      synced INTEGER DEFAULT 0,                 -- 구글 시트 동기화 여부 (0: 미동기, 1: 동기완료)
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
      UNIQUE(year, month, employee_id)
    )
  `);

  // 4. 시스템 설정 테이블 (과세/비과세 항목 라벨 및 4대보험 계산 요율 정보 백업)
  await db.exec(`
    CREATE TABLE IF NOT EXISTS payroll_configs (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `);
}
