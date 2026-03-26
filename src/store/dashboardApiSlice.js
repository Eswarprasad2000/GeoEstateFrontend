import { apiSlice } from './apiSlice';

export const dashboardApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getDashboardStats: builder.query({
      query: (params) => ({
        url: '/dashboard',
        params,
      }),
      providesTags: ['Dashboard'],
    }),
    getSalesPerformance: builder.query({
      query: (params) => ({
        url: '/dashboard/sales-performance',
        params,
      }),
      providesTags: ['Dashboard'],
    }),
    getRevenueReport: builder.query({
      query: (params) => ({
        url: '/dashboard/revenue',
        params,
      }),
      providesTags: ['Dashboard'],
    }),
  }),
});

export const {
  useGetDashboardStatsQuery,
  useGetSalesPerformanceQuery,
  useGetRevenueReportQuery,
} = dashboardApiSlice;
