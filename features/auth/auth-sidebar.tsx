'use client'

import { useT } from '@shared/provider/i18n-provider'

const AuthSidebar = () => {
    const { t } = useT()

    return (
        <aside className='hidden flex-col justify-between border-e border-border bg-sidebar p-8 lg:flex'>
            <span className='inline-flex items-center gap-2 text-xs font-semibold tracking-tight'>
                <span
                    aria-hidden='true'
                    className='inline-flex size-5 items-center justify-center bg-foreground font-mono text-2xs font-semibold text-background'>
                    B
                </span>
                Storage
            </span>
            <p className='max-w-sm text-sm leading-relaxed text-muted-foreground'>{t.authLayoutDescription}</p>
        </aside>
    )
}

export { AuthSidebar }
