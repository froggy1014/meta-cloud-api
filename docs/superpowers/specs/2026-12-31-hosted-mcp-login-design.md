# 로그인으로 WhatsApp 계정 연결 (설계와 구현 계획)

2026-12-31 · 상태: **다와 나를 모두 진행하기로 결정**. 다는 #191·#192, 나의 첫 PR(로그인, 스위치 꺼짐)은 #195. WhatsApp 토큰 저장은 아직 구현하지 않았다.

## 1. 풀려는 문제

Claude·ChatGPT 같은 채팅 앱에서 주소로 연결하면 설계까지만 되고, 제출·발송은 못 한다. 지금 제출하려면 컴퓨터에 서버를 설치하고 토큰을 `.env.local` 에 넣어야 한다. 로그인 한 번으로 자기 WhatsApp 계정까지 닿게 하고 싶다.

**지킬 것**
- 공개 `https://meta-cloud-api.site/mcp` 는 로그인 없이 그대로 두고, 「자격 증명을 받지 않고 계정에 닿지 않는다」는 약속도 지킨다.
- npm 패키지의 「토큰은 Meta 에만 간다」도 그대로다.

**실패로 볼 것**: 토큰 유출, 남의 계정으로 발송, 사용자가 보지 못한 내용의 제출·발송.

## 2. 확인한 사실

### Meta 가 로그인 있는 WhatsApp MCP 를 이미 운영한다
[WhatsApp Business Tools MCP](https://developers.facebook.com/documentation/mcp/whatsapp-business-tools-mcp), `https://mcp.facebook.com/whatsapp_business_tools`.
- Meta 계정 OAuth. Meta 앱의 client ID·redirect 설정이 필요 없다. 토큰 없이 부르면 401 과 `resource_metadata` 를 돌려주는 것을 직접 확인했다.
- 도구: 계정·번호 조회, 번호 등록, 템플릿 조회·생성·수정·삭제, 텍스트와 승인된 템플릿 발송, webhook 설정.
- 문서의 도구 목록에 **Flow 생성·게시·발송은 없다.**
- 지원 앱: Claude Code, Claude Desktop, ChatGPT, Codex CLI·앱, Muse Code. Cursor·VS Code·Grok 은 목록에 없다.
- 사용자에게 필요한 것: 비즈니스 관리자 권한, 자신이 관리자인 WhatsApp 용 Meta 앱, 일부 작업은 Cloud API 약관 동의.
- 베타다. 점차 열리는 중이라 계정에 따라 아직 안 될 수 있다.

### 우리가 직접 로그인을 만들 때 Meta 가 요구하는 것
- 우리 소유가 아닌 계정에 접근하려면 [비즈니스 인증을 먼저 하고 App Review 를 통과](https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/get-started-for-tech-providers)해 `whatsapp_business_management`, `whatsapp_business_messaging` 의 Advanced access 를 받아야 한다. 권한마다 설명과 화면 녹화가 필요하고, 심사는 [평균 약 24시간](https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/app-review)이다. 비즈니스 인증에 걸리는 시간은 확인하지 못했다.
- Advanced access 앱은 [계속 심사(Ongoing Review)](https://developers.facebook.com/documentation/facebook-login/facebook-login-for-business)를 받는다.
- Embedded Signup 은 v4 를 쓴다. 신규 연결은 [7일에 10개, 추가 인증 뒤 200개](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/overview)까지다.
- 받는 business token 은 [기본 만료가 없다](https://developers.facebook.com/documentation/facebook-login/facebook-login-for-business). 새면 끊을 때까지 유효하다.
- 클라우드에 둔 토큰은 [vault 나 애플리케이션 암호화로 보호하고 로그에 남기지 않아야 한다](https://developers.facebook.com/documentation/development/terms-and-policies/faqs). 데이터 보호 평가 대상이 되면 사고 대응 계획과 증빙도 묻는다. 삭제 요청 방법은 개인정보 처리방침에 적어야 한다.

### 우리 코드
- 공개 `/mcp` 의 `get_code` 에 `all: true` 를 주면 Meta 가 받는 본문 `template.json` 이 나온다. 설계 결과를 Meta MCP 로 넘길 재료가 이미 있다.
- Meta 도구의 입력은 `template.json` 과 형식이 다르다(로그인해서 확인). 그래서 `get_code` 가 `create_template.json` 을 따로 만든다. 미디어 헤더의 샘플 파일과 FLOW 버튼의 여는 방식은 사용자가 채운다.
- `server.ts` 는 한 사용자용이다. 승인 번호는 메모리에, 샘플 파일은 로컬 경로에 기대므로 원격으로 옮기려면 둘 다 바꿔야 한다.

## 3. 방법 비교

| | 가. 지금 그대로 | **다. 로그인은 Meta MCP, 설계는 우리 MCP (추천)** | 나. 우리가 로그인 MCP 운영 |
|---|---|---|---|
| 채팅 앱에서 템플릿 제출·발송 | 안 됨 | 됨 (시험 필요) | 됨 |
| 채팅 앱에서 Flow 제출·게시 | 안 됨 | 안 됨. 설치형으로 | 됨 |
| 남의 토큰 보관 | 없음 | **없음** | 있음 |
| Meta 심사 | 없음 | 없음 | 비즈니스 인증, App Review, 계속 심사 |
| 추가 비용 | 없음 | 없음 | DB·인증, 상업용이면 Vercel Pro(좌석당 월 $20), 사고 대응 시간 |
| 작업량 | 0 | 작은 PR 2개 | PR 5개 + Meta 심사 |
| 약점 | 불편이 남음 | 연결이 2개. Meta 베타에 기댐 | 책임이 크고, 템플릿·발송은 Meta 와 겹침 |

**추천은 다.** 템플릿·발송 로그인은 Meta 가 직접 제공하므로 우리가 토큰을 맡아 얻는 것은 사실상 Flow 뿐이다. 그 하나 때문에 만료 없는 남의 발송 권한을 보관하는 것은 맞지 않는다. Flow 수요가 확인되고 Meta 가 계속 지원하지 않으면 그때 나를 다시 본다.

버린 변형: Meta 토큰을 암호화해 에이전트에게 맡기고 서버에는 저장하지 않는 방식. DB 는 줄지만 Meta 심사는 그대로이고, 연결 목록과 개별 끊기를 만들 수 없다. Meta MCP 를 우리 서버가 대신 부르는 방식도 결국 토큰이 우리를 거치므로 제외한다.

## 4. 추천안(다)의 설계

```
사용자의 에이전트
 ├─ meta-cloud-api.site/mcp            로그인 없음: 설계·검사·미리보기·코드
 ├─ mcp.facebook.com/whatsapp_...      Meta 로그인: 템플릿 제출·발송
 └─ npx meta-cloud-api-mcp (선택)       내 컴퓨터의 토큰: Flow 제출·게시까지
```

**도구**

| 일 | 도구 |
|---|---|
| 설계·검사·미리보기 | 우리 `design_template`, `design_flow`, `open_draft` |
| Meta 로 넘길 본문 | 우리 `get_code` (`all: true`) |
| 계정·번호·심사 상태 | Meta `whatsapp_biz_businesses`, `_accounts`, `_phone_numbers`, `_list_templates` |
| 템플릿 제출·발송 | Meta `whatsapp_biz_create_template`, `whatsapp_biz_send_message` |
| Flow 제출·게시·발송 | 설치형의 `submit_flow`, `publish_flow`, `send_message` |

새 도구는 만들지 않는다.

**로그인 흐름**: 사용자가 Meta 주소를 커넥터로 추가 → Meta 화면에서 로그인하고 비즈니스 선택 → 연결. 허용 화면, 401/403/503 응답, 토큰은 Meta 가 맡는다. 끊기는 Facebook 의 Settings > Your Activity > Business Integrations. 우리 쪽 허용 화면은 이 안에서는 필요 없다.

**안전**
- 에이전트는 제출·발송 전에 전체 내용, 계정, 받는 번호를 보여 주고 승인을 받도록 안내한다. 우리의 일회용 승인 번호는 Meta 도구에 적용되지 않으므로, 문서에 앱 자체의 도구 승인을 켜 두라고 적는다.
- Meta 서버는 우리 것이 아니고 베타라는 점을 적는다.
- 설치형과 Meta MCP 를 함께 켜면 발송 도구가 둘이다. 한 번에 하나만 쓰도록 스킬에 적는다.

**운영 부담**: Meta 도구 이름·지원 앱이 바뀌면 안내를 고친다. 서버 상태, 비밀값, DB 는 늘지 않는다.

## 5. 구현 계획(다)

### 0단계. 실제 연결 시험 (통과: 읽기 도구와 입력 형식까지 확인)
1. Claude Code 에 Meta MCP 를 추가하고 사용자가 로그인한다.
2. 도구 목록과 `whatsapp_biz_create_template`, `whatsapp_biz_send_message` 의 입력 형식을 읽는다.
3. 읽기 도구만 불러 계정이 보이는지 확인한다. 생성·발송은 하지 않는다.
4. 우리 `template.json` 과 칸을 맞춰 본다: 텍스트, 변수 예시, 버튼, 미디어 헤더, FLOW 버튼, 인증 템플릿.

**통과 기준**: 텍스트·변수·버튼 템플릿을 손으로 고치지 않고 옮길 수 있다. 계정에 아직 안 열렸거나 형식이 안 맞으면 멈추고 다시 정한다.

### PR 1. `feat(mcp)`: 설계 결과를 Meta MCP 로 넘기는 안내
- `packages/mcp/test/server.test.ts`: 공개 서버의 안내에 Meta 주소가 있고, `get_code` 의 `all: true` 가 `template.json` 을 주며, 도구가 여전히 4개이고 토큰 입력이 없는지 먼저 테스트한다.
- `packages/mcp/src/hosted.ts`: `INSTRUCTIONS` 에 연결된 경우의 순서(본문 받기, 보여 주기, 승인, Meta 도구 호출)와 Flow 는 설치형이라는 점을 추가한다. 「이 서버는 계정에 닿지 않는다」는 유지한다.
- `website/src/content/docs/getting-started/ai-agents.mdx`: 「Meta 로그인으로 제출하기」 절. 지원 앱, 준비물, 끊는 법, 안 되는 것.
- `packages/mcp/README.md`: 같은 내용 두세 줄. npm 패키지에 들어가는 변경이므로 changeset 필요 여부를 확인한다.

### PR 2. `docs(plugin)`: 스킬이 알맞은 서버를 고르게
- `plugins/whatsapp/skills/whatsapp/SKILL.md`: 토큰이 있으면 설치형, Meta MCP 만 있으면 템플릿은 Meta, Flow 는 설치형.
- 같은 파일의 「Flows made here have fixed choices」는 2.2.0 의 실시간 선택지와 어긋나므로 함께 고친다.
- `.mcp.json` 에 Meta MCP 를 넣지는 않는다. 모든 사용자에게 로그인을 요구하게 되고, Meta 가 자체 플러그인을 제공한다.

각 PR: 테스트 먼저 → `pnpm lint`·`typecheck`·`test`·website build → 새 컨텍스트 리뷰 → PR. merge 와 배포는 사용자 승인 뒤.

## 6. 나를 고르면

**주소**: `https://meta-cloud-api.site/account/mcp`. 기존 `/mcp` 와 코드·약속을 나눈다. 스위치 `ACCOUNT_MCP_ENABLED`.

**도구**: `whoami`, `list_templates`, `list_flows`, `submit_template`, `submit_flow`, `publish_flow`, `send_message` 와 설계 도구. 샘플 파일은 로컬 경로 대신 업로드로 받는다.

**로그인 두 단계**
1. 에이전트 → 우리 OAuth 2.1 서버(Supabase Auth) → 허용 화면 `/oauth/consent`. 앱 로고와 우리 로고, 로그인한 계정, 할 수 있는 일, 돌아갈 곳, 거절/허용. 로고는 이름과 돌아갈 주소가 둘 다 맞을 때만.
2. 사용자 → Embedded Signup v4 로 WhatsApp 계정 연결 → 서버가 code 를 business token 으로 교환.

Meta 토큰은 에이전트에게 주지 않는다. 에이전트는 우리가 발급한 토큰만 가진다.

**보관**: Postgres 에 연결마다 AES-256-GCM 으로 암호화한 토큰, 키 버전, WABA·번호 id. 암호화 키는 DB 밖의 KMS 나 비밀 저장소에 둔다. 사용자 id 와 연결 id 를 암호문에 묶는다. 연결 끊기는 저장 토큰을 지우고 Meta 쪽 권한도 회수한다(회수 API 는 착수 때 확인).

**요청마다**: 토큰 확인 → 연결 확인 → 그 사용자의 WABA·번호인지 확인. 없음·만료·끊김 401 + `WWW-Authenticate`, 권한 없음 403, 장애 503. 토큰·이메일·인가 id·받는 번호는 로그에 남기지 않는다. 승인 번호는 사용자·내용·계정에 묶어 DB 에 두고 5분, 한 번만 쓴다. 사용자별 발송 상한을 둔다.

**PR 순서**: ① OAuth·허용 화면·`whoami`(WhatsApp 토큰 없음) ② Embedded Signup·암호화 보관·연결 목록과 끊기 ③ 조회 ④ 제출·게시 ⑤ 발송·상한. ②부터는 fable 리뷰. 공개는 약관·개인정보 처리방침·삭제 안내와 Meta 심사 뒤.

**착수 전에 사용자가 준비할 것**: 인증할 사업체, 운영 책임자와 사고 연락처, Meta 앱, 비용 승인. Supabase·KMS 요금은 고른 뒤 확인한다.

## 7. 확인하지 못한 것
- Meta MCP 로 템플릿을 실제로 제출하고 발송한 결과 (읽기 도구만 불렀다)
- 진짜 Supabase 프로젝트에서의 로그인 흐름. 확인할 항목은 #195 에 있다.
- 웹용 Claude·폰에서의 동작 (Meta 문서의 지원 목록에는 Claude Desktop 만 있고, 연결 안내에는 웹도 나온다)
- 채팅 앱에서 Flow 까지 제출하려는 수요
