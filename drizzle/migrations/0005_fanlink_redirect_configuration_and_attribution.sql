ALTER TABLE public.fanlinks ADD COLUMN IF NOT EXISTS redirect_config jsonb NOT NULL DEFAULT '{"version":1,"mode":"standard","delay_ms":1000,"rules":[]}'::jsonb;
ALTER TABLE public.clicks ADD COLUMN IF NOT EXISTS attribution jsonb;
ALTER TABLE public.clicks ADD COLUMN IF NOT EXISTS tracking_event_id uuid;
CREATE UNIQUE INDEX IF NOT EXISTS clicks_tracking_event_id_unique ON public.clicks(tracking_event_id) WHERE tracking_event_id IS NOT NULL;
CREATE OR REPLACE FUNCTION public.valid_fanlink_destination(_platform text, _url text, _content_type text) RETURNS boolean LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE host text; path text;
BEGIN
 IF _url IS NULL OR length(_url)>2048 OR _url !~ '^https://[a-zA-Z0-9.-]+/' OR _url ~ '[[:space:]\\]' THEN RETURN false; END IF;
 host := lower(substring(_url from '^https://([^/]+)')); path := substring(_url from '^https://[^/]+(/[^?#]*)');
 RETURN CASE _platform
 WHEN 'spotify' THEN host='open.spotify.com' AND path ~ CASE WHEN _content_type='track' THEN '^/track/[A-Za-z0-9]{22}/?$' ELSE '^/(album|track)/[A-Za-z0-9]{22}/?$' END
 WHEN 'apple_music' THEN host='music.apple.com' AND path ~ '^/[a-zA-Z]{2}/(album|song)/'
 WHEN 'youtube' THEN host IN ('www.youtube.com','youtube.com','music.youtube.com','youtu.be') AND (path IN ('/watch','/playlist') OR (host='youtu.be' AND length(path)>1))
 WHEN 'deezer' THEN host IN ('www.deezer.com','deezer.com') AND path ~ '^/([a-z]{2}/)?(track|album)/[0-9]+'
 WHEN 'audiomack' THEN host='audiomack.com' AND path ~ '^/[^/]+/(song|album)/[^/]+'
 WHEN 'boomplay' THEN host IN ('www.boomplay.com','boomplay.com') AND path ~ '^/(songs|albums)/[0-9]+'
 WHEN 'tidal' THEN host IN ('tidal.com','www.tidal.com','listen.tidal.com') AND path ~ '^/(browse/)?(track|album)/[0-9]+'
 WHEN 'amazon' THEN host IN ('music.amazon.com','music.amazon.co.uk') AND path ~ '^/(albums|tracks)/'
 WHEN 'soundcloud' THEN host IN ('soundcloud.com','www.soundcloud.com') AND path ~ '^/[^/]+/[^/]+' AND path !~ '^/(search|discover)/'
 WHEN 'shazam' THEN host IN ('www.shazam.com','shazam.com') AND path ~ '^/([a-z]{2}(-[A-Z]{2})?/)?(song|track)/'
 ELSE false END;
END $$;
CREATE OR REPLACE FUNCTION public.validate_fanlink_redirect_config() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE c jsonb:=NEW.redirect_config; r jsonb; mode text; ids text[]:='{}'; keys text[]:='{}'; utms text[]:='{}'; dest text; found_link boolean;
BEGIN
 mode:=c->>'mode';
 IF jsonb_typeof(c)<>'object' OR c->>'version'<>'1' OR mode IS NULL OR mode NOT IN ('standard','smart','campaign') OR jsonb_typeof(c->'rules') IS DISTINCT FROM 'array' OR jsonb_array_length(c->'rules')>20 OR (c->>'delay_ms') IS NULL OR (c->>'delay_ms') !~ '^(0|1000|2000|3000|4000|5000)$' THEN RAISE EXCEPTION 'Invalid visitor destination settings'; END IF;
 IF mode<>'standard' AND NEW.require_contact THEN RAISE EXCEPTION 'Disable required contact collection before enabling redirects'; END IF;
 IF mode='smart' THEN ids:=array_append(ids,c->>'target_link_id'); END IF;
 FOR r IN SELECT value FROM jsonb_array_elements(c->'rules') LOOP
  IF jsonb_typeof(r)<>'object' OR (r->>'key') IS NULL OR (r->>'key') !~ '^[a-z0-9][a-z0-9_-]{0,63}$' OR r->>'key'=ANY(keys) OR jsonb_typeof(r->'enabled') IS DISTINCT FROM 'boolean' OR (r->>'delay_ms') IS NULL OR (r->>'delay_ms') !~ '^(0|1000|2000|3000|4000|5000)$' OR length(coalesce(r->>'utm_campaign',''))>255 THEN RAISE EXCEPTION 'Invalid or duplicate campaign redirect rule'; END IF;
  keys:=array_append(keys,r->>'key');
  IF coalesce(r->>'utm_campaign','')<>'' THEN
   IF r->>'utm_campaign'=ANY(utms) THEN RAISE EXCEPTION 'Campaign names must be unique'; END IF;
   utms:=array_append(utms,r->>'utm_campaign');
  END IF;
  IF mode='campaign' AND (r->>'enabled')::boolean THEN ids:=array_append(ids,r->>'target_link_id'); END IF;
 END LOOP;
 FOREACH dest IN ARRAY ids LOOP
  SELECT EXISTS(SELECT 1 FROM public.platform_links p WHERE p.id::text=dest AND p.fanlink_id=NEW.id AND p.is_active=true AND public.valid_fanlink_destination(p.platform_name,p.platform_url,NEW.content_type)) INTO found_link;
  IF NOT found_link THEN RAISE EXCEPTION 'Choose a valid active platform link belonging to this fanlink'; END IF;
 END LOOP;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS validate_fanlink_redirect_config ON public.fanlinks;
CREATE TRIGGER validate_fanlink_redirect_config BEFORE INSERT OR UPDATE ON public.fanlinks FOR EACH ROW EXECUTE FUNCTION public.validate_fanlink_redirect_config();
CREATE OR REPLACE FUNCTION public.disable_invalid_fanlink_redirect() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE f public.fanlinks; c jsonb; rs jsonb; target uuid; invalid boolean;
BEGIN
 target:=OLD.fanlink_id; SELECT * INTO f FROM public.fanlinks WHERE id=target;
 IF NOT FOUND THEN RETURN NULL; END IF;
 invalid:=TG_OP='DELETE';
 IF NOT invalid THEN invalid:=NEW.is_active IS DISTINCT FROM true OR NEW.fanlink_id<>OLD.fanlink_id OR NOT public.valid_fanlink_destination(NEW.platform_name,NEW.platform_url,f.content_type); END IF;
 IF NOT invalid THEN RETURN NULL; END IF;
 c:=f.redirect_config;
 IF c->>'target_link_id'=OLD.id::text THEN c:=jsonb_set(c,'{mode}','"standard"'); END IF;
 SELECT coalesce(jsonb_agg(CASE WHEN value->>'target_link_id'=OLD.id::text THEN jsonb_set(value,'{enabled}','false') ELSE value END),'[]'::jsonb) INTO rs FROM jsonb_array_elements(c->'rules');
 c:=jsonb_set(c,'{rules}',rs);
 IF c IS DISTINCT FROM f.redirect_config THEN UPDATE public.fanlinks SET redirect_config=c WHERE id=target; END IF;
 RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS disable_invalid_fanlink_redirect ON public.platform_links;
CREATE TRIGGER disable_invalid_fanlink_redirect AFTER DELETE OR UPDATE ON public.platform_links FOR EACH ROW EXECUTE FUNCTION public.disable_invalid_fanlink_redirect();