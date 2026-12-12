-- Store each fan's own Spotify playlist selection for release-day pre-add.
ALTER TABLE public.pre_save_actions
  ADD COLUMN IF NOT EXISTS selected_playlist_id text;

CREATE INDEX IF NOT EXISTS idx_pre_save_actions_selected_playlist
  ON public.pre_save_actions(pre_save_id, selected_playlist_id)
  WHERE selected_playlist_id IS NOT NULL;

ALTER TABLE public.pre_save_actions
  ADD COLUMN IF NOT EXISTS playlist_selection_token_hash text;
