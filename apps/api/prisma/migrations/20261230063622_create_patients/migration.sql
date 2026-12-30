-- CreateTable
-- The name collations are added by hand. Without them the Alpine image sorts by
-- byte value, which puts "de Souza" after "Zhang".
CREATE TABLE "patients" (
    "id" UUID NOT NULL,
    "first_name" VARCHAR(100) COLLATE "und-x-icu" NOT NULL,
    "last_name" VARCHAR(100) COLLATE "und-x-icu" NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "phone_number" VARCHAR(16) NOT NULL,
    "dob" DATE NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),
    "created_by_id" UUID NOT NULL,
    "updated_by_id" UUID NOT NULL,
    "deleted_by_id" UUID,

    CONSTRAINT "patients_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "patients_last_name_id_idx" ON "patients"("last_name", "id") WHERE (deleted_at IS NULL);

-- CreateIndex
CREATE INDEX "patients_dob_id_idx" ON "patients"("dob", "id") WHERE (deleted_at IS NULL);

-- CreateIndex
CREATE UNIQUE INDEX "patients_active_email_key" ON "patients"("email") WHERE (deleted_at IS NULL);

-- AddForeignKey
ALTER TABLE "patients" ADD CONSTRAINT "patients_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patients" ADD CONSTRAINT "patients_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patients" ADD CONSTRAINT "patients_deleted_by_id_fkey" FOREIGN KEY ("deleted_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Added by hand: Prisma can't express CHECK constraints.
ALTER TABLE "patients"
  ADD CONSTRAINT "patients_email_lowercase" CHECK ("email" = lower("email")),
  ADD CONSTRAINT "patients_phone_format" CHECK ("phone_number" ~ '^\+?[0-9]{7,15}$'),
  ADD CONSTRAINT "patients_deleted_together" CHECK (("deleted_at" IS NULL) = ("deleted_by_id" IS NULL));
