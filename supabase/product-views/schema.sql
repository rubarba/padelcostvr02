CREATE SCHEMA IF NOT EXISTS padel_private;
REVOKE ALL ON SCHEMA padel_private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA padel_private TO service_role;
CREATE TABLE padel_private.daily_views (
  product_key text NOT NULL CHECK (product_key ~ '^[0-9a-f]{64}$'),
  day date NOT NULL,
  views bigint NOT NULL CHECK (views >= 0),
  PRIMARY KEY (product_key, day)
);
ALTER TABLE padel_private.daily_views ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE padel_private.daily_views FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON padel_private.daily_views TO service_role;
CREATE FUNCTION public.padel_view_count(p_key text, p_increment boolean)
RETURNS bigint LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE n bigint;
BEGIN
  IF p_key !~ '^[0-9a-f]{64}$' THEN RAISE EXCEPTION 'Invalid key'; END IF;
  IF p_increment THEN
    INSERT INTO padel_private.daily_views(product_key, day, views) VALUES (p_key, (now() AT TIME ZONE 'UTC')::date, 1)
    ON CONFLICT(product_key, day) DO UPDATE SET views = padel_private.daily_views.views + 1;
  END IF;
  SELECT COALESCE(SUM(views), 0) INTO n FROM padel_private.daily_views
    WHERE product_key=p_key AND day >= (now() AT TIME ZONE 'UTC')::date - 29;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.padel_view_count(text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.padel_view_count(text, boolean) TO service_role;
