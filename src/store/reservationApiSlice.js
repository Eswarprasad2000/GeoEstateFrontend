import { apiSlice } from './apiSlice';

export const reservationApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getReservations: builder.query({
      query: (params) => ({
        url: '/reservations',
        params,
      }),
      providesTags: ['Reservations'],
    }),
    getReservation: builder.query({
      query: (id) => `/reservations/${id}`,
      providesTags: (result, error, id) => [{ type: 'Reservations', id }],
    }),
    createReservation: builder.mutation({
      query: (data) => ({
        url: '/reservations',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Reservations', 'Plots', 'Layouts'],
    }),
    cancelReservation: builder.mutation({
      query: (id) => ({
        url: `/reservations/${id}/cancel`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Reservations', 'Plots', 'Layouts'],
    }),
  }),
});

export const {
  useGetReservationsQuery,
  useGetReservationQuery,
  useCreateReservationMutation,
  useCancelReservationMutation,
} = reservationApiSlice;
