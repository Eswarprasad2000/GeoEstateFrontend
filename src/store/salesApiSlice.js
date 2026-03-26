import { apiSlice } from './apiSlice';

export const salesApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getSales: builder.query({
      query: (params) => ({
        url: '/sales',
        params,
      }),
      providesTags: ['Sales'],
    }),
    getSale: builder.query({
      query: (id) => `/sales/${id}`,
      providesTags: (result, error, id) => [{ type: 'Sales', id }],
    }),
    createDirectSale: builder.mutation({
      query: (data) => ({
        url: '/sales',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Sales', 'Plots', 'Layouts', 'Reservations'],
    }),
    convertReservationToSale: builder.mutation({
      query: (reservationId) => ({
        url: `/sales/from-reservation/${reservationId}`,
        method: 'POST',
      }),
      invalidatesTags: ['Sales', 'Reservations', 'Plots', 'Layouts'],
    }),
    addPayment: builder.mutation({
      query: ({ saleId, ...data }) => ({
        url: `/sales/${saleId}/payments`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Sales'],
    }),
  }),
});

export const {
  useGetSalesQuery,
  useGetSaleQuery,
  useCreateDirectSaleMutation,
  useConvertReservationToSaleMutation,
  useAddPaymentMutation,
} = salesApiSlice;
