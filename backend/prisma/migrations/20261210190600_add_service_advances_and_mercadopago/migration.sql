ALTER TABLE `Service`
  ADD COLUMN `requiere_advance` BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN `advance_amount` DECIMAL(10, 2) NULL;

ALTER TABLE `Payment`
  ADD COLUMN `preference_id` VARCHAR(191) NULL,
  ADD COLUMN `provider_payment_id` VARCHAR(191) NULL,
  ADD COLUMN `checkout_url` VARCHAR(2048) NULL,
  ADD INDEX `Payment_provider_payment_id_idx` (`provider_payment_id`);
