CREATE OR REPLACE FUNCTION public.guard_fanlink_redirect_types() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE c jsonb:=NEW.redirect_config; r jsonb;
BEGIN
 IF jsonb_typeof(c) IS DISTINCT FROM 'object' OR c->>'version' IS DISTINCT FROM '1' OR jsonb_typeof(c->'version') IS DISTINCT FROM 'number' OR jsonb_typeof(c->'mode') IS DISTINCT FROM 'string' OR jsonb_typeof(c->'delay_ms') IS DISTINCT FROM 'number' OR jsonb_typeof(c->'rules') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid visitor destination settings'; END IF;
 IF c->>'mode'='smart' AND jsonb_typeof(c->'target_link_id') IS DISTINCT FROM 'string' THEN RAISE EXCEPTION 'Choose a destination platform link'; END IF;
 FOR r IN SELECT value FROM jsonb_array_elements(c->'rules') LOOP
 IF jsonb_typeof(r->'delay_ms') IS DISTINCT FROM 'number' OR jsonb_typeof(r->'key') IS DISTINCT FROM 'string' OR jsonb_typeof(r->'target_link_id') IS DISTINCT FROM 'string' OR (r ? 'utm_campaign' AND jsonb_typeof(r->'utm_campaign') IS DISTINCT FROM 'string') THEN RAISE EXCEPTION 'Invalid campaign destination rule'; END IF;
 END LOOP;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS guard_fanlink_redirect_types ON public.fanlinks;
CREATE TRIGGER guard_fanlink_redirect_types BEFORE INSERT OR UPDATE ON public.fanlinks FOR EACH ROW EXECUTE FUNCTION public.guard_fanlink_redirect_types();