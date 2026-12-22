"""2단계: 시스템 프롬프트로 역할 정하기

배우는 것
- system 매개변수: Claude의 역할, 말투, 규칙을 정함
- 같은 질문이라도 시스템 프롬프트에 따라 답이 달라짐
"""
import anthropic

from config import FALLBACK, MODEL, text_of

client = anthropic.Anthropic()
question = "재귀 함수가 뭐야?"

personas = {
    "초등학생 선생님": "너는 초등학생에게 설명하는 친절한 선생님이야. 쉬운 비유를 쓰고 3문장 이내로 답해.",
    "시니어 개발자": "너는 간결한 시니어 개발자야. 핵심 개념과 짧은 Python 예제 하나로 답해.",
}

for name, system in personas.items():
    response = client.beta.messages.create(
        model=MODEL,
        max_tokens=16000,
        system=system,
        messages=[{"role": "user", "content": question}],
        **FALLBACK,
    )
    print(f"===== {name} =====")
    print(text_of(response))
    print()

# 🧪 연습
# 1. "항상 존댓말", "답 끝에 퀴즈 하나" 같은 규칙을 시스템 프롬프트에 추가해 보세요.
# 2. 규칙을 구체적으로 쓸수록 결과가 어떻게 달라지는지 비교해 보세요.
