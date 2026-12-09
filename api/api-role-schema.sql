-- Destination/bootstrap administrator only, after restoring schema as aoweb_owner.
-- Creates a NOLOGIN runtime role; set its password/LOGIN privately only after review.
-- Never run this against the source realm as part of inspection.
DO $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='aoweb_owner') THEN
  RAISE EXCEPTION 'Reviewed schema owner role is required';
 END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='aoweb_api') THEN
  CREATE ROLE aoweb_api NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
 END IF;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='aoweb_api' AND (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls))
 OR EXISTS(SELECT 1 FROM pg_auth_members WHERE member=(SELECT oid FROM pg_roles WHERE rolname='aoweb_api'))
 OR EXISTS(SELECT 1 FROM pg_database WHERE datdba=(SELECT oid FROM pg_roles WHERE rolname='aoweb_api'))
 OR EXISTS(SELECT 1 FROM pg_namespace WHERE nspowner=(SELECT oid FROM pg_roles WHERE rolname='aoweb_api'))
 OR EXISTS(SELECT 1 FROM pg_class WHERE relowner=(SELECT oid FROM pg_roles WHERE rolname='aoweb_api')) THEN
  RAISE EXCEPTION 'Existing API role is privileged or owns objects; preserve and review';
 END IF;
END $$;

REVOKE ALL ON DATABASE aochain_fresh FROM PUBLIC;
GRANT CONNECT ON DATABASE aochain_fresh TO aoweb_api;
REVOKE CREATE,TEMPORARY ON DATABASE aochain_fresh FROM aoweb_api;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO aoweb_api;
REVOKE CREATE ON SCHEMA public FROM aoweb_api;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM aoweb_api;
GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA public TO aoweb_api;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM aoweb_api;
GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA public TO aoweb_api;
ALTER DEFAULT PRIVILEGES FOR ROLE aoweb_owner IN SCHEMA public GRANT SELECT,INSERT,UPDATE,DELETE ON TABLES TO aoweb_api;
ALTER DEFAULT PRIVILEGES FOR ROLE aoweb_owner IN SCHEMA public GRANT USAGE,SELECT ON SEQUENCES TO aoweb_api;
