-- Every new record asks whether its run was undone. With `undone` in the index that is one step, however long the run.
DROP INDEX records_session;
CREATE INDEX records_session ON records (session, undone);
