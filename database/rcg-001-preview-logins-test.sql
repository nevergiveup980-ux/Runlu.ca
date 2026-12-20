-- CI only. Never run against a hosted or production database.
\set ON_ERROR_STOP on
do $$ begin
 if current_database() <> 'rcg_test' or inet_server_addr() is null then raise exception 'not disposable test database'; end if;
end $$;
create role rcg_ci_runtime login password 'disposable_runtime_only' nosuperuser nocreatedb nocreaterole noinherit nobypassrls;
create role rcg_ci_moderator login password 'disposable_moderator_only' nosuperuser nocreatedb nocreaterole noinherit nobypassrls;
create role rcg_ci_monitor login password 'disposable_monitor_only' nosuperuser nocreatedb nocreaterole noinherit nobypassrls;
grant rcg_runtime to rcg_ci_runtime;
grant rcg_moderator to rcg_ci_moderator;
grant rcg_monitor to rcg_ci_monitor;
alter role rcg_ci_runtime in database rcg_test set role to 'rcg_runtime';
alter role rcg_ci_moderator in database rcg_test set role to 'rcg_moderator';
alter role rcg_ci_monitor in database rcg_test set role to 'rcg_monitor';
