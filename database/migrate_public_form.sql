BEGIN;

ALTER TABLE registrations
  ALTER COLUMN investigator_id DROP NOT NULL;

ALTER TABLE registrations
  DROP CONSTRAINT IF EXISTS registrations_investigator_id_fkey;

ALTER TABLE registrations
  ADD CONSTRAINT registrations_investigator_id_fkey
  FOREIGN KEY (investigator_id) REFERENCES users(id) ON DELETE SET NULL;

COMMIT;
