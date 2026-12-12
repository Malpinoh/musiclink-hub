ALTER TABLE public.pre_save_actions ADD COLUMN IF NOT EXISTS playlist_selection_expires_at timestamptz;
CREATE UNIQUE INDEX IF NOT EXISTS pre_save_actions_selection_token_unique ON public.pre_save_actions(playlist_selection_token_hash) WHERE playlist_selection_token_hash IS NOT NULL;
CREATE TABLE IF NOT EXISTS public.presave_worker_locks (name text PRIMARY KEY, owner uuid NOT NULL, expires_at timestamptz NOT NULL);
GRANT ALL ON public.presave_worker_locks TO service_role;
ALTER TABLE public.presave_worker_locks ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.claim_presave_worker(_owner uuid) RETURNS boolean LANGUAGE plpgsql SET search_path = public AS $$ BEGIN
INSERT INTO public.presave_worker_locks(name, owner, expires_at) VALUES ('library_saves', _owner, now() + interval '15 minutes') ON CONFLICT(name) DO UPDATE SET owner=EXCLUDED.owner, expires_at=EXCLUDED.expires_at WHERE presave_worker_locks.expires_at < now();
RETURN FOUND; END $$;
CREATE OR REPLACE FUNCTION public.release_presave_worker(_owner uuid) RETURNS void LANGUAGE sql SET search_path = public AS $$ DELETE FROM public.presave_worker_locks WHERE name='library_saves' AND owner=_owner $$;
REVOKE ALL ON FUNCTION public.claim_presave_worker(uuid), public.release_presave_worker(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_presave_worker(uuid), public.release_presave_worker(uuid) TO service_role;