Name:
Brain Scope Pack

Type:
Knowledge

Purpose:
Brain scope and boundaries

Use When:
* scope
* brain architecture

---

---
Purpose: "Defines the scope and boundaries of the Project Brain."
Inputs: "Current Context, User Query"
Outputs: "Brain Scope Boundary"
Provides: "Directory search boundaries, Project contexts"
References: []
Referenced_By: ["Thinking_Engine.md"]
Produces: "Search Path Limits"
Allowed_References: []
Forbidden_References: ["Constitution.md", "Runtime_Kernel.md"]
---

# Brain Scope Pack

## Purpose
프로젝트 지식(Project Brain)을 탐색할 때의 범위와 한계를 정의합니다.

## Definitions
- **Scope**: 에이전트가 코드를 탐색하거나 지식을 검색할 수 있는 디렉토리 및 시스템 한계.

## Facts
- 프로젝트 지식은 해당 프로젝트의 루트 또는 `.agents` 디렉토리 내에 존재합니다.

## Guidance
- 관련 없는 타 프로젝트의 Brain을 침범하여 참조하지 마십시오.

## Selection Guidance
- `IF task relates to Project A THEN restrict scope to Project A directory`

## References
- None
