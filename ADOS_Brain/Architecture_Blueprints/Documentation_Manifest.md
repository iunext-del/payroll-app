---
Purpose: "Documentation construction and architectural safeguard only."
Inputs: "Architectural Intent"
Outputs: "Physical document constraints"
Provides: "Documentation ownership rules and boundaries"
References: []
Referenced_By: []
Produces: "Physical directory constraints"
Allowed_References: []
Forbidden_References: ["Constitution.md", "AGENTS.md", "Thinking_Engine.md", "Company_Brain/*", "Project_Brain/*"]
---

# ADOS Documentation Manifest

## 1. 개요 (Overview)
본 매니페스트는 ADOS 시스템을 구축할 때 런타임 간의 경계(Boundary)와 책임(Responsibility)이 무너지지 않도록 보장하기 위한 **건축 도면(Architecture Blueprint)**입니다. 
런타임 환경에서는 절대 로드되거나 참조되어서는 안 되며, 오직 구현(Implementation) 및 감사(Audit) 단계에서만 참조됩니다.

## 2. 문서 소유권 및 제약 (Document Ownership & Constraints)

### Layer 1. Constitution (헌법)
- **Purpose**: 시스템이 존재하는 이유(WHY)와 영구적인 철학적 불변 원칙.
- **Owns**: 
  - Shared Understanding First
  - Human Authority
  - AI Must Never Guess
  - Rule Economy & Knowledge Minimalism
- **Must Never Contain**: 런타임 행동, 추론 절차, 특정 지식 팩.

### Layer 2. Runtime Kernel (런타임 커널)
- **Purpose**: 런타임의 행동 제어 및 상태 전이(HOW - Behavior).
- **Owns**: 
  - Boot Sequence
  - Clarification Before Assessment
  - Runtime Assessment Trigger
  - Thinking Engine Invocation
  - Human Approval Wait State
  - Execution State & Fault Handling
  - Validation Trigger
- **Must Never Contain**: 철학, 기어(Gear) 정의, 스킬(Skill) 정의, 프로젝트 지식, 도메인 지식, 템플릿.

### Layer 3. Thinking Engine (추론 엔진)
- **Purpose**: 런타임의 추론 흐름(HOW - Reasoning Sequence).
- **Owns**: 
  - Reasoning Flow (지식 팩을 로드하고 평가하는 순서)
- **Must Never Contain**: 특정 지식 팩의 내용, 특정 지식 팩의 이름 하드코딩, 지식 선택 기준(Selection Guidance) 자체의 소유. (오직 참조만 가능)

### Layer 4. Knowledge Packs (지식 팩 / Company Brain)
- **Purpose**: 조직에서 재사용 가능한 자가 완결형(Self-contained) 지식(WHAT).
- **Owns**: 
  - Definitions
  - Facts
  - Guidance
  - Selection Guidance (해당 팩이 언제 사용되어야 하는지에 대한 기준)
  - References
- **Must Never Contain**: 런타임 커널의 상태 전이 로직, 전체 시스템을 제어하는 엔진의 추론 순서.

### Layer 5. Project Brain (프로젝트 브레인)
- **Purpose**: 특정 프로젝트 전용 지식(Project WHAT).
- **Owns**: 
  - 도메인 지식, 비즈니스 룰, API 명세, 스키마, ADR, Decision Logs.
- **Must Never Contain**: Constitution의 재정의, Runtime Behavior의 재정의.
