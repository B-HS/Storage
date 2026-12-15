# storage 시각 QA 하네스 (2026-12-14)

Sharpening 재디자인 전후의 storage 화면을 모의 API + Next 개발 서버 + Playwright(헤드리스 Chromium)로 실제로 그려 찍고 재는 도구 모음이다. 구조와 측정 방식은 mail 저장소의 `docs/utils/sharpening-visual-qa` 를 따랐고, 화면 · API 는 storage 코드(`entities/{auth,drive}`, `shared/constant/api.ts`, `shared/api/fetch.ts`, `entities/drive/upload.ts`, `tests/msw/handlers.ts`)를 읽고 새로 썼다.

- 저장소의 `docs/utils/sharpening-visual-qa` 는 2026-12-15 에 작업 폴더에서 옮긴 보관본이다. 저장소 안에서 실행하지 않고 저장소 밖 폴더로 복사해 쓴다. `mock-api.ts` 는 저장소 `tsconfig.json` 이 `**/*.ts` 를 타입체크 대상으로 잡아 `.txt` 를 붙여 보관했다(복사한 뒤 `mv mock-api.ts.txt mock-api.ts`). 결과 파일 · 캡처 · `node_modules` · pid · 로그는 보관하지 않았다.
- 보관 시점의 `screens.mjs` 선택자는 재디자인 전 화면 기준이다(모바일 판정 폭만 767px 로 맞춤). 재디자인 뒤 화면에 맞추는 일은 리뷰 단계에서 하고, 끝나면 이 보관본을 갱신한다(`docs/PROCESS.md` 작업 5).
- 이 폴더는 저장소 밖 작업 폴더다. storage 저장소 안에는 아무것도 쓰지 않는다. `next dev` 가 스스로 만드는 `.next/` · `next-env.d.ts` · `AGENTS.md` 는 예외로 그대로 둔다(커밋 대상 아님).
- 재디자인 전 기준선: `shots-before/`(81장), `before.json` · `before-lines.txt` · `before-summary.txt`. 굵은 포인터 기준선: `shots-before-coarse/`(41장), `before-coarse*`. 도구를 만들며 찍은 시험 결과는 `trial/` 에 있다(기준선 아님).

## 전제와 안전 규칙

- 포트: 개발 서버 `3977`, 모의 API `3978`. 둘 다 `localhost` 에만 붙는다.
- 개발 서버의 API 주소는 명령 줄 환경 변수(`NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_UPLOAD_SERVER_URL`)로만 준다. `.env` 계열 파일은 읽지도 쓰지도 않는다.
- 브라우저 컨텍스트(`lib.mjs` 의 `openContext`)는 `localhost` 밖 요청을 전부 끊고(`blockedbyclient`) `context.qa.blocked` 에 기록한다. 새 스크립트도 반드시 `openContext` 를 쓴다.
- 서비스 워커는 막는다(`serviceWorkers: 'block'`). Next 개발 표시(`nextjs-portal`, "Cache disabled" 배지 포함)는 CSS 로 숨긴다. 스트리밍 중인 화면에서도 숨도록 `MutationObserver` 로 문서가 생기자마자 넣는다.
- Playwright `1.65.2`, 캐시된 Chromium `1255`(`~/Library/Caches/ms-playwright`). 사용자의 Chrome 은 쓰지 않는다.
- 끝내기는 `stop-servers.sh` 로만 한다. pid 파일에 적힌 자기 프로세스와 그 자손만 끝낸다.

## 준비

```bash
cd /private/tmp/claude-501/s/729188394347/scratchpad/storage-qa
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 bun install   # Chromium 이 캐시에 없으면 변수 없이 설치
```

다른 곳으로 옮겨 쓸 때는 폴더째 복사한다. 저장소 위치는 `STORAGE_REPO`(기본 `/Users/hyunseokbyun/development/Storage`)로 바꾼다.

## 서버 띄우기 · 끝내기

```bash
sh start-servers.sh      # 모의 API + 개발 서버. 이미 떠 있으면 건너뛴다. mock.pid / dev.pid, mock.log / dev.log
sh restart-mock.sh       # 모의 API 만 다시 띄운다(메모리 상태 초기화, 개발 서버는 그대로)
sh stop-servers.sh       # 두 pid 와 그 자손만 끝낸다. 인자 mock | dev 로 하나만. 끝에 포트 점유를 출력한다(비어 있어야 정상)
```

- 실제 실행 명령(시작 스크립트 안):
    - 모의 API: `MOCK_PORT=3978 nohup bun mock-api.ts > mock.log 2>&1 &` → `mock.pid`
    - 개발 서버: `cd <STORAGE_REPO> && NEXT_PUBLIC_API_BASE_URL=http://localhost:3978 NEXT_PUBLIC_UPLOAD_SERVER_URL=http://localhost:3978 NEXT_TELEMETRY_DISABLED=1 nohup node_modules/.bin/next dev --turbopack -p 3977 -H localhost > dev.log 2>&1 &` → `dev.pid`
- `next dev` 와 `next build` 를 같은 저장소에서 동시에 돌리지 않는다(`.next` 를 같이 쓴다). 빌드 전에 `sh stop-servers.sh dev`.
- 준비 확인:
    - `curl -s http://localhost:3978/__mock/health`
    - `grep 'Ready in' dev.log`
    - `curl -s -o /dev/null -w '%{http_code}\n' -H 'Cookie: mock_session=user' http://localhost:3977/storage` → `200`
    - 쿠키 없이 `/storage` 도 HTTP 는 `200` 이다. `StorageContent` 의 `redirect('/login')` 이 Suspense 안(스트리밍 뒤)에서 일어나 응답 본문에 `NEXT_REDIRECT;replace;/login;307` 과 `<meta http-equiv="refresh" content="1;url=/login">` 이 실려 오고, 브라우저가 `/login` 으로 간다. 화면 `storage-anon` 이 최종 경로를 단언한다.
- 포트 점유 확인: `lsof -iTCP:3977 -iTCP:3978 -sTCP:LISTEN -P -n`
- CSP: `proxy.ts` 가 강제(Report-Only 아님) CSP 를 붙인다. `connect-src` 에 위 두 환경 변수 주소가 들어가 브라우저의 `3978` 호출은 통과한다. `img-src` 는 `'self' blob: data:` 와 https 호스트 몇 개뿐이라 `http://localhost:3978` 이미지는 막힌다(아래 `mock_url`).

## 모의 API (`mock-api.ts`, 포트 3978)

봉투는 앱과 같다: `{ success: true, data }` / `{ success: true, data, pagination: { page, limit, total } }` / `{ success: false, error: { code, message } }`. 업로드 서버(`POST /upload`)만 `{ success, error?: string }` 이다(`upload.ts` 의 XHR 파싱 기준).

### 누가 부르나

| 호출 주체 | 경로 | 근거 |
| --- | --- | --- |
| 브라우저(CORS, 쿠키 포함) | `GET /api/auth/get-session`(better-auth `useSession`), `POST /api/auth/sign-out` · `/sign-in/social` · `/update-user`, `POST /api/drive/assets/prepare`, `GET /api/drive/assets/:id`(다운로드 전 조회), `GET <url>`(다운로드) | `auth-client.ts`, `upload.ts`, `download.ts` |
| 브라우저(CORS, 쿠키 없음) | `POST /upload`(XHR, `withCredentials` 없음) | `upload.ts` |
| Next 서버(서버 액션 · SSR, 브라우저 쿠키를 `Cookie` 헤더로 전달) | `GET /api/auth/get-session`, `/api/drive/*` 전부 | `shared/api/fetch.ts` 의 `baseFetch`, `entities/drive/api.ts`(`'use server'`) |

- CORS 는 출처 `http://localhost:3977` 만 허용한다(`Access-Control-Allow-Credentials: true`). 다른 출처를 쓰려면 `MOCK_APP_ORIGINS=a,b` 로 띄운다.
- 요청 기록의 `caller` 는 User-Agent 로 나눈다(`Mozilla/` 면 browser, 아니면 server).

### 엔드포인트

| 메서드 · 경로 | 동작 | 조회 이름(스위치용) |
| --- | --- | --- |
| `GET /api/auth/get-session` (`POST` 도 같음) | `mock_session=user` 또는 `expired` 면 `{ session, user }`, 아니면 `null` | `session` |
| `POST /api/auth/sign-out` | `{ success: true }` + `Set-Cookie: mock_session=; Max-Age=0` | `auth` |
| `POST /api/auth/sign-in/social` | `{ url: callbackURL, redirect: true }` + `Set-Cookie: mock_session=user` | `auth` |
| `POST /api/auth/update-user` | 그 scope 의 사용자 이름 변경, `{ status: true }` | `auth` |
| `GET /api/drive/folders[?parentId=]` | 부모별 하위 폴더(없으면 루트) | `folders` |
| `POST /api/drive/folders` `{ name, parentId }` | 생성(201). 같은 부모에 같은 이름이면 409 `DRIVE_FOLDER_NAME_DUPLICATE` | `folder-write` |
| `GET /api/drive/folders/:id` | 상세 + `breadcrumb`(루트부터 자기 자신까지) | `folder` |
| `PATCH /api/drive/folders/:id` `{ name?, parentId? }` | 이름 변경 · 이동. 자기 하위로 이동하면 400 `DRIVE_FOLDER_CIRCULAR_REF` | `folder-write` |
| `DELETE /api/drive/folders/:id` | 하위 폴더 · 에셋까지 삭제, 용량 반영 | `folder-write` |
| `GET /api/drive/assets?folderId=&page=&limit=&sort=&order=&mimeType=` | `folderId` 없음 또는 `root` = 루트. `sort` = `created` · `name` · `size`, `mimeType` = 앞부분 일치(`image/`) | `assets` |
| `GET /api/drive/assets/:id` | 상세(`fileHash`, `url`, `lastViewedAt`) | `asset` |
| `PATCH /api/drive/assets/:id` `{ originalName?, isPublic?, folderId? }` | 수정 · 이동 | `asset-write` |
| `DELETE /api/drive/assets/:id` | 삭제, 용량 반영 | `asset-write` |
| `POST /api/drive/assets/prepare` | 에셋을 `uploading` 으로 만들고 `{ assetId, s3Key, uploadToken, uploadStatus }` | `prepare` |
| `POST /upload`(multipart: `file`, `assetId`, `s3Key`, `uploadToken`) | 받기 끝나면 `ready`(이미지는 썸네일 생성), 용량 반영 | `upload` |
| `GET /api/drive/assets/:id/download` | 파일 바이트(`Content-Disposition: attachment`) | `download` |
| `GET /api/drive/quota` | `{ used, total, remaining }` | `quota` |
| `GET /files/:id[/:name]`, `GET /files/:id/thumbnail` | 실제 PNG(이미지) · 최소 PDF · 텍스트 바이트 | `file` |

- 썸네일(`thumbnail`)은 실제 PNG(최대 240px, 줄무늬 그라데이션)를 `data:image/png;base64,…` 로 준다. `next/image` 가 `data:` 는 최적화 없이 그리고 CSP `img-src data:` 도 통과한다. 원본 이미지 `url` 도 기본은 `data:` PNG(최대 1200px)다. 이미지가 아니면 `url` 은 `/api/drive/assets/:id/download`(상대 경로, `download.ts` 가 API 주소를 붙인다).
- 실제 백엔드가 `url` 을 어떤 형태로 주는지(R2 서명 URL인지 스트림 경로인지)는 미확인이다. 위 형태는 화면이 그려지게 고른 모의 값이다.
- 업로드 XHR 은 쿠키를 보내지 않으므로 scope 는 `prepare` 가 발급한 `uploadToken` 으로 찾는다.

### 쿠키 스위치

| 쿠키 | 값 | 동작 |
| --- | --- | --- |
| `mock_session` | `user` | 로그인. 없으면 비로그인(세션 `null`, 드라이브 API 401 `UNAUTHORIZED`) |
| | `expired` | 세션 조회는 통과, 드라이브 API 는 401 |
| `mock_delay` | `<ms>` | 응답 지연. 세션 조회는 제외(`mock_delay_on=session` 일 때만) |
| `mock_delay_on` | 조회 이름들(`,` 구분) | 지연을 걸 조회만 고른다. 없으면 세션 외 전부 |
| `mock_fail` | 조회 이름들 | 해당 조회를 500 `MOCK_FAIL` 로(`upload` 는 `{ success: false, error }`) |
| `mock_empty` | `folders`, `assets` | 빈 목록 |
| `mock_quota` | `0`~`100` | 사용률(%) 고정. 기본은 62%(10 GiB 중 6.2 GiB) + 업로드 · 삭제 반영 |
| `mock_url` | `stream` \| `http` | 상세 `url` 을 스트림 상대 경로 또는 `http://localhost:3978/files/…` 로. `http` 는 CSP 에 막혀 콘솔 오류가 난다(확인함) |
| `mock_scope` | 문자열 | 상태 격리 키. `openContext` 가 컨텍스트마다 새 UUID 를 넣는다. 없으면 `default` |

조회 이름: `session`, `auth`, `folders`, `folder`, `folder-write`, `assets`, `asset`, `asset-write`, `prepare`, `upload`, `download`, `quota`, `file`.

업로드 파일 이름 키워드(쿠키가 없는 업로드 요청에도 통하게 이름으로 고른다):

| 이름에 포함 | 동작 |
| --- | --- |
| `dup` | `prepare` 가 409 `DRIVE_DUPLICATE_FILE` |
| `fail` | `/upload` 가 500, 에셋은 `failed` |
| `slow` | `/upload` 가 본문을 초당 1 MiB(`MOCK_SLOW_BYTES_PER_SECOND`)로 천천히 읽는다 → 진행 막대가 중간에 머문다 |

### 보조 엔드포인트

- `GET /__mock/health`
- `GET /__mock/requests?path=&method=&scope=&caller=browser|server&limit=` — 받은 요청 기록(`{ at, scope, method, path, search, origin, caller, session, body, status }`). `DELETE` 로 비운다.
- `POST /__mock/reset[?scope=]` — scope 하나 또는 전부 초기화.
- `GET /__mock/state?scope=` — 폴더 · 에셋 수, 용량 변화, 사용자 이름.

### 시드

- 사용자: `qa-user` "QA 사용자" `qa.user@example.com`, 이미지 없음(아바타는 머리글자 "Q").
- 폴더 10개. 루트 6개(배열 순서 = 응답 순서): `f-proj` 프로젝트, `f-docs` 문서, `f-design` Design Assets, `f-photos` 写真アルバム, `f-long` 아주 긴 이름(영문 혼합 약 100자), `f-empty` 빈 폴더(비어 있음). 중첩 3단: 프로젝트 → 2026 리디자인 → 시안 v3 (최종). 그 밖에 프로젝트 → Archive 2025, 문서 → 계약서 2026.
- 에셋 49건. 루트 30건(20건 단위 2쪽): 이미지 8(썸네일 6, 썸네일 없는 `no-thumbnail-scan.png`, 업로드 중 `uploading-camera-roll.jpg`), PDF 3(긴 한국어 이름 1), 동영상 3(1.8 GB, 실패 `broken-upload.mov`), 오디오 2, 압축 3, 문서 · 텍스트 · 기타 11(공백 없는 긴 영문 이름, 0 B 파일, 준비 중 `large-dataset.csv`). 공개 4건. 하위 폴더 19건(썸네일 있는 이미지 7, 썸네일 없는 SVG 1).
- 시각은 모의 API 가 시작한 순간 기준 상대값이다(가장 최근 `hero-banner.png` 5분 전). 오래 띄워 두면 날짜가 밀린다. `sh restart-mock.sh` 로 초기화한다.

## 측정 도구

모두 이 폴더에서 실행한다.

| 명령 | 내용 |
| --- | --- |
| `node matrix.mjs [--screens a,b] [--widths 380,768,1024,1280,1920] [--themes dark,light] [--out matrix] [--shots shots] [--concurrency 3] [--coarse]` | 화면 x 폭 x 테마 캡처와 측정. `<out>.json`(결과 + 원측정값), `<out>-lines.txt`(PASS / FAIL / INFO 줄), `<out>-summary.txt`(FAIL 유형별 묶음), `<shots>/<화면>-<폭>-<테마>.png`. 81조합(4폭 x 1테마) 약 80초 |
| `node shot.mjs <화면\|/경로> <폭> <dark\|light> [이름] [--full] [--coarse] [--no-prepare] [--measure] [--session user\|expired\|-] [--cookie k=v]... [--storage k=v]... [--wait css] [--click css] [--scale 2] [--out 폴더]` | 한 장. 결과 JSON 에 최종 URL · 상태 · 콘솔 오류 · 끊긴 외부 요청(`--measure` 면 측정값) |
| `uv run --quiet linescan.py 'shots-before/*.png' 'x/none.png'` | 스크린샷 픽셀에서 테두리 색 2px 이상 겹선 탐지(mail 것 그대로). 인자가 하나면 부드러운 선까지 다 출력 |
| `uv run --quiet crop.py <입력> <출력> x y w h` | 부분 잘라 보기 |

`grep -v '^PASS' before-lines.txt` 로 실패와 참고만 본다.

### matrix 단언

| 검사 | 기준 |
| --- | --- |
| `http` · `final-path` · `ready` · `prepare` | 기대 상태(기본 200, `not-found` 404), 기대 최종 경로(`storage-anon` → `/login`), 준비 조건, 조작 성공 |
| `console-errors` | 콘솔 error + pageerror 0. 화면이 일부러 내는 상태(업로드 409 · 500, 404)는 제외. `warning` 은 INFO |
| `doc-overflow-x` | `documentElement.scrollWidth - clientWidth <= 0` |
| `panel-overflow-x` | header · main · main 안 aside · nav · `section[aria-label]` 의 `scrollWidth - clientWidth <= 1`, 오른쪽 끝이 뷰포트 안 |
| `theme-applied` | `html[data-theme]` 와 class 가 요청한 테마(D-3 연결 뒤 통과해야 함) |
| `header-height` | `header[data-sticky-chrome=header]` 가 있고 높이 40px(768 미만) / 44px(Sharpening RULES 68) |
| `workbench-no-doc-scroll` | `/storage` 화면에서 문서 세로 스크롤 0(D-4 뷰포트 고정 워크벤치) |
| `bar-bottoms-aligned` | 헤더 바로 아래 첫 줄 바(`.h-sub-bar`, `[data-slot=sidebar-header]`) 2개 이상일 때 아래 끝 차이 0.5px 이하(없으면 INFO) |
| `radius>2` | 오버레이 밖 계산 반경 2px 초과 0(오버레이 안은 INFO) |
| `weight>=700` | 글자를 가진 요소의 굵기 700 이상 0 |
| `shadow-outside-overlay` | 오버레이(Dialog · Sheet · Popover · Menu · Tooltip · Toast) 밖 보이는 그림자 0(ring 그림자 포함) |
| `double-border` | 같은 층에서 이웃 두 요소의 테두리가 같은 좌표에 맞닿는 곳 0 |
| `touch-target>=44` · `touch-centers>=44`(`--coarse`) | 28px 이하 버튼(체크박스 · 라디오 · 스위치 제외)의 중심 히트 + 가로 · 세로 히트 런 44px 이상, 작은 버튼끼리 중심 거리(가로 · 세로 중 큰 값) 44px 이상(Sharpening RULES 108~112, 쇼케이스 `touch-viewport.e2e.ts` 방식. 페이지를 스크롤하지 않고 뷰포트 안 버튼만) |
| `api-only-localhost` | `/api/` 요청이 끊긴 외부 호스트로 나가지 않음 |
| INFO | `unnamed-controls`(접근 가능한 이름 없는 버튼 · 링크), `row-control-heights`, `inner-overflow-hidden`, `bright-surface-in-dark` / `dark-surface-in-light`, `short-text-truncated`, `body-font`, `blocked-external`, `console-warnings`, `header-present` |

## 화면 목록 (`screens.mjs`)

앱 기준: `useIsMobile` 은 `(max-width: 768px)` 라 768 이하에서는 폴더를 한 번 탭으로 열고 더블클릭은 동작하지 않는다. 트리 사이드바는 `hidden md:block` 이라 768 이상에서 보이고, 그 미만은 왼쪽 아래 고정 버튼의 Sheet 로 연다. 그래서 768 에서는 사이드바도 보이고 탭 동작도 쓴다. 상세 패널도 768 이하는 오른쪽 Sheet, 초과는 오른쪽 패널이다.

| 이름 | 경로 · 상태 | 도달 조작 | 폭 |
| --- | --- | --- | --- |
| `landing` | `/`, 비로그인 | 끝까지 스크롤해 `whileInView` 등장 효과를 실행하고 맨 위로 | 전부 |
| `landing-auth` | `/`, 로그인 | 헤더 아바타 표시 대기 후 위와 같음 | 전부 |
| `login` | `/login`, 비로그인 | 없음 | 전부 |
| `storage-root` | `/storage` 루트 1쪽, 격자 | 없음 | 전부 |
| `storage-list` | 목록 보기 | 도구 막대 목록 보기 버튼 클릭 | 전부 |
| `storage-folder` | 프로젝트 → 2026 리디자인 | 768 초과: 카드 클릭, 350ms 뒤 더블클릭(첫 클릭이 상세 패널을 열어 카드가 재배치되므로 열린 뒤 다시 찾는다). 768 이하: 카드 한 번 탭 | 전부 |
| `storage-empty` | 빈 폴더 | 위와 같은 열기 조작 | 전부 |
| `storage-detail` | 이미지 상세 | `hero-banner.png` 카드 한 번 클릭, 미리보기 이미지 로드 대기 | 전부(768 이하 Sheet 는 뷰포트만 찍음) |
| `storage-selected` | 3개 선택 + 선택 액션 | 목록 보기 → 문서 · hero-banner.png · invoice-2026-11.pdf 행 체크박스 클릭 | 전부 |
| `storage-context` | 컨텍스트 메뉴 | 이미지 카드 우클릭 | 전부 |
| `storage-rename` | 이름 변경 Dialog | 우클릭 → 이름 변경 | 전부 |
| `storage-delete` | 삭제 AlertDialog | 우클릭 → 삭제 | 전부 |
| `storage-create-folder` | 폴더 생성 Dialog | 트리 아래 "새 폴더"(768 미만은 트리 Sheet 를 먼저 연다) | 전부 |
| `storage-preview` | 이미지 미리보기 | 768 초과: 카드 클릭 후 더블클릭, 768 이하: 우클릭 → 미리보기 | 전부 |
| `storage-uploading` | 업로드 진행 패널 | 숨은 파일 입력에 5개 주입(slow 2 · done 1 · fail 1 · dup 1), 약 3.5초 뒤 | 전부 |
| `storage-loading` | 라우트 로딩(Suspense fallback) | 쿠키 `mock_delay=20000`, `waitUntil: 'commit'` | 전부 |
| `storage-tree-mobile` | 트리 Sheet | 왼쪽 아래 고정 버튼 → Sheet, "프로젝트" 한 번 클릭(펼침) | 768 미만 |
| `user-menu` | 사용자 메뉴(`/storage` 위) | 헤더 아바타 버튼 클릭 | 전부 |
| `mypage` | `/mypage` | 없음 | 전부 |
| `not-found` | `/qa-not-found-page`(404) | 없음 | 전부 |
| `storage-anon` | 쿠키 없이 `/storage` | 보조 확인: 최종 경로 `/login` | 전부 |

- 오버레이 화면(컨텍스트 · 대화상자 · 미리보기 · 트리 Sheet · 사용자 메뉴)은 뷰포트만 찍는다. 나머지는 전체 페이지를 찍어 문서 스크롤도 보인다.
- 조작 뒤에는 마우스를 왼쪽 아래 구석으로 옮기고(호버 배경 제거) 문서를 맨 위로 되돌린 뒤 1.3초 기다린다(앱의 GoToTop 버튼과 VirtualScroll 막대가 스크롤 뒤 약 1초 보인다).

### 선택자 (재디자인 뒤 고칠 곳)

모든 선택자와 조작은 `screens.mjs` 에 있다. 접근 가능한 이름 → `data-slot` → 구조 순으로 찾는다.

- 이름 없는 아이콘 버튼(재디자인 전): 격자 / 목록 보기(`NAMES.gridView` · `listView` 이름이 없으면 `nav[aria-label="breadcrumb"] + div > div:last-child > button` 의 0 · 1번째), 트리 Sheet 버튼(`NAMES.treeSheet`, 없으면 `[data-slot=sheet-trigger]`), 사용자 메뉴(`NAMES.userMenu`, 없으면 `header button[aria-haspopup="menu"]`). 재디자인에서 `aria-label` 을 붙이면 정규식(`NAMES`)이 그 이름을 잡는지 확인한다.
- 항목은 글자로 찾는다(`markText`): `main` 안에서 자기 글자가 파일 · 폴더 이름과 같고 `aside, nav, header, [role=tree], [data-slot=sidebar], [role=dialog], [role=alertdialog], [role=menu], [data-slot=sheet-content]` 밖에 있는 첫 보이는 요소. 재디자인에서 콘텐츠 창이 `main` 밖으로 가거나 트리가 위 목록에 없는 컨테이너로 바뀌면 `NOT_CONTENT` 를 고친다.
- 현재 폴더 확인은 `[aria-current="page"]` 의 글자다(Breadcrumb 의 마지막 항목).
- 문구는 `shared/i18n/ko.ts` 기준(`TEXT`): 새 폴더 · 이름 변경 · 삭제 · 미리보기 · 상세 정보. 바꾸면 같이 바꾼다.
- 로딩 준비 조건은 `main .animate-pulse, main [data-slot=skeleton], main [aria-busy=true]` 중 하나가 보이는 것이다.

## `lib.mjs` API

- `launch()`, `openContext(browser, { width, height, theme, coarse, locale, cookies, session='user', storage, scope, deviceScaleFactor, hideDevChrome, reducedMotion })` — `context.qa = { scope, blocked, apiRequests, coarse }`. `coarse` 는 `hasTouch` + `isMobile` 로 `(pointer: coarse)` 를 맞춘다(확인함).
- `openScreen(page, screen)`(이동 + 준비 대기 + `prepare` + 포인터 치우기 + 맨 위로), `contextOptionsFor(screen, { width, theme, coarse, extraCookies })`, `gotoApp`, `waitForApp`, `anyVisibleMatch`, `settle`, `scrollToTop`, `parkPointer`, `shotsDir(folder)`.
- `attachConsole(page, { allowStatus })` + `consoleErrors(messages)`. 콘솔 글의 `data:` URI 는 줄여 기록한다.
- 측정: `measure(page)`(넘침 · 문서 세로 스크롤 · 반경 · 굵기 · 그림자 · 겹선 · 행 높이 · 표면 밝기 · 이름 없는 컨트롤 · 헤더 · 글꼴), `touchTargets(page)`, `topBars(page)`, `heightOf`, `rectOf`.
- `createRecorder()` → `{ results, record(id, check, pass|null, detail) }`, `mockRequests(query)`.

## 재디자인 뒤 다시 돌리기

```bash
cd /private/tmp/claude-501/s/729188394347/scratchpad/storage-qa
sh start-servers.sh
node matrix.mjs --widths 380,768,1280,1920 --themes dark,light --out after --shots shots-after
node matrix.mjs --widths 380,768 --themes dark,light --coarse --out after-coarse --shots shots-after-coarse
uv run --quiet linescan.py 'shots-after/*.png' 'x/none.png'
grep -v '^PASS' after-lines.txt
sh stop-servers.sh
```

- 하나만 볼 때: `node shot.mjs storage-detail 1280 dark --measure`, `node matrix.mjs --screens storage-root,storage-list --widths 1280 --out one`.
- 화면이 `ready` · `prepare` 에서 실패하면 먼저 `screens.mjs` 의 선택자(`NAMES`, `FALLBACK`, `NOT_CONTENT`, `TEXT`)를 새 DOM 에 맞춘다.

## 알아 둘 점

- `storage-uploading` 은 파일 입력에 직접 파일을 넣는다. 끌어 놓기(DropZone) 경로는 재지 않는다.
- 컨텍스트가 닫히면 브라우저가 업로드 XHR 을 끊고, 요청 기록에 상태 `499`(aborted)로 남는다. 정상이다.
- `storage-loading` 은 서버 prefetch 가 20초 멈춘 상태를 찍는다. 개발 서버에는 그동안 요청이 걸려 있다.
- `storage-preview` 1920 에서 `next/image` 경고(가로세로 중 하나만 CSS 로 바뀜)가 콘솔 warning 으로 나온다(재디자인 전부터).
- 앱의 `sonner` `toast` 는 `<Toaster />` 가 없어 재디자인 전에는 화면에 보이지 않는다(합의 문서의 사실 확인과 같음). 재디자인에서 Toaster 를 두면 `storage-uploading` 에 토스트가 함께 찍힌다.
