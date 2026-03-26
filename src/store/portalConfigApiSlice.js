import { apiSlice } from './apiSlice';

export const portalConfigApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getPortalConfig: builder.query({
      query: (companyId) => `/portal-config/${companyId}`,
      providesTags: (result, error, companyId) => [{ type: 'PortalConfig', id: companyId }],
    }),
    upsertPortalConfig: builder.mutation({
      query: ({ companyId, ...data }) => ({
        url: `/portal-config/${companyId}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (result, error, { companyId }) => [{ type: 'PortalConfig', id: companyId }],
    }),
    togglePublishPortal: builder.mutation({
      query: (companyId) => ({
        url: `/portal-config/${companyId}/publish`,
        method: 'POST',
      }),
      invalidatesTags: (result, error, companyId) => [{ type: 'PortalConfig', id: companyId }],
    }),
    uploadPortalImage: builder.mutation({
      query: (formData) => ({
        url: '/portal-config/upload-image',
        method: 'POST',
        body: formData,
      }),
    }),

    // Per-page, per-section updates
    updatePageSection: builder.mutation({
      query: ({ companyId, pageKey, sectionKey, ...data }) => ({
        url: `/portal-config/${companyId}/pages/${pageKey}/sections/${sectionKey}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (result, error, { companyId }) => [{ type: 'PortalConfig', id: companyId }],
    }),

    // Per-page SEO updates
    updatePageSeo: builder.mutation({
      query: ({ companyId, pageKey, ...data }) => ({
        url: `/portal-config/${companyId}/pages/${pageKey}/seo`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (result, error, { companyId }) => [{ type: 'PortalConfig', id: companyId }],
    }),
  }),
});

export const {
  useGetPortalConfigQuery,
  useUpsertPortalConfigMutation,
  useTogglePublishPortalMutation,
  useUploadPortalImageMutation,
  useUpdatePageSectionMutation,
  useUpdatePageSeoMutation,
} = portalConfigApiSlice;
