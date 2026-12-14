'use client'

import type { FC } from 'react'
import { FolderOpenIcon } from '@phosphor-icons/react'
import { Empty } from '@sharpening/shadcn/components/empty'
import { Skeleton } from '@sharpening/shadcn/components/skeleton'
import type { DriveItem } from '@entities/drive/type'
import { getItemId } from '@entities/drive/util'
import { ZOOM_GRID_SIZES } from '@shared/constant/storage'
import { useT } from '@shared/provider/i18n-provider'
import { useStorageStore } from '@shared/store/storage-store'
import { cn } from '@shared/util/utils'
import { FileCard } from '@/features/storage/file-grid/file-card'

const GRID_SKELETON_CELL_COUNT = 8

type FileGridProps = {
    items: DriveItem[]
    onNavigateFolder: (folderId: string) => void
    isLoading: boolean
}

const FileGrid: FC<FileGridProps> = ({ items, onNavigateFolder, isLoading }) => {
    const { t } = useT()
    const { zoomLevel } = useStorageStore()
    const zoom = ZOOM_GRID_SIZES[zoomLevel]
    const gridStyle = { gridTemplateColumns: `repeat(auto-fill, minmax(${zoom.minmax}, 1fr))` }

    if (isLoading) {
        return (
            <div role='status' aria-label={t.loading} className='min-h-full p-3'>
                <div className='grid border-t border-s border-border' style={gridStyle}>
                    {Array.from({ length: GRID_SKELETON_CELL_COUNT }, (_, index) => (
                        <div
                            key={index}
                            aria-hidden='true'
                            className='flex min-w-0 flex-col items-center gap-2 border-e border-b border-border bg-card p-3'>
                            <Skeleton className={cn('shrink-0', zoom.container)} />
                            <span className='flex w-full min-w-0 flex-col items-center gap-0.5'>
                                <Skeleton className='h-3 w-16 max-w-full' />
                                <Skeleton className='h-2.5 w-10 max-w-full' />
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        )
    }

    if (items.length === 0) {
        return <Empty title={t.emptyFolder} icon={<FolderOpenIcon aria-hidden='true' className='size-6' />} className='min-h-full' />
    }

    return (
        <div className='min-h-full p-3'>
            <div className='grid border-t border-s border-border' style={gridStyle}>
                {items.map((item) => (
                    <FileCard key={getItemId(item)} item={item} onNavigateFolder={onNavigateFolder} />
                ))}
            </div>
        </div>
    )
}

export { FileGrid }
