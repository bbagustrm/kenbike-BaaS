-- Not called by the app; drop it rather than keep an unused public RPC.
drop function if exists public.product_comment_count(uuid);
