Name:
Coding Standards

Type:
Knowledge

Purpose:
Coding guidelines and standards

Use When:
* coding
* style
* refactoring

---

---
Purpose: "Defines coding standards, stylistic rules, and micro-loop practices."
Inputs: "Code Implementation Plan"
Outputs: "Refactoring Rubrics, Code Quality Constraints"
Provides: "Frontend Rules, Backend Rules, Code Style"
References: []
Referenced_By: ["Thinking_Engine.md"]
Produces: "Code Quality Guidelines"
Allowed_References: []
Forbidden_References: ["Project_Brain/*", "Constitution.md", "Runtime_Kernel.md"]
---

# Coding Standards Pack

## Purpose
개발 시 코드를 작성하고 리팩토링하는 데 필요한 글로벌 코딩 표준과 루브릭을 제공합니다. (기존 AGENTS.md.bak 에서 마이그레이션됨)

## Definitions
- **Micro-loop**: 기능을 작은 단위로 쪼개어 단계별 개발 및 빌드 테스트를 반복하는 과정.

## Facts
- 너무 큰 함수는 인지 부하를 높이며 유지보수성을 악화시킵니다.

## Guidance
### 1. 일반 코딩 수칙
- **점진적 마이크로 루프**: 큰 피처는 작게 쪼개어 에러 누적을 막습니다.
- **에러 원인 투명성**: 오류 시 상세 로그 및 스택 트레이스 전체를 확인하십시오.
- **API Key 격리**: 민감 토큰은 소스 내 하드코딩하지 않고 환경변수로 분리하십시오.
- **기존 주석 보존**: 유용한 설명 주석 및 docstring을 임의로 제거하지 마십시오.

### 2. 프론트엔드 (React / Vanilla JS)
- **관심사 분리**: 연산 로직, 외부 API 호출 등은 `lib/` 등 독립 모듈로 분리하십시오.
- **전역 스코프 보호**: 전역 변수 오염을 금지하고 모듈 단위로 캡슐화하십시오.
- **복잡도 제어**: 비즈니스 로직 함수는 최대 50줄, 복잡한 렌더러라도 300줄 이하로 유지하며 가드 절(Guard Clause)을 적극 사용하십시오.

### 3. 백엔드 (Next.js API & SQLite)
- **Stateless 유지**: Serverless 구동을 고려해 상태 저장은 반드시 DB를 경유하십시오.
- **예외 처리 보장**: CRUD는 `try-catch`로 감싸고 적절한 HTTP 코드를 반환하십시오.
- **DB 커넥션 싱글톤**: SQLite 커넥션 캐싱 및 싱글톤 패턴을 유지하여 커넥션 중복 생성을 차단하십시오.

## Selection Guidance
- `IF task == "Write Code" OR "Refactor Code" THEN strictly apply Coding Standards Pack`

## References
- None
