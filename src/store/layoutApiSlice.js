import { apiSlice } from './apiSlice';

export const layoutApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getLayouts: builder.query({
      query: (params) => ({
        url: '/layouts',
        params,
      }),
      providesTags: ['Layouts'],
    }),
    getLayout: builder.query({
      query: (id) => `/layouts/${id}`,
      providesTags: (result, error, id) => [{ type: 'Layouts', id }],
    }),
    createLayout: builder.mutation({
      query: (data) => ({
        url: '/layouts',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Layouts'],
    }),
    updateLayout: builder.mutation({
      query: ({ id, ...data }) => ({
        url: `/layouts/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Layouts', id }, 'Layouts'],
    }),
    deleteLayout: builder.mutation({
      query: (id) => ({
        url: `/layouts/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Layouts'],
    }),

    // Infrastructure
    addInfrastructure: builder.mutation({
      query: ({ layoutId, ...data }) => ({
        url: `/layouts/${layoutId}/infrastructure`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (result, error, { layoutId }) => [{ type: 'Layouts', id: layoutId }],
    }),

    // Plots
    addPlot: builder.mutation({
      query: ({ layoutId, ...data }) => ({
        url: `/layouts/${layoutId}/plots`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (result, error, { layoutId }) => [{ type: 'Layouts', id: layoutId }],
    }),
    updatePlot: builder.mutation({
      query: ({ layoutId, plotId, ...data }) => ({
        url: `/layouts/${layoutId}/plots/${plotId}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (result, error, { layoutId }) => [{ type: 'Layouts', id: layoutId }, 'Layouts'],
    }),
    deletePlot: builder.mutation({
      query: ({ layoutId, plotId }) => ({
        url: `/layouts/${layoutId}/plots/${plotId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, { layoutId }) => [{ type: 'Layouts', id: layoutId }],
    }),

    // Plot Pricing
    updatePlotPricing: builder.mutation({
      query: ({ layoutId, plotId, ...data }) => ({
        url: `/layouts/${layoutId}/plots/${plotId}/pricing`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (result, error, { layoutId }) => [{ type: 'Layouts', id: layoutId }],
    }),

    // Landmarks
    addLandmark: builder.mutation({
      query: ({ layoutId, ...data }) => ({
        url: `/layouts/${layoutId}/landmarks`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (result, error, { layoutId }) => [{ type: 'Layouts', id: layoutId }],
    }),
    deleteLandmark: builder.mutation({
      query: ({ layoutId, landmarkId }) => ({
        url: `/layouts/${layoutId}/landmarks/${landmarkId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, { layoutId }) => [{ type: 'Layouts', id: layoutId }],
    }),

    // Amenities
    addAmenity: builder.mutation({
      query: ({ layoutId, ...data }) => ({
        url: `/layouts/${layoutId}/amenities`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (result, error, { layoutId }) => [{ type: 'Layouts', id: layoutId }],
    }),
    deleteAmenity: builder.mutation({
      query: ({ layoutId, amenityId }) => ({
        url: `/layouts/${layoutId}/amenities/${amenityId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, { layoutId }) => [{ type: 'Layouts', id: layoutId }],
    }),
  }),
});

export const {
  useGetLayoutsQuery,
  useGetLayoutQuery,
  useCreateLayoutMutation,
  useUpdateLayoutMutation,
  useDeleteLayoutMutation,
  useAddInfrastructureMutation,
  useAddPlotMutation,
  useUpdatePlotMutation,
  useDeletePlotMutation,
  useUpdatePlotPricingMutation,
  useAddLandmarkMutation,
  useDeleteLandmarkMutation,
  useAddAmenityMutation,
  useDeleteAmenityMutation,
} = layoutApiSlice;
