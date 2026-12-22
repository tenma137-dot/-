"""8단계: 프롬프트 캐싱 (반복되는 긴 내용을 싸고 빠르게)

배우는 것
- 같은 긴 앞부분(예: 문서, 규칙)을 반복해서 보낼 때 캐시에 저장해 재사용
- 캐시에서 읽은 토큰은 원래 가격의 약 10%
- 캐시는 "앞부분이 글자 하나까지 같을 때"만 맞음 (prefix match)
- usage.cache_creation_input_tokens / cache_read_input_tokens 로 확인
"""
import anthropic

from config import FALLBACK, MODEL, text_of

client = anthropic.Anthropic()

# 캐시는 일정 길이(수천 토큰) 이상이어야 동작하므로 긴 가상의 문서를 만듭니다.
rules = [
    f"제{i}조. 직원은 {topic}에 관한 사항을 팀장에게 미리 알리고, 처리 결과를 {i % 5 + 1}일 안에 기록해야 한다."
    for i, topic in enumerate(["휴가", "출장", "장비 대여", "회의실 예약", "야근", "재택근무", "교육 신청", "경비 정산"] * 60, start=1)
]
handbook = "다음은 가상의 회사 규정집이다.\n" + "\n".join(rules)

questions = ["출장 관련 규정의 핵심을 한 문장으로 요약해 줘.", "재택근무는 며칠 안에 기록해야 해? 조항 번호 하나만 예로 들어 줘."]

for q in questions:
    response = client.beta.messages.create(
        model=MODEL,
        max_tokens=16000,
        cache_control={"type": "ephemeral"},  # 마지막으로 캐시 가능한 블록까지 자동 캐시
        system=handbook,
        messages=[{"role": "user", "content": q}],
        **FALLBACK,
    )
    u = response.usage
    print("❓", q)
    print("💬", text_of(response))
    print(f"🧮 캐시 저장 {u.cache_creation_input_tokens} · 캐시 읽기 {u.cache_read_input_tokens} · 일반 입력 {u.input_tokens}\n")

# 첫 요청은 '캐시 저장', 두 번째부터는 '캐시 읽기' 숫자가 커져야 정상입니다.
# 🧪 연습
# 1. system 문서 맨 앞에 현재 시간을 넣으면 캐시가 어떻게 되는지 확인해 보세요. (힌트: 깨집니다!)
