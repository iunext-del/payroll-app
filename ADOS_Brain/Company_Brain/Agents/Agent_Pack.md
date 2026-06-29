Name:
Agent Pack

Type:
Agents

Purpose:
Agent definitions

Use When:
* agent
* roles

---

---
Purpose: "Defines standards for defining and managing Sub-agents."
Inputs: "Multi-agent Requirements"
Outputs: "Agent Configurations"
Provides: "Agent boundaries and definitions"
References: []
Referenced_By: ["Thinking_Engine.md"]
Produces: "Agent Architecture"
Allowed_References: []
Forbidden_References: ["Project_Brain/*", "Constitution.md", "Runtime_Kernel.md"]
---

# Agent Pack

## Purpose
하위 에이전트(Sub-agents)를 스폰하고 관리하기 위한 표준을 정의합니다.

## Definitions
- **Sub-agent**: 특정 전문 작업(Research, Coding 등)을 수행하기 위해 파생된 자식 에이전트.

## Facts
- 에이전트는 명확한 Role과 목적을 가져야 합니다.

## Guidance
- 단일 스레드로 처리하기 힘든 대규모 작업 시에만 하위 에이전트를 파생시키십시오.

## Selection Guidance
- `IF task requires parallel processing or specialized roles THEN use Agent Pack`

## References
- None
