"""3단계: 여러 번 주고받는 대화 (챗봇 만들기)

배우는 것
- API는 이전 대화를 기억하지 않음(stateless) → 매번 대화 전체를 다시 보냄
- 답변은 response.content 그대로 기록에 추가 (텍스트만 뽑아 넣지 않기)
- 첫 메시지는 항상 user 역할

실행 후 대화를 입력하세요. 빈 줄이나 'q' 를 입력하면 끝납니다.
"""
import anthropic

from config import FALLBACK, MODEL, text_of

client = anthropic.Anthropic()
messages = []  # 대화 기록. 이 리스트가 곧 Claude의 "기억"입니다.

print("🤖 챗봇과 대화해 보세요. (끝내려면 q)")
while True:
    user_input = input("\n나: ").strip()
    if not user_input or user_input.lower() == "q":
        break

    messages.append({"role": "user", "content": user_input})
    response = client.beta.messages.create(
        model=MODEL,
        max_tokens=16000,
        system="너는 친근한 한국어 대화 상대야. 짧고 자연스럽게 답해.",
        messages=messages,
        **FALLBACK,
    )
    # 답변 블록 전체(thinking 블록 포함)를 그대로 기록에 추가합니다.
    messages.append({"role": "assistant", "content": response.content})

    print("Claude:", text_of(response))
    print(f"   (지금까지 보낸 메시지 {len(messages)}개 · 이번 입력 토큰 {response.usage.input_tokens})")

# 🧪 연습
# 1. "내 이름은 OO야" 라고 말한 뒤 "내 이름이 뭐였지?" 라고 물어보세요.
# 2. messages.append(... assistant ...) 줄을 지우면 어떻게 될까요?
# 3. 대화가 길어질수록 입력 토큰이 늘어나는 걸 확인해 보세요.
