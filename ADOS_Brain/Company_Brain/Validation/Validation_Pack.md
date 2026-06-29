Name:
Validation Pack

Type:
Validation

Purpose:
Validation procedures

Use When:
* validation
* testing
* verification

---

---
Purpose: "Defines safety, validation, and regression prevention rules."
Inputs: "Planned Code Changes, Environment State"
Outputs: "Validation Checklist, Safety Constraints"
Provides: "Safety Guidelines, Data Integrity Rules"
References: []
Referenced_By: ["Thinking_Engine.md"]
Produces: "Safety Assurance"
Allowed_References: []
Forbidden_References: ["Project_Brain/*", "Constitution.md", "Runtime_Kernel.md"]
---

# Validation Pack

## Purpose
코드 수정 및 배포 시 시스템의 무결성을 보장하고 회귀(Regression)를 방지하기 위한 안전 수칙을 정의합니다. (기존 AGENTS.md.bak 에서 마이그레이션됨)

## Definitions
- **Safety Guard**: 장애 발생 시 원상 복구가 가능하도록 하는 최소한의 안전 장치.

## Facts
- 데이터를 보존하지 않은 상태에서의 파괴적 변경은 영구적 데이터 손실을 유발합니다.

## Guidance
1. **안전 백업 Guard**: 실제 코드를 수정하기 직전, 주요 소스나 로컬 DB를 백업하십시오.
2. **확정 레코드 데이터 락킹**: 최종 비즈니스 상태가 완결된 핵심 데이터(인적 정보, 주소, 결제 금액 등)는 덮어써지지 않도록 철저히 보호하십시오.
3. **삭제 전 승인**: 불필요한 레거시 코드나 UI 엘리먼트는 독단적으로 삭제하지 않고 사전 승인을 받으십시오.
4. **동작 환경 정합성 일치**: 모의 API와 실제 API 등 조건 분기를 수정할 때는 양측 정합성을 일치시키십시오.
5. **과거 히스토리 역추적(Git Log Trace)**: 새로운 코드 수정 전 `git log -p`를 조회하여 과거 픽스 코드를 무효화하지 않는지 교차 검증하십시오.

## Selection Guidance
- `IF modifying legacy code OR database schemas THEN strictly apply Validation Pack`

## References
- None
