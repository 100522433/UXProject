# Connect setup and verification

## Apply the migration

1. Open the existing Supabase project linked from `supabase-config.js`.
2. In **SQL Editor**, run [`connect-schema.sql`](./connect-schema.sql). It creates Connect-specific public profiles, connections, private messages, blocks, reports, RLS policies, and a private avatar bucket. It does not read from or change the existing private `profiles` table.
3. In **Database → Publications**, confirm `public.messages` is included in `supabase_realtime`. The migration adds it when that publication exists. If it is not listed, enable Realtime for `public.messages` in the dashboard.
4. Confirm the `connect-avatars` bucket is private. The migration applies per-user upload/delete policies and a 5 MB image limit.
5. Deploy the static app and sign in with a registered account. Profiles appear in Discover only after students create a public profile and enable discoverability; no sample profiles are inserted.

This workspace also contains an older, separate `community-schema.sql` for a broader Community implementation. It modifies the private `profiles` table and creates feed/group tables. Connect does not use it; do not run it as part of this feature.

## Test with two registered student accounts

1. Sign in as **Student A**, open **Connect → My profile**, add a display name and any details Student A chooses to share, enable discoverability, and save.
2. In a separate browser profile or device, sign in as **Student B**. Create a discoverable profile. Confirm A and B can find each other, filter by the details shared, and see only their own voluntarily shared profile fields.
3. As A, send B a connection request. Confirm it appears under **Requests → Sent** for A and **Requests → Received** for B. Send another request in the opposite direction while the first is pending; it must not create a duplicate.
4. As B, accept the request. Confirm both accounts see the connection under **My Connections** and can open a private conversation. Send a message from each account and confirm new messages appear without reloading, timestamps are shown, and unread indicators clear after opening the conversation.
5. Before acceptance, attempt to insert a row into `public.messages` as either account (for example, through the Supabase client while signed in). RLS must reject it. After removing the connection, try again; it must also be rejected.
6. With a pending request, decline it on B and verify it disappears from the pending lists. As A, cancel a pending outgoing request and verify it is removed.
7. As either student, block the other. Verify the connection is removed, profiles are hidden from each other, and new requests/messages fail at the database. Submit a report and confirm it is stored for the reporter without exposing it to the reported student.
8. Disable discoverability on one profile. Confirm it no longer appears in Discover or accepts new requests, while the existing profile settings remain editable by its owner.

Do not use production account details or a Supabase `service_role` key in browser tests.
