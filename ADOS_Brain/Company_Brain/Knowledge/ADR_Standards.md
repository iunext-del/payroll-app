Name:
ADR Standards

Type:
Knowledge

Purpose:
Architecture Decision Records standard

Use When:
* ADR
* design decision

---

---
Purpose: "Defines standards for Architectural Decision Records (ADRs)."
Inputs: "Architectural Decision"
Outputs: "ADR Format"
Provides: "ADR structure and management rules"
References: []
Referenced_By: ["Thinking_Engine.md"]
Produces: "Standardized ADRs"
Allowed_References: []
Forbidden_References: ["Project_Brain/*", "Constitution.md", "Runtime_Kernel.md"]
---

# ADR Standards Pack

## Purpose
시스템의 핵심적인 설계 결정을 기록하는 ADR(Architecture Decision Record)의 작성 표준을 제공합니다.

## Definitions
- **ADR**: 특정 시점의 설계 결정, 배경, 그리고 결과를 기록하는 문서.

## Facts
- ADR은 나중에 합류하는 개발자나 미래의 AI에게 결정의 맥락을 제공합니다.

## Guidance
- 모든 중대한 아키텍처 결정 후에는 ADR을 작성하십시오.
- `Context`, `Decision`, `Consequences` 항목을 반드시 포함하십시오.

## Selection Guidance
- `IF an architectural decision is made AND needs documentation THEN use ADR Standards Pack`

## References
- None
