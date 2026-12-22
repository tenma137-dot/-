"""모든 예제가 함께 쓰는 설정.

- MODEL: 사용할 Claude 모델. 기본은 현재 Opus 모델입니다.
- FALLBACK: 안전 분류기가 요청을 거절(stop_reason == "refusal")했을 때
  서버가 알맞은 다른 모델로 자동 재시도하게 하는 옵션입니다 (베타 기능).
  그래서 예제들은 client.messages 대신 client.beta.messages 를 씁니다.
"""

MODEL = "claude-opus-5-6"

FALLBACK = {
    "betas": ["server-side-fallback-2026-07-01"],
    "fallbacks": "default",
}


def text_of(response) -> str:
    """응답의 content 블록 중 text 블록만 이어 붙여 돌려줍니다."""
    return "".join(block.text for block in response.content if block.type == "text")
