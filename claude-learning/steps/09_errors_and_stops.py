"""9단계: 오류 처리와 멈춘 이유(stop_reason) 다루기

배우는 것
- SDK의 오류 종류별로 나눠 처리하기 (구체적인 것부터 순서대로)
- stop_reason 별 의미: end_turn / max_tokens / tool_use / refusal ...
- SDK는 일시적 오류를 자동으로 재시도하므로 재시도 반복문을 직접 만들 필요 없음
"""
import anthropic

from config import FALLBACK, MODEL, text_of

client = anthropic.Anthropic()


def ask(prompt: str, model: str = MODEL, max_tokens: int = 16000) -> None:
    try:
        response = client.beta.messages.create(
            model=model,
            max_tokens=max_tokens,
            messages=[{"role": "user", "content": prompt}],
            **FALLBACK,
        )
    except anthropic.NotFoundError:
        print("❌ 모델 이름이 틀렸거나 쓸 수 없는 모델입니다.")
        return
    except anthropic.AuthenticationError:
        print("❌ 인증 실패: ant auth login 을 하거나 ANTHROPIC_API_KEY 를 확인하세요.")
        return
    except anthropic.RateLimitError:
        print("⏳ 요청이 너무 많습니다. 잠시 후 다시 시도하세요.")
        return
    except anthropic.APIStatusError as e:
        print(f"❌ API 오류 {e.status_code}: {e.message}")
        return
    except anthropic.APIConnectionError:
        print("🌐 네트워크 연결을 확인하세요.")
        return

    if response.stop_reason == "end_turn":
        print("✅ 정상 완료:", text_of(response)[:120])
    elif response.stop_reason == "max_tokens":
        print("✂️ max_tokens 에 걸려 잘렸습니다:", text_of(response))
    elif response.stop_reason == "refusal":
        category = response.stop_details.category if response.stop_details else None
        print("🙅 요청이 거절되었습니다. 분류:", category)
    else:
        print("ℹ️ 기타 stop_reason:", response.stop_reason)


print("1) 정상 요청");             ask("파이썬의 장점 하나만 알려 줘.")
print("2) 일부러 짧게 자르기");     ask("한국의 사계절을 자세히 설명해 줘.", max_tokens=30)
print("3) 없는 모델 이름");         ask("안녕", model="claude-not-a-real-model")

# 🧪 연습
# 1. ANTHROPIC_API_KEY 를 일부러 틀린 값으로 바꿔 실행하면 어떤 오류가 나오나요?
