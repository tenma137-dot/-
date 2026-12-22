"""7단계: 도구 사용 (Claude가 내 함수를 호출하게 하기)

배우는 것
- @beta_tool: 파이썬 함수를 Claude가 쓸 수 있는 도구로 만들기
  (함수 이름·인자 타입·docstring 으로 도구 설명이 자동 생성됨)
- tool_runner: "Claude가 도구 요청 → 함수 실행 → 결과 전달" 반복을 SDK가 대신 처리
- 에이전트의 가장 기본이 되는 개념
"""
import anthropic
from anthropic import beta_tool

from config import FALLBACK, MODEL, text_of

client = anthropic.Anthropic()

FAKE_WEATHER = {"서울": "맑음, 3°C", "부산": "흐림, 8°C", "제주": "비, 11°C"}


@beta_tool
def get_weather(city: str) -> str:
    """도시의 현재 날씨를 알려 준다.

    Args:
        city: 한국 도시 이름. 예: 서울, 부산, 제주
    """
    print(f"   🔧 get_weather({city!r}) 실행")
    return FAKE_WEATHER.get(city, "해당 도시의 날씨 정보가 없습니다.")


@beta_tool
def add_numbers(a: float, b: float) -> str:
    """두 수를 더한다.

    Args:
        a: 첫 번째 수
        b: 두 번째 수
    """
    print(f"   🔧 add_numbers({a}, {b}) 실행")
    return str(a + b)


runner = client.beta.messages.tool_runner(
    model=MODEL,
    max_tokens=16000,
    tools=[get_weather, add_numbers],
    messages=[{"role": "user", "content": "서울과 제주 날씨를 알려 주고, 두 도시 기온을 더하면 몇 도인지도 계산해 줘."}],
    thread=False,  # 스레드를 쓰면 거절 시 폴백 모델이 건너뛰어질 수 있어서 끕니다
    **FALLBACK,
)

last = None
for message in runner:  # 도구 호출이 끝날 때까지 한 턴씩 진행
    last = message

print("\n💬 최종 답변:", text_of(last))

# 🧪 연습
# 1. 환율을 알려 주는 가짜 도구를 하나 더 만들어 보세요.
# 2. docstring 설명을 바꾸면 Claude가 도구를 쓰는 방식이 어떻게 달라지나요?
