import React, { HTMLInputTypeAttribute, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import Typography from '@/components/ui/Typography'
import { CircleCheck, CircleX, Pencil } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { useGetPurchasedProductsByClientQuery } from '@/redux/api/client'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import DatePicker from '@/components/ui/datepicker'
import { useFileUpload } from '@/hooks/useFileUpload'
import { toast } from '@/hooks/use-toast'
import { ILicenceObject, PAYMENT_STATUS_ENUM } from '@/types/order'
import { Card, CardContent } from '@/components/ui/card'
import FileField from '@/components/common/FileField'
import { formatCurrency } from '@/lib/utils'
import { AmountInput } from '@/components/ui/AmountInput'
import { toOptionalDate } from '@/lib/date-input'
import StandalonePaymentTerms, { IStandaloneTermInput, normalizeTermsForApi, termsFromItem, validateStandaloneTerms } from './StandalonePaymentTerms'

interface ILicenseProps {
    clientId: string
    handler: (data: ILicenseInputs, orderId?: string) => void
    isLoading: boolean
    label?: string
    disable?: boolean
    defaultValue?: ILicenceObject
    onPurchaseOrderNumberChange?: (value: string) => void
    onProductChange?: (productId: string) => void
}

export interface ILicenseInputs {
    cost_per_license: number;
    total_license: number;
    product_id: string;
    purchase_date?: Date;
    purchase_order_document: string;
    purchase_order_number: string;
    payment_receive_date?: Date;
    payment_status?: PAYMENT_STATUS_ENUM;
    invoice_document: string;
    invoice_number: string;
    invoice_date?: Date;
    amc_rate?: {
        percentage: number;
        amount: number;
    };
    /** Add-on AMC percentage as the server API reads it (0 = use the order's AMC rate). */
    amc_percentage?: number;
    /** Payment terms split the license cost (replaces the single invoice / status fields). */
    payment_terms?: IStandaloneTermInput[];
}

const LicenseForm: React.FC<ILicenseProps> = ({ clientId, handler, isLoading, label, defaultValue, disable = false, onPurchaseOrderNumberChange, onProductChange }) => {
    const { data: productsList } = useGetPurchasedProductsByClientQuery(clientId)
    const [isPercentage, setIsPercentage] = useState(true)
    const { uploadFile } = useFileUpload()

    const [disableInput, setDisableInput] = useState(disable)

    const defaultValues = {
        cost_per_license: defaultValue?.rate.amount || 0,
        total_license: defaultValue?.total_license || 0,
        product_id: defaultValue?.product_id || '',
        purchase_date: defaultValue?.purchase_date ? new Date(defaultValue?.purchase_date) : undefined,
        purchase_order_document: defaultValue?.purchase_order_document || "",
        purchase_order_number: defaultValue?.purchase_order_number || "",
        invoice_document: defaultValue?.invoice_document || "",
        invoice_number: defaultValue?.invoice_number || "",
        invoice_date: defaultValue?.invoice_date ? new Date(defaultValue?.invoice_date) : undefined,
        payment_status: defaultValue?.payment_status || PAYMENT_STATUS_ENUM.TO_BE_CREATED,
        payment_receive_date: defaultValue?.payment_receive_date ? new Date(defaultValue?.payment_receive_date) : undefined,
        amc_rate: defaultValue?.amc_rate || { percentage: 0, amount: 0 },
        payment_terms: termsFromItem(defaultValue, (defaultValue?.rate.amount || 0) * (defaultValue?.total_license || 0)),
    }

    const form = useForm<ILicenseInputs>({ defaultValues })

    useEffect(() => {
        if (defaultValue?._id) {
            // set values on the form
            form.setValue('cost_per_license', defaultValue.rate.amount)
            form.setValue('total_license', defaultValue.total_license)
            form.setValue('product_id', defaultValue.product_id)
            form.setValue('purchase_date', toOptionalDate(defaultValue.purchase_date))
            form.setValue('purchase_order_document', defaultValue.purchase_order_document)
            form.setValue('purchase_order_number', defaultValue.purchase_order_number)
            form.setValue('invoice_document', defaultValue.invoice_document)
            form.setValue('invoice_number', defaultValue.invoice_number)
            form.setValue('invoice_date', defaultValue.invoice_date ? new Date(defaultValue.invoice_date) : undefined)
            form.setValue('payment_status', defaultValue.payment_status)
            form.setValue('payment_receive_date', defaultValue.payment_receive_date ? new Date(defaultValue.payment_receive_date) : undefined)
            form.setValue('amc_rate', defaultValue.amc_rate || { percentage: 0, amount: 0 })
            form.setValue('payment_terms', termsFromItem(defaultValue, (defaultValue.rate.amount || 0) * (defaultValue.total_license || 0)))
        }
    }, [defaultValue])

    useEffect(() => {
        if (disable !== undefined) setDisableInput(disable)
    }, [disable])

    const renderFormField = (name: Exclude<keyof ILicenseInputs, 'purchase_date'>, label: string, placeholder: string, type: HTMLInputTypeAttribute = "number") => {
        const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
            form.setValue(name, e.target.value)
            if (name === 'cost_per_license' || name === "total_license") recalculateAMCAmount()
        }

        return (
            <FormField
                control={form.control}
                name={name}
                render={({ field }) => (
                    <FormItem className='w-full mb-4 md:mb-0'>
                        {label && (
                            <FormLabel className='text-gray-500 w-fit block'>
                                {label}
                            </FormLabel>
                        )}
                        <FormControl>
                            {type === "file" ? (
                                <FileField
                                    value={field.value as string}
                                    disabled={disableInput}
                                    onUpload={uploadFile}
                                    onChange={field.onChange}
                                    placeholder={placeholder}
                                />
                            ) : (
                                <Input
                                    type={type}
                                    {...field}
                                    value={(type === 'number' && field.value === 0) ? '' : field.value as string}
                                    disabled={disableInput}
                                    className='bg-white [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none'
                                    placeholder={placeholder}
                                    onChange={onChange}
                                />
                            )}
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />
        );
    }

    const onSubmit = async (data: ILicenseInputs) => {
        const requiredFields = {
            cost_per_license: 'Cost Per License',
            total_license: 'Total License',
            product_id: 'Product',
            purchase_date: 'Purchase Date',
        };

        const missingFields = Object.entries(requiredFields)
            .filter(([key]) => !data[key as keyof typeof data])
            .map(([, label]) => label);

        if (missingFields.length > 0) {
            toast({
                variant: "destructive",
                title: "Error",
                description: `Please fill the following required fields: ${missingFields.join(', ')}`
            });
            return;
        }

        const baseAmount = (Number(data.cost_per_license) || 0) * (Number(data.total_license) || 0)
        const termsError = validateStandaloneTerms(data.payment_terms, baseAmount)
        if (termsError) {
            toast({ variant: "destructive", title: "Payment Terms", description: termsError });
            return;
        }

        const product = productsList?.data.find((product) => product._id === data.product_id)
        if (!product) {
            throw new Error('Product not found')
        }
        handler({ ...data, amc_percentage: Number(data.amc_rate?.percentage) || 0, payment_terms: normalizeTermsForApi(data.payment_terms || [], baseAmount) }, product.order_id)
    }

    const selectPlaceHolder = (name: "product_id", value: string) => {
        if (!value) return "Select a Product"

        const placeholders = {
            product_id: () => productsList?.data.find(product => product._id === value)?.name,
            type: () => value.charAt(0).toUpperCase() + value.slice(1)
        }

        return placeholders[name]?.() || "Select a Product"
    }

    const recalculateAMCAmount = () => {
        const costPerLicense = Number(form.getValues('cost_per_license')) || 0
        const totalLicenses = Number(form.getValues('total_license')) || 0
        const amcRate = form.getValues('amc_rate')
        const amcPercentage = amcRate?.percentage || 0

        const totalLicenseCost = costPerLicense * totalLicenses
        const newAmcAmount = (totalLicenseCost * amcPercentage) / 100

        form.setValue('amc_rate', { percentage: amcPercentage, amount: newAmcAmount })
    }

    return (
        <div className="bg-custom-gray bg-opacity-75 rounded p-4 relative">
            <div className="flex items-center justify-between mb-6">
                <Typography variant='h1'>{label}</Typography>
                <div className="flex items-center gap-3">
                    <Card className='border-0 shadow-sm bg-white'>
                        <CardContent className="flex items-center gap-3 py-2 px-4">
                            <span className="text-sm text-gray-500">Total Cost</span>
                            <span className="text-lg font-semibold">{formatCurrency((form.watch("cost_per_license") || 0) * (form.watch("total_license") || 0))}</span>
                        </CardContent>
                    </Card>
                    {defaultValue?._id && (
                        <Button className={`justify-between gap-2 ${!disableInput ? "bg-destructive hover:bg-destructive" : ""}`}
                            onClick={() => setDisableInput(prev => !prev)}>
                            {disableInput ? <Pencil className="w-4 h-4" /> : <CircleX className="w-4 h-4" />}
                            <span className='hidden md:inline'>{disableInput ? "Edit" : "Cancel"}</span>
                        </Button>
                    )}
                </div>
            </div>
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    {/* Product Details */}
                    <Card className="border-0 shadow-sm">
                        <CardContent className="p-5">
                            <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-4">Product Details</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FormField
                                    control={form.control}
                                    name="product_id"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className='text-gray-500 text-sm'>Product</FormLabel>
                                            <FormControl>
                                                <Select onValueChange={(value) => {
                                                    field.onChange(value)
                                                    onProductChange?.(value)
                                                    const product = productsList?.data.find((product) => product._id === value)
                                                    if (product) {
                                                        form.setValue('cost_per_license', product.cost_per_license)
                                                        const totalLicenseCost = product.cost_per_license * (form.getValues('total_license') || 0)
                                                        const newAmcAmount = (totalLicenseCost * product.amc_rate.percentage) / 100
                                                        form.setValue('amc_rate', {
                                                            percentage: product.amc_rate.percentage,
                                                            amount: newAmcAmount
                                                        })
                                                    }
                                                }}>
                                                    <SelectTrigger className="w-full bg-white" disabled={disableInput}>
                                                        <SelectValue placeholder={selectPlaceHolder('product_id', field.value)} />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {productsList?.data.filter(product => product.does_have_license).map((product) => (
                                                            <SelectItem value={product._id} key={product._id}>{product.name}</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                {renderFormField('cost_per_license', 'Cost Per License', 'Enter cost per license')}
                                {renderFormField('total_license', 'Total License', 'Enter total license')}
                                <FormField
                                    control={form.control}
                                    name="purchase_date"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className='text-gray-500 text-sm'>Purchase Date</FormLabel>
                                            <FormControl>
                                                <DatePicker disabled={disableInput} date={field.value} onDateChange={field.onChange} placeholder='Pick a Date' />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="amc_rate"
                                    render={({ field }) => {
                                        const totalLicenseCost = (Number(form.getValues('cost_per_license')) || 0) * (Number(form.getValues('total_license')) || 0)
                                        return (
                                            <FormItem>
                                                <FormLabel className='text-gray-500 text-sm'>AMC Rate <span className="text-gray-400 font-normal">({formatCurrency(field.value?.amount || 0)})</span></FormLabel>
                                                <FormControl>
                                                    <AmountInput
                                                        className='bg-white'
                                                        placeholder='AMC Rate'
                                                        disabled={disableInput}
                                                        defaultInputValue={{
                                                            percentage: field.value?.percentage || 0,
                                                            value: field.value?.amount || 0
                                                        }}
                                                        onModeChange={(isPct) => setIsPercentage(isPct)}
                                                        onValueChange={(value: number | null) => {
                                                            if (!value) return
                                                            if (isPercentage) {
                                                                const percentage = parseFloat(value.toString()) || 0
                                                                const calculatedAmount = (totalLicenseCost * percentage) / 100
                                                                field.onChange({ percentage, amount: calculatedAmount })
                                                            } else {
                                                                const amount = parseFloat(value.toString()) || 0
                                                                const calculatedPercentage = totalLicenseCost ? ((amount / totalLicenseCost) * 100).toFixed(2) : 0
                                                                field.onChange({ percentage: parseFloat(calculatedPercentage as string), amount })
                                                            }
                                                        }}
                                                    />
                                                </FormControl>
                                                <p className="text-xs text-muted-foreground">Leave 0 to use the order&apos;s AMC rate</p>
                                                <FormMessage />
                                            </FormItem>
                                        )
                                    }}
                                />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Documents */}
                    <Card className="border-0 shadow-sm">
                        <CardContent className="p-5">
                            <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-4">Documents</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {renderFormField('purchase_order_document', 'Purchase Order Document', 'Upload Purchase Order Document', 'file')}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Invoice & Payment */}
                    <Card className="border-0 shadow-sm">
                        <CardContent className="p-5">
                            <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-4">Purchase Order</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FormField
                                    control={form.control}
                                    name="purchase_order_number"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className='text-gray-500 text-sm'>Purchase Order Number</FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="text"
                                                    {...field}
                                                    onChange={(e) => {
                                                        field.onChange(e);
                                                        onPurchaseOrderNumberChange?.(e.target.value);
                                                    }}
                                                    value={field.value}
                                                    disabled={disableInput}
                                                    className='bg-white [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none'
                                                    placeholder='Enter purchase order number'
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Payment Terms */}
                    <Card className="border-0 shadow-sm">
                        <CardContent className="p-5">
                            <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-4">Payment Terms</h3>
                            <StandalonePaymentTerms
                                form={form}
                                baseAmount={(Number(form.watch("cost_per_license")) || 0) * (Number(form.watch("total_license")) || 0)}
                                disabled={disableInput}
                            />
                        </CardContent>
                    </Card>

                    <div className="flex justify-end">
                        <Button type="submit" className='md:w-36 w-full py-5 md:py-2' disabled={isLoading || disableInput} loading={{ isLoading, loader: "tailspin" }} >
                            <CircleCheck />
                            <span className='text-white'>Save License</span>
                        </Button>
                    </div>
                </form>
            </Form>
        </div>
    )
}

export default LicenseForm