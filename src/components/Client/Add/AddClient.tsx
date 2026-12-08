"use client"
import Typography from '@/components/ui/Typography'
import React, { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import ClientDetail from './Form/ClientDetail'
import { ClientDetailsInputs } from '@/types/client'
import { useAddClientMutation } from '@/redux/api/client'
import { useToast } from '@/hooks/use-toast'



const AddClient = () => {
    const [addClientApi] = useAddClientMutation()
    const { toast } = useToast()
    // Set after a successful save: the page stays here, the form is locked
    const [createdClientId, setCreatedClientId] = useState<string | null>(null)

    const onAddClientHandler = async (data: ClientDetailsInputs) => {
        try {
            const res = await addClientApi(data).unwrap()
            toast({
                variant: "default",
                title: "New Client Added",
            })
            setCreatedClientId(res.data._id)
            return res.data._id
        } catch (error: any) {
            toast({
                variant: "destructive",
                title: "Error Occured while adding a client",
                description: error?.message || `Please try again and if error still persist contact the developer`
            })
        }
    }
    return (
        <div>
            <Typography variant='h1' className='md:text-3xl text-xl'>Register New Client & Setup Orders</Typography>

            <div className="mt-5">
                <ClientDetail handler={onAddClientHandler} disableAccordion />
            </div>

            {createdClientId && (
                <div role="status" className="mt-5 flex flex-col gap-3 rounded-md border border-green-200 bg-green-50 p-4 md:flex-row md:items-center md:justify-between">
                    <p className="text-sm text-green-800">
                        Client created. The form is locked so it cannot be submitted twice.
                    </p>
                    <Button asChild>
                        <Link href={`/clients/${createdClientId}`}>Go to client</Link>
                    </Button>
                </div>
            )}
        </div>
    )
}

export default AddClient