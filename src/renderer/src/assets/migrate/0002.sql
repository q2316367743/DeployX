alter table release_version_log
  add created_at integer default 0 not null;

alter table release_version_log
  add updated_at integer default 0 not null;

