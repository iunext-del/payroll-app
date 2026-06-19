#!/bin/bash
# Antigravity 리팩토링 하네스 - 검증 스크립트 (payroll 프로젝트 전용)
# 이 스크립트는 코드 수정 전후로 시스템이 안정적인지 자동으로 검사합니다.

set -e

# Node.js 및 npm 설치 여부 검사
if ! command -v node &> /dev/null || ! command -v npm &> /dev/null; then
  echo "⚠️ [Harness] 로컬 환경에 Node.js 또는 npm이 설치되어 있지 않습니다."
  exit 1
fi

echo "🔄 [Harness] 1. 의존성 설치 상태 확인 중..."
npm install

echo "🔍 [Harness] 2. 자바스크립트 파일 구문(Syntax) 오류 스캔..."
SYNTAX_ERROR=0
# app, lib, components, scripts 디렉토리 내의 모든 JS 파일 검증
while read -r file; do
  if ! node --check "$file"; then
    echo "❌ [Syntax Error] $file 파일에 문법 오류가 있습니다."
    SYNTAX_ERROR=1
  fi
done < <(find app lib components scripts -name "*.js" -type f 2>/dev/null)

if [ $SYNTAX_ERROR -ne 0 ]; then
  echo "❌ [Harness] 구문 검사 실패. 문법 오류를 해결해 주세요."
  exit 1
fi
echo "✅ [Harness] 모든 자바스크립트 파일의 구문이 정상입니다."

echo "🌐 [Harness] 3. Next.js 로컬 빌드 검증..."
if npm run build; then
  echo "✅ [Harness] Next.js 빌드가 성공적으로 완료되었습니다."
else
  echo "❌ [Harness] Next.js 빌드가 실패했습니다. 코드를 점검해 주세요."
  exit 1
fi

echo "🧪 [Harness] 4. 테스트 하네스 로직 검증..."
if node scripts/test_harness.js; then
  echo "✅ [Harness] 테스트 하네스 검증을 모두 성공적으로 통과했습니다."
else
  echo "❌ [Harness] 테스트 하네스 실패. 테스트 결과를 확인해 주세요."
  exit 1
fi

echo "🎉 [Harness] 모든 검증 단계를 무사히 마쳤습니다."
exit 0
