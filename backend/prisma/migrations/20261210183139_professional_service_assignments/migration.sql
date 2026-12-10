-- CreateTable
CREATE TABLE `Professional_Service` (
    `professional_id` INTEGER NOT NULL,
    `service_id` INTEGER NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Professional_Service_service_id_idx`(`service_id`),
    PRIMARY KEY (`professional_id`, `service_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Professional_Service` ADD CONSTRAINT `Professional_Service_professional_id_fkey` FOREIGN KEY (`professional_id`) REFERENCES `Person`(`person_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Professional_Service` ADD CONSTRAINT `Professional_Service_service_id_fkey` FOREIGN KEY (`service_id`) REFERENCES `Service`(`service_id`) ON DELETE CASCADE ON UPDATE CASCADE;
