import { Skeleton } from '@sharpening/shadcn/components/skeleton'
import { cn } from '@shared/util/utils'
import { getTreeIndentPx } from '@/features/storage/file-tree/tree-indent'
import { STORAGE_SHELL_CLASS } from '@/features/storage/storage-shell'

const TREE_ROW_COUNT = 6
const TREE_DEPTH_CYCLE = 3
const TREE_LABEL_WIDTHS = ['w-20', 'w-14'] as const
const BAR_CELL_COUNT = 5
const CARD_COUNT = 12
const CARD_LABEL_WIDTHS = ['w-16', 'w-12', 'w-20'] as const

const StorageLoading = () => (
    <div aria-busy='true' className={STORAGE_SHELL_CLASS}>
        <aside className='hidden w-rail shrink-0 flex-col border-e border-sidebar-border bg-sidebar md:flex'>
            <div className='flex h-sub-bar shrink-0 items-stretch border-b border-sidebar-border'>
                <div className='flex min-w-0 flex-1 items-center gap-2 ps-3 pe-2'>
                    <Skeleton className='size-4 shrink-0' />
                    <Skeleton className='h-3 w-10' />
                </div>
                <div className='flex shrink-0 items-center gap-1.5 border-s border-sidebar-border px-3'>
                    <Skeleton className='size-3.5 shrink-0' />
                    <Skeleton className='h-3 w-14' />
                </div>
            </div>
            <div className='min-h-0 flex-1 overflow-hidden py-1'>
                {Array.from({ length: TREE_ROW_COUNT }, (_, index) => (
                    <div
                        key={index}
                        style={{ paddingInlineStart: `${getTreeIndentPx(index % TREE_DEPTH_CYCLE)}px` }}
                        className='flex h-8 items-center gap-1.5 pe-2'>
                        <Skeleton className='size-3 shrink-0' />
                        <Skeleton className='size-4 shrink-0' />
                        <Skeleton className={cn('h-3', TREE_LABEL_WIDTHS[index % TREE_LABEL_WIDTHS.length])} />
                    </div>
                ))}
            </div>
            <div className='flex h-9 shrink-0 items-center border-t border-sidebar-border px-3'>
                <Skeleton className='h-1.5 w-full' />
            </div>
        </aside>

        <section className='flex min-w-0 flex-1 flex-col'>
            <div className='flex h-sub-bar shrink-0 items-stretch border-b border-border bg-background'>
                <div className='flex w-10 shrink-0 items-center justify-center border-e border-border md:hidden'>
                    <Skeleton className='size-6' />
                </div>
                <div className='flex min-w-0 flex-1 items-center ps-3'>
                    <Skeleton className='h-3 w-24' />
                </div>
                {Array.from({ length: BAR_CELL_COUNT }, (_, index) => (
                    <div key={index} className='flex w-10 shrink-0 items-center justify-center border-s border-border'>
                        <Skeleton className='size-6' />
                    </div>
                ))}
            </div>

            <div className='min-h-0 flex-1 overflow-hidden p-3'>
                <div className='grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] border-t border-s border-border'>
                    {Array.from({ length: CARD_COUNT }, (_, index) => (
                        <div key={index} className='flex min-w-0 flex-col items-center gap-2 border-e border-b border-border bg-card p-3'>
                            <Skeleton className='size-12 shrink-0' />
                            <div className='flex w-full min-w-0 flex-col items-center gap-0.5'>
                                <Skeleton className={cn('h-3 max-w-full', CARD_LABEL_WIDTHS[index % CARD_LABEL_WIDTHS.length])} />
                                <Skeleton className='h-2.5 w-10 max-w-full' />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    </div>
)

export { StorageLoading }
