INSERT INTO `Professional_Service` (`professional_id`, `service_id`)
SELECT professional.`person_id`, service.`service_id`
FROM `Person` AS professional
INNER JOIN `Service` AS service
  ON service.`specialty_id` = professional.`specialty_id`
WHERE professional.`person_type` = 'professional';
