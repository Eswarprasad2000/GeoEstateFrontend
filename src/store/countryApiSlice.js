import { apiSlice } from './apiSlice';

export const countryApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getCountries: builder.query({
      query: () => '/countries',
      providesTags: ['Countries'],
    }),
    getCountry: builder.query({
      query: (id) => `/countries/${id}`,
      providesTags: (result, error, id) => [{ type: 'Countries', id }],
    }),
    createCountry: builder.mutation({
      query: (data) => ({
        url: '/countries',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Countries'],
    }),
    updateCountry: builder.mutation({
      query: ({ id, ...data }) => ({
        url: `/countries/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['Countries'],
    }),
    deleteCountry: builder.mutation({
      query: (id) => ({
        url: `/countries/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Countries'],
    }),
  }),
});

export const {
  useGetCountriesQuery,
  useGetCountryQuery,
  useCreateCountryMutation,
  useUpdateCountryMutation,
  useDeleteCountryMutation,
} = countryApiSlice;
