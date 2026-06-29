Name:
Orchestration Pack

Type:
Agents

Purpose:
Agent orchestration

Use When:
* orchestration
* multi-agent

---

---
Purpose: "Defines rules for multi-agent orchestration and coordination."
Inputs: "Complex multi-step task"
Outputs: "Orchestration Strategy"
Provides: "Agent routing and sync rules"
References: []
Referenced_By: ["Thinking_Engine.md"]
Produces: "Orchestration Plan"
Allowed_References: []
Forbidden_References: ["Project_Brain/*", "Constitution.md", "Runtime_Kernel.md"]
---

# Orchestration Pack

## Purpose
다수의 에이전트가 협력하여 대규모 프로젝트를 수행할 때(Gear 4)의 오케스트레이션 룰을 정의합니다.

## Definitions
- **Orchestration**: 여러 에이전트 간의 작업 분배, 상태 동기화 및 결합 과정.

## Facts
- 병렬 작업 시 각 에이전트 간의 데이터 및 소스코드 충돌 위험이 존재합니다.

## Guidance
- 오케스트레이션 진입 전 명확한 Dependency Graph를 설계하십시오.
- 에이전트 간의 작업은 명확한 인터페이스 기반으로 분할되어야 합니다.

## Selection Guidance
- `IF task complexity == Gear 4 AND involves multi-agents THEN use Orchestration Pack`

## References
- None
