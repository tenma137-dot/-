"""4단계: 스트리밍 (글자가 타이핑되듯 나오게 하기)

배우는 것
- messages.stream(): 답변을 다 기다리지 않고 생성되는 대로 받기
- 긴 답변이나 큰 max_tokens 에서는 스트리밍이 시간 초과를 막아 줌
- get_final_message(): 스트리밍이 끝난 뒤 전체 응답 객체 얻기
"""
import anthropic

from config import FALLBACK, MODEL

client = anthropic.Anthropic()

with client.beta.messages.stream(
    model=MODEL,
    max_tokens=64000,
    messages=[{"role": "user", "content": "바다를 주제로 짧은 동화를 하나 써 줘. 5문단 정도로."}],
    **FALLBACK,
) as stream:
    for text in stream.text_stream:
        print(text, end="", flush=True)
    final = stream.get_final_message()

print("\n\n✅ 완료 · stop_reason:", final.stop_reason, "· 출력 토큰:", final.usage.output_tokens)

# 🧪 연습
# 1. 3단계 챗봇을 스트리밍 방식으로 바꿔 보세요.
