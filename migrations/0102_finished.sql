-- When a cylinder was first broken, and when a set first had a break, a decision or a notice that was sent or answered.
-- The mark stays after an undo. From then on only an owner can delete it.
alter table cylinder add column finished_at text;
alter table pour add column finished_at text;

-- On file now.
update cylinder set finished_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where psi is not null;
update pour set finished_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where decision is not null
  or exists (select 1 from cylinder c where c.pour_id = pour.id and c.psi is not null)
  or exists (select 1 from notice n where n.pour_id = pour.id and (n.sent_at is not null or n.answered_at is not null));

-- Undone or taken back earlier: only the history knows, and it names the set by its number.
-- So it decides only when no other set in the workspace has the same number.
update cylinder set finished_at = (
  select min(a.at) from audit a join pour p on p.id = cylinder.pour_id
  where a.workspace_id = cylinder.workspace_id and a.action = 'break.undone' and a.at >= cylinder.created_at and a.subject = 'Set ' || p.label || ', cylinder ' || cylinder.seq
    and not exists (select 1 from pour o where o.workspace_id = p.workspace_id and o.label = p.label and o.id <> p.id)
) where finished_at is null;
update pour set finished_at = (
  select min(a.at) from audit a
  where a.workspace_id = pour.workspace_id and a.at >= pour.created_at
    and ((a.action = 'break.undone' and substr(a.subject, 1, length(pour.label) + 15) = 'Set ' || pour.label || ', cylinder ')
      or (a.subject = 'Set ' || pour.label and case when a.action = 'pour.decided' then coalesce(json_extract(a.before, '$.decision'), json_extract(a.after, '$.decision')) end is not null))
    and not exists (select 1 from pour o where o.workspace_id = pour.workspace_id and o.label = pour.label and o.id <> pour.id)
) where finished_at is null;

-- From now on the database sets it, so no route can forget it.
create trigger cylinder_finished after update of psi on cylinder when new.psi is not null
begin
  update cylinder set finished_at = coalesce(finished_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) where id = new.id;
  update pour set finished_at = coalesce(finished_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) where id = new.pour_id;
end;
create trigger cylinder_finished_new after insert on cylinder when new.psi is not null
begin
  update cylinder set finished_at = coalesce(finished_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) where id = new.id;
  update pour set finished_at = coalesce(finished_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) where id = new.pour_id;
end;
create trigger pour_finished after update of decision on pour when new.decision is not null
begin update pour set finished_at = coalesce(finished_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) where id = new.id; end;
create trigger notice_finished after update of sent_at, answered_at on notice when new.sent_at is not null or new.answered_at is not null
begin update pour set finished_at = coalesce(finished_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) where id = new.pour_id; end;
