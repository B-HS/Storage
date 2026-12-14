'use client'

import type { FC, ReactNode } from 'react'
import { DownloadSimpleIcon, PencilSimpleIcon, TrashIcon, XIcon } from '@phosphor-icons/react'
import { Button } from '@sharpening/shadcn/components/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@sharpening/shadcn/components/tooltip'
import { toast } from 'sonner'
import type { DriveItem } from '@entities/drive/type'
import { getItemId } from '@entities/drive/util'
import { downloadAsset } from '@entities/drive/download'
import { useT } from '@shared/provider/i18n-provider'
import { useStorageStore } from '@shared/store/storage-store'
import { cn } from '@shared/util/utils'

type ActionBarProps = {
    items: DriveItem[]
}

const BAR_CELL_CLASS = 'border-s border-border'

const ActionBar: FC<ActionBarProps> = ({ items }) => {
    const { selectedIds, clearSelection, setDeleteTarget, setRenameTarget } = useStorageStore()
    const { t } = useT()

    if (selectedIds.size === 0) return null

    const selectedItems = items.filter((item) => selectedIds.has(getItemId(item)))
    const isSingle = selectedIds.size === 1

    const handleDownload = () => {
        selectedItems.forEach((item) => {
            if (item.kind === 'asset') {
                downloadAsset(item.data.id).catch(() => toast.error(t.errorNetwork))
            }
        })
    }

    const renderBarAction = (label: string, icon: ReactNode, onClick: () => void, className?: string) => (
        <Tooltip>
            <TooltipTrigger asChild>
                <Button type='button' variant='ghost' size='bar-icon' aria-label={label} onClick={onClick} className={cn(BAR_CELL_CLASS, className)}>
                    {icon}
                </Button>
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
        </Tooltip>
    )

    return (
        <div className='flex shrink-0 items-stretch'>
            <span className={cn('flex items-center px-3 text-2xs font-medium tabular-nums', BAR_CELL_CLASS)}>
                {t.selectedCount(selectedIds.size)}
            </span>
            {renderBarAction(t.deselect, <XIcon aria-hidden='true' />, clearSelection)}
            {renderBarAction(t.download, <DownloadSimpleIcon aria-hidden='true' />, handleDownload)}
            {isSingle && renderBarAction(t.rename, <PencilSimpleIcon aria-hidden='true' />, () => setRenameTarget(selectedItems[0]))}
            {renderBarAction(t.delete, <TrashIcon aria-hidden='true' />, () => setDeleteTarget(selectedItems), 'text-destructive')}
        </div>
    )
}

export { ActionBar }
