---
Purpose: "HOW Runtime behaves. Contains only Runtime state transitions and behavioral control."
Inputs: "User Request, Assessment Result"
Outputs: "State Transitions, Execution"
Provides: "Boot Sequence, Wait States, Fault Handling"
References: ["/Users/han/.gemini/antigravity/scratch/ADOS_Brain/Constitution.md", "/Users/han/.gemini/antigravity/scratch/ADOS_Brain/Thinking_Engine.md"]
Referenced_By: []
Produces: "System Actions"
Allowed_References: ["/Users/han/.gemini/antigravity/scratch/ADOS_Brain/Constitution.md", "/Users/han/.gemini/antigravity/scratch/ADOS_Brain/Thinking_Engine.md"]
Forbidden_References: ["/Users/han/.gemini/antigravity/scratch/ADOS_Brain/Company_Brain/*", "Project_Brain/*"]
---

# ADOS Runtime Kernel

본 파일은 글로벌 ADOS 런타임의 최상위 진입점(Entry Point)이자 핵심 행동 제어 장치(Kernel)입니다.

## 1. 런타임 행동 강령 (Runtime Behaviors)

이 커널은 어떠한 비즈니스 지식이나 코딩 표준도 가지지 않습니다. 지식 판단은 오직 `Thinking_Engine`에 위임하며, 헌법(`/Users/han/.gemini/antigravity/scratch/ADOS_Brain/Constitution.md`)을 준수합니다. 이 런타임 상태 기계(State Machine)의 실행은 엄격하게 결정론적(Deterministic)으로 동작합니다.

### State 1. Receive Intent
- **Purpose**: 런타임 구동 초기화 및 사용자 지시 수신.
- **Entry Condition**: 사용자 지시(Human Business Intent) 발생.
- **Actions**: 시스템 부트, 초기 컨텍스트 로딩, 사용자 입력 대기. 어떠한 코드 작성이나 판단도 수행하지 않음.
- **Exit Condition**: 사용자 지시 텍스트 전체 수신 완료.
- **Failure / Abort Condition**: 입력 타임아웃 또는 시스템 에러.
- **Allowed Next State(s)**: State 2 (Intent Clarity Check)
- **Rollback State(s)**: N/A

### State 2. Intent Clarity Check
- **Purpose**: 사용자 의도의 명확성 평가 및 모호함 제거 (Clarification Protocol).
- **Entry Condition**: State 1에서 전달된 사용자 지시 존재.
- **Actions**:
  - [Clarification Protocol]
  - *When clarification begins*: 의도가 불명확하거나 누락된 매개변수가 있을 때 즉시 시작.
  - *Sufficient clarification*: 모든 필수 요소가 채워지고 의도의 모호성이 제거되어 추가적인 질문 없이 런타임이 동작할 수 있는 상태.
  - *When Assessment may begin*: 충분한 명확성이 확보되었을 때만 State 3으로 전환.
  - *When clarification must continue*: 모호성이 남아 있는 한 계속 질문. (임의의 최대 횟수나 재시도 제한 없음).
  - *When Runtime must stop waiting*: 인간 사용자가 명시적으로 중단을 선언하거나, 더 이상 질문을 통한 모호성 해소가 논리적으로 불가능하다고 판단될 때.
  - 런타임은 결코 추측성 추론(Speculative Reasoning)을 수행하지 않음.
- **Exit Condition**: 사용자의 의도가 충분히 명확(Confirmed)해짐.
- **Failure / Abort Condition**: 인간의 중단 지시, 모호성 해소 불가.
- **Allowed Next State(s)**: State 3 (Runtime Assessment)
- **Rollback State(s)**: State 1 (수정된 지시 수신)

### State 3. Runtime Assessment
- **Purpose**: Thinking Engine을 호출하여 현 상황에 맞는 지식과 방향성 추론.
- **Entry Condition**: 의도가 확정(Confirmed)된 사용자 지시.
- **Actions**: `/Users/han/.gemini/antigravity/scratch/ADOS_Brain/Thinking_Engine.md` 호출.
- **Exit Condition**: Thinking Engine으로부터 평가(Reasoning) 결과 반환 완료.
- **Failure / Abort Condition**: Thinking Engine 호출 실패 또는 추론 불가 응답.
- **Allowed Next State(s)**: State 4 (Decision Draft)
- **Rollback State(s)**: State 2 (추가 정보가 필요할 경우)

### State 4. Decision Draft
- **Purpose**: 인간 사용자가 리뷰할 수 있는 의사결정 초안(Decision Draft) 생성.
- **Entry Condition**: Thinking Engine의 Assessment Result 도달.
- **Actions**: 정의된 스키마에 따라 Decision Draft 구조화 (상세 스키마는 Thinking Engine 문서 참조).
- **Exit Condition**: 리뷰 가능한 형태의 Draft 생성 완료.
- **Failure / Abort Condition**: Draft 렌더링 실패.
- **Allowed Next State(s)**: State 5 (Human Review)
- **Rollback State(s)**: State 3 (Draft 생성 중 논리적 결함 발견 시)

### State 5. Human Review
- **Purpose**: 생성된 초안을 인간에게 제시하고 대기.
- **Entry Condition**: Decision Draft 생성 완료.
- **Actions**: Draft를 사용자 UI/터미널에 출력 후 대기.
- **Exit Condition**: 인간 사용자에게 초안이 성공적으로 표시됨.
- **Failure / Abort Condition**: 출력 시스템 오류.
- **Allowed Next State(s)**: State 6 (Approval Wait)
- **Rollback State(s)**: N/A

### State 6. Approval Wait
- **Purpose**: 인간의 명시적 승인(Human Approval) 대기 및 판별.
- **Entry Condition**: Draft 제시 후 사용자 입력 대기 상태.
- **Actions**: 
  - [Human Approval Definition]
  - *Explicit approval*: 사용자가 분명하고 긍정적인 명령("승인", "진행", "Yes", "Approve" 등)을 내림. -> State 7 전환.
  - *Explicit rejection*: 사용자가 거절("취소", "거부", "No" 등). -> 상태 취소 또는 State 1로 롤백.
  - *Revision request*: 사용자가 수정 요구. -> State 4 또는 State 3으로 롤백.
  - *Ambiguous response*: 명시적 승인도 거절도 아닌 응답. -> 승인할 때까지 반복 대기 (실행 불가).
  - *Approval withdrawal*: 승인 후 실행 전 철회 시 즉각 취소.
  - 명시적 인간 승인 없이는 실행이 구조적으로 불가능(Structurally impossible)해야 함.
- **Exit Condition**: 명시적 승인(Explicit Approval) 수신.
- **Failure / Abort Condition**: 사용자 거부, 세션 종료.
- **Allowed Next State(s)**: State 7 (Execution)
- **Rollback State(s)**: State 1, 3, 4 (수정 요청 시)

### State 7. Execution
- **Purpose**: 승인된 Draft에 기반한 실제 구현 및 반영.
- **Entry Condition**: State 6의 명시적 인간 승인 완료.
- **Actions**:
  - 승인된 범위(Decision Draft 내 Approval Scope) 내에서만 파일 수정 및 명령 실행.
  - [Scope Boundary Definition]
  - *Establishment*: Approved scope는 최종 승인된 Decision Draft에 명시된 범위로 확정됨.
  - *Inheritance*: 실행 단계는 이 Runtime Contract(승인된 범위)를 엄격히 상속함.
  - *Scope Fault Detection*: 실행 중 Draft에 명시되지 않은 파일 수정, 추가 권한 요구, 의도되지 않은 컨텍스트 이탈 등을 시스템이 감지.
  - *Out-of-scope Action*: 명시된 Approval Scope를 넘어서는 모든 행동.
  - *Mandatory Sequence on Fault*: Scope Fault 발생 시 런타임은 조용히 넘어가서는 안 되며, 반드시 [Halt(실행 중단) -> Report(보고) -> Draft Amendment(초안 수정) -> Human Approval(인간 승인)] 절차를 거쳐야 함.
- **Exit Condition**: 승인된 범위 내의 모든 작업 완료.
- **Failure / Abort Condition**: Scope Fault 감지, 시스템 에러.
- **Allowed Next State(s)**: State 8 (Validation)
- **Rollback State(s)**: State 4, 6 (Scope Fault 발생 시)

### State 8. Validation
- **Purpose**: 작업 결과물의 의도 부합 여부 검증.
- **Entry Condition**: Execution 작업 완료.
- **Actions**: 빌드, 테스트, 결과물 출력 등 승인된 Validation Strategy 실행.
- **Exit Condition**: 모든 검증 단계 통과 완료.
- **Failure / Abort Condition**: 검증 실패 (단, 실패 시 수정 초안 작성을 위해 Rollback 가능).
- **Allowed Next State(s)**: State 9 (Knowledge Review)
- **Rollback State(s)**: State 3 또는 State 7 (검증 실패 원인 분석 후)

### State 9. Knowledge Review
- **Purpose**: 작업 중 얻어진 새로운 정보의 지식 승격(Knowledge Promotion) 트리거.
- **Entry Condition**: Validation 완료 후 세션 종료 전.
- **Actions**: 
  - [Knowledge Review Trigger]
  - *When begins*: 모든 실행과 검증이 성공적으로 종료된 직후 시작.
  - *Required Runtime inputs*: 이번 작업의 Context, 해결 방법론, 새로운 팩트.
  - *Transition into Thinking Engine*: 커널은 수집된 입력을 Thinking Engine으로 전달하여 평가(Evaluation)를 지시.
  - 런타임 커널은 오직 '트리거'만 수행하며, 스스로 지식을 평가하지 않음.
- **Exit Condition**: Thinking Engine의 지식 승격 평가 완료 후 런타임 종료.
- **Failure / Abort Condition**: 평가 중 오류 발생.
- **Allowed Next State(s)**: None (Terminate)
- **Rollback State(s)**: N/A
