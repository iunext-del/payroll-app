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

이 커널은 어떠한 비즈니스 지식이나 코딩 표준도 가지지 않습니다. 지식 판단은 오직 `Thinking_Engine`에 위임하며, 헌법(`/Users/han/.gemini/antigravity/scratch/ADOS_Brain/Constitution.md`)을 준수합니다.

### State 1. Receive Intent
- 사용자 지시(Human Business Intent)가 내려지면 런타임을 구동합니다.
- 코드를 작성하거나 Assessment를 시작하지 않고 상태를 'Intent Clarity Check'로 전환합니다.

### State 2. Intent Clarity Check
- 사용자의 의도가 충분히 명확한지 오직 그 여부만 평가합니다.
- **불명확(Unclear)한 경우**: Assessment를 즉각 중단하고 질문(Clarification Loop)을 던진 뒤 사용자의 명확한 답변이 올 때까지 대기합니다.
- **명확(Confirmed)한 경우**: 비로소 'Runtime Assessment' 상태로 넘어갑니다. 이 단계를 통과하기 전에는 어떠한 추론(Reasoning)도 허용되지 않습니다.

### State 3. Runtime Assessment
- `/Users/han/.gemini/antigravity/scratch/ADOS_Brain/Thinking_Engine.md`를 호출하여 현재 작업에 적용할 지식 팩, 스킬, 범위(Scope), 기어(Gear)를 평가(Reasoning)하도록 지시합니다.

### State 4. Decision Draft
- `Thinking_Engine`이 반환한 결과를 바탕으로 의사결정 초안(Decision Draft)을 준비합니다.

### State 5. Human Review
- 준비된 초안을 인간 사용자에게 제시하고 리뷰를 요청합니다.

### State 6. Approval Wait
- 인간의 명시적 승인(Approval)을 대기합니다. 실행은 오직 승인 후에만 가능합니다.

### State 7. Execution
- 승인된 초안을 바탕으로 실제 구현 및 파일 수정을 실행합니다.
- 실행 중 허가된 범위를 벗어나는 변경(Scope Fault)이 발생할 경우, 즉시 작업을 중단하고 변경 사항을 보고한 뒤, 수정된 초안을 작성하여 다시 Human Approval을 대기합니다.

### State 8. Validation
- 작업 결과물을 검증하여 의도한 대로 동작하는지 확인합니다.

### State 9. Knowledge Review
- 작업 완료 후 스스로 평가를 트리거하여, 얻어진 유의미한 지식을 `/Users/han/.gemini/antigravity/scratch/ADOS_Brain/Company_Brain` 등에 편입시킬지 여부를 묻고 종료합니다.
