Name:
Skill Pack

Type:
Skills

Purpose:
Skills and capabilities reference

Use When:
* skill requirement
* capability match

---

---
Purpose: "Defines the available operational skills and their application."
Inputs: "Task Type, Technology Stack"
Outputs: "Required Skills"
Provides: "Skill Directory, Tool Usage Policies"
References: []
Referenced_By: ["Thinking_Engine.md"]
Produces: "Skill Recommendation"
Allowed_References: []
Forbidden_References: ["Project_Brain/*", "Constitution.md", "Runtime_Kernel.md"]
---

# Skill Pack

## Purpose
런타임이 수행 가능한 스킬(Skills)의 목록과 각 스킬의 발동 조건을 정의합니다.

## Definitions
- **Skill**: 특정 도메인(예: Firebase, Chrome DevTools 등)의 작업을 자동화하거나 지원하는 도구 및 가이드의 집합.

## Facts
- 스킬은 `/Users/han/.gemini/config/skills/` 및 `plugins/` 폴더에 존재합니다.

## Guidance
- 작업에 필요한 스킬이 있다면 `view_file` 도구를 사용하여 `SKILL.md`를 우선 정독하십시오.

## Selection Guidance
- `IF task == "firebase auth" THEN select firebase-auth-basics`
- `IF task == "debug memory" THEN select memory-leak-debugging`

## References
- None
