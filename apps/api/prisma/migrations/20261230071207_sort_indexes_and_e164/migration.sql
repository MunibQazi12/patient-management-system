-- CreateIndex
CREATE INDEX "patients_first_name_id_idx" ON "patients"("first_name", "id") WHERE (deleted_at IS NULL);

-- CreateIndex
CREATE INDEX "patients_created_at_id_idx" ON "patients"("created_at", "id") WHERE (deleted_at IS NULL);

-- Added by hand: phone numbers must now include their country code.
ALTER TABLE "patients"
  DROP CONSTRAINT "patients_phone_format",
  ADD CONSTRAINT "patients_phone_e164" CHECK ("phone_number" ~ '^\+[1-9][0-9]{6,14}$');
