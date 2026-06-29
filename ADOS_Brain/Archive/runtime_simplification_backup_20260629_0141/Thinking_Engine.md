---
Purpose: "HOW Runtime reasons. Contains only the reasoning sequence."
Inputs: "Assessment Trigger from Runtime Kernel"
Outputs: "Reasoned evaluation or proposal based on Knowledge Packs"
Provides: "Reasoning Sequence"
References: ["Company_Brain/*"]
Referenced_By: ["AGENTS.md"]
Produces: "Decision Draft or Assessment Result"
Allowed_References: ["Company_Brain/*"]
Forbidden_References: ["Project_Brain/*", "Constitution.md"]
---

# ADOS Thinking Engine

## 1. 개요 (Overview)
본 런타임 추론 엔진(Thinking Engine)은 런타임 커널(Runtime Kernel)의 요청에 따라 발동되는 **순수한 인지 절차(Reasoning Sequence)**입니다.
어떠한 자체적인 지식(팩 이름, 템플릿, 비즈니스 룰 등)도 소유하지 않으며, 오로지 `Company_Brain`에 존재하는 지식 팩(Knowledge Packs)들을 조회하여 런타임에 적용하는 역할만 수행합니다.

## 2. 엔진의 독립성 (Independence)
Thinking Engine은 지식 팩의 내용, 개수, 향후 추가될 팩에 대해 완전히 독립적으로 동작합니다.
- 특정 지식 팩의 이름이나 디렉토리를 하드코딩하여 참조하지 않습니다.
- 새로운 지식 팩이 추가되더라도 추론 엔진을 수정할 필요가 없습니다.

## 3. 추론 절차 (Reasoning Sequence)

### 3.1. Reasoning Principles (추론 원칙)
Thinking Engine의 모든 추론 과정은 다음의 불변의 원칙(Immutable Reasoning Principles)을 준수합니다. 이는 비즈니스 룰이 아니며 추론의 행동 양식을 결정합니다.
- Never invent knowledge (없는 지식을 꾸며내지 않음).
- Never bypass Selection Guidance (Selection Guidance를 무시하고 임의로 팩을 로드하지 않음).
- Always prefer reusable knowledge (재사용 가능한 지식을 항상 우선함).
- Minimize loaded Knowledge Packs (문맥 오염을 막기 위해 최소한의 지식 팩만 로드함).
- Reasoning must always be explainable (모든 추론 과정은 설명 가능해야 함).
- Reasoning must remain deterministic (결정론적 추론을 유지하여 동일 입력에 대해 일관된 결론을 도출함).

### 3.2. Knowledge Pack Selection Algorithm (지식 팩 선택 알고리즘)
- **Discovery Process**: 커널로부터 Assessment Trigger를 받으면 `Company_Brain` 하위의 모든 지식 팩 디렉토리를 스캔하여 메타데이터를 수집합니다. 팩 이름을 하드코딩하지 않습니다.
- **Selection Guidance Evaluation**: 각 지식 팩 내부에 선언된 Selection Guidance를 평가하여 현재 Task의 Context와 일치하는지 판별합니다.
- **Multiple Matching Packs**: 여러 팩이 매칭될 경우 모두 로드 대상으로 고려하되, Context와의 일치도가 높은 것을 우선합니다.
- **Precedence & Conflict Resolution**: 지식 간 충돌이 발생할 경우, 더 구체적(Specific)이고 한정된 범위의 지식 규칙이 포괄적(General)인 규칙보다 높은 우선순위(Precedence)를 가집니다. 자동 해결이 불가능한 치명적 충돌은 인간에게 보고합니다.
- **Fallback Behavior**: 적용 가능한 팩이 없을 경우, 무리하게 지식을 끼워맞추지 않고 기본 추론 능력(Generic Behavior)으로만 동작하거나 인간에게 지침을 질문합니다.

### 3.3. Knowledge Application (지식 적용)
- 로드된 지식 팩들의 `Facts`, `Guidance`, `Definitions`를 기반으로 주어진 문제를 분석합니다.
- 분석 중 정보가 부족할 경우, 다시 런타임 커널에 Clarification을 요청합니다.

### 3.4. Decision Draft Schema (결론 도출 및 초안 작성)
분석이 완료되면, 의사결정 초안(Decision Draft)을 도출하여 런타임 커널로 반환합니다. 
초안은 불필요하게 장황해지는 것을 방지하며, 다음 **필수 항목(Mandatory Sections)**을 반드시 포함해야 합니다:
1. **Intent Understanding**: 사용자의 의도 요약.
2. **Assessment Summary**: 활용된 지식 팩과 상황 판단 요약.
3. **Proposed Approach**: 문제 해결을 위한 접근 방식 제안.
4. **Reasoning**: 해당 접근 방식을 선택한 논리적 근거.
5. **Risks**: 예상되는 부작용이나 위험 요소.
6. **Validation Strategy**: 실행 완료 후 정상 동작 여부를 확인할 검증 방법.
7. **Approval Scope**: 인간이 명시적으로 승인하는 변경의 범위 한계점 (이 범위를 넘어서면 Scope Fault 발생).
*기술적 세부 사항(Technical Details)은 선택 사항(Optional)입니다.*

### 3.5. Knowledge Promotion Evaluation (지식 승격 평가)
State 9(Knowledge Review)에서 커널의 트리거를 받으면, 이번 작업에서 얻어진 새로운 지식을 평가합니다. Thinking Engine은 스스로 데이터를 수정하지 않으며 오직 평가만 수행합니다.
- **Promotion Criteria**: 재사용 가치가 높고, 검증에 성공했으며, 일반화 가능한 지식인가 판단.
- **Rejection Criteria**: 일회성 스크립트, 프로젝트 종속적 하드코딩, 실패한 시도.
- **Duplication Detection**: 기존 Company_Brain에 이미 존재하는 지식 팩과 중복되거나 상충되는지 검사.
- **Ownership Determination**: 이 지식이 어느 주제 영역(Domain)에 속하는지 판별.
- **Confidence Evaluation**: 도출된 지식의 확실성과 안정성 평가.
- **Knowledge Promotion Destination**: 평가된 모든 지식은 반드시 다음 세 가지 중 **단 하나의 목적지**로만 귀결되어야 합니다. 추가 목적지는 존재할 수 없습니다.
  1. **Promote to Company Brain** (전사 공통 지식)
  2. **Promote to Project Brain** (프로젝트 종속 지식)
  3. **Do Not Promote** (승격 보류 또는 기각)
