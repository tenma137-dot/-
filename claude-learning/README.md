# Claude 처음부터 차근차근 🧭

Claude를 **쓰는 법 → 잘 시키는 법 → 코드로 부르는 법 → 도구·에이전트로 확장하는 법** 순서로 배우는 학습 프로젝트입니다.

- 📍 **로드맵 페이지**: [`roadmap.html`](roadmap.html)을 브라우저로 열면, 단계별 체크리스트로 진도를 기록할 수 있습니다 (체크한 내용은 브라우저에 저장돼요).
- 🐍 **실습 코드**: [`steps/`](steps) 폴더의 Python 예제 9개를 순서대로 실행합니다.

---

## 🗺️ 전체 로드맵

| 단계 | 주제 | 배우는 기술 | 실습 |
|---|---|---|---|
| 0 | LLM 기초 개념 | 토큰, 컨텍스트 창, 모델 종류, 할루시네이션 | 읽기 |
| 1 | Claude 앱 사용 | 대화, 파일 첨부, 프로젝트, 아티팩트 | claude.ai |
| 2 | 프롬프트 작성법 | 명확한 지시, 예시 주기, 역할 정하기, 단계 나누기 | 앱에서 연습 |
| 3 | API 기초 | 인증, 메시지 보내기, 시스템 프롬프트, 대화 기록, 스트리밍 | `01`~`04` |
| 4 | API 심화 | 생각/노력 수준, 구조화된 출력, 도구 사용, 캐싱, 오류 처리 | `05`~`09` |
| 5 | Claude Code | 터미널에서 코딩 에이전트와 함께 개발하기 | 작은 프로젝트 |
| 6 | 확장 | MCP(외부 도구 연결), 스킬, 에이전트 설계 | 미니 프로젝트 |

> 💡 0~2단계는 코딩 없이도 할 수 있어요. 3단계부터 Python과 API 계정이 필요합니다.

---

## ⚙️ 준비 (3단계 시작 전에 한 번만)

1. **Python 3.10 이상** 설치
2. 이 폴더에서 패키지 설치
   ```bash
   pip install -r requirements.txt
   ```
3. **로그인** (Claude Console 계정 — claude.ai 계정과는 별개입니다)
   ```bash
   ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
   ```
   브라우저로 로그인하면 키를 따로 만들 필요가 없고, 예제 코드가 로그인 정보를 자동으로 찾아 씁니다.
   API 키를 쓰고 싶다면 대신 `ANTHROPIC_API_KEY` 환경 변수에 키를 넣으세요. **키를 코드에 직접 쓰지 마세요.**

> 💰 API 호출에는 사용량만큼 요금이 듭니다. 예제는 짧게 만들어 두었지만, 반복 실행 전에 Console에서 사용량을 확인하세요.
> ℹ️ 예제의 기본 모델은 `claude-opus-5-6`입니다. 이 모델은 조직에 30일 데이터 보관 설정이 필요합니다. 오류가 나면 [`steps/config.py`](steps/config.py)의 `MODEL`을 `claude-opus-5-5`로 바꿔 보세요.

---

## 🐍 실습 순서

모든 예제는 `steps` 폴더 안에서 실행합니다.

```bash
cd steps
```

| 파일 | 배우는 것 | 핵심 포인트 |
|---|---|---|
| `01_first_message.py` | 첫 메시지 | 응답은 **블록 목록**. `stop_reason`, `usage`(토큰) 읽기 |
| `02_system_prompt.py` | 시스템 프롬프트 | 같은 질문도 **역할·규칙**에 따라 답이 달라짐 |
| `03_chat.py` | 챗봇 | API는 **기억이 없음** → 대화 전체를 매번 보냄 |
| `04_streaming.py` | 스트리밍 | 글자가 생성되는 대로 출력, 긴 답변의 시간 초과 방지 |
| `05_thinking_effort.py` | 생각과 노력 수준 | `effort`가 높을수록 깊이 생각하지만 토큰이 늘어남 |
| `06_structured_output.py` | 구조화된 출력 | Pydantic 모델로 **검증된 JSON** 받기 |
| `07_tool_use.py` | 도구 사용 | Claude가 **내 함수**를 골라 호출 — 에이전트의 기초 |
| `08_prompt_caching.py` | 프롬프트 캐싱 | 반복되는 긴 앞부분을 **싸고 빠르게** 재사용 |
| `09_errors_and_stops.py` | 오류 처리 | 오류 종류별 처리와 `stop_reason` 분기 |

실행 예:

```bash
python 01_first_message.py
```

각 파일 맨 아래에 **🧪 연습** 문제가 있어요. 코드를 바꿔 가며 직접 실험해 보는 게 가장 빨리 느는 방법입니다.

### 공통 설정 `steps/config.py`

- `MODEL`: 사용할 모델
- `FALLBACK`: 안전 장치가 요청을 거절하면 서버가 알맞은 다른 모델로 **자동 재시도**하게 하는 옵션(베타)입니다. 그래서 예제들은 `client.beta.messages`를 사용합니다.
- `text_of()`: 응답에서 텍스트 블록만 모아 주는 작은 도우미 함수

---

## 🚀 다 끝냈다면: 미니 프로젝트 아이디어

1. **나만의 공부 도우미** — 3단계 챗봇 + 시스템 프롬프트로 "퀴즈 내 주는 선생님" 만들기
2. **영수증 정리기** — 6단계 구조화된 출력으로 문장 속 지출 내역을 표로 만들기
3. **할 일 비서** — 7단계 도구 사용으로 `add_todo`, `list_todos` 함수를 Claude가 부르게 하기
4. **문서 Q&A** — 8단계 캐싱으로 긴 문서를 넣고 여러 질문을 싸게 하기

## 📚 공식 자료

- Claude API 문서: https://platform.claude.com/docs
- Claude Code 문서: https://code.claude.com/docs
- Python SDK: https://github.com/anthropics/anthropic-sdk-python
