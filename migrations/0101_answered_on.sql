-- The day of the engineer's answer, by the lab's clock. It is kept, so a new time zone doesn't move it.
-- Older answers keep the day that the notice has shown until now.
alter table notice add column answered_on text;
update notice set answered_on = date(answered_at) where answered_at is not null;
