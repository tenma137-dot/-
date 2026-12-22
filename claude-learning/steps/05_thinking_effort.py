"""5단계: 생각(thinking)과 노력 수준(effort)

배우는 것
- 최신 모델은 답하기 전에 스스로 생각함 (adaptive thinking, 항상 켜짐)
- display="summarized": 생각 과정의 요약을 볼 수 있음 (기본은 숨김)
- output_config.effort: low / medium / high / xhigh / max
  → 높을수록 더 깊이 생각하지만 토큰(비용)과 시간이 늘어남
"""
import anthropic

from config import FALLBACK, MODEL

client = anthropic.Anthropic()
puzzle = (
    "농부가 늑대, 염소, 양배추를 데리고 강을 건너야 해. 배에는 농부와 하나만 탈 수 있어. "
    "농부가 없으면 늑대는 염소를, 염소는 양배추를 먹어. 어떻게 건너야 할까? 단계별로 짧게."
)

for effort in ["low", "high"]:
    with client.beta.messages.stream(
        model=MODEL,
        max_tokens=64000,
        thinking={"type": "adaptive", "display": "summarized"},
        output_config={"effort": effort},
        messages=[{"role": "user", "content": puzzle}],
        **FALLBACK,
    ) as stream:
        response = stream.get_final_message()

    print(f"===== effort = {effort} =====")
    for block in response.content:
        if block.type == "thinking" and block.thinking:
            print("🧠 생각 요약:", block.thinking[:400], "…" if len(block.thinking) > 400 else "")
        elif block.type == "text":
            print("💬 답변:", block.text)
    print("🧮 출력 토큰:", response.usage.output_tokens)
    print()

# 🧪 연습
# 1. 쉬운 질문("1+1은?")에서도 effort 를 바꿔 출력 토큰을 비교해 보세요.
# 2. 어떤 일에 low 가 충분하고, 어떤 일에 high 가 필요할지 생각해 보세요.
