-- MySQL dump 10.13  Distrib 26.7.0, for Linux (x86_64)
--
-- Host: localhost    Database: Towalbk
-- ------------------------------------------------------
-- Server version	26.7.0

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;
SET @MYSQLDUMP_TEMP_LOG_BIN = @@SESSION.SQL_LOG_BIN;
SET @@SESSION.SQL_LOG_BIN= 0;

--
-- GTID state at the beginning of the backup 
--

SET @@GLOBAL.GTID_PURGED=/*!80000 '+'*/ 'd8c39092-ba03-11f1-84b9-52cb765ce621:1-433';

--
-- Table structure for table `activities`
--

DROP TABLE IF EXISTS `activities`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `activities` (
  `id` int NOT NULL AUTO_INCREMENT,
  `classroom_id` int NOT NULL,
  `cycle_id` int NOT NULL,
  `activity_type_id` int NOT NULL,
  `title` varchar(120) NOT NULL,
  `description` text,
  `scheduled_date` date NOT NULL,
  `start_time` time DEFAULT NULL,
  `end_time` time DEFAULT NULL,
  `requires_supplies` tinyint(1) NOT NULL DEFAULT '0',
  `supplies_notes` varchar(255) DEFAULT NULL,
  `status` enum('programada','realizada','cancelada') NOT NULL DEFAULT 'programada',
  `created_by` int NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `cycle_id` (`cycle_id`),
  KEY `activity_type_id` (`activity_type_id`),
  KEY `created_by` (`created_by`),
  KEY `idx_classroom_date` (`classroom_id`,`scheduled_date`),
  KEY `idx_status` (`status`),
  CONSTRAINT `activities_ibfk_1` FOREIGN KEY (`classroom_id`) REFERENCES `classrooms` (`id`) ON DELETE CASCADE,
  CONSTRAINT `activities_ibfk_2` FOREIGN KEY (`cycle_id`) REFERENCES `school_cycles` (`id`),
  CONSTRAINT `activities_ibfk_3` FOREIGN KEY (`activity_type_id`) REFERENCES `activity_types` (`id`),
  CONSTRAINT `activities_ibfk_4` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `activities`
--

LOCK TABLES `activities` WRITE;
/*!40000 ALTER TABLE `activities` DISABLE KEYS */;
INSERT INTO `activities` VALUES (1,1,1,1,'Tocar flauta','Tocar flautaaaaaaa','2026-11-08','01:03:00','01:03:00',1,'Flautas','realizada',3,'2026-11-08 19:08:58'),(2,1,1,5,'Jugar','Ey','2026-11-08','10:11:00','10:30:00',0,NULL,'realizada',3,'2026-11-08 19:09:42'),(3,1,1,2,'e',NULL,'2026-11-18','17:46:00','18:46:00',0,NULL,'realizada',3,'2026-11-18 22:46:29'),(4,1,1,1,'Música',NULL,'2026-12-05','17:31:00','18:33:00',1,'Abecedario','realizada',3,'2026-12-05 23:32:00');
/*!40000 ALTER TABLE `activities` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `activity_participation`
--

DROP TABLE IF EXISTS `activity_participation`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `activity_participation` (
  `id` int NOT NULL AUTO_INCREMENT,
  `activity_id` int NOT NULL,
  `child_id` int NOT NULL,
  `participated` tinyint(1) NOT NULL DEFAULT '1',
  `notes` text,
  `registered_by` int NOT NULL,
  `registered_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_activity_child` (`activity_id`,`child_id`),
  KEY `registered_by` (`registered_by`),
  KEY `idx_child` (`child_id`),
  CONSTRAINT `activity_participation_ibfk_1` FOREIGN KEY (`activity_id`) REFERENCES `activities` (`id`) ON DELETE CASCADE,
  CONSTRAINT `activity_participation_ibfk_2` FOREIGN KEY (`child_id`) REFERENCES `children` (`id`) ON DELETE CASCADE,
  CONSTRAINT `activity_participation_ibfk_3` FOREIGN KEY (`registered_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `activity_participation`
--

LOCK TABLES `activity_participation` WRITE;
/*!40000 ALTER TABLE `activity_participation` DISABLE KEYS */;
INSERT INTO `activity_participation` VALUES (1,1,4,1,NULL,3,'2026-11-08 19:14:48'),(2,1,5,0,NULL,3,'2026-11-08 19:14:50'),(3,3,4,1,NULL,3,'2026-11-18 22:46:39'),(4,3,5,1,NULL,3,'2026-11-18 22:46:40'),(5,4,4,1,NULL,3,'2026-12-05 23:32:11');
/*!40000 ALTER TABLE `activity_participation` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `activity_types`
--

DROP TABLE IF EXISTS `activity_types`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `activity_types` (
  `id` int NOT NULL AUTO_INCREMENT,
  `code` varchar(40) NOT NULL,
  `name` varchar(80) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `activity_types`
--

LOCK TABLES `activity_types` WRITE;
/*!40000 ALTER TABLE `activity_types` DISABLE KEYS */;
INSERT INTO `activity_types` VALUES (1,'musica','Música',NULL,1),(2,'colores','Colores / pintura',NULL,1),(3,'motricidad','Motricidad gruesa',NULL,1),(4,'cuentos','Cuentos y lectura',NULL,1),(5,'juego','Juego libre',NULL,1);
/*!40000 ALTER TABLE `activity_types` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `age_categories`
--

DROP TABLE IF EXISTS `age_categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `age_categories` (
  `id` int NOT NULL AUTO_INCREMENT,
  `code` varchar(40) NOT NULL,
  `name` varchar(80) NOT NULL,
  `min_months` int NOT NULL,
  `max_months` int NOT NULL,
  `requires_crib` tinyint(1) NOT NULL DEFAULT '0',
  `diaper_required` tinyint(1) NOT NULL DEFAULT '1',
  `can_walk` tinyint(1) NOT NULL DEFAULT '0',
  `can_feed_self` tinyint(1) NOT NULL DEFAULT '0',
  `notes` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `age_categories`
--

LOCK TABLES `age_categories` WRITE;
/*!40000 ALTER TABLE `age_categories` DISABLE KEYS */;
INSERT INTO `age_categories` VALUES (1,'cunero','Cunero',1,11,1,1,0,0,NULL),(2,'lactante','Lactante',12,23,0,1,0,0,NULL),(3,'maternal','Maternal',24,35,0,0,1,1,NULL),(4,'preescolar','Preescolar',36,48,0,0,1,1,NULL);
/*!40000 ALTER TABLE `age_categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `age_category_capabilities`
--

DROP TABLE IF EXISTS `age_category_capabilities`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `age_category_capabilities` (
  `id` int NOT NULL AUTO_INCREMENT,
  `age_category_id` int NOT NULL,
  `capability_code` varchar(60) NOT NULL,
  `level` enum('no','en_proceso','si') NOT NULL DEFAULT 'no',
  PRIMARY KEY (`id`),
  KEY `age_category_id` (`age_category_id`),
  CONSTRAINT `age_category_capabilities_ibfk_1` FOREIGN KEY (`age_category_id`) REFERENCES `age_categories` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `age_category_capabilities`
--

LOCK TABLES `age_category_capabilities` WRITE;
/*!40000 ALTER TABLE `age_category_capabilities` DISABLE KEYS */;
/*!40000 ALTER TABLE `age_category_capabilities` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `anthropometric_records`
--

DROP TABLE IF EXISTS `anthropometric_records`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `anthropometric_records` (
  `id` int NOT NULL AUTO_INCREMENT,
  `child_id` int NOT NULL,
  `record_date` date NOT NULL,
  `record_year` smallint NOT NULL,
  `record_month` tinyint NOT NULL,
  `weight_kg` decimal(5,2) NOT NULL,
  `height_cm` decimal(5,2) NOT NULL,
  `weight_percentile` decimal(5,2) DEFAULT NULL,
  `height_percentile` decimal(5,2) DEFAULT NULL,
  `bmi` decimal(5,2) DEFAULT NULL,
  `measured_by` int NOT NULL,
  `notes` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_child_month` (`child_id`,`record_year`,`record_month`),
  KEY `measured_by` (`measured_by`),
  KEY `idx_child_date` (`child_id`,`record_date`),
  CONSTRAINT `anthropometric_records_ibfk_1` FOREIGN KEY (`child_id`) REFERENCES `children` (`id`) ON DELETE CASCADE,
  CONSTRAINT `anthropometric_records_ibfk_2` FOREIGN KEY (`measured_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `anthropometric_records`
--

LOCK TABLES `anthropometric_records` WRITE;
/*!40000 ALTER TABLE `anthropometric_records` DISABLE KEYS */;
INSERT INTO `anthropometric_records` VALUES (1,4,'2026-11-18',2026,11,29.00,123.00,NULL,NULL,NULL,7,'Porque vino a enfermería','2026-11-18 22:20:01');
/*!40000 ALTER TABLE `anthropometric_records` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `attendance`
--

DROP TABLE IF EXISTS `attendance`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `attendance` (
  `id` int NOT NULL AUTO_INCREMENT,
  `child_id` int NOT NULL,
  `classroom_id` int DEFAULT NULL,
  `cycle_id` int NOT NULL,
  `attendance_date` date NOT NULL,
  `status` enum('presente','ausente_justificado','ausente_injustificado','retardo','salida_tarde') NOT NULL DEFAULT 'presente',
  `notified_in_advance` tinyint(1) NOT NULL DEFAULT '0',
  `notification_method` enum('telefono','whatsapp','correo','presencial','otro') DEFAULT NULL,
  `notified_at` datetime DEFAULT NULL,
  `report_to_authority` tinyint(1) NOT NULL DEFAULT '0',
  `reported_at` datetime DEFAULT NULL,
  `reported_by` int DEFAULT NULL,
  `checkin_at` datetime DEFAULT NULL,
  `checkout_at` datetime DEFAULT NULL,
  `minutes_late` int DEFAULT NULL,
  `notes` text,
  `registered_by` int NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_child_day` (`child_id`,`attendance_date`),
  KEY `classroom_id` (`classroom_id`),
  KEY `cycle_id` (`cycle_id`),
  KEY `reported_by` (`reported_by`),
  KEY `registered_by` (`registered_by`),
  KEY `idx_date` (`attendance_date`),
  KEY `idx_status` (`status`),
  CONSTRAINT `attendance_ibfk_1` FOREIGN KEY (`child_id`) REFERENCES `children` (`id`) ON DELETE CASCADE,
  CONSTRAINT `attendance_ibfk_2` FOREIGN KEY (`classroom_id`) REFERENCES `classrooms` (`id`),
  CONSTRAINT `attendance_ibfk_3` FOREIGN KEY (`cycle_id`) REFERENCES `school_cycles` (`id`),
  CONSTRAINT `attendance_ibfk_4` FOREIGN KEY (`reported_by`) REFERENCES `users` (`id`),
  CONSTRAINT `attendance_ibfk_5` FOREIGN KEY (`registered_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `attendance`
--

LOCK TABLES `attendance` WRITE;
/*!40000 ALTER TABLE `attendance` DISABLE KEYS */;
INSERT INTO `attendance` VALUES (1,1,3,1,'2026-11-08','retardo',0,NULL,NULL,1,'2026-11-08 19:04:11',7,NULL,NULL,NULL,'Había tráfico',7,'2026-11-08 19:03:28'),(9,5,1,1,'2026-11-09','ausente_justificado',1,'whatsapp','2026-11-09 10:05:29',0,NULL,NULL,NULL,NULL,NULL,NULL,7,'2026-11-09 16:00:49'),(11,5,1,1,'2026-11-08','retardo',0,NULL,NULL,1,'2026-11-09 16:25:08',7,NULL,NULL,NULL,NULL,7,'2026-11-09 16:05:16'),(13,4,1,1,'2026-11-18','presente',0,NULL,NULL,0,NULL,NULL,NULL,NULL,NULL,NULL,3,'2026-11-18 22:45:56'),(14,5,1,1,'2026-11-18','presente',0,NULL,NULL,0,NULL,NULL,NULL,NULL,NULL,NULL,3,'2026-11-18 22:45:59'),(15,4,1,1,'2026-12-05','presente',0,NULL,NULL,0,NULL,NULL,NULL,NULL,NULL,NULL,3,'2026-12-05 21:10:25');
/*!40000 ALTER TABLE `attendance` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `audit_logs`
--

DROP TABLE IF EXISTS `audit_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `audit_logs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `action_type` varchar(50) NOT NULL,
  `entity_type` varchar(50) NOT NULL,
  `entity_id` int DEFAULT NULL,
  `description` text NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_date` (`created_at`),
  KEY `idx_user` (`user_id`),
  CONSTRAINT `audit_logs_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `audit_logs`
--

LOCK TABLES `audit_logs` WRITE;
/*!40000 ALTER TABLE `audit_logs` DISABLE KEYS */;
/*!40000 ALTER TABLE `audit_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `authorized_persons`
--

DROP TABLE IF EXISTS `authorized_persons`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `authorized_persons` (
  `id` int NOT NULL AUTO_INCREMENT,
  `child_id` int NOT NULL,
  `full_name` varchar(120) NOT NULL,
  `relationship` varchar(60) NOT NULL,
  `phone` varchar(30) NOT NULL,
  `id_number` varchar(40) DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_auth_child` (`child_id`),
  CONSTRAINT `fk_auth_child` FOREIGN KEY (`child_id`) REFERENCES `children` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `authorized_persons`
--

LOCK TABLES `authorized_persons` WRITE;
/*!40000 ALTER TABLE `authorized_persons` DISABLE KEYS */;
INSERT INTO `authorized_persons` VALUES (1,1,'a','a','1234567890',NULL,1,'2026-10-22 16:09:43'),(2,1,'aa','a','a',NULL,0,'2026-10-22 16:38:52'),(3,4,'Padre','padre','1234567890',NULL,1,'2026-11-19 01:00:56'),(4,5,'Madre','madre','1234567890',NULL,1,'2026-11-19 01:14:11'),(5,4,'Madre','Madre','1234567890',NULL,1,'2026-11-19 15:39:41');
/*!40000 ALTER TABLE `authorized_persons` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `checkin_injuries`
--

DROP TABLE IF EXISTS `checkin_injuries`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `checkin_injuries` (
  `id` int NOT NULL AUTO_INCREMENT,
  `checkin_id` int NOT NULL,
  `body_zone` varchar(80) NOT NULL,
  `injury_type` varchar(80) NOT NULL,
  `severity` enum('leve','moderada','grave') NOT NULL DEFAULT 'leve',
  `description` text,
  `photo_url` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `checkin_id` (`checkin_id`),
  CONSTRAINT `checkin_injuries_ibfk_1` FOREIGN KEY (`checkin_id`) REFERENCES `checkins` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `checkin_injuries`
--

LOCK TABLES `checkin_injuries` WRITE;
/*!40000 ALTER TABLE `checkin_injuries` DISABLE KEYS */;
/*!40000 ALTER TABLE `checkin_injuries` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `checkin_supplies`
--

DROP TABLE IF EXISTS `checkin_supplies`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `checkin_supplies` (
  `id` int NOT NULL AUTO_INCREMENT,
  `checkin_id` int NOT NULL,
  `supply_type_id` int NOT NULL,
  `quantity_delivered` int NOT NULL DEFAULT '0',
  `is_sufficient` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `checkin_id` (`checkin_id`),
  KEY `supply_type_id` (`supply_type_id`),
  CONSTRAINT `checkin_supplies_ibfk_1` FOREIGN KEY (`checkin_id`) REFERENCES `checkins` (`id`) ON DELETE CASCADE,
  CONSTRAINT `checkin_supplies_ibfk_2` FOREIGN KEY (`supply_type_id`) REFERENCES `supply_types` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=75 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `checkin_supplies`
--

LOCK TABLES `checkin_supplies` WRITE;
/*!40000 ALTER TABLE `checkin_supplies` DISABLE KEYS */;
INSERT INTO `checkin_supplies` VALUES (13,7,1,6,1),(14,7,3,4,1),(15,8,1,6,1),(16,8,3,4,1),(17,9,1,2,1),(18,11,1,2,1),(19,12,1,2,1),(20,13,1,2,1),(21,15,1,2,1),(22,16,1,2,1),(73,67,1,2,1),(74,73,1,2,1);
/*!40000 ALTER TABLE `checkin_supplies` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `checkins`
--

DROP TABLE IF EXISTS `checkins`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `checkins` (
  `id` int NOT NULL AUTO_INCREMENT,
  `child_id` int NOT NULL,
  `checked_in_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `checked_in_by` int NOT NULL,
  `dropped_off_by` varchar(120) NOT NULL,
  `dropped_off_relationship` varchar(60) NOT NULL,
  `dropped_off_id_number` varchar(60) DEFAULT NULL,
  `age_months_at_checkin` int NOT NULL,
  `status` enum('recibido','rechazado') NOT NULL DEFAULT 'recibido',
  `rejection_reason` varchar(255) DEFAULT NULL,
  `has_visible_injuries` tinyint(1) NOT NULL DEFAULT '0',
  `injuries_notes` text,
  `checked_out_at` datetime DEFAULT NULL,
  `checked_out_by` int DEFAULT NULL,
  `picked_up_by` varchar(120) DEFAULT NULL,
  `pickup_method` enum('manual','nfc','huella','qr','otro') NOT NULL DEFAULT 'manual',
  `pickup_token` varchar(120) DEFAULT NULL,
  `pickup_authorized` tinyint(1) NOT NULL DEFAULT '0',
  `pickup_authorized_person_id` int DEFAULT NULL,
  `notes` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `checked_in_by` (`checked_in_by`),
  KEY `idx_child_date` (`child_id`,`checked_in_at`),
  KEY `pickup_authorized_person_id` (`pickup_authorized_person_id`),
  CONSTRAINT `checkins_ibfk_1` FOREIGN KEY (`child_id`) REFERENCES `children` (`id`),
  CONSTRAINT `checkins_ibfk_2` FOREIGN KEY (`checked_in_by`) REFERENCES `users` (`id`),
  CONSTRAINT `checkins_ibfk_3` FOREIGN KEY (`pickup_authorized_person_id`) REFERENCES `authorized_persons` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=74 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `checkins`
--

LOCK TABLES `checkins` WRITE;
/*!40000 ALTER TABLE `checkins` DISABLE KEYS */;
INSERT INTO `checkins` VALUES (7,1,'2026-11-08 23:11:06',7,'Mierv','mierv',NULL,1,'recibido',NULL,0,NULL,NULL,NULL,NULL,'manual',NULL,0,NULL,NULL,'2026-11-08 23:11:06'),(8,1,'2026-11-08 23:11:41',7,'mierv','mierv',NULL,1,'recibido',NULL,0,NULL,NULL,NULL,NULL,'manual',NULL,0,NULL,NULL,'2026-11-08 23:11:41'),(9,4,'2026-11-19 00:45:30',7,'A','a',NULL,4,'recibido',NULL,0,NULL,'2026-11-19 01:04:22',7,'Padre','manual',NULL,0,NULL,NULL,'2026-11-19 00:45:30'),(10,5,'2026-11-19 01:13:49',7,'Madre','madre',NULL,4,'recibido',NULL,0,NULL,'2026-11-19 01:15:34',7,'Madre','manual',NULL,0,NULL,NULL,'2026-11-19 01:13:49'),(11,4,'2026-11-19 15:38:21',7,'Zael','Conocido',NULL,4,'recibido',NULL,0,NULL,'2026-12-05 20:12:02',7,'Madre','manual',NULL,0,NULL,NULL,'2026-11-19 15:38:21'),(12,4,'2026-11-23 01:50:58',7,'Madre','madre',NULL,4,'recibido',NULL,0,NULL,'2026-12-05 20:08:04',7,'Madre','manual',NULL,0,NULL,NULL,'2026-11-23 01:50:58'),(13,4,'2026-11-23 01:51:05',7,'Madre','madre',NULL,4,'recibido',NULL,0,NULL,'2026-11-23 01:51:22',7,'Madre','manual',NULL,0,NULL,NULL,'2026-11-23 01:51:05'),(14,5,'2026-11-23 01:51:55',7,'Padre','padre',NULL,4,'recibido',NULL,0,NULL,'2026-11-23 01:52:51',7,'Madre','manual',NULL,0,NULL,NULL,'2026-11-23 01:51:55'),(15,4,'2026-11-23 15:27:02',7,'Madre','madre',NULL,4,'recibido',NULL,0,NULL,'2026-12-05 20:07:31',7,'Madre','manual',NULL,0,NULL,NULL,'2026-11-23 15:27:02'),(16,4,'2026-12-05 00:48:31',7,'Madre','madre',NULL,4,'recibido',NULL,0,NULL,'2026-12-05 00:48:35',7,'Madre','manual',NULL,0,NULL,NULL,'2026-12-05 00:48:31'),(67,4,'2026-12-05 18:53:10',7,'Madre','Mader',NULL,4,'recibido',NULL,0,NULL,'2026-12-05 20:04:56',7,'Madre','manual',NULL,0,NULL,NULL,'2026-12-05 18:53:10'),(68,5,'2026-12-05 18:57:32',7,'Madre','Familiar',NULL,4,'recibido',NULL,0,NULL,'2026-12-05 19:12:26',7,'Madre','manual',NULL,0,NULL,NULL,'2026-12-05 18:57:32'),(69,5,'2026-12-05 19:12:53',7,'Madre','Familiar',NULL,4,'recibido',NULL,0,NULL,'2026-12-05 20:15:49',7,'Madre','manual',NULL,0,NULL,NULL,'2026-12-05 19:12:53'),(70,5,'2026-12-05 20:20:46',7,'Madre','Familiar',NULL,4,'recibido',NULL,0,NULL,'2026-12-05 20:26:19',7,'Madre','manual',NULL,0,NULL,NULL,'2026-12-05 20:20:46'),(71,5,'2026-12-05 20:31:18',7,'madre','Familiar',NULL,4,'recibido',NULL,0,NULL,'2026-12-05 20:31:24',7,'madre','manual',NULL,0,NULL,NULL,'2026-12-05 20:31:18'),(72,5,'2026-12-05 20:48:02',7,'Mierv','Familiar',NULL,4,'recibido',NULL,0,NULL,'2026-12-05 20:48:14',7,'madre','manual',NULL,0,NULL,NULL,'2026-12-05 20:48:02'),(73,4,'2026-12-05 21:07:08',7,'Madre','Madre',NULL,4,'recibido',NULL,0,NULL,'2026-12-05 23:51:56',7,'Madre','manual',NULL,0,NULL,NULL,'2026-12-05 21:07:08');
/*!40000 ALTER TABLE `checkins` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `child_diet_restrictions`
--

DROP TABLE IF EXISTS `child_diet_restrictions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `child_diet_restrictions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `child_id` int NOT NULL,
  `restriction_type` varchar(120) NOT NULL,
  `description` text NOT NULL,
  `substitute` varchar(255) DEFAULT NULL,
  `prescription_ref` varchar(100) NOT NULL,
  `prescription_date` date NOT NULL,
  `valid_from` date NOT NULL,
  `valid_to` date NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_by` int NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `created_by` (`created_by`),
  KEY `idx_child_active` (`child_id`,`is_active`),
  KEY `idx_validity` (`valid_from`,`valid_to`),
  CONSTRAINT `child_diet_restrictions_ibfk_1` FOREIGN KEY (`child_id`) REFERENCES `children` (`id`) ON DELETE CASCADE,
  CONSTRAINT `child_diet_restrictions_ibfk_2` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `child_diet_restrictions`
--

LOCK TABLES `child_diet_restrictions` WRITE;
/*!40000 ALTER TABLE `child_diet_restrictions` DISABLE KEYS */;
INSERT INTO `child_diet_restrictions` VALUES (1,4,'Leche','No puede tomarla por el medicamento',NULL,'1121','2026-11-08','2026-11-05','2026-11-09',1,7,'2026-11-08 20:02:24');
/*!40000 ALTER TABLE `child_diet_restrictions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `child_discharges`
--

DROP TABLE IF EXISTS `child_discharges`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `child_discharges` (
  `id` int NOT NULL AUTO_INCREMENT,
  `child_id` int NOT NULL,
  `reason` text NOT NULL,
  `discharged_by` int NOT NULL,
  `discharged_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_discharge_child` (`child_id`),
  KEY `fk_discharge_user` (`discharged_by`),
  CONSTRAINT `fk_discharge_child` FOREIGN KEY (`child_id`) REFERENCES `children` (`id`),
  CONSTRAINT `fk_discharge_user` FOREIGN KEY (`discharged_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `child_discharges`
--

LOCK TABLES `child_discharges` WRITE;
/*!40000 ALTER TABLE `child_discharges` DISABLE KEYS */;
INSERT INTO `child_discharges` VALUES (1,2,'No',7,'2026-11-05 16:01:21'),(2,3,'a',7,'2026-11-08 19:13:13');
/*!40000 ALTER TABLE `child_discharges` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `child_supplies`
--

DROP TABLE IF EXISTS `child_supplies`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `child_supplies` (
  `id` int NOT NULL AUTO_INCREMENT,
  `child_id` int NOT NULL,
  `supply_type_id` int NOT NULL,
  `quantity_required` int NOT NULL DEFAULT '1',
  `notes` varchar(255) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_child_supply` (`child_id`,`supply_type_id`),
  KEY `supply_type_id` (`supply_type_id`),
  CONSTRAINT `child_supplies_ibfk_1` FOREIGN KEY (`child_id`) REFERENCES `children` (`id`),
  CONSTRAINT `child_supplies_ibfk_2` FOREIGN KEY (`supply_type_id`) REFERENCES `supply_types` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `child_supplies`
--

LOCK TABLES `child_supplies` WRITE;
/*!40000 ALTER TABLE `child_supplies` DISABLE KEYS */;
INSERT INTO `child_supplies` VALUES (1,1,1,6,NULL,1,'2026-11-04 23:29:49'),(4,1,3,4,NULL,1,'2026-11-05 01:06:34'),(5,4,1,2,NULL,1,'2026-11-08 19:47:32');
/*!40000 ALTER TABLE `child_supplies` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `children`
--

DROP TABLE IF EXISTS `children`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `children` (
  `id` int NOT NULL AUTO_INCREMENT,
  `first_name` varchar(80) NOT NULL,
  `last_name` varchar(80) NOT NULL,
  `birth_date` date NOT NULL,
  `gender` enum('M','F') NOT NULL,
  `allergies` text,
  `medical_notes` text,
  `status` enum('activo','baja') NOT NULL DEFAULT 'activo',
  `created_by` int NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_child_creator` (`created_by`),
  CONSTRAINT `fk_child_creator` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `children`
--

LOCK TABLES `children` WRITE;
/*!40000 ALTER TABLE `children` DISABLE KEYS */;
INSERT INTO `children` VALUES (1,'a','a','2026-10-01','M',NULL,NULL,'activo',7,'2026-10-21 21:42:42'),(2,'aaaaa','aa','2026-09-08','M',NULL,NULL,'baja',7,'2026-10-22 16:49:54'),(3,'Naoteba','Torumak','2026-11-01','M',NULL,NULL,'baja',7,'2026-11-08 19:11:39'),(4,'Enfreid','A','2026-07-17','M',NULL,NULL,'activo',7,'2026-11-08 19:11:41'),(5,'Naoteba','Torumak','2026-07-17','M',NULL,NULL,'activo',7,'2026-11-08 19:13:56');
/*!40000 ALTER TABLE `children` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `classroom_change_requests`
--

DROP TABLE IF EXISTS `classroom_change_requests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `classroom_change_requests` (
  `id` int NOT NULL AUTO_INCREMENT,
  `child_id` int NOT NULL,
  `from_classroom_id` int DEFAULT NULL,
  `to_classroom_id` int NOT NULL,
  `requested_by` int NOT NULL,
  `reason` varchar(255) NOT NULL,
  `status` enum('pendiente','aprobada','rechazada') NOT NULL DEFAULT 'pendiente',
  `reviewed_by` int DEFAULT NULL,
  `reviewed_at` datetime DEFAULT NULL,
  `rejection_reason` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `from_classroom_id` (`from_classroom_id`),
  KEY `to_classroom_id` (`to_classroom_id`),
  KEY `requested_by` (`requested_by`),
  KEY `reviewed_by` (`reviewed_by`),
  KEY `idx_status` (`status`),
  KEY `idx_child` (`child_id`),
  CONSTRAINT `classroom_change_requests_ibfk_1` FOREIGN KEY (`child_id`) REFERENCES `children` (`id`),
  CONSTRAINT `classroom_change_requests_ibfk_2` FOREIGN KEY (`from_classroom_id`) REFERENCES `classrooms` (`id`),
  CONSTRAINT `classroom_change_requests_ibfk_3` FOREIGN KEY (`to_classroom_id`) REFERENCES `classrooms` (`id`),
  CONSTRAINT `classroom_change_requests_ibfk_4` FOREIGN KEY (`requested_by`) REFERENCES `users` (`id`),
  CONSTRAINT `classroom_change_requests_ibfk_5` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=56 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `classroom_change_requests`
--

LOCK TABLES `classroom_change_requests` WRITE;
/*!40000 ALTER TABLE `classroom_change_requests` DISABLE KEYS */;
INSERT INTO `classroom_change_requests` VALUES (1,1,NULL,1,7,'Ey','aprobada',7,'2026-11-05 00:47:16',NULL,'2026-11-05 00:46:57'),(2,1,1,3,7,'Ey','aprobada',7,'2026-11-08 19:02:53',NULL,'2026-11-08 19:02:42'),(3,5,1,3,7,'aa','aprobada',7,'2026-12-04 23:56:37',NULL,'2026-11-23 01:52:26'),(4,4,3,1,3,'a','rechazada',7,'2026-12-05 00:47:00','No puede','2026-12-05 00:24:09'),(5,4,3,1,3,'Ey','rechazada',7,'2026-12-05 00:51:02','No puede','2026-12-05 00:50:46'),(55,4,3,1,7,'ey','aprobada',7,'2026-12-05 21:09:58',NULL,'2026-12-05 21:09:47');
/*!40000 ALTER TABLE `classroom_change_requests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `classroom_students`
--

DROP TABLE IF EXISTS `classroom_students`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `classroom_students` (
  `id` int NOT NULL AUTO_INCREMENT,
  `classroom_id` int NOT NULL,
  `child_id` int NOT NULL,
  `assigned_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `unassigned_at` datetime DEFAULT NULL,
  `assigned_by` int NOT NULL,
  `notes` varchar(255) DEFAULT NULL,
  `active_child_id` int GENERATED ALWAYS AS ((case when (`unassigned_at` is null) then `child_id` else NULL end)) STORED,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_child_active` (`child_id`,`unassigned_at`),
  UNIQUE KEY `uq_child_only_one_active` (`active_child_id`),
  KEY `assigned_by` (`assigned_by`),
  KEY `idx_classroom_active` (`classroom_id`,`unassigned_at`),
  CONSTRAINT `classroom_students_ibfk_1` FOREIGN KEY (`classroom_id`) REFERENCES `classrooms` (`id`),
  CONSTRAINT `classroom_students_ibfk_2` FOREIGN KEY (`child_id`) REFERENCES `children` (`id`),
  CONSTRAINT `classroom_students_ibfk_3` FOREIGN KEY (`assigned_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=109 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `classroom_students`
--

LOCK TABLES `classroom_students` WRITE;
/*!40000 ALTER TABLE `classroom_students` DISABLE KEYS */;
INSERT INTO `classroom_students` (`id`, `classroom_id`, `child_id`, `assigned_at`, `unassigned_at`, `assigned_by`, `notes`) VALUES (1,1,1,'2026-11-05 00:47:16','2026-11-05 16:49:12',7,'Cambio aprobado (solicitud #1)'),(2,3,1,'2026-11-05 16:49:12','2026-11-05 16:49:20',7,NULL),(3,1,1,'2026-11-05 16:49:21','2026-11-08 19:02:53',7,NULL),(53,3,1,'2026-11-08 19:02:53',NULL,7,'Cambio aprobado (solicitud #2)'),(54,3,4,'2026-11-08 19:12:05','2026-11-08 19:12:25',7,NULL),(55,1,4,'2026-11-08 19:12:25','2026-12-05 00:06:00',7,NULL),(56,1,5,'2026-11-08 19:14:11','2026-12-04 23:56:37',7,NULL),(57,3,5,'2026-12-04 23:56:37',NULL,7,'Cambio aprobado (solicitud #3)'),(58,3,4,'2026-12-05 00:06:00','2026-12-05 21:09:58',7,NULL),(108,1,4,'2026-12-05 21:09:58',NULL,7,'Cambio aprobado (solicitud #55)');
/*!40000 ALTER TABLE `classroom_students` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `classroom_supply_inventory`
--

DROP TABLE IF EXISTS `classroom_supply_inventory`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `classroom_supply_inventory` (
  `id` int NOT NULL AUTO_INCREMENT,
  `classroom_id` int NOT NULL,
  `supply_type_id` int NOT NULL,
  `quantity` int NOT NULL DEFAULT '0',
  `min_quantity` int NOT NULL DEFAULT '0',
  `last_alert_at` datetime DEFAULT NULL,
  `updated_by` int NOT NULL,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_classroom_supply` (`classroom_id`,`supply_type_id`),
  KEY `supply_type_id` (`supply_type_id`),
  KEY `updated_by` (`updated_by`),
  CONSTRAINT `classroom_supply_inventory_ibfk_1` FOREIGN KEY (`classroom_id`) REFERENCES `classrooms` (`id`) ON DELETE CASCADE,
  CONSTRAINT `classroom_supply_inventory_ibfk_2` FOREIGN KEY (`supply_type_id`) REFERENCES `supply_types` (`id`),
  CONSTRAINT `classroom_supply_inventory_ibfk_3` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `classroom_supply_inventory`
--

LOCK TABLES `classroom_supply_inventory` WRITE;
/*!40000 ALTER TABLE `classroom_supply_inventory` DISABLE KEYS */;
INSERT INTO `classroom_supply_inventory` VALUES (1,1,2,4,1,NULL,3,'2026-11-18 22:45:22'),(4,1,1,2,0,NULL,3,'2026-12-05 23:51:37');
/*!40000 ALTER TABLE `classroom_supply_inventory` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `classroom_teachers`
--

DROP TABLE IF EXISTS `classroom_teachers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `classroom_teachers` (
  `id` int NOT NULL AUTO_INCREMENT,
  `classroom_id` int NOT NULL,
  `user_id` int NOT NULL,
  `role` enum('encargado','auxiliar') NOT NULL DEFAULT 'auxiliar',
  `assigned_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `unassigned_at` datetime DEFAULT NULL,
  `assigned_by` int NOT NULL,
  `active_encargado_classroom_id` int GENERATED ALWAYS AS ((case when ((`unassigned_at` is null) and (`role` = _utf8mb4'encargado')) then `classroom_id` else NULL end)) STORED,
  `active_user_id` int GENERATED ALWAYS AS ((case when (`unassigned_at` is null) then `user_id` else NULL end)) STORED,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_one_encargado_active` (`active_encargado_classroom_id`),
  UNIQUE KEY `uq_user_only_one_active` (`active_user_id`),
  KEY `user_id` (`user_id`),
  KEY `assigned_by` (`assigned_by`),
  KEY `idx_classroom_active` (`classroom_id`,`unassigned_at`),
  KEY `idx_active_by_role` (`classroom_id`,`role`,`unassigned_at`),
  CONSTRAINT `classroom_teachers_ibfk_1` FOREIGN KEY (`classroom_id`) REFERENCES `classrooms` (`id`),
  CONSTRAINT `classroom_teachers_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `classroom_teachers_ibfk_3` FOREIGN KEY (`assigned_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `classroom_teachers`
--

LOCK TABLES `classroom_teachers` WRITE;
/*!40000 ALTER TABLE `classroom_teachers` DISABLE KEYS */;
INSERT INTO `classroom_teachers` (`id`, `classroom_id`, `user_id`, `role`, `assigned_at`, `unassigned_at`, `assigned_by`) VALUES (1,1,1,'encargado','2026-11-05 01:02:24','2026-11-05 01:02:43',7),(2,1,3,'encargado','2026-11-05 01:02:43','2026-11-05 01:03:02',7),(3,1,2,'encargado','2026-11-05 01:03:02','2026-11-05 01:03:08',7),(4,1,1,'encargado','2026-11-05 01:03:08','2026-11-08 19:06:51',7),(5,2,2,'encargado','2026-11-05 16:26:21',NULL,7),(6,3,4,'encargado','2026-11-08 19:06:23',NULL,7),(7,1,7,'encargado','2026-11-08 19:06:51',NULL,7),(8,1,3,'auxiliar','2026-11-08 19:07:01',NULL,7);
/*!40000 ALTER TABLE `classroom_teachers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `classrooms`
--

DROP TABLE IF EXISTS `classrooms`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `classrooms` (
  `id` int NOT NULL AUTO_INCREMENT,
  `code` varchar(40) NOT NULL,
  `name` varchar(80) NOT NULL,
  `age_category_id` int NOT NULL,
  `cycle_id` int NOT NULL,
  `capacity` int NOT NULL DEFAULT '10',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `notes` varchar(255) DEFAULT NULL,
  `created_by` int NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`),
  KEY `created_by` (`created_by`),
  KEY `idx_cycle` (`cycle_id`),
  KEY `idx_category` (`age_category_id`),
  CONSTRAINT `classrooms_ibfk_1` FOREIGN KEY (`age_category_id`) REFERENCES `age_categories` (`id`),
  CONSTRAINT `classrooms_ibfk_2` FOREIGN KEY (`cycle_id`) REFERENCES `school_cycles` (`id`),
  CONSTRAINT `classrooms_ibfk_3` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=105 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `classrooms`
--

LOCK TABLES `classrooms` WRITE;
/*!40000 ALTER TABLE `classrooms` DISABLE KEYS */;
INSERT INTO `classrooms` VALUES (1,'aa','a',1,1,10,1,NULL,7,'2026-11-05 00:03:12'),(2,'sf','as',2,1,10,1,NULL,7,'2026-11-05 00:59:01'),(3,'n','iu',1,1,10,1,NULL,7,'2026-11-05 16:49:00'),(54,'1','ABC',3,1,10,1,NULL,7,'2026-12-05 00:05:34');
/*!40000 ALTER TABLE `classrooms` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `daily_summary_pdfs`
--

DROP TABLE IF EXISTS `daily_summary_pdfs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `daily_summary_pdfs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `child_id` int NOT NULL,
  `checkin_id` int NOT NULL,
  `summary_date` date NOT NULL,
  `status` enum('pendiente','generado','fallido') NOT NULL DEFAULT 'pendiente',
  `file_path` varchar(500) DEFAULT NULL,
  `file_size` int DEFAULT NULL,
  `error_message` varchar(500) DEFAULT NULL,
  `requested_by` int NOT NULL,
  `generated_at` datetime DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_checkin` (`checkin_id`),
  KEY `child_id` (`child_id`),
  KEY `requested_by` (`requested_by`),
  KEY `idx_status` (`status`),
  CONSTRAINT `daily_summary_pdfs_ibfk_1` FOREIGN KEY (`child_id`) REFERENCES `children` (`id`) ON DELETE CASCADE,
  CONSTRAINT `daily_summary_pdfs_ibfk_2` FOREIGN KEY (`checkin_id`) REFERENCES `checkins` (`id`) ON DELETE CASCADE,
  CONSTRAINT `daily_summary_pdfs_ibfk_3` FOREIGN KEY (`requested_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `daily_summary_pdfs`
--

LOCK TABLES `daily_summary_pdfs` WRITE;
/*!40000 ALTER TABLE `daily_summary_pdfs` DISABLE KEYS */;
INSERT INTO `daily_summary_pdfs` VALUES (1,4,67,'2026-12-06','generado','D:\\Documentos\\PlatformIO\\Sistemas de Información\\server\\storage\\pdfs\\resumen_4_2026-12-06_67.pdf',2450,NULL,7,'2026-12-05 20:04:57','2026-12-05 20:04:56'),(2,4,15,'2026-11-23','generado','D:\\Documentos\\PlatformIO\\Sistemas de Información\\server\\storage\\pdfs\\resumen_4_2026-11-23_15.pdf',3074,NULL,7,'2026-12-05 20:07:31','2026-12-05 20:07:31'),(3,4,12,'2026-11-23','generado','D:\\Documentos\\PlatformIO\\Sistemas de Información\\server\\storage\\pdfs\\resumen_4_2026-11-23_12.pdf',3073,NULL,7,'2026-12-05 20:08:04','2026-12-05 20:08:04'),(4,4,11,'2026-11-19','generado','D:\\Documentos\\PlatformIO\\Sistemas de Información\\server\\storage\\pdfs\\resumen_4_2026-11-19_11.pdf',3509,NULL,7,'2026-12-05 20:12:02','2026-12-05 20:12:02'),(5,5,69,'2026-12-06','generado','D:\\Documentos\\PlatformIO\\Sistemas de Información\\server\\storage\\pdfs\\resumen_5_2026-12-06_69.pdf',2475,NULL,7,'2026-12-05 20:15:49','2026-12-05 20:15:49'),(6,5,70,'2026-12-06','generado','D:\\Documentos\\PlatformIO\\Sistemas de Información\\server\\storage\\pdfs\\resumen_5_2026-12-06_70.pdf',2475,NULL,7,'2026-12-05 20:26:20','2026-12-05 20:26:19'),(7,5,71,'2026-12-06','generado','D:\\Documentos\\PlatformIO\\Sistemas de Información\\server\\storage\\pdfs\\resumen_5_2026-12-06_71.pdf',2475,NULL,7,'2026-12-05 20:31:24','2026-12-05 20:31:24'),(8,5,72,'2026-12-06','generado','D:\\Documentos\\PlatformIO\\Sistemas de Información\\server\\storage\\pdfs\\resumen_5_2026-12-06_72.pdf',2475,NULL,7,'2026-12-05 20:48:14','2026-12-05 20:48:14'),(9,4,73,'2026-12-06','generado','D:\\Documentos\\PlatformIO\\Sistemas de Información\\server\\storage\\pdfs\\resumen_4_2026-12-06_73.pdf',2449,NULL,7,'2026-12-05 23:51:56','2026-12-05 23:51:56');
/*!40000 ALTER TABLE `daily_summary_pdfs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `incidents`
--

DROP TABLE IF EXISTS `incidents`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `incidents` (
  `id` int NOT NULL AUTO_INCREMENT,
  `child_id` int NOT NULL,
  `classroom_id` int DEFAULT NULL,
  `incident_date` date NOT NULL,
  `incident_time` time NOT NULL,
  `incident_type` enum('caida','golpe','mordida','rasguño','quemadura','atragantamiento','convulsion','otro') NOT NULL,
  `severity` enum('leve','moderada','grave') NOT NULL DEFAULT 'leve',
  `body_zone` varchar(80) DEFAULT NULL,
  `description` text NOT NULL,
  `reported_by` int NOT NULL,
  `witnesses` varchar(255) DEFAULT NULL,
  `first_aid_given` tinyint(1) NOT NULL DEFAULT '0',
  `first_aid_notes` text,
  `requires_canalization` tinyint(1) NOT NULL DEFAULT '0',
  `nursing_intervention_id` int DEFAULT NULL,
  `nursing_report_id` int DEFAULT NULL,
  `photo_url` varchar(255) DEFAULT NULL,
  `status` enum('abierto','atendido','canalizado','cerrado') NOT NULL DEFAULT 'abierto',
  `closed_at` datetime DEFAULT NULL,
  `closed_by` int DEFAULT NULL,
  `closure_notes` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `classroom_id` (`classroom_id`),
  KEY `reported_by` (`reported_by`),
  KEY `nursing_intervention_id` (`nursing_intervention_id`),
  KEY `nursing_report_id` (`nursing_report_id`),
  KEY `closed_by` (`closed_by`),
  KEY `idx_child_date` (`child_id`,`incident_date`),
  KEY `idx_status` (`status`),
  KEY `idx_severity` (`severity`),
  CONSTRAINT `incidents_ibfk_1` FOREIGN KEY (`child_id`) REFERENCES `children` (`id`) ON DELETE CASCADE,
  CONSTRAINT `incidents_ibfk_2` FOREIGN KEY (`classroom_id`) REFERENCES `classrooms` (`id`),
  CONSTRAINT `incidents_ibfk_3` FOREIGN KEY (`reported_by`) REFERENCES `users` (`id`),
  CONSTRAINT `incidents_ibfk_4` FOREIGN KEY (`nursing_intervention_id`) REFERENCES `nursing_interventions` (`id`) ON DELETE SET NULL,
  CONSTRAINT `incidents_ibfk_5` FOREIGN KEY (`nursing_report_id`) REFERENCES `nursing_reports` (`id`) ON DELETE SET NULL,
  CONSTRAINT `incidents_ibfk_6` FOREIGN KEY (`closed_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `incidents`
--

LOCK TABLES `incidents` WRITE;
/*!40000 ALTER TABLE `incidents` DISABLE KEYS */;
INSERT INTO `incidents` VALUES (1,4,1,'2026-11-18','16:18:00','caida','leve','Frente','Se cayó, pego y ey',7,'Su maestro',1,'Curita',1,NULL,NULL,NULL,'abierto',NULL,NULL,NULL,'2026-11-18 22:19:13');
/*!40000 ALTER TABLE `incidents` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `justifications`
--

DROP TABLE IF EXISTS `justifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `justifications` (
  `id` int NOT NULL AUTO_INCREMENT,
  `child_id` int NOT NULL,
  `cycle_id` int NOT NULL,
  `attendance_id` int DEFAULT NULL,
  `justification_date` date NOT NULL,
  `reason` text NOT NULL,
  `method` enum('medica','familiar','institucional') NOT NULL,
  `document_url` varchar(255) DEFAULT NULL,
  `valid_from` date DEFAULT NULL,
  `valid_to` date DEFAULT NULL,
  `status` enum('pendiente','aprobada','rechazada') NOT NULL DEFAULT 'pendiente',
  `reviewed_by` int DEFAULT NULL,
  `reviewed_at` datetime DEFAULT NULL,
  `rejection_reason` varchar(255) DEFAULT NULL,
  `created_by` int NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `cycle_id` (`cycle_id`),
  KEY `attendance_id` (`attendance_id`),
  KEY `reviewed_by` (`reviewed_by`),
  KEY `created_by` (`created_by`),
  KEY `idx_child_cycle` (`child_id`,`cycle_id`),
  KEY `idx_status` (`status`),
  CONSTRAINT `justifications_ibfk_1` FOREIGN KEY (`child_id`) REFERENCES `children` (`id`) ON DELETE CASCADE,
  CONSTRAINT `justifications_ibfk_2` FOREIGN KEY (`cycle_id`) REFERENCES `school_cycles` (`id`),
  CONSTRAINT `justifications_ibfk_3` FOREIGN KEY (`attendance_id`) REFERENCES `attendance` (`id`) ON DELETE SET NULL,
  CONSTRAINT `justifications_ibfk_4` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`),
  CONSTRAINT `justifications_ibfk_5` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `justifications`
--

LOCK TABLES `justifications` WRITE;
/*!40000 ALTER TABLE `justifications` DISABLE KEYS */;
INSERT INTO `justifications` VALUES (1,1,1,NULL,'2026-11-08','Motivos familiare','familiar',NULL,NULL,NULL,'aprobada',7,'2026-11-08 19:05:32',NULL,7,'2026-11-08 19:05:21'),(2,4,1,NULL,'2026-11-08','A','medica','1231','2026-11-08','2026-11-09','pendiente',NULL,NULL,NULL,3,'2026-11-08 20:00:19'),(3,4,1,NULL,'2026-11-09','Casa','familiar',NULL,'2026-11-09','2026-11-10','aprobada',7,'2026-11-18 22:17:55',NULL,7,'2026-11-09 16:23:58'),(4,4,1,NULL,'2026-11-18','Se pegó','medica',NULL,'2026-11-18','2026-12-05','aprobada',7,'2026-11-18 22:41:57',NULL,7,'2026-11-18 22:26:27');
/*!40000 ALTER TABLE `justifications` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'IGNORE_SPACE,ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`%`*/ /*!50003 TRIGGER `trg_justification_limit` BEFORE INSERT ON `justifications` FOR EACH ROW BEGIN
  DECLARE max_allowed INT;
  DECLARE current_count INT;

  SELECT max_justifications_per_year INTO max_allowed
  FROM school_cycles WHERE id = NEW.cycle_id;

  SELECT COUNT(*) INTO current_count
  FROM justifications
  WHERE child_id = NEW.child_id
    AND cycle_id = NEW.cycle_id
    AND status = 'aprobada';

  IF current_count >= max_allowed THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Límite de justificantes alcanzado para este ciclo';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `meal_records`
--

DROP TABLE IF EXISTS `meal_records`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `meal_records` (
  `id` int NOT NULL AUTO_INCREMENT,
  `child_id` int NOT NULL,
  `classroom_id` int DEFAULT NULL,
  `cycle_id` int NOT NULL,
  `meal_schedule_id` int NOT NULL,
  `meal_date` date NOT NULL,
  `ate` tinyint(1) NOT NULL DEFAULT '1',
  `ate_full` tinyint(1) NOT NULL DEFAULT '1',
  `asked_extra` tinyint(1) NOT NULL DEFAULT '0',
  `extra_served` tinyint(1) NOT NULL DEFAULT '0',
  `extra_quantity` int DEFAULT NULL,
  `diet_restriction_id` int DEFAULT NULL,
  `notes` text,
  `registered_by` int NOT NULL,
  `registered_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_child_meal` (`child_id`,`meal_schedule_id`,`meal_date`),
  KEY `cycle_id` (`cycle_id`),
  KEY `meal_schedule_id` (`meal_schedule_id`),
  KEY `diet_restriction_id` (`diet_restriction_id`),
  KEY `registered_by` (`registered_by`),
  KEY `idx_date` (`meal_date`),
  KEY `idx_classroom_date` (`classroom_id`,`meal_date`),
  CONSTRAINT `meal_records_ibfk_1` FOREIGN KEY (`child_id`) REFERENCES `children` (`id`) ON DELETE CASCADE,
  CONSTRAINT `meal_records_ibfk_2` FOREIGN KEY (`classroom_id`) REFERENCES `classrooms` (`id`),
  CONSTRAINT `meal_records_ibfk_3` FOREIGN KEY (`cycle_id`) REFERENCES `school_cycles` (`id`),
  CONSTRAINT `meal_records_ibfk_4` FOREIGN KEY (`meal_schedule_id`) REFERENCES `meal_schedules` (`id`),
  CONSTRAINT `meal_records_ibfk_5` FOREIGN KEY (`diet_restriction_id`) REFERENCES `child_diet_restrictions` (`id`) ON DELETE SET NULL,
  CONSTRAINT `meal_records_ibfk_6` FOREIGN KEY (`registered_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `meal_records`
--

LOCK TABLES `meal_records` WRITE;
/*!40000 ALTER TABLE `meal_records` DISABLE KEYS */;
INSERT INTO `meal_records` VALUES (1,4,1,1,1,'2026-11-08',1,1,1,1,1,NULL,NULL,3,'2026-11-08 19:43:08'),(2,4,1,1,1,'2026-11-02',1,1,0,1,NULL,NULL,'No quiso brócoli',3,'2026-11-08 19:46:30'),(5,5,1,1,1,'2026-11-09',0,0,0,0,NULL,NULL,NULL,7,'2026-11-09 16:08:21'),(6,5,1,1,2,'2026-11-09',1,1,1,1,3,NULL,'Ignoró el brócoli',7,'2026-11-09 16:17:04'),(7,5,1,1,1,'2026-11-19',1,1,1,1,2,NULL,NULL,7,'2026-11-19 01:14:28'),(8,5,1,1,2,'2026-11-19',1,1,1,1,2,NULL,NULL,7,'2026-11-19 01:14:37'),(9,5,1,1,3,'2026-11-19',1,1,1,1,2,NULL,NULL,7,'2026-11-19 01:14:41'),(10,5,1,1,1,'2026-11-23',1,1,0,0,NULL,NULL,NULL,7,'2026-11-23 01:52:08'),(11,4,1,1,1,'2026-11-23',1,1,0,0,NULL,NULL,NULL,7,'2026-11-23 15:34:45'),(12,4,1,1,2,'2026-11-23',1,1,1,1,2,NULL,'Omitió brócoli',7,'2026-11-23 15:35:03'),(13,4,1,1,1,'2026-12-05',1,1,0,0,NULL,NULL,NULL,3,'2026-12-05 23:51:05'),(14,4,1,1,2,'2026-12-05',0,0,0,0,NULL,NULL,NULL,3,'2026-12-05 23:51:12'),(15,4,1,1,3,'2026-12-05',1,1,1,1,1,NULL,NULL,3,'2026-12-05 23:51:24');
/*!40000 ALTER TABLE `meal_records` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `meal_schedules`
--

DROP TABLE IF EXISTS `meal_schedules`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `meal_schedules` (
  `id` int NOT NULL AUTO_INCREMENT,
  `age_category_id` int NOT NULL,
  `meal_code` varchar(40) NOT NULL,
  `meal_name` varchar(80) NOT NULL,
  `location` enum('cunero','comedor','sala') NOT NULL DEFAULT 'comedor',
  `start_time` time NOT NULL,
  `end_time` time NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `notes` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_meal_schedule` (`age_category_id`,`meal_code`),
  CONSTRAINT `meal_schedules_ibfk_1` FOREIGN KEY (`age_category_id`) REFERENCES `age_categories` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `meal_schedules`
--

LOCK TABLES `meal_schedules` WRITE;
/*!40000 ALTER TABLE `meal_schedules` DISABLE KEYS */;
INSERT INTO `meal_schedules` VALUES (1,1,'desayuno','Desayuno','cunero','09:00:00','09:30:00',1,NULL),(2,1,'colacion','Colación','cunero','11:30:00','11:45:00',1,NULL),(3,1,'comida','Comida','cunero','13:00:00','13:30:00',1,NULL),(4,2,'desayuno','Desayuno','comedor','08:30:00','09:15:00',1,NULL),(5,3,'desayuno','Desayuno','comedor','08:30:00','09:15:00',1,NULL),(6,4,'desayuno','Desayuno','comedor','08:30:00','09:15:00',1,NULL),(7,2,'colacion','Colación','comedor','11:00:00','11:30:00',1,NULL),(8,3,'colacion','Colación','comedor','11:00:00','11:30:00',1,NULL),(9,4,'colacion','Colación','comedor','11:00:00','11:30:00',1,NULL),(10,2,'comida','Comida','comedor','13:00:00','14:00:00',1,NULL),(11,3,'comida','Comida','comedor','13:00:00','14:00:00',1,NULL),(12,4,'comida','Comida','comedor','13:00:00','14:00:00',1,NULL);
/*!40000 ALTER TABLE `meal_schedules` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `medical_records`
--

DROP TABLE IF EXISTS `medical_records`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `medical_records` (
  `id` int NOT NULL AUTO_INCREMENT,
  `child_id` int NOT NULL,
  `blood_type` varchar(10) DEFAULT NULL,
  `allergies` text,
  `dietary_restrictions` text,
  `has_prescription` tinyint(1) DEFAULT '0',
  `prescription_ref` varchar(100) DEFAULT NULL,
  `prescription_valid_until` date DEFAULT NULL,
  `notes` text,
  PRIMARY KEY (`id`),
  KEY `child_id` (`child_id`),
  CONSTRAINT `medical_records_ibfk_1` FOREIGN KEY (`child_id`) REFERENCES `children` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `medical_records`
--

LOCK TABLES `medical_records` WRITE;
/*!40000 ALTER TABLE `medical_records` DISABLE KEYS */;
INSERT INTO `medical_records` VALUES (1,4,'','','',1,'123','2026-11-30',''),(2,3,'','','',1,'1234','2027-01-12',''),(3,5,'','','',1,'1233','2027-02-17','');
/*!40000 ALTER TABLE `medical_records` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `medication_doses`
--

DROP TABLE IF EXISTS `medication_doses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `medication_doses` (
  `id` int NOT NULL AUTO_INCREMENT,
  `medication_id` int NOT NULL,
  `child_id` int NOT NULL,
  `dose_date` date NOT NULL,
  `scheduled_time` time NOT NULL,
  `status` enum('pendiente','administrada','omitida','rechazada') NOT NULL DEFAULT 'pendiente',
  `administered_at` datetime DEFAULT NULL,
  `administered_by` int DEFAULT NULL,
  `notes` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_dose` (`medication_id`,`dose_date`,`scheduled_time`),
  KEY `administered_by` (`administered_by`),
  KEY `idx_child_date` (`child_id`,`dose_date`),
  KEY `idx_status` (`status`),
  CONSTRAINT `medication_doses_ibfk_1` FOREIGN KEY (`medication_id`) REFERENCES `medications` (`id`) ON DELETE CASCADE,
  CONSTRAINT `medication_doses_ibfk_2` FOREIGN KEY (`child_id`) REFERENCES `children` (`id`) ON DELETE CASCADE,
  CONSTRAINT `medication_doses_ibfk_3` FOREIGN KEY (`administered_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=25 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `medication_doses`
--

LOCK TABLES `medication_doses` WRITE;
/*!40000 ALTER TABLE `medication_doses` DISABLE KEYS */;
INSERT INTO `medication_doses` VALUES (6,9,4,'2026-11-08','00:00:08','administrada','2026-11-08 16:57:31',8,NULL,'2026-11-08 22:50:35'),(7,12,4,'2026-11-08','00:00:08','administrada','2026-11-08 16:58:15',8,NULL,'2026-11-08 22:54:43'),(8,12,4,'2026-11-09','00:00:08','pendiente',NULL,NULL,NULL,'2026-11-08 22:54:43'),(9,14,4,'2026-11-08','00:00:12','administrada','2026-11-08 16:58:09',8,NULL,'2026-11-08 22:56:12'),(10,14,4,'2026-11-09','00:00:12','pendiente',NULL,NULL,NULL,'2026-11-08 22:56:12'),(11,15,4,'2026-11-08','08:00:00','administrada','2026-11-08 16:57:22',8,NULL,'2026-11-08 22:57:10'),(12,15,4,'2026-11-08','14:00:00','administrada','2026-11-08 16:57:33',8,NULL,'2026-11-08 22:57:10'),(13,15,4,'2026-11-08','12:00:00','administrada','2026-11-08 16:58:01',8,NULL,'2026-11-08 22:57:10'),(14,15,4,'2026-11-09','08:00:00','pendiente',NULL,NULL,NULL,'2026-11-08 22:57:10'),(15,15,4,'2026-11-09','14:00:00','pendiente',NULL,NULL,NULL,'2026-11-08 22:57:10'),(16,15,4,'2026-11-09','12:00:00','pendiente',NULL,NULL,NULL,'2026-11-08 22:57:10'),(17,15,4,'2026-11-10','08:00:00','pendiente',NULL,NULL,NULL,'2026-11-08 22:57:10'),(18,15,4,'2026-11-10','14:00:00','pendiente',NULL,NULL,NULL,'2026-11-08 22:57:10'),(19,15,4,'2026-11-10','12:00:00','pendiente',NULL,NULL,NULL,'2026-11-08 22:57:10'),(20,16,4,'2026-11-18','08:00:00','rechazada',NULL,3,NULL,'2026-11-18 22:41:19'),(21,17,5,'2026-11-18','08:00:00','pendiente',NULL,NULL,NULL,'2026-11-18 22:52:06'),(22,18,4,'2026-11-19','08:00:00','pendiente',NULL,NULL,NULL,'2026-11-19 15:47:07'),(23,18,4,'2026-11-19','12:00:00','pendiente',NULL,NULL,NULL,'2026-11-19 15:47:07'),(24,18,4,'2026-11-19','14:00:00','pendiente',NULL,NULL,NULL,'2026-11-19 15:47:07');
/*!40000 ALTER TABLE `medication_doses` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `medication_events`
--

DROP TABLE IF EXISTS `medication_events`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `medication_events` (
  `id` int NOT NULL AUTO_INCREMENT,
  `dose_id` int NOT NULL,
  `child_id` int NOT NULL,
  `event_type` enum('vomito','rechazo','reaccion_adversa','somnolencia','fiebre','otro') NOT NULL,
  `severity` enum('leve','moderada','grave') NOT NULL DEFAULT 'leve',
  `description` text,
  `reported_to_nursing` tinyint(1) NOT NULL DEFAULT '0',
  `reported_at` datetime DEFAULT NULL,
  `reported_by` int DEFAULT NULL,
  `created_by` int NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `dose_id` (`dose_id`),
  KEY `reported_by` (`reported_by`),
  KEY `created_by` (`created_by`),
  KEY `idx_child` (`child_id`),
  KEY `idx_type` (`event_type`),
  CONSTRAINT `medication_events_ibfk_1` FOREIGN KEY (`dose_id`) REFERENCES `medication_doses` (`id`) ON DELETE CASCADE,
  CONSTRAINT `medication_events_ibfk_2` FOREIGN KEY (`child_id`) REFERENCES `children` (`id`) ON DELETE CASCADE,
  CONSTRAINT `medication_events_ibfk_3` FOREIGN KEY (`reported_by`) REFERENCES `users` (`id`),
  CONSTRAINT `medication_events_ibfk_4` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `medication_events`
--

LOCK TABLES `medication_events` WRITE;
/*!40000 ALTER TABLE `medication_events` DISABLE KEYS */;
INSERT INTO `medication_events` VALUES (3,9,4,'somnolencia','moderada',NULL,0,NULL,NULL,8,'2026-11-08 22:57:44'),(4,7,4,'vomito','leve',NULL,1,'2026-11-08 16:58:05',8,8,'2026-11-08 22:58:05'),(5,6,4,'vomito','moderada',NULL,1,'2026-11-09 10:20:22',7,7,'2026-11-09 16:20:22'),(6,20,4,'vomito','leve',NULL,1,'2026-11-18 16:42:25',7,7,'2026-11-18 22:42:24'),(7,21,5,'vomito','leve',NULL,1,'2026-11-18 16:52:14',8,8,'2026-11-18 22:52:14'),(8,22,4,'vomito','leve',NULL,1,'2026-11-19 09:47:14',7,7,'2026-11-19 15:47:14'),(9,23,4,'vomito','grave',NULL,1,'2026-11-19 09:47:33',7,7,'2026-11-19 15:47:32');
/*!40000 ALTER TABLE `medication_events` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `medications`
--

DROP TABLE IF EXISTS `medications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `medications` (
  `id` int NOT NULL AUTO_INCREMENT,
  `child_id` int NOT NULL,
  `name` varchar(100) NOT NULL,
  `prescription_ref` varchar(100) DEFAULT NULL,
  `dose` varchar(50) DEFAULT NULL,
  `dose_quantity` decimal(8,2) DEFAULT NULL,
  `dose_unit` varchar(20) DEFAULT NULL,
  `administration_route` varchar(40) DEFAULT NULL,
  `schedule` varchar(100) DEFAULT NULL,
  `times_per_day` int DEFAULT NULL,
  `schedule_times` varchar(255) DEFAULT NULL,
  `start_date` date DEFAULT NULL,
  `end_date` date DEFAULT NULL,
  `prescribed_by` varchar(120) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `notes` text,
  PRIMARY KEY (`id`),
  KEY `child_id` (`child_id`),
  CONSTRAINT `medications_ibfk_1` FOREIGN KEY (`child_id`) REFERENCES `children` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `medications`
--

LOCK TABLES `medications` WRITE;
/*!40000 ALTER TABLE `medications` DISABLE KEYS */;
INSERT INTO `medications` VALUES (4,4,'Cinarizina','123','5',5.00,'ml','oral',NULL,NULL,'Cada 4 horas','2026-11-07','2026-11-10',NULL,1,NULL),(5,4,'Cinarizina','12345','5',5.00,'ml','topica',NULL,4,'8 horas','2026-11-07','2026-11-09',NULL,1,NULL),(6,4,'Cinarizina','1234','5',10.00,'ml','oral',NULL,4,'Cada 8 horas','2026-11-07','2026-11-09',NULL,1,NULL),(7,4,'Flunarizina','123','5',10.00,'ml','oral',NULL,NULL,'8 horas','2026-11-08','2026-11-09',NULL,1,NULL),(8,4,'Cinarizina',NULL,'5',NULL,NULL,NULL,'8',NULL,NULL,'2026-11-02',NULL,NULL,1,NULL),(9,4,'5','123','5',10.00,'ml','oral',NULL,4,'8','2026-11-08',NULL,NULL,1,NULL),(10,4,'Cinarzina','123','5ml',10.00,'ml','oral',NULL,NULL,'8 horas','2026-11-07','2026-11-09',NULL,1,NULL),(11,4,'Flunaaarizina','123','5',100.00,'ml','oral',NULL,NULL,'8 horas','2026-11-08',NULL,NULL,1,NULL),(12,4,'flunaaaaarzinia','1234','5',10.00,'ml','oral',NULL,2,'8','2026-11-08','2026-11-09',NULL,1,NULL),(13,4,'Difenidol','1234','5 ml',10.00,'ml','oral',NULL,10,'Cada 8 horas','2026-11-08','2026-11-10',NULL,1,NULL),(14,4,'Difenidol','1234','4',10.00,'ml','oral',NULL,12,'12','2026-11-08','2026-11-09',NULL,1,NULL),(15,4,'Difeeenidol','1255','5ml',10.00,'ml','oral',NULL,333,'8:00, 14:00, 12:00','2026-11-08','2026-11-10',NULL,1,NULL),(16,4,'Cinarizina','123','10',2.00,'ml','oral',NULL,NULL,'08:00','2026-11-18',NULL,NULL,1,NULL),(17,5,'Cinarizina','1234','4',4.00,'ml','oral',NULL,NULL,'08:00','2026-11-18',NULL,NULL,1,NULL),(18,4,'Cinarizina','122','5',22.00,'ml','oral',NULL,NULL,'8:00, 12:00, 14:00','2026-11-19',NULL,NULL,1,NULL);
/*!40000 ALTER TABLE `medications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `nursing_interventions`
--

DROP TABLE IF EXISTS `nursing_interventions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `nursing_interventions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `child_id` int NOT NULL,
  `classroom_id` int DEFAULT NULL,
  `intervention_date` date NOT NULL,
  `intervention_time` time NOT NULL,
  `category` enum('curacion','frio_calor','medicamento_botiquin','sintomatico','otro') NOT NULL,
  `description` text NOT NULL,
  `product_name` varchar(120) DEFAULT NULL,
  `dose` varchar(80) DEFAULT NULL,
  `administered_by` int NOT NULL,
  `parents_notified` tinyint(1) NOT NULL DEFAULT '0',
  `parents_notified_at` datetime DEFAULT NULL,
  `notes` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `classroom_id` (`classroom_id`),
  KEY `administered_by` (`administered_by`),
  KEY `idx_child_date` (`child_id`,`intervention_date`),
  KEY `idx_date` (`intervention_date`),
  CONSTRAINT `nursing_interventions_ibfk_1` FOREIGN KEY (`child_id`) REFERENCES `children` (`id`) ON DELETE CASCADE,
  CONSTRAINT `nursing_interventions_ibfk_2` FOREIGN KEY (`classroom_id`) REFERENCES `classrooms` (`id`),
  CONSTRAINT `nursing_interventions_ibfk_3` FOREIGN KEY (`administered_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nursing_interventions`
--

LOCK TABLES `nursing_interventions` WRITE;
/*!40000 ALTER TABLE `nursing_interventions` DISABLE KEYS */;
INSERT INTO `nursing_interventions` VALUES (1,4,1,'2026-11-18','16:17:00','curacion','Se colocó curita en rodilla',NULL,NULL,7,1,'2026-11-18 16:18:17','Se cayó','2026-11-18 22:18:16'),(2,4,1,'2026-11-18','17:22:00','otro','Toma de peso y talla',NULL,NULL,7,0,NULL,NULL,'2026-11-18 23:22:51'),(3,4,1,'2026-11-23','09:27:00','curacion','se cayó',NULL,NULL,7,0,NULL,NULL,'2026-11-23 15:41:50');
/*!40000 ALTER TABLE `nursing_interventions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `nursing_reports`
--

DROP TABLE IF EXISTS `nursing_reports`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `nursing_reports` (
  `id` int NOT NULL AUTO_INCREMENT,
  `child_id` int NOT NULL,
  `classroom_id` int DEFAULT NULL,
  `source` enum('cuidador','medicamento','otro') NOT NULL DEFAULT 'cuidador',
  `medication_event_id` int DEFAULT NULL,
  `incident_id` int DEFAULT NULL,
  `symptoms` text NOT NULL,
  `severity` enum('leve','moderada','grave') NOT NULL DEFAULT 'leve',
  `status` enum('pendiente','atendido','derivado_a_padres') NOT NULL DEFAULT 'pendiente',
  `attended_by` int DEFAULT NULL,
  `attended_at` datetime DEFAULT NULL,
  `attention_notes` text,
  `parents_notified` tinyint(1) NOT NULL DEFAULT '0',
  `parents_notified_at` datetime DEFAULT NULL,
  `parents_pickup_required` tinyint(1) NOT NULL DEFAULT '0',
  `canalization_type` enum('llamada_padres','salida_anticipada','traslado_medico','ambulancia') DEFAULT NULL,
  `canalization_notes` text,
  `canalized_at` datetime DEFAULT NULL,
  `created_by` int NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `classroom_id` (`classroom_id`),
  KEY `medication_event_id` (`medication_event_id`),
  KEY `attended_by` (`attended_by`),
  KEY `created_by` (`created_by`),
  KEY `idx_status` (`status`),
  KEY `idx_child` (`child_id`),
  KEY `incident_id` (`incident_id`),
  CONSTRAINT `nursing_reports_ibfk_1` FOREIGN KEY (`child_id`) REFERENCES `children` (`id`) ON DELETE CASCADE,
  CONSTRAINT `nursing_reports_ibfk_2` FOREIGN KEY (`classroom_id`) REFERENCES `classrooms` (`id`),
  CONSTRAINT `nursing_reports_ibfk_3` FOREIGN KEY (`medication_event_id`) REFERENCES `medication_events` (`id`) ON DELETE SET NULL,
  CONSTRAINT `nursing_reports_ibfk_4` FOREIGN KEY (`attended_by`) REFERENCES `users` (`id`),
  CONSTRAINT `nursing_reports_ibfk_5` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`),
  CONSTRAINT `nursing_reports_ibfk_6` FOREIGN KEY (`incident_id`) REFERENCES `incidents` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nursing_reports`
--

LOCK TABLES `nursing_reports` WRITE;
/*!40000 ALTER TABLE `nursing_reports` DISABLE KEYS */;
INSERT INTO `nursing_reports` VALUES (1,4,1,'medicamento',4,NULL,'Evento adverso (vomito): sin descripción','leve','derivado_a_padres',7,'2026-11-18 22:43:00',NULL,1,'2026-11-18 16:43:01',0,'traslado_medico',NULL,'2026-11-18 16:43:01',8,'2026-11-08 22:58:05'),(2,4,1,'medicamento',5,NULL,'Evento adverso (vomito): sin descripción','moderada','derivado_a_padres',7,'2026-11-18 22:16:42','Vomitó',1,'2026-11-18 16:16:42',1,'llamada_padres','Vomitó','2026-11-18 16:16:42',7,'2026-11-09 16:20:22'),(3,4,1,'medicamento',6,NULL,'Evento adverso (vomito): sin descripción','leve','derivado_a_padres',7,'2026-11-18 22:42:41','Se solicita que los padres recojan al menor',1,'2026-11-18 16:42:42',1,NULL,NULL,NULL,7,'2026-11-18 22:42:24'),(4,5,1,'medicamento',7,NULL,'Evento adverso (vomito): sin descripción','leve','atendido',8,'2026-11-18 22:53:00','Atendido en enfermería',0,NULL,0,NULL,NULL,NULL,8,'2026-11-18 22:52:14'),(5,4,1,'medicamento',8,NULL,'Evento adverso (vomito): sin descripción','leve','pendiente',NULL,NULL,NULL,0,NULL,0,NULL,NULL,NULL,7,'2026-11-19 15:47:14'),(6,4,1,'medicamento',9,NULL,'Evento adverso (vomito): sin descripción','grave','pendiente',NULL,NULL,NULL,0,NULL,0,NULL,NULL,NULL,7,'2026-11-19 15:47:32');
/*!40000 ALTER TABLE `nursing_reports` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payments`
--

DROP TABLE IF EXISTS `payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payments` (
  `id` int NOT NULL AUTO_INCREMENT,
  `child_id` int NOT NULL,
  `week_start` date NOT NULL,
  `amount` decimal(10,2) NOT NULL DEFAULT '500.00',
  `paid` tinyint(1) NOT NULL DEFAULT '0',
  `paid_at` timestamp NULL DEFAULT NULL,
  `paid_by` int DEFAULT NULL,
  `notes` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_child_week` (`child_id`,`week_start`),
  KEY `fk_pay_user` (`paid_by`),
  KEY `idx_pay_child_paid` (`child_id`,`paid`),
  CONSTRAINT `fk_pay_child` FOREIGN KEY (`child_id`) REFERENCES `children` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pay_user` FOREIGN KEY (`paid_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=432 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payments`
--

LOCK TABLES `payments` WRITE;
/*!40000 ALTER TABLE `payments` DISABLE KEYS */;
INSERT INTO `payments` VALUES (1,1,'2026-10-18',500.00,0,NULL,NULL,NULL,'2026-10-21 22:38:01'),(3,1,'2026-10-25',500.00,1,'2026-11-05 01:07:47',7,NULL,'2026-11-04 23:28:13'),(4,1,'2026-11-01',500.00,0,NULL,NULL,NULL,'2026-11-04 23:28:13'),(5,2,'2026-10-18',500.00,0,NULL,NULL,NULL,'2026-11-05 16:01:23'),(6,2,'2026-10-25',500.00,0,NULL,NULL,NULL,'2026-11-05 16:01:23'),(7,2,'2026-11-01',500.00,0,NULL,NULL,NULL,'2026-11-05 16:01:23'),(8,3,'2026-11-01',500.00,0,NULL,NULL,NULL,'2026-11-08 19:12:44'),(9,4,'2026-11-01',500.00,0,NULL,NULL,NULL,'2026-11-08 19:46:45'),(27,3,'2026-11-08',500.00,0,NULL,NULL,NULL,'2026-11-09 16:00:20'),(31,5,'2026-11-01',500.00,0,NULL,NULL,NULL,'2026-11-09 16:00:22'),(32,5,'2026-11-08',500.00,0,NULL,NULL,NULL,'2026-11-09 16:00:22'),(47,4,'2026-11-08',500.00,0,NULL,NULL,NULL,'2026-11-09 16:19:08'),(59,1,'2026-11-08',500.00,0,NULL,NULL,NULL,'2026-11-09 16:24:20'),(82,4,'2026-11-15',500.00,0,NULL,NULL,NULL,'2026-11-18 22:17:35'),(124,3,'2026-11-15',500.00,0,NULL,NULL,NULL,'2026-11-18 22:49:40'),(130,5,'2026-11-15',500.00,0,NULL,NULL,NULL,'2026-11-18 22:51:20'),(256,4,'2026-11-22',500.00,0,NULL,NULL,NULL,'2026-11-23 15:24:14'),(293,1,'2026-11-15',500.00,0,NULL,NULL,NULL,'2026-12-03 23:37:26'),(294,1,'2026-11-22',500.00,0,NULL,NULL,NULL,'2026-12-03 23:37:26'),(295,1,'2026-11-29',500.00,0,NULL,NULL,NULL,'2026-12-03 23:37:26'),(335,4,'2026-11-29',500.00,0,NULL,NULL,NULL,'2026-12-04 00:01:15');
/*!40000 ALTER TABLE `payments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `pickup_attempts`
--

DROP TABLE IF EXISTS `pickup_attempts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pickup_attempts` (
  `id` int NOT NULL AUTO_INCREMENT,
  `child_id` int NOT NULL,
  `checkin_id` int DEFAULT NULL,
  `method` enum('manual','nfc','huella','qr','otro') NOT NULL DEFAULT 'manual',
  `token` varchar(120) DEFAULT NULL,
  `person_name` varchar(120) DEFAULT NULL,
  `person_id_number` varchar(60) DEFAULT NULL,
  `result` enum('autorizado','rechazado_no_autorizado','rechazado_restriccion','rechazado_ya_salio','rechazado_no_esta_dentro','rechazado_otro') NOT NULL,
  `reason` varchar(255) DEFAULT NULL,
  `matched_authorized_person_id` int DEFAULT NULL,
  `matched_restraining_order_id` int DEFAULT NULL,
  `created_by` int DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `checkin_id` (`checkin_id`),
  KEY `matched_authorized_person_id` (`matched_authorized_person_id`),
  KEY `matched_restraining_order_id` (`matched_restraining_order_id`),
  KEY `created_by` (`created_by`),
  KEY `idx_child_date` (`child_id`,`created_at`),
  KEY `idx_result` (`result`),
  CONSTRAINT `pickup_attempts_ibfk_1` FOREIGN KEY (`child_id`) REFERENCES `children` (`id`) ON DELETE CASCADE,
  CONSTRAINT `pickup_attempts_ibfk_2` FOREIGN KEY (`checkin_id`) REFERENCES `checkins` (`id`) ON DELETE SET NULL,
  CONSTRAINT `pickup_attempts_ibfk_3` FOREIGN KEY (`matched_authorized_person_id`) REFERENCES `authorized_persons` (`id`) ON DELETE SET NULL,
  CONSTRAINT `pickup_attempts_ibfk_4` FOREIGN KEY (`matched_restraining_order_id`) REFERENCES `restraining_orders` (`id`) ON DELETE SET NULL,
  CONSTRAINT `pickup_attempts_ibfk_5` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=74 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pickup_attempts`
--

LOCK TABLES `pickup_attempts` WRITE;
/*!40000 ALTER TABLE `pickup_attempts` DISABLE KEYS */;
INSERT INTO `pickup_attempts` VALUES (1,4,9,'manual',NULL,'padre',NULL,'rechazado_no_autorizado','La persona no está autorizada para recoger a este menor',NULL,NULL,7,'2026-11-19 01:00:31'),(2,4,9,'manual',NULL,'Madre',NULL,'rechazado_no_autorizado','La persona no está autorizada para recoger a este menor',NULL,NULL,7,'2026-11-19 01:01:16'),(3,4,9,'manual',NULL,'Madre','dm','rechazado_no_autorizado','La persona no está autorizada para recoger a este menor',NULL,NULL,7,'2026-11-19 01:03:00'),(4,4,9,'manual',NULL,'Padre','dm','autorizado',NULL,3,NULL,7,'2026-11-19 01:04:22'),(5,5,10,'manual',NULL,'Madre',NULL,'autorizado',NULL,4,NULL,7,'2026-11-19 01:15:34'),(6,4,11,'manual',NULL,'Padre',NULL,'rechazado_restriccion','Restricción de acercamiento activa (orden 234)',NULL,2,7,'2026-11-19 16:48:13'),(7,4,13,'manual',NULL,'Madre',NULL,'autorizado',NULL,5,NULL,7,'2026-11-23 01:51:22'),(8,5,14,'manual',NULL,'Madre',NULL,'autorizado',NULL,4,NULL,7,'2026-11-23 01:52:51'),(9,4,16,'manual',NULL,'Madre',NULL,'autorizado',NULL,5,NULL,7,'2026-12-05 00:48:35'),(60,4,67,'manual',NULL,'Padre',NULL,'rechazado_restriccion','Restricción de acercamiento activa (orden 234)',NULL,2,7,'2026-12-05 18:57:49'),(61,1,8,'manual',NULL,'Madre',NULL,'rechazado_no_autorizado','La persona no está autorizada para recoger a este menor',NULL,NULL,7,'2026-12-05 19:11:05'),(62,5,68,'manual',NULL,'Madre',NULL,'autorizado',NULL,4,NULL,7,'2026-12-05 19:12:26'),(63,4,67,'manual',NULL,'Madre',NULL,'autorizado',NULL,5,NULL,7,'2026-12-05 20:04:56'),(64,4,15,'manual',NULL,'Madre',NULL,'autorizado',NULL,5,NULL,7,'2026-12-05 20:07:31'),(65,4,12,'manual',NULL,'Madre',NULL,'autorizado',NULL,5,NULL,7,'2026-12-05 20:08:04'),(66,4,11,'manual',NULL,'Madre',NULL,'autorizado',NULL,5,NULL,7,'2026-12-05 20:12:02'),(67,5,69,'manual',NULL,'Madre',NULL,'autorizado',NULL,4,NULL,7,'2026-12-05 20:15:49'),(68,5,70,'manual',NULL,'Madre',NULL,'autorizado',NULL,4,NULL,7,'2026-12-05 20:26:19'),(69,1,8,'manual',NULL,'madre',NULL,'rechazado_no_autorizado','La persona no está autorizada para recoger a este menor',NULL,NULL,7,'2026-12-05 20:30:45'),(70,5,71,'manual',NULL,'madre',NULL,'autorizado',NULL,4,NULL,7,'2026-12-05 20:31:24'),(71,5,72,'manual',NULL,'Mierv',NULL,'rechazado_no_autorizado','La persona no está autorizada para recoger a este menor',NULL,NULL,7,'2026-12-05 20:48:09'),(72,5,72,'manual',NULL,'madre',NULL,'autorizado',NULL,4,NULL,7,'2026-12-05 20:48:14'),(73,4,73,'manual',NULL,'Madre',NULL,'autorizado',NULL,5,NULL,7,'2026-12-05 23:51:56');
/*!40000 ALTER TABLE `pickup_attempts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `preinscriptions`
--

DROP TABLE IF EXISTS `preinscriptions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `preinscriptions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `first_name` varchar(80) NOT NULL,
  `last_name` varchar(80) NOT NULL,
  `birth_date` date NOT NULL,
  `gender` enum('M','F') NOT NULL,
  `guardian_name` varchar(120) NOT NULL,
  `guardian_phone` varchar(30) NOT NULL,
  `guardian_email` varchar(120) DEFAULT NULL,
  `notes` text,
  `status` enum('pendiente','aprobada','rechazada') NOT NULL DEFAULT 'pendiente',
  `reviewed_by` int DEFAULT NULL,
  `reviewed_at` timestamp NULL DEFAULT NULL,
  `rejection_reason` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_pre_reviewer` (`reviewed_by`),
  CONSTRAINT `fk_pre_reviewer` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `preinscriptions`
--

LOCK TABLES `preinscriptions` WRITE;
/*!40000 ALTER TABLE `preinscriptions` DISABLE KEYS */;
INSERT INTO `preinscriptions` VALUES (1,'a','a','2026-10-01','M','aa','12345678901','aaa@aaa.com',NULL,'aprobada',7,'2026-10-21 21:42:42',NULL,'2026-10-21 21:28:26'),(2,'aaaaa','aa','2026-09-08','M','dddd','12345665432','aaaa@aaa.ccc',NULL,'aprobada',7,'2026-10-22 16:49:54',NULL,'2026-10-21 21:47:53'),(3,'Enfreid','A','2026-07-17','M','Ey','12345665432',NULL,NULL,'aprobada',7,'2026-11-08 19:11:41',NULL,'2026-11-08 19:11:01'),(4,'Naoteba','Torumak','2026-11-01','M','Ey','Ey',NULL,NULL,'aprobada',7,'2026-11-08 19:11:39',NULL,'2026-11-08 19:11:30'),(5,'Naoteba','Torumak','2026-07-17','M','Ey','12345665432',NULL,NULL,'aprobada',7,'2026-11-08 19:13:56',NULL,'2026-11-08 19:13:44');
/*!40000 ALTER TABLE `preinscriptions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `restraining_orders`
--

DROP TABLE IF EXISTS `restraining_orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `restraining_orders` (
  `id` int NOT NULL AUTO_INCREMENT,
  `child_id` int NOT NULL,
  `restricted_person_name` varchar(120) NOT NULL,
  `restricted_person_id` varchar(60) DEFAULT NULL,
  `relationship` varchar(60) DEFAULT NULL,
  `order_number` varchar(80) NOT NULL,
  `order_issued_by` varchar(120) NOT NULL,
  `order_date` date NOT NULL,
  `valid_from` date NOT NULL,
  `valid_to` date DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `notes` text,
  `created_by` int NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `created_by` (`created_by`),
  KEY `idx_child_active` (`child_id`,`is_active`),
  KEY `idx_person` (`restricted_person_name`),
  CONSTRAINT `restraining_orders_ibfk_1` FOREIGN KEY (`child_id`) REFERENCES `children` (`id`) ON DELETE CASCADE,
  CONSTRAINT `restraining_orders_ibfk_2` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `restraining_orders`
--

LOCK TABLES `restraining_orders` WRITE;
/*!40000 ALTER TABLE `restraining_orders` DISABLE KEYS */;
INSERT INTO `restraining_orders` VALUES (1,4,'Padre',NULL,NULL,'12','Madre','2026-11-19','2026-11-19',NULL,0,NULL,7,'2026-11-19 00:47:46'),(2,4,'Padre',NULL,NULL,'234','Policía','2026-11-19','2026-11-19',NULL,1,NULL,7,'2026-11-19 15:39:02');
/*!40000 ALTER TABLE `restraining_orders` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `school_cycles`
--

DROP TABLE IF EXISTS `school_cycles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `school_cycles` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(40) NOT NULL,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `max_justifications_per_year` int NOT NULL DEFAULT '3',
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `school_cycles`
--

LOCK TABLES `school_cycles` WRITE;
/*!40000 ALTER TABLE `school_cycles` DISABLE KEYS */;
INSERT INTO `school_cycles` VALUES (1,'2025-2026','2025-08-01','2026-07-15',1,'2026-11-05 00:02:52',3);
/*!40000 ALTER TABLE `school_cycles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `supply_types`
--

DROP TABLE IF EXISTS `supply_types`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `supply_types` (
  `id` int NOT NULL AUTO_INCREMENT,
  `code` varchar(40) NOT NULL,
  `name` varchar(80) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `applies_from_months` int NOT NULL DEFAULT '0',
  `applies_to_months` int DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `supply_types`
--

LOCK TABLES `supply_types` WRITE;
/*!40000 ALTER TABLE `supply_types` DISABLE KEYS */;
INSERT INTO `supply_types` VALUES (1,'leche','Leche / fórmula',NULL,0,NULL,1),(2,'panal','Pañales',NULL,0,24,1),(3,'ropa','Cambios de ropa',NULL,0,NULL,1),(4,'toallitas','Toallitas húmedas',NULL,0,24,1);
/*!40000 ALTER TABLE `supply_types` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_520_ci NOT NULL,
  `email` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` enum('admin','enfermeria','cuidador','usuario_normal') NOT NULL DEFAULT 'usuario_normal',
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'Zael Listamzel','zael@glassred.mx','Towalbk','admin'),(2,'Mierv Redofre','mierv@towalbk.mx','Towalbk','enfermeria'),(3,'Lisdamtsel','zael@towalbk.com','$2b$10$Ti3MD5QIqNWJKen3WB1/UO7Jlur5t.ZZRRvmSNF8ayyTzIQhmsD9y','cuidador'),(4,'Zael Listamzel','zael@glassred.com','$2b$10$KAQj0wg9Yc6YrXXs4IuPCeEjTNjoa5lCQZFjJvDLdntbp477io732','cuidador'),(5,'Mierv','mievdric@towalbk.com','$2b$10$gwFMd6OnVjIZ86B13zP5.eeAU1QRHZGChI/FP/FND/0ZC60eOkEWm','usuario_normal'),(6,'Lyan','glassred@lyan.com','$2b$10$TQFR4QRx5Oj8C4wKsg5X0OUF6bmpaR9TAZQ2RuN5dbStpsmPKtnZi','enfermeria'),(7,'Mierv','mierv@towalbk.com','$2b$10$h4xmlbMGUx5TnCgFU8kr8uTQYSQw2YDbD0NXzBUNX92JgZEBOHqX2','admin'),(8,'Lyan','lyan@towalbk.com','$2b$10$R4VhDJG5w9DGUv32/ItayeIbKY0vkqapyJ1Y/bH3Znum/KeaHvu56','enfermeria'),(9,'Lisdamtzel','lisdamtzel@towalbk.com','$2b$10$iKlEPZ888UvrrpCWnJJIXuIIp3NQjARNjfGJcpbb4HjlP45I8Gnom','usuario_normal'),(10,'Miervdrie','miervdrie@towalbk.com','$2b$10$oZICBHHoBglxa8M4BLXIBu4vFKYVQwCZjvo/DdlyHfEie4GcSMIdW','usuario_normal');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Temporary view structure for view `v_justification_counts`
--

DROP TABLE IF EXISTS `v_justification_counts`;
/*!50001 DROP VIEW IF EXISTS `v_justification_counts`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_justification_counts` AS SELECT 
 1 AS `child_id`,
 1 AS `cycle_id`,
 1 AS `approved_count`,
 1 AS `pending_count`*/;
SET character_set_client = @saved_cs_client;

--
-- Final view structure for view `v_justification_counts`
--

/*!50001 DROP VIEW IF EXISTS `v_justification_counts`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`%` SQL SECURITY DEFINER */
/*!50001 VIEW `v_justification_counts` AS select `justifications`.`child_id` AS `child_id`,`justifications`.`cycle_id` AS `cycle_id`,sum((`justifications`.`status` = 'aprobada')) AS `approved_count`,sum((`justifications`.`status` = 'pendiente')) AS `pending_count` from `justifications` group by `justifications`.`child_id`,`justifications`.`cycle_id` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
SET @@SESSION.SQL_LOG_BIN = @MYSQLDUMP_TEMP_LOG_BIN;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-06  1:08:38
