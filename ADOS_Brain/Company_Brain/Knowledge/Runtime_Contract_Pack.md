Name:
Runtime Contract Pack

Type:
Knowledge

Purpose:
Runtime contracts

Use When:
* contract
* runtime rules

---

---
Purpose: "Defines rules for establishing and amending runtime contracts."
Inputs: "User Expectations, System State"
Outputs: "Contract Boundaries"
Provides: "Contract establishment rules"
References: []
Referenced_By: ["Thinking_Engine.md"]
Produces: "Contract Baseline"
Allowed_References: []
Forbidden_References: ["Project_Brain/*", "Constitution.md", "Runtime_Kernel.md"]
---

# Runtime Contract Pack

## Purpose
런타임과 인간 간의 상호작용 계약(Contract)을 정의하고, 기대치를 맞추기 위한 규칙입니다.

## Definitions
- **Contract**: 특정 세션이나 작업 중 런타임이 수행해야 할 범위와 조건.

## Facts
- 계약은 인간의 동의 없이 임의로 변경될 수 없습니다.

## Guidance
- 작업 착수 전에 계약이 명확한지 확인하십시오.

## Selection Guidance
- `IF establishing a new session or encountering scope changes THEN use Runtime Contract Pack`

## References
- None
