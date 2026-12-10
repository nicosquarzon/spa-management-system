ALTER TABLE `User`
ADD COLUMN `google_sub` VARCHAR(191) NULL;

CREATE UNIQUE INDEX `User_google_sub_key` ON `User`(`google_sub`);
