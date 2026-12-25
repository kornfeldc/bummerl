-- The Supabase project is shared by several apps, so everything of this app lives in its own schema.
-- "bummerl" has to be listed under Project Settings > Data API > Exposed schemas.
create schema if not exists bummerl;

grant usage on schema bummerl to authenticated, service_role;

alter default privileges in schema bummerl
	grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema bummerl
	grant all on tables to service_role;
