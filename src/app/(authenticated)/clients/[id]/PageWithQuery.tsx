"use client";
import ClientDetail from "@/components/Client/Add/Form/ClientDetail";
import OrderDetail from "@/components/Client/Add/Form/OrderDetail";
import { OrderDetailInputs } from "@/types/order";
import Typography from "@/components/ui/Typography";
import { toast } from "@/hooks/use-toast";
import {
  IClientDataObject,
  IClientProfitOrderDetail,
  useGetClientByIdQuery,
  useGetProfitFromClientQuery,
  useUpdateClientMutation,
  useDeleteClientMutation,
} from "@/redux/api/client";
import { useCreateOrderMutation } from "@/redux/api/order";
import { ClientDetailsInputs } from "@/types/client";
import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Calendar,
  IndianRupee,
  Eye,
  Headphones,
  Key,
  Package,
  Plus,
  Wrench,
  Trash2,
  Users,
} from "lucide-react";
import { dateToHumanReadable, formatCurrency } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";

interface OrderDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: IClientProfitOrderDetail; // Replace 'any' with a more specific type based on your data structure
  amcFrequency: number;
}

interface RevenueBreakdownProps {
  breakdown: {
    base_cost: number;
    customizations: number;
    licenses: number;
    additional_services: number;
  };
  total: number;
}

const RevenueBreakdownTable = ({ breakdown, total, balance }: RevenueBreakdownProps & { balance?: number }) => {
  const items = [
    { name: "Base Cost", value: breakdown.base_cost },
    { name: "Customizations", value: breakdown.customizations },
    { name: "Licenses", value: breakdown.licenses },
    { name: "Additional Services", value: breakdown.additional_services },
  ];

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Category</TableHead>
          <TableHead className="text-right">Amount (₹)</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <TableRow key={item.name}>
            <TableCell>{item.name}</TableCell>
            <TableCell className="text-right">
              {item.value.toLocaleString("en-IN")}
            </TableCell>
          </TableRow>
        ))}

        {balance !== undefined && (
          <TableRow className="bg-amber-50">
            <TableCell className="font-medium text-amber-800">Balance Payment</TableCell>
            <TableCell className="text-right font-medium text-amber-800">
              {balance.toLocaleString("en-IN")}
            </TableCell>
          </TableRow>
        )}

        <TableRow className="bg-zinc-200 rounded">
          <TableHead className="text-black">Total</TableHead>
          <TableHead className="text-right text-black">
            {formatCurrency(total)}
          </TableHead>
        </TableRow>
      </TableBody>
    </Table>
  );
};

export function OrderDetailModal({
  open,
  onOpenChange,
  data,
  amcFrequency,
}: OrderDetailModalProps) {
  if (!data) return null;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">
            Order Breakdown
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 p-4 overflow-y-auto">
          <Card>
            <CardHeader className="flex flex-row items-center space-x-4 pb-2">
              <Package className="h-5 w-5 text-muted-foreground" />
              <CardTitle>Products</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {data.products.map((product: any) => (
                  <Badge key={product.id} variant="secondary">
                    {product.name}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center space-x-4 pb-2">
              <IndianRupee className="h-5 w-5 text-muted-foreground" />
              <CardTitle>Base Cost</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">
                {formatCurrency(data.base_cost)}
              </p>
            </CardContent>
          </Card>

          {data.licenses.length > 0 && (
            <Card>
              <CardHeader className="flex flex-row items-center space-x-4 pb-2">
                <Key className="h-5 w-5 text-muted-foreground" />
                <CardTitle>Licenses</CardTitle>
              </CardHeader>
              <CardContent>
                {data.licenses.map((license: any) => (
                  <div key={license.id} className="mb-4 last:mb-0">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">
                        Quantity:
                      </span>
                      <span>{license.total_license}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">
                        Cost per License:
                      </span>
                      <span>{formatCurrency(license.rate.amount)}</span>
                    </div>
                    <Separator className="my-2" />
                    <div className="flex justify-between items-center font-semibold">
                      <span>Total:</span>
                      <span>
                        {formatCurrency(
                          license.total_license * license.rate.amount,
                        )}
                      </span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {data.customizations.length > 0 && (
            <Card>
              <CardHeader className="flex flex-row items-center space-x-4 pb-2">
                <Wrench className="h-5 w-5 text-muted-foreground" />
                <CardTitle>Customizations</CardTitle>
              </CardHeader>
              <CardContent>
                {data.customizations.map((customization: any) => (
                  <div key={customization.id} className="mb-4 last:mb-0">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">
                        Modules:
                      </span>
                      <span>{customization.modules.join(", ")}</span>
                    </div>
                    <Separator className="my-2" />
                    <div className="flex justify-between items-center font-semibold">
                      <span>Cost:</span>
                      <span>{formatCurrency(customization.cost)}</span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {data.additional_services.length > 0 && (
            <Card>
              <CardHeader className="flex flex-row items-center space-x-4 pb-2">
                <Headphones className="h-5 w-5 text-muted-foreground" />
                <CardTitle>Additional Services</CardTitle>
              </CardHeader>
              <CardContent>
                {data.additional_services.map((service: any) => (
                  <div key={service.id} className="mb-4 last:mb-0">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold">{service.title}</span>
                      <span>{formatCurrency(service.cost)}</span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="flex flex-row items-center space-x-4 pb-2">
              <Calendar className="h-5 w-5 text-muted-foreground" />
              <CardTitle>AMC Details</CardTitle>
            </CardHeader>
            <CardContent>
              {data.amc_details ? (
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">
                      Total Cost:
                    </span>
                    <span>{formatCurrency(data.amc_details.total_cost)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">
                      Amc Amount:
                    </span>
                    <span>{formatCurrency(data.amc_details.amount)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">
                      Frequency:
                    </span>
                    <span>{amcFrequency} months</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">
                      Start Date:
                    </span>
                    <span>
                      {data.amc_details.start_date
                        ? formatDate(data.amc_details.start_date.toString())
                        : "Not Provided"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">
                      AMC Percentage:
                    </span>
                    <span>{data.amc_details.amc_percentage}%</span>
                  </div>
                </div>
              ) : (
                <span className="text-sm text-muted-foreground">
                  No AMC for this order
                </span>
              )}
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}

const AuditorCountCard = ({
  clientId,
  count,
}: {
  clientId: string;
  count?: IClientDataObject["auditor_count"];
}) => {
  const base = count?.base ?? 0;
  const additional = count?.additional ?? 0;
  const total = count?.total ?? base + additional;
  const details = count?.details ?? [];

  return (
    <div className="bg-gray-50 p-4 rounded-lg shadow-sm mb-2">
      <div className="grid grid-cols-3 gap-4">
        <div className="p-3 bg-white rounded-md text-center">
          <p className="text-gray-600 font-semibold flex items-center justify-center gap-1.5">
            <Users className="w-4 h-4" /> Total Auditors
          </p>
          <p className="text-3xl text-blue-700 font-semibold">{total}</p>
        </div>
        <div className="p-3 bg-white rounded-md text-center">
          <p className="text-gray-600 font-semibold">Base</p>
          <p className="text-gray-500 text-xs">added during New Order</p>
          <p className="text-2xl text-slate-800 font-semibold">{base}</p>
        </div>
        <div className="p-3 bg-white rounded-md text-center">
          <p className="text-gray-600 font-semibold">Additional</p>
          <p className="text-gray-500 text-xs">licenses purchased</p>
          <p className="text-2xl text-slate-800 font-semibold">{additional}</p>
        </div>
      </div>
      {details.length > 0 && (
        <div className="flex justify-end mt-2">
          <Dialog>
            <DialogTrigger>
              <p className="text-xs underline cursor-pointer">Show Breakdown</p>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[640px]">
              <DialogHeader>
                <DialogTitle>Auditor Count Breakdown</DialogTitle>
                <DialogDescription>
                  Base auditors from each New Order plus additional licenses purchased (inactive orders excluded).
                </DialogDescription>
              </DialogHeader>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Source</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Auditors</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {details.map((d) => (
                    <TableRow key={`${d.source}-${d.id}`}>
                      <TableCell>
                        <Link
                          className="underline"
                          href={
                            d.source === "New Order"
                              ? `/purchases/${d.orderId}?type=order&client=${clientId}`
                              : `/purchases/${d.id}?type=license&client=${clientId}`
                          }
                        >
                          {d.source}
                        </Link>
                      </TableCell>
                      <TableCell>{d.products || "-"}</TableCell>
                      <TableCell>{d.date ? dateToHumanReadable(d.date) : "-"}</TableCell>
                      <TableCell className="text-right font-medium">{d.count}</TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-zinc-100">
                    <TableHead className="text-black">Total</TableHead>
                    <TableHead />
                    <TableHead />
                    <TableHead className="text-right text-black">{total}</TableHead>
                  </TableRow>
                </TableBody>
              </Table>
            </DialogContent>
          </Dialog>
        </div>
      )}
    </div>
  );
};

const PageWithQuery = ({ id }: { id: string }) => {
  const { data } = useGetClientByIdQuery(id);
  const [updateClientApi] = useUpdateClientMutation();
  const [deleteClientApi] = useDeleteClientMutation();
  const [createOrderApi, { isLoading: isCreateOrderApiLoading }] =
    useCreateOrderMutation();

  const [orderDetailModal, setOrderDetailModal] = useState<{
    open: boolean;
    data: IClientProfitOrderDetail | null;
  }>({ open: false, data: null });
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const router = useRouter();
  const { data: clientProfitData } = useGetProfitFromClientQuery(id, {
    skip: data?.data.orders.length === 0,
  });

  const updateClientDataHandler = async (data: ClientDetailsInputs) => {
    try {
      const res = await updateClientApi({ ...data, id }).unwrap();
      toast({
        variant: "default",
        title: "Client Updated",
      });
      return res.data._id;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error Occured while adding a client",
        description:
          error?.data?.message ||
          error?.message ||
          `Please try again and if error still persist contact the developer`,
      });
    }
  };

  const createOrderHandler = async (data: OrderDetailInputs) => {
    try {
      await createOrderApi({ ...data, client_id: id }).unwrap();
      toast({
        variant: "success",
        title: "Order Created",
      });
      
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error Occured while adding a client",
        description:
          error?.data?.message ||
          error?.message ||
          `Please try again and if error still persist contact the developer`,
      });
    }
  };

  const handleDeleteClient = async () => {
    try {
      await deleteClientApi(id).unwrap();
      toast({
        variant: "success",
        title: "Client Deleted",
        description: "The client has been deleted successfully.",
      });
      router.push("/clients");
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error Deleting Client",
        description:
          error?.data?.message ||
          error?.message ||
          "Failed to delete client. Please try again.",
      });
    }
  };

  if (!data) return null;

  const FinacialSummary = (
    <div className="px-5">
      <Typography variant="h2" className="text-3xl ">
        Client Remark
      </Typography>
      <p className="text-gray-600 mb-4 font-normal text-sm">
        {data?.data.remark || "No Remark"}
      </p>

      <Typography variant="h2" className="text-3xl mb-4">
        Auditor Count
      </Typography>
      <AuditorCountCard clientId={id} count={data?.data.auditor_count} />

      <Typography variant="h2" className="text-3xl mb-4 mt-6">
        Financial Summary
      </Typography>
      <div className="bg-gray-50 p-4 rounded-lg shadow-sm">
        <div className="grid grid-cols-2 gap-4">
          <div className="p-3 bg-white rounded-md text-center">
            <p className="text-gray-600 font-semibold">
              Total Generated Revenue
            </p>
            <p className="text-gray-600 mb-1 font-normal text-xs">
              (exluding AMC)
            </p>
            <p className="text-2xl text-green-600 font-semibold">
              ₹
              {clientProfitData?.data.total_profit.toLocaleString("en-IN") || 0}
            </p>
            <Dialog>
              <DialogTrigger>
                <p className="text-xs underline cursor-pointer">
                  Show Breakdown
                </p>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Revenue Breakdown</DialogTitle>
                </DialogHeader>
                <RevenueBreakdownTable
                  breakdown={
                    clientProfitData?.data?.revenue_breakdown || {
                      base_cost: 0,
                      customizations: 0,
                      licenses: 0,
                      additional_services: 0,
                    }
                  }
                  total={clientProfitData?.data.total_profit || 0}
                  balance={clientProfitData?.data.balance}
                />
              </DialogContent>
            </Dialog>
          </div>
          <div className="p-3 bg-white rounded-md text-center">
            <p className="text-gray-600 mb-1 font-semibold">
              Total AMC Collected
            </p>
            <p className="text-gray-600 mb-1 font-normal text-xs"></p>
            <p className="text-2xl text-green-600 font-semibold">
              {formatCurrency(clientProfitData?.data.total_amc_collection || 0)}
            </p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-1">
          <p className="text-gray-600 font-semibold">Total: </p>
          <p className="text-lg text-green-600 font-semibold">
            {formatCurrency(
              (clientProfitData?.data.total_profit || 0) +
                (clientProfitData?.data.total_amc_collection || 0),
            )}
          </p>
        </div>
      </div>

      <div className="flex mt-5 mb-4 justify-between ">
        <Typography variant="h2" className="text-3xl ">
          Orders
        </Typography>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href={`/purchases?clientId=${id}`}>
              View all purchases
            </Link>
          </Button>
          <Button onClick={() => router.push(`/purchases/new/order/${id}`)}>
            <Plus />
            New Order
          </Button>
        </div>
      </div>

      <Table className="">
        <TableHeader>
          <TableRow>
            <TableHead className="w-[100px] text-left">No</TableHead>
            <TableHead className="text-center">Orders</TableHead>
            <TableHead className="text-center">Total Licenses</TableHead>
            <TableHead className="text-center">Total Customization</TableHead>
            <TableHead className="text-center">
              Total Additional Service
            </TableHead>
            <TableHead className="text-center">Purchased Date</TableHead>
            <TableHead className="text-right">Order Status</TableHead>
            <TableHead className="text-right">View</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {clientProfitData?.data.orders.length ? (
            clientProfitData?.data.orders.map((order, index) => (
              <TableRow
                key={index}
                className="cursor-pointer"
                onClick={(e) => {
                  // Prevent row click if clicking the eye button
                  if ((e.target as HTMLElement).closest(".eye-button")) return;
                  setOrderDetailModal({ open: true, data: order });
                }}
              >
                <TableCell className="text-left">{index + 1}</TableCell>
                <TableCell className="text-center">
                  {order.products.map((prod) => prod.name).join(", ")}
                </TableCell>
                <TableCell className="text-center">
                  {order.licenses?.length}
                </TableCell>
                <TableCell className="text-center">
                  {order.customizations?.length}
                </TableCell>
                <TableCell className="text-center">
                  {order.additional_services?.length}
                </TableCell>
                <TableCell className="text-center">
                  {dateToHumanReadable(order.purchased_date)}
                </TableCell>
                <TableCell className={`text-right capitalize `}>
                  <Badge
                    variant={"default"}
                    className={`text-white ${order.status === "active" ? "text-green-400 " : "text-red-400"}`}
                  >
                    {order.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Link
                    href={`/purchases/${(order as any).id}?type=order&client=${id}`}
                    passHref
                    target="_blank"
                  >
                    <Button variant="ghost" size="icon" className="eye-button">
                      <Eye className="h-4 w-4" />
                    </Button>
                  </Link>
                </TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow className="">
              <TableCell
                colSpan={7}
                className="text-center text-gray-600 font-medium"
              >
                No Order Purchased by the client
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      {orderDetailModal.open && orderDetailModal.data && (
        <OrderDetailModal
          open={orderDetailModal.open}
          onOpenChange={(open) =>
            setOrderDetailModal({
              open,
              data: open ? orderDetailModal.data : null,
            })
          }
          data={orderDetailModal.data}
          amcFrequency={data?.data?.amc_frequency_in_months || 12}
        />
      )}
    </div>
  );

  return (
    <div>
      <div className="flex justify-between items-start">
        <div>
          <Typography variant="h1" className="text-3xl">
            {data?.data.name}
          </Typography>
          {data?.data.client_id && (
            <p className="text-sm text-muted-foreground mt-1">
              Client ID: {data?.data.client_id}
            </p>
          )}
          {data?.data.inactive_date && (
            <p className="text-sm text-red-600 mt-1">
              Inactive since {dateToHumanReadable(data.data.inactive_date)}
            </p>
          )}
        </div>
        <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="destructive" className="flex items-center gap-2">
              <Trash2 className="h-4 w-4" />
              Delete Client
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Client</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete &quot;{data?.data.name}&quot;? This action
                cannot be undone. A client that still has orders cannot be
                deleted: mark its orders inactive, or set the client&apos;s
                Inactive Date, instead.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Cancel</Button>
              </DialogClose>
              <Button onClick={handleDeleteClient} variant="destructive">
                Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      <div className="mt-5 space-y-10">
        <ClientDetail
          defaultValue={data?.data}
          disable
          handler={updateClientDataHandler}
        />
        {!data?.data.orders.length ? (
          <OrderDetail
            isLoading={isCreateOrderApiLoading}
            title="Intial Order"
            handler={createOrderHandler}
            defaultOpen={true}
          />
        ) : (
          FinacialSummary
        )}
      </div>
    </div>
  );
};

export default PageWithQuery;
