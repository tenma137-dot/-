"""1단계: 첫 메시지 보내기

배우는 것
- 클라이언트 만들기 (인증 정보는 환경에서 자동으로 찾음)
- messages API의 기본 형태: model, max_tokens, messages
- 응답 구조: content 블록 목록, stop_reason, usage(토큰 사용량)
"""
import anthropic

from config import FALLBACK, MODEL, text_of

client = anthropic.Anthropic()  # ant auth login 프로필 또는 ANTHROPIC_API_KEY 를 자동으로 사용

response = client.beta.messages.create(
    model=MODEL,
    max_tokens=16000,
    messages=[
        {"role": "user", "content": "안녕! 너를 한 문장으로 소개해 줘."},
    ],
    **FALLBACK,
)

print("💬 답변:", text_of(response))
print()
print("🔎 응답 블록 종류:", [block.type for block in response.content])
print("🛑 멈춘 이유(stop_reason):", response.stop_reason)
print("🧮 토큰 사용량: 입력", response.usage.input_tokens, "/ 출력", response.usage.output_tokens)

# 🧪 연습
# 1. 질문을 바꿔서 다시 실행해 보세요.
# 2. max_tokens 를 20 으로 줄이면 stop_reason 이 어떻게 바뀌나요?
