import { apiSlice } from './apiSlice';

export const teamApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getTeamMembers: builder.query({
      query: (params) => ({
        url: '/auth/users',
        params,
      }),
      providesTags: ['Team'],
    }),
    getTeamMember: builder.query({
      query: (id) => `/auth/users/${id}`,
      providesTags: (result, error, id) => [{ type: 'Team', id }],
    }),
    createTeamMember: builder.mutation({
      query: (data) => ({
        url: '/auth/register',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Team'],
    }),
    updateTeamMember: builder.mutation({
      query: ({ id, ...data }) => ({
        url: `/auth/users/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['Team'],
    }),
    deleteTeamMember: builder.mutation({
      query: (id) => ({
        url: `/auth/users/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Team'],
    }),
  }),
});

export const {
  useGetTeamMembersQuery,
  useGetTeamMemberQuery,
  useCreateTeamMemberMutation,
  useUpdateTeamMemberMutation,
  useDeleteTeamMemberMutation,
} = teamApiSlice;
