-- The lab: what goes on a notice, and how it works.
create table lab (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  timezone text not null default 'America/New_York',
  address text not null default '', phone text not null default '', email text not null default '',
  size text not null default '4x8',
  -- the ages a new set gets, one number for each cylinder; 0 is a spare
  ages text not null default '[7,28,28,28,0]',
  -- the chance of ending short at which a pour gets attention
  watch real not null default 0.3,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create unique index lab_one on lab (workspace_id);
create table project (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  name text not null, number text not null default '', client text not null default '', contractor text not null default '',
  engineer text not null default '', engineer_email text not null default '', note text not null default '',
  closed integer not null default 0,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create table mix (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  code text not null, supplier text not null default '',
  fc integer not null, design_age integer not null default 28,
  -- pounds in a cubic yard, when the lab has the mix sheet
  cement real, slag real, ash real, water real,
  note text not null default '',
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
-- One set of cylinders from one truck.
create table pour (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  project_id text not null references project(id) on delete cascade,
  mix_id text not null references mix(id) on delete restrict,
  label text not null, place text not null default '',
  cast_on text not null, size text not null default '4x8',
  slump real, air real, temp real, ticket text not null default '', note text not null default '',
  -- came in with an old log
  imported integer not null default 0,
  decision text, decision_note text not null default '', decided_by text, decided_at text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index pour_workspace on pour (workspace_id, cast_on);
create index pour_mix on pour (mix_id, cast_on);
create index pour_project on pour (project_id, cast_on);
create table cylinder (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  pour_id text not null references pour(id) on delete cascade,
  seq integer not null,
  -- days after casting; 0 is a spare
  age integer not null default 0,
  broken_on text, pounds real, inches real, psi integer,
  fracture text not null default '', note text not null default '',
  -- why this result doesn't count
  aside text,
  by_name text not null default '',
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index cylinder_pour on cylinder (pour_id, seq);
create index cylinder_workspace on cylinder (workspace_id, broken_on);
-- What was said after an early break, frozen that day.
create table said (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  pour_id text not null references pour(id) on delete cascade,
  on_day text not null, age integer not null,
  psi real not null, low real not null, high real not null, chance real not null,
  -- the two simple ways, for the score
  thumb real not null, ratio real,
  -- finished pours of this mix that were known
  known integer not null,
  -- worked out afterwards from an old log
  later integer not null default 0,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  unique (pour_id, on_day)
);
create index said_workspace on said (workspace_id, on_day);
create table notice (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  pour_id text not null references pour(id) on delete cascade,
  number integer not null,
  state text not null default 'open',
  -- what the engineer sees, frozen
  shown text not null,
  made_by text not null, sent_to text, sent_at text,
  answer text, answer_name text, answer_note text, answered_at text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  unique (workspace_id, number)
);
create index notice_pour on notice (pour_id, number);
