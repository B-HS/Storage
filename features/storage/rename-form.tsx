'use client'

import { type FC, useState } from 'react'
import { Button } from '@sharpening/shadcn/components/button'
import { DialogFooter } from '@sharpening/shadcn/components/dialog'
import { Field, FieldLabel } from '@sharpening/shadcn/components/field'
import { Input } from '@sharpening/shadcn/components/input'
import { Spinner } from '@sharpening/shadcn/components/spinner'
import { useT } from '@shared/provider/i18n-provider'

type RenameFormProps = {
    initialName: string
    onSave: (name: string) => void
    onCancel: () => void
    isPending?: boolean
}

const RenameForm: FC<RenameFormProps> = ({ initialName, onSave, onCancel, isPending }) => {
    const [name, setName] = useState(initialName)
    const { t } = useT()

    return (
        <>
            <div className='p-4'>
                <Field>
                    <FieldLabel htmlFor='rename-input'>{t.newName}</FieldLabel>
                    <Input
                        id='rename-input'
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && onSave(name)}
                        autoFocus
                    />
                </Field>
            </div>
            <DialogFooter>
                <Button variant='ghost' onClick={onCancel}>
                    {t.cancel}
                </Button>
                <Button onClick={() => onSave(name)} disabled={!name.trim() || isPending}>
                    {isPending && <Spinner label={t.loading} className='size-3.5 text-current' />}
                    {t.save}
                </Button>
            </DialogFooter>
        </>
    )
}

export { RenameForm }
