-- DropForeignKey
ALTER TABLE `appointment` DROP FOREIGN KEY `Appointment_service_id_fkey`;

-- DropForeignKey
ALTER TABLE `user` DROP FOREIGN KEY `User_person_id_fkey`;

-- DropIndex
DROP INDEX `Appointment_service_id_fkey` ON `appointment`;

-- AlterTable
ALTER TABLE `appointment` ADD COLUMN `end_datetime` DATETIME(3) NULL,
    MODIFY `service_id` INTEGER NULL;

-- AlterTable
ALTER TABLE `package` ADD COLUMN `image_url` VARCHAR(2048) NULL;

-- AlterTable
ALTER TABLE `service` ADD COLUMN `duration_minutes` INTEGER NOT NULL DEFAULT 30;

-- CreateTable
CREATE TABLE `ProfessionalAvailability` (
    `availability_id` INTEGER NOT NULL AUTO_INCREMENT,
    `starts_at` DATETIME(3) NOT NULL,
    `ends_at` DATETIME(3) NOT NULL,
    `professional_id` INTEGER NOT NULL,
    `service_id` INTEGER NULL,

    INDEX `ProfessionalAvailability_professional_id_starts_at_ends_at_idx`(`professional_id`, `starts_at`, `ends_at`),
    INDEX `ProfessionalAvailability_service_id_idx`(`service_id`),
    PRIMARY KEY (`availability_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `Appointment_professional_id_datetime_idx` ON `Appointment`(`professional_id`, `datetime`);

-- CreateIndex
CREATE INDEX `Appointment_patient_id_datetime_idx` ON `Appointment`(`patient_id`, `datetime`);

-- AddForeignKey
ALTER TABLE `User` ADD CONSTRAINT `User_person_id_fkey` FOREIGN KEY (`person_id`) REFERENCES `Person`(`person_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Appointment` ADD CONSTRAINT `Appointment_service_id_fkey` FOREIGN KEY (`service_id`) REFERENCES `Service`(`service_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProfessionalAvailability` ADD CONSTRAINT `ProfessionalAvailability_professional_id_fkey` FOREIGN KEY (`professional_id`) REFERENCES `Person`(`person_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProfessionalAvailability` ADD CONSTRAINT `ProfessionalAvailability_service_id_fkey` FOREIGN KEY (`service_id`) REFERENCES `Service`(`service_id`) ON DELETE CASCADE ON UPDATE CASCADE;
