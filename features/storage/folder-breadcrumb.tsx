'use client'

import { Fragment, type FC } from 'react'
import { CaretRightIcon } from '@phosphor-icons/react'
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from '@sharpening/shadcn/components/breadcrumb'
import type { DriveFolderDetail } from '@entities/drive/type'
import { useT } from '@shared/provider/i18n-provider'
import { cn } from '@shared/util/utils'

type FolderBreadcrumbProps = {
    breadcrumb: DriveFolderDetail['breadcrumb']
    onNavigate: (folderId: string | null) => void
    className?: string
}

const CRUMB_LINK_CLASS = 'max-w-32 truncate leading-normal'
const CRUMB_PAGE_CLASS = 'max-w-48 truncate leading-normal'

const FolderBreadcrumb: FC<FolderBreadcrumbProps> = ({ breadcrumb, onNavigate, className }) => {
    const { t } = useT()

    return (
        <Breadcrumb
            aria-label={t.breadcrumbLabel}
            className={cn(
                'flex items-center overflow-x-auto overflow-y-hidden ps-3 pe-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
                className,
            )}>
            <BreadcrumbList className='flex-nowrap whitespace-nowrap'>
                <BreadcrumbItem>
                    {breadcrumb.length > 0 ? (
                        <BreadcrumbLink asChild>
                            <button type='button' onClick={() => onNavigate(null)} className={CRUMB_LINK_CLASS}>
                                {t.home}
                            </button>
                        </BreadcrumbLink>
                    ) : (
                        <BreadcrumbPage className={CRUMB_PAGE_CLASS}>{t.home}</BreadcrumbPage>
                    )}
                </BreadcrumbItem>
                {breadcrumb.map((crumb, index) => (
                    <Fragment key={crumb.id}>
                        <BreadcrumbSeparator>
                            <CaretRightIcon />
                        </BreadcrumbSeparator>
                        <BreadcrumbItem>
                            {index < breadcrumb.length - 1 ? (
                                <BreadcrumbLink asChild>
                                    <button type='button' onClick={() => onNavigate(crumb.id)} className={CRUMB_LINK_CLASS}>
                                        {crumb.name}
                                    </button>
                                </BreadcrumbLink>
                            ) : (
                                <BreadcrumbPage className={CRUMB_PAGE_CLASS}>{crumb.name}</BreadcrumbPage>
                            )}
                        </BreadcrumbItem>
                    </Fragment>
                ))}
            </BreadcrumbList>
        </Breadcrumb>
    )
}

export { FolderBreadcrumb }
