# Profile avatar migration and storage

Apply `025_profile_avatars.sql` with the normal migration process after verifying the production database binding and recovery point. The migration extends `users` with a nullable public avatar path and leaves existing accounts on their default avatar. Community and review readers tolerate the column being absent while an older database is being upgraded.

## Enable uploads

1. Use a dedicated **private** Vercel Blob store linked to the project in the intended environment. Use separate stores for Preview and Production. Reuse a qualifying private store if one is already linked to the project.
2. In the existing Vercel environment secret settings, set server-only `AVATAR_BLOB_READ_WRITE_TOKEN` to this store's read/write token. The application enables uploads only when the migration and this setting are available on its server. Keep the token outside client variables and release records.
3. In Preview, sign in to a disposable account. Choose a JPEG, PNG, or WebP of up to 5 MB, adjust the square preview, save and replace it. Verify the current avatar in Account Settings, Community Insights and a review with avatar consent. Remove the photo and confirm both of its previous site URLs stop returning content. Check rejection of oversized and disguised files and verify a failed save keeps the previous current image. Use the configured store's administrative object list to confirm the obsolete WebPs are removed.

The browser crops locally and only sends a small square raster after the user selects Save photo, which keeps a 5 MB original within the managed function's request limit. The API checks the body size, declared type, signature and decoded format, then re-encodes to 256 × 256 WebP with metadata stripped. The raw original and its name never reach object storage. Direct public access to the private Blob store is disabled. Public app URLs use an opaque UUID and resolve only while the account is active and they remain its current avatar.

The avatar API uses the account's existing authenticated session, origin check and per-account rate limit. The trigger queues a previous object only after the user row changes as part of the same transaction. Removing a photo or deleting an account clears its site URL without waiting for object deletion. Cleanup runs after mutations and retries after the existing daily reminder job. When storage is unconfigured, the settings panel explains why uploads are unavailable and a saved photo can still be removed from the account if the database is reachable.

Reviews display the account's current photo only when the review author has consented to showing it. Community posts use the current profile avatar and the user's chosen public nickname as the initial fallback. Account photo selection is local to the profile settings and does not persist photos through login or in a review draft.
