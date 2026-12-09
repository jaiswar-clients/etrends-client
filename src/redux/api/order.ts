import { HTTP_REQUEST } from "@/contants/request";
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { IResponse } from "./auth";
import { RootState } from "../store";
import {
  IOrderObject,
  CreateOrderRequest,
  ILicenceObject,
  ICustomizationObject,
  IAdditionalServiceObject,
  TransformedAMCObject,
  PAYMENT_STATUS_ENUM,
  IAMCObject,
  IUpdateOrderRequest,
  IPurchase,
  IAMCPayment,
  IAMCPaymentReview,
  IOrderFilterCompanyResponse,
} from "@/types/order";

// Re-export types that are used by other components
export type {
  IOrderObject,
  TransformedAMCObject,
  ICreateAmcPaymentsResponse,
};
export { PAYMENT_STATUS_ENUM };

import { clientApi } from "./client";
import { ILicenseInputs } from "@/components/Purchase/Form/LicenseForm";
import { IAdditionalServiceInputs } from "@/components/Purchase/Form/AdditionalServiceForm";
import { ICustomizationInputs } from "@/components/Purchase/Form/CustomizationForm";
import { AMC_FILTER } from "@/components/AMC/AMC";
import { ORDER_STATUS_ENUM } from "@/types/client";

const orderUrl = `${process.env.NEXT_PUBLIC_API_URL}/orders`;

// Add new interface for the AMC payments creation response
interface ICreateAmcPaymentsResponse {
  tillYear: number;
  totalAmcsProcessed: number;
  successfulAmcs: number;
  failedAmcs: number;
  totalNewPaymentsCreated: number;
  results: Array<{
    amcId: string;
    success: boolean;
    newPaymentsCreated: number;
    totalPayments: number;
    tillYear: number;
    lastAmcPayment: {
      from_date: string;
      to_date: string;
      status: string;
      amc_rate_applied: number;
      amc_rate_amount: number;
      total_cost: number;
      _id: string;
      id: string;
    };
    amcStartDate: string;
    message: string;
  }>;
}

export const orderApi = createApi({
  reducerPath: "order",
  baseQuery: fetchBaseQuery({
    baseUrl: orderUrl,
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as RootState).user.user.token;
      if (token) headers.set("authorization", `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: [
    "ORDER_DATA",
    "CLIENT_ORDERS_DATA",
    "ORDERS_LIST",
    "AMC_DATA",
    "CUSTOMIZATION_DATA",
    "LICENSE_DATA",
    "ADDITIONAL_SERVICE_DATA",
    "AMC_PAYMENT_REVIEW",
    "AMC_LIST",
    "PENDING_PAYMENTS",
  ],
  endpoints: (builder) => ({
    getOrderById: builder.query<IResponse<IOrderObject>, string>({
      query: (clientId) => `/${clientId}`,
      providesTags: ["ORDER_DATA"],
    }),
    getAllOrdersWithAttributes: builder.query<
      IResponse<{
        purchases: IPurchase[];
        pagination: {
          total: number;
          limit: number;
          page: number;
          pages: number;
        };
      }>,
      {
        page?: number;
        limit?: number;
        parent_company_id?: string;
        client_id?: string;
        client_name?: string;
        product_id?: string;
        status?: ORDER_STATUS_ENUM;
        types?: string;
        include_cancelled?: boolean;
        startDate?: string;
        endDate?: string;
        payment_status?: PAYMENT_STATUS_ENUM;
        amc_pending?: boolean;
      }
    >({
      query: (body) => {
        const params = new URLSearchParams();
        if (body.page) params.append("page", body.page.toString());
        if (body.limit) params.append("limit", body.limit.toString());
        if (body.parent_company_id)
          params.append("parent_company_id", body.parent_company_id);
        if (body.client_id) params.append("client_id", body.client_id);
        if (body.client_name) params.append("client_name", body.client_name);
        if (body.product_id) params.append("product_id", body.product_id);
        if (body.status) params.append("status", body.status);
        if (body.types) params.append("types", body.types);
        if (body.include_cancelled !== undefined) params.append("include_cancelled", body.include_cancelled.toString());
        if (body.startDate) params.append("startDate", body.startDate);
        if (body.endDate) params.append("endDate", body.endDate);
        if (body.payment_status) params.append("payment_status", body.payment_status);
        if (body.amc_pending !== undefined) params.append("amc_pending", body.amc_pending.toString());
        return `/all-orders?${params.toString()}`;
      },
      providesTags: ["ORDERS_LIST"],
    }),
    createOrder: builder.mutation<IResponse, CreateOrderRequest>({
      query: (body) => ({
        url: `/${body.client_id}`,
        method: HTTP_REQUEST.POST,
        body,
      }),
      invalidatesTags: ["ORDER_DATA", "CLIENT_ORDERS_DATA", "ORDERS_LIST"],
      async onQueryStarted(arg, { queryFulfilled, dispatch }) {
        await queryFulfilled;
        dispatch(
          clientApi.util.invalidateTags(["CLIENT_LIST", "CLIENT_DETAIL"])
        );
      },
    }),
    updateOrder: builder.mutation<IResponse, IUpdateOrderRequest>({
      query: (body) => ({
        url: `/${body.orderId}`,
        method: HTTP_REQUEST.PATCH,
        body,
      }),
      invalidatesTags: ["ORDER_DATA", "CLIENT_ORDERS_DATA", "AMC_DATA"],
      async onQueryStarted(arg, { queryFulfilled, dispatch }) {
        await queryFulfilled;
        dispatch(
          clientApi.util.invalidateTags(["CLIENT_LIST", "CLIENT_DETAIL"])
        );
      },
    }),
    getAllClientOrders: builder.query<IResponse<IOrderObject[]>, string>({
      query: (clientId) => `/client/${clientId}`,
    }),
    addLicense: builder.mutation<
      IResponse,
      ILicenseInputs & { order_id: string }
    >({
      query: (body) => ({
        url: `/${body.order_id}/license`,
        method: HTTP_REQUEST.POST,
        body,
      }),
      invalidatesTags: ["ORDERS_LIST"],
    }),
    addAdditionalService: builder.mutation<
      IResponse,
      IAdditionalServiceInputs & { order_id: string }
    >({
      query: (body) => ({
        url: `/${body.order_id}/additional-service`,
        method: HTTP_REQUEST.POST,
        body,
      }),
      invalidatesTags: ["ORDERS_LIST"],
    }),
    addCustomization: builder.mutation<
      IResponse,
      ICustomizationInputs & { order_id: string }
    >({
      query: (body) => ({
        url: `/${body.order_id}/customization`,
        method: HTTP_REQUEST.POST,
        body,
      }),
      invalidatesTags: ["ORDERS_LIST", "AMC_DATA"],
    }),
    getAmcByOrderId: builder.query<IResponse<IAMCObject>, string>({
      query: (orderId) => `/${orderId}/amc`,
      providesTags: ["AMC_DATA"],
    }),
    getLicenceById: builder.query<IResponse<ILicenceObject>, string>({
      query: (licenceId) => `/license/${licenceId}`,
      providesTags: ["LICENSE_DATA"],
    }),
    getCustomizationById: builder.query<
      IResponse<ICustomizationObject>,
      string
    >({
      query: (customizationId) => `/customization/${customizationId}`,
      providesTags: ["CUSTOMIZATION_DATA"],
    }),
    getAdditionalServiceById: builder.query<
      IResponse<IAdditionalServiceObject>,
      string
    >({
      query: (additionalServiceId) =>
        `/additional-service/${additionalServiceId}`,
      providesTags: ["ADDITIONAL_SERVICE_DATA"],
    }),
    updateCustomizationById: builder.mutation<
      IResponse,
      ICustomizationInputs & { id: string }
    >({
      query: (body) => ({
        url: `/customization/${body.id}`,
        method: HTTP_REQUEST.PATCH,
        body,
      }),
      invalidatesTags: ["ORDERS_LIST", "CUSTOMIZATION_DATA"],
    }),
    updateLicenseById: builder.mutation<
      IResponse<ILicenceObject>,
      ILicenseInputs & { id: string }
    >({
      query: (body) => ({
        url: `/license/${body.id}`,
        method: HTTP_REQUEST.PATCH,
        body,
      }),
      invalidatesTags: ["ORDERS_LIST", "LICENSE_DATA"],
    }),
    updateAdditionalServiceById: builder.mutation<
      IResponse<IAdditionalServiceObject>,
      IAdditionalServiceInputs & { id: string }
    >({
      query: (body) => ({
        url: `/additional-service/${body.id}`,
        method: HTTP_REQUEST.PATCH,
        body,
      }),
      invalidatesTags: ["ORDERS_LIST", "ADDITIONAL_SERVICE_DATA"],
    }),
    getAllAMC: builder.query<
      IResponse<{
        pagination: {
          total: number;
          limit: number;
          page: number;
          pages: number;
        };
        data: TransformedAMCObject[];
        total_amount: {
          [key in AMC_FILTER]: number;
        } & {
          total?: number;
        };
      }>,
      {
        page?: number;
        limit?: number;
        filter?: AMC_FILTER;
        options: { startDate?: string; endDate?: string };
        client_id?: string;
        product_id?: string | string[];
      }
    >({
      query: (body) => {
        const productIds = Array.isArray(body.product_id)
          ? body.product_id.join(",")
          : body.product_id || "";
        return `/all-amc?page=${body.page || 1}&limit=${10}&filter=${
          body.filter
        }&startDate=${body.options.startDate}&endDate=${
          body.options.endDate
        }&client_id=${body.client_id || ""}&product_id=${productIds}`;
      },
      providesTags: ["AMC_LIST"],
    }),
    updateAMCPaymentById: builder.mutation<
      IResponse,
      {
        id: string;
        paymentId: string;
        // A date sent as null is cleared on the server; one left undefined keeps its saved value.
        data: Partial<Omit<IAMCPayment, "received_date" | "invoice_date" | "proforma_date">> & {
          received_date?: Date | null;
          invoice_date?: Date | null;
          proforma_date?: Date | null;
        };
      }
    >({
      query: ({ id, paymentId, data }) => ({
        url: `/amc/${id}/payment/${paymentId}`,
        method: HTTP_REQUEST.PATCH,
        body: data,
      }),
      invalidatesTags: ["AMC_LIST", "AMC_PAYMENT_REVIEW", "AMC_DATA"],
    }),
    updateAMCById: builder.mutation<
      IResponse,
      { id: string; data: Partial<IAMCObject> }
    >({
      query: ({ id, data }) => ({
        url: `/amc/${id}`,
        method: HTTP_REQUEST.PATCH,
        body: data,
      }),
      invalidatesTags: ["AMC_LIST", "AMC_DATA"],
    }),
    deleteAMCPaymentById: builder.mutation<
      IResponse,
      { amcId: string; paymentId: string }
    >({
      query: ({ amcId, paymentId }) => ({
        url: `/amc/${amcId}/payment/${paymentId}`,
        method: HTTP_REQUEST.DELETE,
      }),
      invalidatesTags: ["AMC_LIST", "AMC_DATA"],
    }),
    getAMCPaymentReview: builder.mutation<
      IResponse<IAMCPaymentReview[]>,
      string
    >({
      query: (orderId) => ({
        url: `/amc-payments-review/${orderId}`,
        method: HTTP_REQUEST.GET,
      }),
    }),
    addAmcPayments: builder.mutation<
      IResponse,
      { amcId: string; payments: IAMCPaymentReview[] }
    >({
      query: (body) => ({
        url: `/amc/${body.amcId}/payments`,
        method: HTTP_REQUEST.PATCH,
        body: body.payments,
      }),
      invalidatesTags: ["AMC_LIST", "AMC_PAYMENT_REVIEW", "AMC_DATA"],
    }),
    deleteOrderById: builder.mutation<IResponse, string>({
      query: (id) => ({
        url: `/${id}`,
        method: HTTP_REQUEST.DELETE,
      }),
      invalidatesTags: ["ORDERS_LIST", "CLIENT_ORDERS_DATA"],
    }),
    deleteLicenseById: builder.mutation<IResponse, string>({
      query: (id) => ({
        url: `/license/${id}`,
        method: HTTP_REQUEST.DELETE,
      }),
      invalidatesTags: ["ORDER_DATA", "CLIENT_ORDERS_DATA", "ORDERS_LIST"],
    }),
    deleteCustomizationById: builder.mutation<IResponse, string>({
      query: (id) => ({
        url: `/customization/${id}`,
        method: HTTP_REQUEST.DELETE,
      }),
      invalidatesTags: ["ORDER_DATA", "CLIENT_ORDERS_DATA", "ORDERS_LIST"],
    }),
    deleteAdditionalServiceById: builder.mutation<IResponse, string>({
      query: (id) => ({
        url: `/additional-service/${id}`,
        method: HTTP_REQUEST.DELETE,
      }),
      invalidatesTags: ["ORDER_DATA", "CLIENT_ORDERS_DATA", "ORDERS_LIST"],
    }),
    cancelOrder: builder.mutation<IResponse, { id: string; reason: string; cancelled_products?: string[] }>({
      query: ({ id, reason, cancelled_products }) => ({
        url: `/${id}/cancel`,
        method: HTTP_REQUEST.POST,
        body: { reason, cancelled_products },
      }),
      invalidatesTags: ["ORDER_DATA", "CLIENT_ORDERS_DATA", "ORDERS_LIST"],
    }),
    getOrderFiltersOfCompany: builder.query<
      IResponse<IOrderFilterCompanyResponse>,
      void
    >({
      query: () => ({
        url: `/filters/company-data`,
        method: HTTP_REQUEST.GET,
      }),
    }),
    exportAmcToExcel: builder.mutation<
      Blob,
      {
        filter: string;
        startDate?: string;
        endDate?: string;
        client_id?: string;
        product_id?: string;
      }
    >({
      query: (params) => ({
        url: `/export-amc`,
        method: HTTP_REQUEST.GET,
        params,
        responseHandler: async (response) => {
          const blob = await response.blob();
          return blob;
        },
      }),
    }),
    exportPurchasesToExcel: builder.mutation<
      Blob,
      {
        parent_company_id?: string;
        client_id?: string;
        client_name?: string;
        product_id?: string;
        status?: ORDER_STATUS_ENUM;
        types?: string;
        include_cancelled?: boolean;
        startDate?: string;
        endDate?: string;
        payment_status?: PAYMENT_STATUS_ENUM;
        amc_pending?: boolean;
      }
    >({
      query: (params) => ({
        url: `/export-purchases`,
        method: HTTP_REQUEST.GET,
        params,
        responseHandler: async (response) => {
          const blob = await response.blob();
          return blob;
        },
      }),
    }),
    createAmcPaymentsForAllAmcs: builder.mutation<
      IResponse<ICreateAmcPaymentsResponse>,
      { till_year: number }
    >({
      query: (body) => ({
        url: `/amc/update-amc-payments-for-all-amcs`,
        method: HTTP_REQUEST.POST,
        body,
      }),
      invalidatesTags: ["AMC_LIST", "AMC_DATA"],
    }),
    createAmcPaymentsByAmcId: builder.mutation<
      IResponse<ICreateAmcPaymentsResponse>,
      { id: string; till_year: number }
    >({
      query: ({ id, till_year }) => ({
        url: `/amc/${id}/update-amc-payments`,
        method: HTTP_REQUEST.POST,
        body: { till_year },
      }),
      invalidatesTags: ["AMC_LIST", "AMC_DATA", "AMC_PAYMENT_REVIEW"],
    }),
    checkDuplicates: builder.mutation<
      IResponse<{ hasDuplicate: boolean; duplicateRecords: any[] }>,
      {
        clientId: string;
        purchaseType: 'order' | 'license' | 'customization' | 'additional-service';
        purchaseOrderNumber?: string;
        invoiceNumber?: string;
        productIds?: string[];
        productId?: string;
      }
    >({
      query: (body) => ({
        url: '/check-duplicates',
        method: HTTP_REQUEST.POST,
        body,
      }),
    }),
    getPendingPayments: builder.query<
      IResponse<{
        data: any[];
        pagination: {
          total: number;
          limit: number;
          page: number;
          pages: number;
          hasNextPage: boolean;
          hasPreviousPage: boolean;
        };
        total_amount: {
          total: number;
          to_be_created?: number;
          proforma?: number;
          invoice?: number;
          paid?: number;
          new_order: number;
          customization: number;
          auditor_licence: number;
          amc: number;
        };
      }>,
      {
        page?: number;
        limit?: number;
        startDate?: string;
        endDate?: string;
        client_id?: string;
        product_id?: string;
        type?: string;
        /** Comma-separated payment statuses; server default = outstanding (to_be_created, proforma, invoice). */
        status?: string;
      }
    >({
      query: (body) => {
        const params = new URLSearchParams();
        if (body.page) params.append('page', body.page.toString());
        if (body.limit) params.append('limit', body.limit.toString());
        if (body.startDate) params.append('startDate', body.startDate);
        if (body.endDate) params.append('endDate', body.endDate);
        if (body.client_id) params.append('client_id', body.client_id);
        if (body.product_id) params.append('product_id', body.product_id);
        if (body.type) params.append('type', body.type);
        if (body.status) params.append('status', body.status);
        return `/pending-payments?${params.toString()}`;
      },
      providesTags: ['PENDING_PAYMENTS'],
    }),
    exportPendingPaymentsToExcel: builder.mutation<
      Blob,
      {
        startDate?: string;
        endDate?: string;
        client_id?: string;
        product_id?: string;
        type?: string;
        status?: string;
      }
    >({
      query: (params) => ({
        url: `/export-pending-payments`,
        method: HTTP_REQUEST.GET,
        params,
        responseHandler: async (response) => {
          const blob = await response.blob();
          return blob;
        },
      }),
    }),
  }),
});

export const {
  useCreateOrderMutation,
  useGetOrderByIdQuery,
  useUpdateOrderMutation,
  useGetAllClientOrdersQuery,
  useAddLicenseMutation,
  useAddAdditionalServiceMutation,
  useAddCustomizationMutation,
  useGetAllOrdersWithAttributesQuery,
  useGetAmcByOrderIdQuery,
  useGetAdditionalServiceByIdQuery,
  useGetCustomizationByIdQuery,
  useGetLicenceByIdQuery,
  useUpdateCustomizationByIdMutation,
  useUpdateLicenseByIdMutation,
  useUpdateAdditionalServiceByIdMutation,
  useGetAllAMCQuery,
  useUpdateAMCPaymentByIdMutation,
  useGetAMCPaymentReviewMutation,
  useAddAmcPaymentsMutation,
  useUpdateAMCByIdMutation,
  useDeleteOrderByIdMutation,
  useDeleteLicenseByIdMutation,
  useDeleteCustomizationByIdMutation,
  useDeleteAdditionalServiceByIdMutation,
  useCancelOrderMutation,
  useDeleteAMCPaymentByIdMutation,
  useGetOrderFiltersOfCompanyQuery,
  useExportAmcToExcelMutation,
  useExportPurchasesToExcelMutation,
  useCreateAmcPaymentsForAllAmcsMutation,
  useCreateAmcPaymentsByAmcIdMutation,
  useCheckDuplicatesMutation,
  useGetPendingPaymentsQuery,
  useExportPendingPaymentsToExcelMutation,
} = orderApi;
