"""6단계: 구조화된 출력 (정해진 JSON 모양으로 받기)

배우는 것
- Pydantic 모델로 원하는 데이터 모양을 정의
- messages.parse(output_format=...) → 검증된 파이썬 객체로 받기
- 사용 전에 stop_reason 확인하기
"""
from typing import List

import anthropic
from pydantic import BaseModel

from config import FALLBACK, MODEL


class Order(BaseModel):
    customer: str
    items: List[str]
    total_won: int
    delivery_requested: bool


client = anthropic.Anthropic()
text = "김민수 고객님이 김밥 2줄과 떡볶이 1인분을 주문했어요. 합계는 13,500원이고 배달로 받고 싶대요."

response = client.beta.messages.parse(
    model=MODEL,
    max_tokens=16000,
    messages=[{"role": "user", "content": f"다음 주문 내용을 추출해 줘:\n{text}"}],
    output_format=Order,
    **FALLBACK,
)

if response.stop_reason != "end_turn":
    raise SystemExit(f"쓸 수 있는 결과가 없습니다: {response.stop_reason}")

order = response.parsed_output  # 검증을 통과한 Order 객체
print("👤 고객:", order.customer)
print("🍱 메뉴:", ", ".join(order.items))
print("💰 합계:", f"{order.total_won:,}원")
print("🛵 배달:", "예" if order.delivery_requested else "아니요")

# 🧪 연습
# 1. Order 에 phone: str | None 필드를 추가하고, 전화번호가 있는 문장으로 시험해 보세요.
# 2. 리뷰 문장에서 감정(positive/negative)과 별점을 뽑는 모델을 직접 만들어 보세요.
