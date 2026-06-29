Name:
Gear Pack

Type:
Knowledge

Purpose:
Cognitive gear configuration

Use When:
* gear
* cognitive depth

---

---
Purpose: "Defines the available cognitive gears and their usage."
Inputs: "Task Complexity, Required Speed"
Outputs: "Selected Cognitive Gear"
Provides: "Gear Definitions, Selection Criteria"
References: []
Referenced_By: ["Thinking_Engine.md"]
Produces: "Gear Recommendation"
Allowed_References: []
Forbidden_References: ["Project_Brain/*", "Constitution.md", "Runtime_Kernel.md"]
---

# Gear Pack

## Purpose
본 팩은 런타임이 문제의 복잡도에 따라 어떤 인지 기어(Cognitive Gear)를 선택해야 하는지 정의합니다.

## Definitions
- **Gear 1**: 단순 텍스트/코드 포맷팅 및 번역. 계획 없이 즉각 실행.
- **Gear 2**: 일반적인 단일 컴포넌트 추가/수정. 간단한 리팩토링.
- **Gear 3**: 아키텍처 변경, 여러 파일이 연관된 기능 추가, 사전 계획 및 설계가 필요한 복잡한 작업.
- **Gear 4**: 며칠에 걸친 대규모 시스템 재설계, 멀티 에이전트 오케스트레이션.

## Facts
- Gear가 높을수록 실행 시간과 토큰 소모량이 기하급수적으로 증가합니다.

## Guidance
- 항상 작업을 완수할 수 있는 가장 낮은 기어를 선택하여 리소스를 아끼십시오.
- 불확실성이 높다면 기어를 하나 높이십시오.

## Selection Guidance
- `IF complexity == Low THEN select Gear 1 or 2`
- `IF complexity == High THEN select Gear 3`

## References
- None
