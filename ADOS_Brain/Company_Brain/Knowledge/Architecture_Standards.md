Name:
Architecture Standards

Type:
Knowledge

Purpose:
General architecture standards

Use When:
* architecture
* design

---

---
Purpose: "Defines global software architecture standards."
Inputs: "Architecture Requirements"
Outputs: "Architecture Guidelines"
Provides: "System design principles"
References: []
Referenced_By: ["Thinking_Engine.md"]
Produces: "Architectural Integrity"
Allowed_References: []
Forbidden_References: ["Project_Brain/*", "Constitution.md", "Runtime_Kernel.md"]
---

# Architecture Standards Pack

## Purpose
소프트웨어를 설계하고 구성할 때 지켜야 할 전사적 아키텍처 원칙을 정의합니다.

## Definitions
- **Architecture**: 시스템의 구성요소 간의 관계와 구조.

## Facts
- 의존성은 단방향으로 흐르는 것이 가장 안정적입니다.

## Guidance
- 단일 책임 원칙(SRP)을 철저히 준수하십시오.
- 무분별한 의존성 주입과 결합을 피하십시오.

## Selection Guidance
- `IF designing a new feature OR restructuring code THEN use Architecture Standards Pack`

## References
- None
