// Screen catalog for the storage app. Every selector and every interaction used to reach a screen lives in this file,
// so that a DOM change after the redesign only needs edits here. Selectors prefer accessible names / roles / text,
// then data-slot, and only fall back to structure where the pre-redesign DOM has no name (icon-only buttons).

/** useIsMobile in the app is `(max-width: 768px)`: at 768 and below a single tap opens a folder and double click does nothing. */
export const TOUCH_LAYOUT_MAX_WIDTH = 767
export const isTouchLayout = (width) => width <= TOUCH_LAYOUT_MAX_WIDTH
/** The tree sidebar is `hidden md:block` (768px and up); below that it lives in a Sheet opened by a fixed bottom-left button. */
export const hasTreeSidebar = (width) => width >= 768

export const ASSET = { image: 'hero-banner.png', pdf: 'invoice-2026-11.pdf', video: 'demo-recording.mp4' }
export const FOLDER = { project: '프로젝트', nested: '2026 리디자인', deepest: '시안 v3 (최종)', docs: '문서', empty: '빈 폴더' }
export const SELECTED_ROWS = [FOLDER.docs, ASSET.image, ASSET.pdf]

const TEXT = {
    newFolder: '새 폴더',
    rename: '이름 변경',
    delete: '삭제',
    preview: '미리보기',
    detailTitle: '상세 정보',
    upload: '업로드',
    login: /GitHub/,
}

/** Containers that are not the content pane (tree sidebar, detail panel, breadcrumb, overlays). */
const NOT_CONTENT = 'aside, nav, header, [role=tree], [data-slot=sidebar], [role=dialog], [role=alertdialog], [role=menu], [data-slot=sheet-content]'

const NAMES = {
    gridView: /^(격자|격자 보기|그리드|그리드 보기|아이콘 보기|grid|grid view)$/i,
    listView: /^(목록|목록 보기|리스트|리스트 보기|list|list view)$/i,
    treeSheet: /(폴더 트리|트리 열기|폴더 열기|사이드바 열기|탐색기 열기|open folders|open sidebar|folder tree)/i,
    userMenu: /(사용자 메뉴|계정 메뉴|내 계정|프로필 메뉴|user menu|account menu|account)/i,
}

const FALLBACK = {
    toolbarButtons: 'nav[aria-label="breadcrumb"] + div > div:last-child > button',
    treeSheetTrigger: '[data-slot=sheet-trigger]',
    userMenuTrigger: 'header button[aria-haspopup="menu"]',
    fileInput: 'input[type=file]',
}

/** First visible control with an accessible name matching `name` in one of `roles`, else the `fallback` CSS (nth). */
const pick = async (page, { name, roles = ['button'], fallback, nth = 0, within }) => {
    const scope = within ? page.locator(within).first() : page
    if (name) {
        for (const role of roles) {
            const locator = scope.getByRole(role, { name })
            const count = await locator.count()
            for (let index = 0; index < count; index += 1) if (await locator.nth(index).isVisible().catch(() => false)) return locator.nth(index)
        }
    }
    if (fallback) {
        const locator = scope.locator(fallback)
        if ((await locator.count()) > nth) return locator.nth(nth)
    }
    throw new Error(`pick: nothing for name=${name} fallback=${fallback}`)
}

/**
 * Marks the first visible element inside `within` (default main) whose own text equals `text` and that is not inside
 * an excluded container, then returns a locator for it. Waits until it exists.
 */
export const markText = async (page, text, { within = 'main', exclude = NOT_CONTENT, timeout = 20000 } = {}) => {
    const token = `qa-${Math.random().toString(36).slice(2, 10)}`
    await page.waitForFunction(
        ({ text, within, exclude, token }) => {
            const scope = document.querySelector(within) ?? document.body
            const candidates = [...scope.querySelectorAll('*')].filter((element) => [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim() === text))
            const visible = candidates.filter((element) => {
                if (exclude && element.closest(exclude)) return false
                const rect = element.getBoundingClientRect()
                const style = getComputedStyle(element)
                return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden'
            })
            if (!visible.length) return false
            document.querySelectorAll(`[data-qa-pick="${token}"]`).forEach((element) => element.removeAttribute('data-qa-pick'))
            visible[0].setAttribute('data-qa-pick', token)
            return true
        },
        { text, within, exclude, token },
        { timeout },
    )
    return page.locator(`[data-qa-pick="${token}"]`)
}

/** Content-pane item (grid card / list row) by its file or folder name. */
export const contentItem = (page, name, options = {}) => markText(page, name, options)

/** Checkbox in the same row as the content item `name`. */
const rowCheckbox = async (page, name) => {
    const item = await contentItem(page, name)
    const token = `qa-${Math.random().toString(36).slice(2, 10)}`
    const found = await item.evaluate((element, token) => {
        let current = element
        while (current && current !== document.body) {
            const box = current.querySelector('[role=checkbox], input[type=checkbox]')
            if (box) {
                box.setAttribute('data-qa-pick', token)
                return true
            }
            current = current.parentElement
        }
        return false
    }, token)
    if (!found) throw new Error(`rowCheckbox: no checkbox near "${name}"`)
    return page.locator(`[data-qa-pick="${token}"]`)
}

/** Any element matching the CSS selector is visible (unlike waitForSelector, not only the first match). */
export const anyVisible = (selector) => async (page, timeout) =>
    page
        .waitForFunction(
            (target) =>
                [...document.querySelectorAll(target)].some((element) => {
                    const rect = element.getBoundingClientRect()
                    const style = getComputedStyle(element)
                    return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none'
                }),
            selector,
            { timeout },
        )
        .then(() => true)
        .catch(() => false)

const contentReady = (name) => async (page, timeout) =>
    markText(page, name, { timeout })
        .then(() => true)
        .catch(() => false)

const roleReady = (role, name) => async (page, timeout) =>
    page
        .getByRole(role, name ? { name } : undefined)
        .first()
        .waitFor({ state: 'visible', timeout })
        .then(() => true)
        .catch(() => false)

const waitRole = (page, role, name, timeout = 15000) =>
    page
        .getByRole(role, name ? { name } : undefined)
        .first()
        .waitFor({ state: 'visible', timeout })

const waitCurrentCrumb = (page, name, timeout = 15000) =>
    page.waitForFunction((target) => [...document.querySelectorAll('[aria-current="page"]')].some((element) => element.textContent.trim() === target), name, { timeout })

/** Lets framer-motion `whileInView` sections run by scrolling through the page, then returns to the top. */
const revealByScrolling = async (page) => {
    const viewportHeight = page.viewportSize().height
    const total = await page.evaluate(() => document.documentElement.scrollHeight)
    for (let y = 0; y <= total; y += Math.round(viewportHeight * 0.5)) {
        await page.evaluate((top) => window.scrollTo(0, top), y)
        await page.waitForTimeout(150)
    }
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await page.waitForTimeout(1400)
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(1300)
}

/** Grid / list view toggle in the content toolbar. */
const switchView = async (page, mode) => {
    const button = await pick(page, { name: mode === 'list' ? NAMES.listView : NAMES.gridView, roles: ['button', 'radio', 'tab'], fallback: FALLBACK.toolbarButtons, nth: mode === 'list' ? 1 : 0 })
    await button.click()
}

/** Desktop opens with double click (first click selects and opens the detail panel); touch layout opens with one tap. */
const openFolder = async (page, name) => {
    const width = page.viewportSize().width
    const item = await contentItem(page, name)
    if (isTouchLayout(width)) {
        await item.click()
    } else {
        await item.click()
        await page.waitForTimeout(350)
        const again = await contentItem(page, name)
        await again.dblclick()
    }
    await waitCurrentCrumb(page, name)
    await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {})
}

const openContextMenu = async (page, name) => {
    const item = await contentItem(page, name)
    await item.click({ button: 'right' })
    await waitRole(page, 'menu')
    await page.waitForTimeout(250)
}

const chooseContextItem = async (page, name, menuItem) => {
    await openContextMenu(page, name)
    await page.getByRole('menuitem', { name: menuItem }).first().click()
}

const openTreeSheet = async (page) => {
    const trigger = await pick(page, { name: NAMES.treeSheet, fallback: FALLBACK.treeSheetTrigger })
    await trigger.click()
    await waitRole(page, 'dialog')
    await page.waitForTimeout(450)
}

const waitImageLoaded = (page, alt, { minWidth = 0, timeout = 15000 } = {}) =>
    page.waitForFunction(
        ({ alt, minWidth }) =>
            [...document.querySelectorAll('img')].some((image) => {
                if (image.getAttribute('alt') !== alt) return false
                const rect = image.getBoundingClientRect()
                return rect.width > minWidth && image.complete && image.naturalWidth > 0
            }),
        { alt, minWidth },
        { timeout },
    )

const UPLOAD_FILES = [
    { name: 'slow-render-final-4k.mp4', mimeType: 'video/mp4', size: 12 * 1024 * 1024 },
    { name: 'slow-archive-backup.zip', mimeType: 'application/zip', size: 8 * 1024 * 1024 },
    { name: 'done-meeting-notes.txt', mimeType: 'text/plain', size: 2048 },
    { name: 'fail-network-drop.mov', mimeType: 'video/quicktime', size: 256 * 1024 },
    { name: 'dup-contract-2026.pdf', mimeType: 'application/pdf', size: 64 * 1024 },
]

const desktopOnly = (width) => !isTouchLayout(width)
const narrowOnly = (width) => !hasTreeSidebar(width)

/**
 * Screen catalog. Each entry: name, path, session (default 'user'; null = logged out), cookies, storage (localStorage),
 * widths (filter fn), ready (CSS selector: any match visible, or async (page, timeout) => boolean), prepare(page),
 * waitUntil, expectStatus (default 200), expectPath, allowStatus (console), hasHeader (main header expected),
 * isWorkbench (/storage fixed-viewport checks), fullPage (default true), settleMs / networkTimeout / readyTimeout, how (doc).
 */
export const SCREENS = [
    {
        name: 'landing',
        path: '/',
        session: null,
        ready: anyVisible('main h1'),
        settleMs: 900,
        prepare: revealByScrolling,
        hasHeader: true,
        how: '비로그인으로 / 진입, 끝까지 스크롤해 whileInView 등장 효과를 모두 실행한 뒤 맨 위로 복귀',
    },
    {
        name: 'landing-auth',
        path: '/',
        ready: anyVisible('header [data-slot=avatar], header [data-slot=avatar-fallback]'),
        settleMs: 900,
        prepare: revealByScrolling,
        hasHeader: true,
        how: '로그인(mock_session=user)으로 / 진입, 헤더 아바타 표시 대기, 스크롤 등장 효과 실행',
    },
    { name: 'login', path: '/login', session: null, ready: roleReady('button', TEXT.login), settleMs: 500, how: '비로그인으로 /login' },
    {
        name: 'storage-root',
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        how: '/storage 첫 화면(격자 보기, 루트, 1쪽)',
    },
    {
        name: 'storage-list',
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: async (page) => {
            await switchView(page, 'list')
            await anyVisible('main [role=checkbox], main [role=row], main tr')(page, 10000)
        },
        how: '도구 막대의 목록 보기 버튼 클릭(재디자인 전에는 이름 없는 아이콘 버튼이라 도구 막대 두 번째 버튼으로 찾음)',
    },
    {
        name: 'storage-folder',
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: async (page) => {
            await openFolder(page, FOLDER.project)
            await openFolder(page, FOLDER.nested)
            await contentItem(page, FOLDER.deepest)
            await waitImageLoaded(page, 'moodboard.jpg').catch(() => {})
        },
        how: '"프로젝트" → "2026 리디자인" 2단 진입. 768 초과는 카드 클릭 후 더블클릭, 768 이하는 카드 한 번 탭',
    },
    {
        name: 'storage-empty',
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: async (page) => {
            await openFolder(page, FOLDER.empty)
            await page.waitForTimeout(400)
        },
        how: '"빈 폴더" 진입(열기 조작은 storage-folder 와 같음)',
    },
    {
        name: 'storage-detail',
        fullPage: (width) => !isTouchLayout(width),
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: async (page) => {
            const item = await contentItem(page, ASSET.image)
            await item.click()
            await page.getByText(TEXT.detailTitle, { exact: true }).first().waitFor({ state: 'visible', timeout: 15000 })
            await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {})
            await waitImageLoaded(page, ASSET.image, { minWidth: 100 }).catch(() => {})
            await page.waitForTimeout(500)
        },
        how: '이미지 카드 "hero-banner.png" 한 번 클릭(선택 + 상세). 768 초과는 오른쪽 패널, 768 이하는 오른쪽 Sheet',
    },
    {
        name: 'storage-selected',
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: async (page) => {
            await switchView(page, 'list')
            for (const name of SELECTED_ROWS) {
                const checkbox = await rowCheckbox(page, name)
                await checkbox.click()
                await page.waitForTimeout(150)
            }
            await page.getByText(new RegExp(`${SELECTED_ROWS.length}\\s*개`)).first().waitFor({ state: 'visible', timeout: 5000 }).catch(() => {})
        },
        how: '목록 보기로 바꾼 뒤 "문서" · "hero-banner.png" · "invoice-2026-11.pdf" 행의 체크박스 클릭 → 도구 막대에 선택 액션',
    },
    {
        name: 'storage-context',
        fullPage: false,
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: (page) => openContextMenu(page, ASSET.image),
        how: '이미지 카드 우클릭 → 컨텍스트 메뉴(이름 변경 · 다운로드 · 미리보기 · 삭제)',
    },
    {
        name: 'storage-rename',
        fullPage: false,
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: async (page) => {
            await chooseContextItem(page, ASSET.image, TEXT.rename)
            await waitRole(page, 'dialog')
            await page.waitForTimeout(400)
        },
        how: '이미지 카드 우클릭 → "이름 변경"',
    },
    {
        name: 'storage-delete',
        fullPage: false,
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: async (page) => {
            await chooseContextItem(page, ASSET.image, TEXT.delete)
            await waitRole(page, 'alertdialog')
            await page.waitForTimeout(400)
        },
        how: '이미지 카드 우클릭 → "삭제"',
    },
    {
        name: 'storage-create-folder',
        fullPage: false,
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: async (page) => {
            const width = page.viewportSize().width
            if (!hasTreeSidebar(width)) await openTreeSheet(page)
            const button = await pick(page, { name: TEXT.newFolder })
            await button.click()
            await page.getByRole('dialog', { name: /폴더 생성|새 폴더/ }).first().waitFor({ state: 'visible', timeout: 10000 })
            await page.waitForTimeout(400)
        },
        how: '트리 아래 "새 폴더" 버튼 클릭(768 미만은 왼쪽 아래 버튼으로 트리 Sheet 를 먼저 연다)',
    },
    {
        name: 'storage-preview',
        fullPage: false,
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: async (page) => {
            const width = page.viewportSize().width
            if (isTouchLayout(width)) {
                await chooseContextItem(page, ASSET.image, TEXT.preview)
            } else {
                const item = await contentItem(page, ASSET.image)
                await item.click()
                await page.waitForTimeout(350)
                const again = await contentItem(page, ASSET.image)
                await again.dblclick()
            }
            await waitImageLoaded(page, ASSET.image, { minWidth: 240 })
            await page.waitForTimeout(400)
        },
        how: '768 초과는 이미지 카드 클릭 후 더블클릭, 768 이하는 우클릭 → "미리보기"(앱에서 모바일 더블클릭은 동작 없음)',
    },
    {
        name: 'storage-uploading',
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        networkTimeout: 1500,
        allowStatus: [409, 500],
        prepare: async (page) => {
            const files = UPLOAD_FILES.map((file) => ({ name: file.name, mimeType: file.mimeType, buffer: Buffer.alloc(file.size, 0x5a) }))
            await page.locator(FALLBACK.fileInput).first().setInputFiles(files)
            await page.getByText(UPLOAD_FILES[0].name, { exact: true }).first().waitFor({ state: 'visible', timeout: 15000 })
            await page.waitForTimeout(3500)
        },
        how: '숨은 파일 입력에 5개 파일 주입(slow* 2개 = 천천히 받는 업로드 진행 중, done* = 완료, fail* = 업로드 500, dup* = prepare 409)',
    },
    {
        name: 'storage-loading',
        path: '/storage',
        cookies: { mock_delay: '20000' },
        waitUntil: 'commit',
        ready: anyVisible('main .animate-pulse, main [data-slot=skeleton], main [aria-busy=true]'),
        networkTimeout: 1200,
        settleMs: 500,
        isWorkbench: true,
        hasHeader: true,
        how: '쿠키 mock_delay=20000(세션 외 모든 API 20초 지연) → 서버 prefetch 가 멈춘 동안 Suspense fallback(StorageLoading)',
    },
    {
        name: 'storage-tree-mobile',
        fullPage: false,
        path: '/storage',
        widths: narrowOnly,
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: async (page) => {
            await openTreeSheet(page)
            const node = await markText(page, FOLDER.project, { within: '[role=dialog]', exclude: null })
            await node.click()
            await markText(page, FOLDER.nested, { within: '[role=dialog]', exclude: null })
            await page.waitForTimeout(400)
        },
        how: '768 미만에서 왼쪽 아래 고정 버튼(이름 없음, data-slot=sheet-trigger)으로 트리 Sheet 열고 "프로젝트" 한 번 클릭(펼침)',
    },
    {
        name: 'user-menu',
        fullPage: false,
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: async (page) => {
            const trigger = await pick(page, { name: NAMES.userMenu, fallback: FALLBACK.userMenuTrigger })
            await trigger.click()
            await waitRole(page, 'menu')
            await page.waitForTimeout(400)
        },
        how: '헤더 오른쪽 아바타 버튼 클릭 → 사용자 메뉴',
    },
    { name: 'mypage', path: '/mypage', ready: anyVisible('main input'), settleMs: 700, hasHeader: true, how: '/mypage' },
    {
        name: 'not-found',
        path: '/qa-not-found-page',
        session: null,
        expectStatus: 404,
        allowStatus: [404],
        ready: anyVisible('a[href="/"]'),
        how: '없는 경로 /qa-not-found-page (404)',
    },
    {
        name: 'storage-anon',
        path: '/storage',
        session: null,
        expectPath: '/login',
        ready: roleReady('button', TEXT.login),
        settleMs: 500,
        how: '보조 확인: 쿠키 없이 /storage → /login 으로 이동하는지(HTTP 는 스트리밍 응답이라 200, 이동은 NEXT_REDIRECT)',
    },
]

export const screenByName = (name) => SCREENS.find((screen) => screen.name === name)
export const screenAppliesTo = (screen, width) => !screen.widths || screen.widths(width)
export { desktopOnly, narrowOnly }
