-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: smart_campus_db
-- ------------------------------------------------------
-- Server version	8.0.46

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

--
-- Table structure for table `approval_actions`
--

DROP TABLE IF EXISTS `approval_actions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `approval_actions` (
  `action_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `instance_id` bigint unsigned NOT NULL,
  `step_id` bigint unsigned NOT NULL,
  `acted_by` bigint unsigned NOT NULL,
  `action_type` enum('APPROVED','REJECTED','RETURNED','COMMENTED') COLLATE utf8mb4_unicode_ci NOT NULL,
  `comments` text COLLATE utf8mb4_unicode_ci,
  `action_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`action_id`),
  KEY `step_id` (`step_id`),
  KEY `acted_by` (`acted_by`),
  KEY `idx_approval_action_instance` (`instance_id`,`action_at`),
  CONSTRAINT `approval_actions_ibfk_1` FOREIGN KEY (`instance_id`) REFERENCES `approval_instances` (`instance_id`) ON DELETE CASCADE,
  CONSTRAINT `approval_actions_ibfk_2` FOREIGN KEY (`step_id`) REFERENCES `approval_steps` (`step_id`),
  CONSTRAINT `approval_actions_ibfk_3` FOREIGN KEY (`acted_by`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `approval_instances`
--

DROP TABLE IF EXISTS `approval_instances`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `approval_instances` (
  `instance_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `workflow_id` bigint unsigned NOT NULL,
  `subject_type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `subject_id` bigint unsigned NOT NULL,
  `current_step_id` bigint unsigned DEFAULT NULL,
  `initiated_by` bigint unsigned NOT NULL,
  `approval_status` enum('IN_PROGRESS','APPROVED','REJECTED','CANCELLED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'IN_PROGRESS',
  `started_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `completed_at` datetime DEFAULT NULL,
  PRIMARY KEY (`instance_id`),
  KEY `workflow_id` (`workflow_id`),
  KEY `current_step_id` (`current_step_id`),
  KEY `initiated_by` (`initiated_by`),
  KEY `idx_approval_subject` (`subject_type`,`subject_id`),
  KEY `idx_approval_status` (`approval_status`),
  CONSTRAINT `approval_instances_ibfk_1` FOREIGN KEY (`workflow_id`) REFERENCES `approval_workflows` (`workflow_id`),
  CONSTRAINT `approval_instances_ibfk_2` FOREIGN KEY (`current_step_id`) REFERENCES `approval_steps` (`step_id`),
  CONSTRAINT `approval_instances_ibfk_3` FOREIGN KEY (`initiated_by`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `approval_steps`
--

DROP TABLE IF EXISTS `approval_steps`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `approval_steps` (
  `step_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `workflow_id` bigint unsigned NOT NULL,
  `step_order` int unsigned NOT NULL,
  `step_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `approver_role_id` bigint unsigned DEFAULT NULL,
  `approver_user_id` bigint unsigned DEFAULT NULL,
  `department_id` bigint unsigned DEFAULT NULL,
  `is_mandatory` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`step_id`),
  UNIQUE KEY `uq_workflow_step_order` (`workflow_id`,`step_order`),
  KEY `approver_user_id` (`approver_user_id`),
  KEY `department_id` (`department_id`),
  KEY `idx_approval_step_role` (`approver_role_id`),
  CONSTRAINT `approval_steps_ibfk_1` FOREIGN KEY (`workflow_id`) REFERENCES `approval_workflows` (`workflow_id`) ON DELETE CASCADE,
  CONSTRAINT `approval_steps_ibfk_2` FOREIGN KEY (`approver_role_id`) REFERENCES `roles` (`role_id`),
  CONSTRAINT `approval_steps_ibfk_3` FOREIGN KEY (`approver_user_id`) REFERENCES `users` (`user_id`),
  CONSTRAINT `approval_steps_ibfk_4` FOREIGN KEY (`department_id`) REFERENCES `departments` (`department_id`),
  CONSTRAINT `chk_approval_step_approver` CHECK ((((`approver_role_id` is not null) and (`approver_user_id` is null)) or ((`approver_role_id` is null) and (`approver_user_id` is not null)))),
  CONSTRAINT `chk_approval_step_order` CHECK ((`step_order` > 0))
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `approval_workflows`
--

DROP TABLE IF EXISTS `approval_workflows`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `approval_workflows` (
  `workflow_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `workflow_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `module_code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_by` bigint unsigned DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`workflow_id`),
  UNIQUE KEY `uq_workflow_module_name` (`module_code`,`workflow_name`),
  KEY `created_by` (`created_by`),
  KEY `idx_workflow_module` (`module_code`,`is_active`),
  CONSTRAINT `approval_workflows_ibfk_1` FOREIGN KEY (`created_by`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `assignment_rules`
--

DROP TABLE IF EXISTS `assignment_rules`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `assignment_rules` (
  `rule_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `rule_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `module_code` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `request_category_id` bigint unsigned DEFAULT NULL,
  `department_id` bigint unsigned DEFAULT NULL,
  `assign_to_role_id` bigint unsigned DEFAULT NULL,
  `assign_to_user_id` bigint unsigned DEFAULT NULL,
  `priority` int unsigned NOT NULL DEFAULT '1',
  `conditions` json DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_by` bigint unsigned DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`rule_id`),
  KEY `request_category_id` (`request_category_id`),
  KEY `department_id` (`department_id`),
  KEY `assign_to_role_id` (`assign_to_role_id`),
  KEY `assign_to_user_id` (`assign_to_user_id`),
  KEY `created_by` (`created_by`),
  KEY `idx_assignment_module` (`module_code`,`is_active`,`priority`),
  CONSTRAINT `assignment_rules_ibfk_1` FOREIGN KEY (`request_category_id`) REFERENCES `request_categories` (`category_id`),
  CONSTRAINT `assignment_rules_ibfk_2` FOREIGN KEY (`department_id`) REFERENCES `departments` (`department_id`),
  CONSTRAINT `assignment_rules_ibfk_3` FOREIGN KEY (`assign_to_role_id`) REFERENCES `roles` (`role_id`),
  CONSTRAINT `assignment_rules_ibfk_4` FOREIGN KEY (`assign_to_user_id`) REFERENCES `users` (`user_id`),
  CONSTRAINT `assignment_rules_ibfk_5` FOREIGN KEY (`created_by`) REFERENCES `users` (`user_id`),
  CONSTRAINT `chk_assignment_target` CHECK ((((`assign_to_role_id` is not null) and (`assign_to_user_id` is null)) or ((`assign_to_role_id` is null) and (`assign_to_user_id` is not null))))
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `audit_logs`
--

DROP TABLE IF EXISTS `audit_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `audit_logs` (
  `audit_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned DEFAULT NULL,
  `action_type` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `module_name` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `record_id` bigint unsigned DEFAULT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `old_values` json DEFAULT NULL,
  `new_values` json DEFAULT NULL,
  `ip_address` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`audit_id`),
  KEY `idx_audit_user` (`user_id`),
  KEY `idx_audit_module` (`module_name`,`action_type`),
  KEY `idx_audit_created` (`created_at`),
  CONSTRAINT `audit_logs_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `booking_conflicts`
--

DROP TABLE IF EXISTS `booking_conflicts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `booking_conflicts` (
  `conflict_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `booking_id` bigint unsigned NOT NULL,
  `conflicting_booking_id` bigint unsigned DEFAULT NULL,
  `resource_id` bigint unsigned DEFAULT NULL,
  `conflict_type` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `conflict_description` text COLLATE utf8mb4_unicode_ci,
  `resolution_status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'UNRESOLVED',
  `detected_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `resolved_at` datetime DEFAULT NULL,
  PRIMARY KEY (`conflict_id`),
  KEY `idx_conflict_booking` (`booking_id`),
  KEY `idx_conflict_status` (`resolution_status`),
  KEY `fk_conflicting_booking` (`conflicting_booking_id`),
  KEY `fk_conflict_resource` (`resource_id`),
  CONSTRAINT `fk_conflict_booking`
  FOREIGN KEY (`booking_id`) REFERENCES `room_bookings` (`booking_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_conflict_resource` FOREIGN KEY (`resource_id`) REFERENCES `resources` (`resource_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_conflicting_booking`
  FOREIGN KEY (`conflicting_booking_id`) REFERENCES `room_bookings` (`booking_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_conflict_resolution` CHECK ((`resolution_status` in (_cp850'UNRESOLVED',_cp850'RESOLVED',_cp850'IGNORED'))),
  CONSTRAINT `chk_conflict_type` CHECK ((`conflict_type` in (_cp850'ROOM',_cp850'RESOURCE')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `booking_resources`
--

DROP TABLE IF EXISTS `booking_resources`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `booking_resources` (
  `booking_id` bigint unsigned NOT NULL,
  `resource_id` bigint unsigned NOT NULL,
  `quantity` int unsigned NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`booking_id`,`resource_id`),
  KEY `idx_booking_resources_resource` (`resource_id`),
  CONSTRAINT `fk_booking_resources_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`booking_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_booking_resources_resource` FOREIGN KEY (`resource_id`) REFERENCES `resources` (`resource_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_booking_resource_quantity` CHECK ((`quantity` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `bookings`
--

DROP TABLE IF EXISTS `bookings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `bookings` (
  `booking_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `room_id` bigint unsigned NOT NULL,
  `requested_by` bigint unsigned NOT NULL,
  `approved_by` bigint unsigned DEFAULT NULL,
  `booking_title` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `purpose` text COLLATE utf8mb4_unicode_ci,
  `start_time` datetime NOT NULL,
  `end_time` datetime NOT NULL,
  `expected_attendees` int unsigned NOT NULL DEFAULT '1',
  `booking_status` varchar(25) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `rejection_reason` text COLLATE utf8mb4_unicode_ci,
  `approved_at` datetime DEFAULT NULL,
  `cancelled_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`booking_id`),
  KEY `idx_booking_room_time` (`room_id`,`start_time`,`end_time`),
  KEY `idx_booking_requester` (`requested_by`),
  KEY `idx_booking_status` (`booking_status`),
  KEY `fk_booking_approver` (`approved_by`),
  CONSTRAINT `fk_booking_approver` FOREIGN KEY (`approved_by`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_booking_requester` FOREIGN KEY (`requested_by`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_booking_room` FOREIGN KEY (`room_id`) REFERENCES `rooms` (`room_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_booking_attendees` CHECK ((`expected_attendees` > 0)),
  CONSTRAINT `chk_booking_status` CHECK ((`booking_status` in (_cp850'PENDING',_cp850'APPROVED',_cp850'REJECTED',_cp850'CANCELLED',_cp850'COMPLETED'))),
  CONSTRAINT `chk_booking_time` CHECK ((`end_time` > `start_time`))
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `buildings`
--

DROP TABLE IF EXISTS `buildings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `buildings` (
  `building_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `building_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `building_code` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `location` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `total_floors` int unsigned DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`building_id`),
  UNIQUE KEY `uq_building_name` (`building_name`),
  UNIQUE KEY `uq_building_code` (`building_code`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `complaints`
--

DROP TABLE IF EXISTS `complaints`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `complaints` (
  `complaint_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `reported_by` bigint unsigned NOT NULL,
  `assigned_to` bigint unsigned DEFAULT NULL,
  `room_id` bigint unsigned DEFAULT NULL,
  `resource_id` bigint unsigned DEFAULT NULL,
  `complaint_title` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `complaint_description` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `complaint_category` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `priority` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'NORMAL',
  `complaint_status` varchar(25) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'OPEN',
  `reported_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `resolved_at` datetime DEFAULT NULL,
  PRIMARY KEY (`complaint_id`),
  KEY `idx_complaint_reporter` (`reported_by`),
  KEY `idx_complaint_assignee` (`assigned_to`),
  KEY `idx_complaint_status` (`complaint_status`),
  KEY `idx_complaint_room` (`room_id`),
  KEY `idx_complaint_resource` (`resource_id`),
  CONSTRAINT `fk_complaint_assignee` FOREIGN KEY (`assigned_to`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_complaint_reporter` FOREIGN KEY (`reported_by`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_complaint_resource` FOREIGN KEY (`resource_id`) REFERENCES `resources` (`resource_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_complaint_room` FOREIGN KEY (`room_id`) REFERENCES `rooms` (`room_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_complaint_category` CHECK ((`complaint_category` in (_cp850'ELECTRICAL',_cp850'PLUMBING',_cp850'FURNITURE',_cp850'NETWORK',_cp850'EQUIPMENT',_cp850'CLEANLINESS',_cp850'OTHER'))),
  CONSTRAINT `chk_complaint_priority` CHECK ((`priority` in (_cp850'LOW',_cp850'NORMAL',_cp850'HIGH',_cp850'URGENT'))),
  CONSTRAINT `chk_complaint_status` CHECK ((`complaint_status` in (_cp850'OPEN',_cp850'ASSIGNED',_cp850'IN_PROGRESS',_cp850'ON_HOLD',_cp850'RESOLVED',_cp850'CLOSED'))),
  CONSTRAINT `chk_complaint_target` CHECK (((`room_id` is not null) or (`resource_id` is not null)))
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `department_hods`
--

DROP TABLE IF EXISTS `department_hods`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `department_hods` (
  `department_id` bigint unsigned NOT NULL,
  `user_id` bigint unsigned NOT NULL,
  `assigned_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`department_id`),
  UNIQUE KEY `user_id` (`user_id`),
  CONSTRAINT `fk_department_hods_department` FOREIGN KEY (`department_id`) REFERENCES `departments` (`department_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_department_hods_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `departments`
--

DROP TABLE IF EXISTS `departments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `departments` (
  `department_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `department_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `department_code` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`department_id`),
  UNIQUE KEY `uq_department_name` (`department_name`),
  UNIQUE KEY `uq_department_code` (`department_code`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `escalation_history`
--

DROP TABLE IF EXISTS `escalation_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `escalation_history` (
  `escalation_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `escalation_rule_id` bigint unsigned NOT NULL,
  `module_code` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `record_id` bigint unsigned NOT NULL,
  `previous_assignee_id` bigint unsigned DEFAULT NULL,
  `new_assignee_id` bigint unsigned DEFAULT NULL,
  `escalation_level` int unsigned NOT NULL,
  `escalation_reason` text COLLATE utf8mb4_unicode_ci,
  `escalated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`escalation_id`),
  KEY `escalation_rule_id` (`escalation_rule_id`),
  KEY `previous_assignee_id` (`previous_assignee_id`),
  KEY `new_assignee_id` (`new_assignee_id`),
  KEY `idx_escalation_record` (`module_code`,`record_id`),
  KEY `idx_escalation_time` (`escalated_at`),
  CONSTRAINT `escalation_history_ibfk_1` FOREIGN KEY (`escalation_rule_id`) REFERENCES `escalation_rules` (`escalation_rule_id`),
  CONSTRAINT `escalation_history_ibfk_2` FOREIGN KEY (`previous_assignee_id`) REFERENCES `users` (`user_id`),
  CONSTRAINT `escalation_history_ibfk_3` FOREIGN KEY (`new_assignee_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `escalation_rules`
--

DROP TABLE IF EXISTS `escalation_rules`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `escalation_rules` (
  `escalation_rule_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `rule_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `module_code` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `threshold_minutes` int unsigned NOT NULL,
  `escalation_level` int unsigned NOT NULL DEFAULT '1',
  `notify_role_id` bigint unsigned DEFAULT NULL,
  `notify_user_id` bigint unsigned DEFAULT NULL,
  `escalation_action` enum('NOTIFY','REASSIGN','NOTIFY_AND_REASSIGN') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'NOTIFY',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`escalation_rule_id`),
  UNIQUE KEY `uq_escalation_level` (`module_code`,`escalation_level`),
  KEY `notify_role_id` (`notify_role_id`),
  KEY `notify_user_id` (`notify_user_id`),
  KEY `idx_escalation_active` (`module_code`,`is_active`),
  CONSTRAINT `escalation_rules_ibfk_1` FOREIGN KEY (`notify_role_id`) REFERENCES `roles` (`role_id`),
  CONSTRAINT `escalation_rules_ibfk_2` FOREIGN KEY (`notify_user_id`) REFERENCES `users` (`user_id`),
  CONSTRAINT `chk_escalation_level` CHECK ((`escalation_level` > 0)),
  CONSTRAINT `chk_escalation_target` CHECK ((((`notify_role_id` is not null) and (`notify_user_id` is null)) or ((`notify_role_id` is null) and (`notify_user_id` is not null)))),
  CONSTRAINT `chk_escalation_threshold` CHECK ((`threshold_minutes` > 0))
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `event_approvals`
--

DROP TABLE IF EXISTS `event_approvals`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `event_approvals` (
  `event_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `event_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `event_type` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `venue` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `start_datetime` datetime NOT NULL,
  `end_datetime` datetime NOT NULL,
  `expected_attendees` int NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `remarks` text COLLATE utf8mb4_unicode_ci,
  `reviewed_by` bigint unsigned DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`event_id`),
  KEY `fk_event_approval_reviewer` (`reviewed_by`),
  KEY `idx_event_approval_status` (`status`),
  KEY `idx_event_approval_user` (`user_id`),
  CONSTRAINT `fk_event_approval_reviewer` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`user_id`),
  CONSTRAINT `fk_event_approval_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `event_participants`
--

DROP TABLE IF EXISTS `event_participants`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `event_participants` (
  `event_id` bigint unsigned NOT NULL,
  `user_id` bigint unsigned NOT NULL,
  `participation_role` enum('ORGANIZER','VOLUNTEER','PARTICIPANT') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PARTICIPANT',
  `registration_status` enum('REGISTERED','CANCELLED','ATTENDED','ABSENT') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'REGISTERED',
  `registered_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`event_id`,`user_id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `event_participants_ibfk_1` FOREIGN KEY (`event_id`) REFERENCES `events` (`event_id`) ON DELETE CASCADE,
  CONSTRAINT `event_participants_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `event_resources`
--

DROP TABLE IF EXISTS `event_resources`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `event_resources` (
  `event_id` bigint unsigned NOT NULL,
  `resource_id` bigint unsigned NOT NULL,
  `quantity_required` int unsigned NOT NULL,
  `notes` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`event_id`,`resource_id`),
  KEY `resource_id` (`resource_id`),
  CONSTRAINT `event_resources_ibfk_1` FOREIGN KEY (`event_id`) REFERENCES `events` (`event_id`) ON DELETE CASCADE,
  CONSTRAINT `event_resources_ibfk_2` FOREIGN KEY (`resource_id`) REFERENCES `resources` (`resource_id`),
  CONSTRAINT `chk_event_resource_quantity` CHECK ((`quantity_required` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `events`
--

DROP TABLE IF EXISTS `events`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `events` (
  `event_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `event_title` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `event_type` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `organizer_department_id` bigint unsigned DEFAULT NULL,
  `requested_by` bigint unsigned NOT NULL,
  `room_id` bigint unsigned DEFAULT NULL,
  `start_time` datetime NOT NULL,
  `end_time` datetime NOT NULL,
  `expected_attendees` int unsigned NOT NULL DEFAULT '1',
  `event_status` enum('DRAFT','SUBMITTED','APPROVED','REJECTED','CANCELLED','COMPLETED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'DRAFT',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`event_id`),
  KEY `fk_events_department` (`organizer_department_id`),
  KEY `fk_events_requester` (`requested_by`),
  KEY `fk_events_room` (`room_id`),
  KEY `idx_events_status` (`event_status`),
  KEY `idx_events_schedule` (`start_time`,`end_time`),
  CONSTRAINT `fk_events_department` FOREIGN KEY (`organizer_department_id`) REFERENCES `departments` (`department_id`),
  CONSTRAINT `fk_events_requester` FOREIGN KEY (`requested_by`) REFERENCES `users` (`user_id`),
  CONSTRAINT `fk_events_room` FOREIGN KEY (`room_id`) REFERENCES `rooms` (`room_id`),
  CONSTRAINT `chk_event_attendees` CHECK ((`expected_attendees` > 0)),
  CONSTRAINT `chk_event_dates` CHECK ((`end_time` > `start_time`))
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `goods_receipts`
--

DROP TABLE IF EXISTS `goods_receipts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `goods_receipts` (
  `receipt_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `order_id` bigint unsigned NOT NULL,
  `receipt_number` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `received_date` datetime NOT NULL,
  `received_quantity` int unsigned NOT NULL,
  `received_by` bigint unsigned NOT NULL,
  `receipt_status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'RECEIVED',
  `remarks` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`receipt_id`),
  UNIQUE KEY `uq_receipt_number` (`receipt_number`),
  KEY `idx_receipt_order` (`order_id`),
  KEY `fk_receipt_user` (`received_by`),
  CONSTRAINT `fk_receipt_order` FOREIGN KEY (`order_id`) REFERENCES `purchase_orders` (`order_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_receipt_user` FOREIGN KEY (`received_by`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_receipt_status` CHECK ((`receipt_status` in (_cp850'RECEIVED',_cp850'PARTIALLY_ACCEPTED',_cp850'REJECTED'))),
  CONSTRAINT `chk_received_quantity` CHECK ((`received_quantity` > 0))
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `maintenance_complaints`
--

DROP TABLE IF EXISTS `maintenance_complaints`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `maintenance_complaints` (
  `complaint_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `assigned_to` bigint unsigned DEFAULT NULL,
  `category` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `subject` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `location` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'OPEN',
  `remarks` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`complaint_id`),
  KEY `fk_maintenance_complaint_assignee` (`assigned_to`),
  KEY `idx_complaint_status` (`status`),
  KEY `idx_complaint_user` (`user_id`),
  CONSTRAINT `fk_maintenance_complaint_assignee` FOREIGN KEY (`assigned_to`) REFERENCES `users` (`user_id`),
  CONSTRAINT `fk_maintenance_complaint_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `maintenance_history`
--

DROP TABLE IF EXISTS `maintenance_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `maintenance_history` (
  `history_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `task_id` bigint unsigned NOT NULL,
  `updated_by` bigint unsigned NOT NULL,
  `previous_status` varchar(25) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `new_status` varchar(25) COLLATE utf8mb4_unicode_ci NOT NULL,
  `update_description` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`history_id`),
  KEY `idx_maintenance_history_task` (`task_id`),
  KEY `fk_maintenance_history_user` (`updated_by`),
  CONSTRAINT `fk_maintenance_history_task` FOREIGN KEY (`task_id`) REFERENCES `maintenance_tasks` (`task_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_maintenance_history_user` FOREIGN KEY (`updated_by`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `maintenance_tasks`
--

DROP TABLE IF EXISTS `maintenance_tasks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `maintenance_tasks` (
  `task_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `complaint_id` bigint unsigned NOT NULL,
  `assigned_to` bigint unsigned DEFAULT NULL,
  `task_title` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `task_description` text COLLATE utf8mb4_unicode_ci,
  `task_status` varchar(25) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `scheduled_at` datetime DEFAULT NULL,
  `started_at` datetime DEFAULT NULL,
  `completed_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`task_id`),
  KEY `idx_maintenance_complaint` (`complaint_id`),
  KEY `idx_maintenance_assignee` (`assigned_to`),
  KEY `idx_maintenance_status` (`task_status`),
  CONSTRAINT `fk_maintenance_assignee` FOREIGN KEY (`assigned_to`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_maintenance_complaint` FOREIGN KEY (`complaint_id`) REFERENCES `complaints` (`complaint_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_maintenance_status` CHECK ((`task_status` in (_cp850'PENDING',_cp850'ASSIGNED',_cp850'IN_PROGRESS',_cp850'ON_HOLD',_cp850'COMPLETED',_cp850'CANCELLED')))
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `notification_preferences`
--

DROP TABLE IF EXISTS `notification_preferences`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notification_preferences` (
  `preference_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `channel` enum('IN_APP','EMAIL','SMS') COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_enabled` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`preference_id`),
  UNIQUE KEY `uq_user_notification_channel` (`user_id`,`channel`),
  CONSTRAINT `notification_preferences_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `notification_templates`
--

DROP TABLE IF EXISTS `notification_templates`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notification_templates` (
  `template_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `template_code` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `template_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `notification_title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `message_template` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `channel` enum('IN_APP','EMAIL','SMS') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'IN_APP',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`template_id`),
  UNIQUE KEY `template_code` (`template_code`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `notification_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `recipient_id` bigint unsigned NOT NULL,
  `template_id` bigint unsigned DEFAULT NULL,
  `notification_title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `message` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `channel` enum('IN_APP','EMAIL','SMS') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'IN_APP',
  `delivery_status` enum('PENDING','SENT','FAILED','READ') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `related_module` varchar(80) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `related_record_id` bigint unsigned DEFAULT NULL,
  `scheduled_at` datetime DEFAULT NULL,
  `sent_at` datetime DEFAULT NULL,
  `read_at` datetime DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`notification_id`),
  KEY `template_id` (`template_id`),
  KEY `idx_notification_recipient` (`recipient_id`,`delivery_status`),
  KEY `idx_notification_schedule` (`delivery_status`,`scheduled_at`),
  CONSTRAINT `notifications_ibfk_1` FOREIGN KEY (`recipient_id`) REFERENCES `users` (`user_id`),
  CONSTRAINT `notifications_ibfk_2` FOREIGN KEY (`template_id`) REFERENCES `notification_templates` (`template_id`)
) ENGINE=InnoDB AUTO_INCREMENT=24 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `permissions`
--

DROP TABLE IF EXISTS `permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `permissions` (
  `permission_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `permission_code` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `module_name` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`permission_id`),
  UNIQUE KEY `uq_permission_code` (`permission_code`),
  KEY `idx_permissions_module` (`module_name`)
) ENGINE=InnoDB AUTO_INCREMENT=55 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `purchase_orders`
--

DROP TABLE IF EXISTS `purchase_orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `purchase_orders` (
  `order_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `requisition_id` bigint unsigned NOT NULL,
  `vendor_id` bigint unsigned NOT NULL,
  `quotation_id` bigint unsigned DEFAULT NULL,
  `order_number` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `order_date` date NOT NULL,
  `expected_delivery_date` date DEFAULT NULL,
  `total_amount` decimal(14,2) NOT NULL,
  `order_status` varchar(25) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'CREATED',
  `terms_and_conditions` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`order_id`),
  UNIQUE KEY `uq_purchase_order_number` (`order_number`),
  KEY `idx_purchase_order_requisition` (`requisition_id`),
  KEY `idx_purchase_order_vendor` (`vendor_id`),
  KEY `idx_purchase_order_status` (`order_status`),
  KEY `fk_order_quotation` (`quotation_id`),
  CONSTRAINT `fk_order_quotation` FOREIGN KEY (`quotation_id`) REFERENCES `vendor_quotations` (`quotation_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_order_requisition` FOREIGN KEY (`requisition_id`) REFERENCES `purchase_requisitions` (`requisition_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_order_vendor` FOREIGN KEY (`vendor_id`) REFERENCES `vendors` (`vendor_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_order_amount` CHECK ((`total_amount` >= 0)),
  CONSTRAINT `chk_order_delivery_date` CHECK (((`expected_delivery_date` is null) or (`expected_delivery_date` >= `order_date`))),
  CONSTRAINT `chk_order_status` CHECK ((`order_status` in (_cp850'CREATED',_cp850'SENT',_cp850'CONFIRMED',_cp850'PARTIALLY_DELIVERED',_cp850'DELIVERED',_cp850'CANCELLED')))
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `purchase_requisition_items`
--

DROP TABLE IF EXISTS `purchase_requisition_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `purchase_requisition_items` (
  `item_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `requisition_id` bigint unsigned NOT NULL,
  `item_name` varchar(180) COLLATE utf8mb4_unicode_ci NOT NULL,
  `item_description` text COLLATE utf8mb4_unicode_ci,
  `quantity` int unsigned NOT NULL,
  `estimated_unit_price` decimal(12,2) NOT NULL,
  `item_status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`item_id`),
  KEY `idx_requisition_items` (`requisition_id`),
  CONSTRAINT `fk_purchase_item_requisition` FOREIGN KEY (`requisition_id`) REFERENCES `purchase_requisitions` (`requisition_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_purchase_item_price` CHECK ((`estimated_unit_price` >= 0)),
  CONSTRAINT `chk_purchase_item_quantity` CHECK ((`quantity` > 0)),
  CONSTRAINT `chk_purchase_item_status` CHECK ((`item_status` in (_cp850'PENDING',_cp850'APPROVED',_cp850'REJECTED',_cp850'ORDERED',_cp850'RECEIVED')))
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `purchase_requisitions`
--

DROP TABLE IF EXISTS `purchase_requisitions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `purchase_requisitions` (
  `requisition_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `department_id` bigint unsigned NOT NULL,
  `requested_by` bigint unsigned NOT NULL,
  `requisition_number` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `requisition_title` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `justification` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `priority` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'NORMAL',
  `estimated_total` decimal(14,2) NOT NULL DEFAULT '0.00',
  `requisition_status` varchar(25) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'SUBMITTED',
  `required_by` date DEFAULT NULL,
  `submitted_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`requisition_id`),
  UNIQUE KEY `uq_requisition_number` (`requisition_number`),
  KEY `idx_requisition_department` (`department_id`),
  KEY `idx_requisition_requester` (`requested_by`),
  KEY `idx_requisition_status` (`requisition_status`),
  CONSTRAINT `fk_requisition_department` FOREIGN KEY (`department_id`) REFERENCES `departments` (`department_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_requisition_user` FOREIGN KEY (`requested_by`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_requisition_amount` CHECK ((`estimated_total` >= 0)),
  CONSTRAINT `chk_requisition_priority` CHECK ((`priority` in (_cp850'LOW',_cp850'NORMAL',_cp850'HIGH',_cp850'URGENT'))),
  CONSTRAINT `chk_requisition_status` CHECK ((`requisition_status` in (_cp850'SUBMITTED',_cp850'UNDER_REVIEW',_cp850'APPROVED',_cp850'REJECTED',_cp850'ORDERED',_cp850'PARTIALLY_RECEIVED',_cp850'COMPLETED',_cp850'CANCELLED')))
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `request_attachments`
--

DROP TABLE IF EXISTS `request_attachments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `request_attachments` (
  `attachment_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `request_id` bigint unsigned NOT NULL,
  `uploaded_by` bigint unsigned NOT NULL,
  `original_filename` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `stored_filename` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_path` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `mime_type` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `file_size_bytes` bigint unsigned DEFAULT NULL,
  `uploaded_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`attachment_id`),
  KEY `idx_attachment_request` (`request_id`),
  KEY `fk_attachment_user` (`uploaded_by`),
  CONSTRAINT `fk_attachment_request` FOREIGN KEY (`request_id`) REFERENCES `requests` (`request_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_attachment_user` FOREIGN KEY (`uploaded_by`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `request_categories`
--

DROP TABLE IF EXISTS `request_categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `request_categories` (
  `category_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `category_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`category_id`),
  UNIQUE KEY `uq_request_category` (`category_name`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `request_comments`
--

DROP TABLE IF EXISTS `request_comments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `request_comments` (
  `comment_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `request_id` bigint unsigned NOT NULL,
  `user_id` bigint unsigned NOT NULL,
  `comment_text` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_internal` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`comment_id`),
  KEY `idx_request_comment` (`request_id`),
  KEY `fk_comment_user` (`user_id`),
  CONSTRAINT `fk_comment_request` FOREIGN KEY (`request_id`) REFERENCES `requests` (`request_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_comment_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `requests`
--

DROP TABLE IF EXISTS `requests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `requests` (
  `request_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `category_id` bigint unsigned NOT NULL,
  `submitted_by` bigint unsigned NOT NULL,
  `assigned_to` bigint unsigned DEFAULT NULL,
  `request_title` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `request_description` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `priority` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'NORMAL',
  `request_status` varchar(25) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'SUBMITTED',
  `due_date` datetime DEFAULT NULL,
  `resolved_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`request_id`),
  KEY `idx_request_submitter` (`submitted_by`),
  KEY `idx_request_assignee` (`assigned_to`),
  KEY `idx_request_status` (`request_status`),
  KEY `idx_request_category` (`category_id`),
  CONSTRAINT `fk_request_assignee` FOREIGN KEY (`assigned_to`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_request_category` FOREIGN KEY (`category_id`) REFERENCES `request_categories` (`category_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_request_submitter` FOREIGN KEY (`submitted_by`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_request_priority` CHECK ((`priority` in (_cp850'LOW',_cp850'NORMAL',_cp850'HIGH',_cp850'URGENT'))),
  CONSTRAINT `chk_request_status` CHECK ((`request_status` in (_cp850'SUBMITTED',_cp850'UNDER_REVIEW',_cp850'APPROVED',_cp850'REJECTED',_cp850'IN_PROGRESS',_cp850'RESOLVED',_cp850'CANCELLED')))
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `resource_categories`
--

DROP TABLE IF EXISTS `resource_categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `resource_categories` (
  `category_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `category_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`category_id`),
  UNIQUE KEY `uq_resource_category` (`category_name`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `resource_requisitions`
--

DROP TABLE IF EXISTS `resource_requisitions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `resource_requisitions` (
  `requisition_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `category` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `item_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `quantity` int NOT NULL,
  `estimated_cost` decimal(12,2) DEFAULT NULL,
  `justification` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `remarks` text COLLATE utf8mb4_unicode_ci,
  `reviewed_by` bigint unsigned DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`requisition_id`),
  KEY `fk_resource_req_reviewer` (`reviewed_by`),
  KEY `idx_resource_req_status` (`status`),
  KEY `idx_resource_req_user` (`user_id`),
  CONSTRAINT `fk_resource_req_reviewer` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`user_id`),
  CONSTRAINT `fk_resource_req_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `resources`
--

DROP TABLE IF EXISTS `resources`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `resources` (
  `resource_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `category_id` bigint unsigned NOT NULL,
  `room_id` bigint unsigned DEFAULT NULL,
  `resource_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `resource_code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `total_quantity` int unsigned NOT NULL DEFAULT '1',
  `available_quantity` int unsigned NOT NULL DEFAULT '1',
  `resource_status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`resource_id`),
  UNIQUE KEY `uq_resource_code` (`resource_code`),
  KEY `idx_resource_category` (`category_id`),
  KEY `idx_resource_room` (`room_id`),
  CONSTRAINT `fk_resource_category` FOREIGN KEY (`category_id`) REFERENCES `resource_categories` (`category_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_resource_room` FOREIGN KEY (`room_id`) REFERENCES `rooms` (`room_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_resource_quantity` CHECK (((`total_quantity` > 0) and (`available_quantity` <= `total_quantity`))),
  CONSTRAINT `chk_resource_status` CHECK ((`resource_status` in (_cp850'ACTIVE',_cp850'MAINTENANCE',_cp850'RETIRED')))
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `role_permissions`
--

DROP TABLE IF EXISTS `role_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `role_permissions` (
  `role_permission_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `role_id` bigint unsigned NOT NULL,
  `permission_id` bigint unsigned NOT NULL,
  PRIMARY KEY (`role_permission_id`),
  UNIQUE KEY `uq_role_permission` (`role_id`,`permission_id`),
  KEY `fk_role_permissions_permission` (`permission_id`),
  CONSTRAINT `fk_role_permissions_permission` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`permission_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_role_permissions_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`role_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=149 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `roles`
--

DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `role_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `role_name` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role_code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`role_id`),
  UNIQUE KEY `uq_role_name` (`role_name`),
  UNIQUE KEY `uq_role_code` (`role_code`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `room_bookings`
--

DROP TABLE IF EXISTS `room_bookings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `room_bookings` (
  `booking_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `room_id` bigint unsigned NOT NULL,
  `user_id` bigint unsigned NOT NULL,
  `booking_date` datetime NOT NULL,
  `start_time` datetime NOT NULL,
  `end_time` datetime NOT NULL,
  `purpose` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  PRIMARY KEY (`booking_id`),
  KEY `room_id` (`room_id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `room_bookings_ibfk_1` FOREIGN KEY (`room_id`) REFERENCES `rooms` (`room_id`),
  CONSTRAINT `room_bookings_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `rooms`
--

DROP TABLE IF EXISTS `rooms`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rooms` (
  `room_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `building_id` bigint unsigned NOT NULL,
  `room_number` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `room_name` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `room_type` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `floor_number` int DEFAULT NULL,
  `capacity` int unsigned NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `availability_status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'AVAILABLE',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `is_available` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`room_id`),
  UNIQUE KEY `uq_building_room` (`building_id`,`room_number`),
  KEY `idx_room_type` (`room_type`),
  KEY `idx_room_status` (`availability_status`),
  CONSTRAINT `fk_room_building` FOREIGN KEY (`building_id`) REFERENCES `buildings` (`building_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_room_capacity` CHECK ((`capacity` > 0)),
  CONSTRAINT `chk_room_status` CHECK ((`availability_status` in (_utf8mb4'AVAILABLE',_utf8mb4'MAINTENANCE',_utf8mb4'UNAVAILABLE'))),
  CONSTRAINT `chk_room_type` CHECK ((`room_type` in (_utf8mb4'CLASSROOM',_utf8mb4'LABORATORY',_utf8mb4'SEMINAR_HALL',_utf8mb4'AUDITORIUM',_utf8mb4'MEETING_ROOM',_utf8mb4'OTHER')))
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `staff_requests`
--

DROP TABLE IF EXISTS `staff_requests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `staff_requests` (
  `request_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `category` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `subject` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `remarks` text COLLATE utf8mb4_unicode_ci,
  `reviewed_by` bigint unsigned DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`request_id`),
  KEY `fk_request_reviewer` (`reviewed_by`),
  KEY `idx_request_status` (`status`),
  KEY `idx_request_user` (`user_id`),
  CONSTRAINT `fk_request_reviewer` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`user_id`),
  CONSTRAINT `fk_request_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `user_roles`
--

DROP TABLE IF EXISTS `user_roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_roles` (
  `user_role_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `role_id` bigint unsigned NOT NULL,
  `assigned_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_role_id`),
  UNIQUE KEY `uq_user_role` (`user_id`,`role_id`),
  KEY `idx_user_roles_role` (`role_id`),
  CONSTRAINT `fk_user_roles_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`role_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_user_roles_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `user_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `department_id` bigint unsigned DEFAULT NULL,
  `employee_code` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `full_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `designation` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `account_status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `email_verified` tinyint(1) NOT NULL DEFAULT '0',
  `last_login_at` datetime DEFAULT NULL,
  `failed_login_attempts` int unsigned NOT NULL DEFAULT '0',
  `locked_until` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `uq_user_email` (`email`),
  UNIQUE KEY `uq_employee_code` (`employee_code`),
  KEY `idx_users_department` (`department_id`),
  KEY `idx_users_status` (`account_status`),
  CONSTRAINT `fk_user_department` FOREIGN KEY (`department_id`) REFERENCES `departments` (`department_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `chk_user_status` CHECK ((`account_status` in (_cp850'ACTIVE',_cp850'INACTIVE',_cp850'SUSPENDED')))
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `vendor_quotation_items`
--

DROP TABLE IF EXISTS `vendor_quotation_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `vendor_quotation_items` (
  `quotation_item_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `quotation_id` bigint unsigned NOT NULL,
  `item_id` bigint unsigned NOT NULL,
  `quoted_quantity` int unsigned NOT NULL,
  `quoted_unit_price` decimal(12,2) NOT NULL,
  `remarks` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`quotation_item_id`),
  UNIQUE KEY `uq_quotation_item` (`quotation_id`,`item_id`),
  KEY `fk_quotation_item_requisition_item` (`item_id`),
  CONSTRAINT `fk_quotation_item_quotation` FOREIGN KEY (`quotation_id`) REFERENCES `vendor_quotations` (`quotation_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_quotation_item_requisition_item` FOREIGN KEY (`item_id`) REFERENCES `purchase_requisition_items` (`item_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_quoted_price` CHECK ((`quoted_unit_price` >= 0)),
  CONSTRAINT `chk_quoted_quantity` CHECK ((`quoted_quantity` > 0))
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `vendor_quotations`
--

DROP TABLE IF EXISTS `vendor_quotations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `vendor_quotations` (
  `quotation_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `requisition_id` bigint unsigned NOT NULL,
  `vendor_id` bigint unsigned NOT NULL,
  `quotation_reference` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `quotation_date` date NOT NULL,
  `valid_until` date DEFAULT NULL,
  `total_amount` decimal(14,2) NOT NULL,
  `quotation_status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'RECEIVED',
  `document_path` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`quotation_id`),
  KEY `idx_quotation_requisition` (`requisition_id`),
  KEY `idx_quotation_vendor` (`vendor_id`),
  CONSTRAINT `fk_quotation_requisition` FOREIGN KEY (`requisition_id`) REFERENCES `purchase_requisitions` (`requisition_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_quotation_vendor` FOREIGN KEY (`vendor_id`) REFERENCES `vendors` (`vendor_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_quotation_amount` CHECK ((`total_amount` >= 0)),
  CONSTRAINT `chk_quotation_status` CHECK ((`quotation_status` in (_cp850'RECEIVED',_cp850'UNDER_REVIEW',_cp850'ACCEPTED',_cp850'REJECTED',_cp850'EXPIRED'))),
  CONSTRAINT `chk_quotation_validity` CHECK (((`valid_until` is null) or (`valid_until` >= `quotation_date`)))
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `vendors`
--

DROP TABLE IF EXISTS `vendors`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `vendors` (
  `vendor_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `vendor_name` varchar(180) COLLATE utf8mb4_unicode_ci NOT NULL,
  `contact_person` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `phone` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `address` text COLLATE utf8mb4_unicode_ci,
  `city` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `state` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `postal_code` varchar(15) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `country` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT 'India',
  `gst_number` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `pan_number` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `vendor_status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`vendor_id`),
  UNIQUE KEY `uq_vendor_gst` (`gst_number`),
  UNIQUE KEY `uq_vendor_pan` (`pan_number`),
  KEY `idx_vendor_name` (`vendor_name`),
  CONSTRAINT `chk_vendor_status` CHECK ((`vendor_status` in (_cp850'ACTIVE',_cp850'INACTIVE',_cp850'BLACKLISTED')))
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Temporary view structure for view `vw_booking_statistics`
--

DROP TABLE IF EXISTS `vw_booking_statistics`;
/*!50001 DROP VIEW IF EXISTS `vw_booking_statistics`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vw_booking_statistics` AS SELECT 
 1 AS `booking_status`,
 1 AS `total_bookings`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `vw_dashboard_overview`
--

DROP TABLE IF EXISTS `vw_dashboard_overview`;
/*!50001 DROP VIEW IF EXISTS `vw_dashboard_overview`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vw_dashboard_overview` AS SELECT 
 1 AS `total_users`,
 1 AS `total_departments`,
 1 AS `active_rooms`,
 1 AS `total_bookings`,
 1 AS `pending_bookings`,
 1 AS `total_requests`,
 1 AS `unresolved_requests`,
 1 AS `total_complaints`,
 1 AS `unresolved_complaints`,
 1 AS `total_purchase_requisitions`,
 1 AS `total_events`,
 1 AS `approved_events`,
 1 AS `total_escalations`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `vw_department_request_statistics`
--

DROP TABLE IF EXISTS `vw_department_request_statistics`;
/*!50001 DROP VIEW IF EXISTS `vw_department_request_statistics`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vw_department_request_statistics` AS SELECT 
 1 AS `department_id`,
 1 AS `department_name`,
 1 AS `total_requests`,
 1 AS `resolved_requests`,
 1 AS `unresolved_requests`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `vw_event_statistics`
--

DROP TABLE IF EXISTS `vw_event_statistics`;
/*!50001 DROP VIEW IF EXISTS `vw_event_statistics`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vw_event_statistics` AS SELECT 
 1 AS `event_status`,
 1 AS `total_events`,
 1 AS `expected_attendees`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `vw_purchase_statistics`
--

DROP TABLE IF EXISTS `vw_purchase_statistics`;
/*!50001 DROP VIEW IF EXISTS `vw_purchase_statistics`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vw_purchase_statistics` AS SELECT 
 1 AS `requisition_status`,
 1 AS `total_requisitions`,
 1 AS `total_estimated_amount`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `vw_request_statistics`
--

DROP TABLE IF EXISTS `vw_request_statistics`;
/*!50001 DROP VIEW IF EXISTS `vw_request_statistics`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vw_request_statistics` AS SELECT 
 1 AS `category_name`,
 1 AS `request_status`,
 1 AS `total_requests`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `vw_room_utilization`
--

DROP TABLE IF EXISTS `vw_room_utilization`;
/*!50001 DROP VIEW IF EXISTS `vw_room_utilization`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vw_room_utilization` AS SELECT 
 1 AS `room_id`,
 1 AS `room_number`,
 1 AS `room_name`,
 1 AS `room_type`,
 1 AS `capacity`,
 1 AS `booked_hours`,
 1 AS `utilization_percentage`*/;
SET character_set_client = @saved_cs_client;

--
-- Final view structure for view `vw_booking_statistics`
--

/*!50001 DROP VIEW IF EXISTS `vw_booking_statistics`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = cp850 */;
/*!50001 SET character_set_results     = cp850 */;
/*!50001 SET collation_connection      = cp850_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 SQL SECURITY DEFINER */
/*!50001 VIEW `vw_booking_statistics` AS select `bookings`.`booking_status` AS `booking_status`,count(0) AS `total_bookings` from `bookings` group by `bookings`.`booking_status` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `vw_dashboard_overview`
--

/*!50001 DROP VIEW IF EXISTS `vw_dashboard_overview`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = cp850 */;
/*!50001 SET character_set_results     = cp850 */;
/*!50001 SET collation_connection      = cp850_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 SQL SECURITY DEFINER */
/*!50001 VIEW `vw_dashboard_overview` AS select (select count(0) from `users`) AS `total_users`,(select count(0) from `departments`) AS `total_departments`,(select count(0) from `rooms` where (`rooms`.`is_active` = 1)) AS `active_rooms`,(select count(0) from `bookings`) AS `total_bookings`,(select count(0) from `bookings` where (`bookings`.`booking_status` = 'PENDING')) AS `pending_bookings`,(select count(0) from `requests`) AS `total_requests`,(select count(0) from `requests` where (`requests`.`resolved_at` is null)) AS `unresolved_requests`,(select count(0) from `complaints`) AS `total_complaints`,(select count(0) from `complaints` where (`complaints`.`resolved_at` is null)) AS `unresolved_complaints`,(select count(0) from `purchase_requisitions`) AS `total_purchase_requisitions`,(select count(0) from `events`) AS `total_events`,(select count(0) from `events` where (`events`.`event_status` = 'APPROVED')) AS `approved_events`,(select count(0) from `escalation_history`) AS `total_escalations` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `vw_department_request_statistics`
--

/*!50001 DROP VIEW IF EXISTS `vw_department_request_statistics`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = cp850 */;
/*!50001 SET character_set_results     = cp850 */;
/*!50001 SET collation_connection      = cp850_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 SQL SECURITY DEFINER */
/*!50001 VIEW `vw_department_request_statistics` AS select `d`.`department_id` AS `department_id`,`d`.`department_name` AS `department_name`,count(`r`.`request_id`) AS `total_requests`,sum((case when (`r`.`resolved_at` is not null) then 1 else 0 end)) AS `resolved_requests`,sum((case when (`r`.`resolved_at` is null) then 1 else 0 end)) AS `unresolved_requests` from ((`departments` `d` left join `users` `u` on((`d`.`department_id` = `u`.`department_id`))) left join `requests` `r` on((`u`.`user_id` = `r`.`submitted_by`))) group by `d`.`department_id`,`d`.`department_name` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `vw_event_statistics`
--

/*!50001 DROP VIEW IF EXISTS `vw_event_statistics`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = cp850 */;
/*!50001 SET character_set_results     = cp850 */;
/*!50001 SET collation_connection      = cp850_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 SQL SECURITY DEFINER */
/*!50001 VIEW `vw_event_statistics` AS select `events`.`event_status` AS `event_status`,count(0) AS `total_events`,coalesce(sum(`events`.`expected_attendees`),0) AS `expected_attendees` from `events` group by `events`.`event_status` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `vw_purchase_statistics`
--

/*!50001 DROP VIEW IF EXISTS `vw_purchase_statistics`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = cp850 */;
/*!50001 SET character_set_results     = cp850 */;
/*!50001 SET collation_connection      = cp850_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 SQL SECURITY DEFINER */
/*!50001 VIEW `vw_purchase_statistics` AS select `purchase_requisitions`.`requisition_status` AS `requisition_status`,count(0) AS `total_requisitions`,coalesce(sum(`purchase_requisitions`.`estimated_total`),0) AS `total_estimated_amount` from `purchase_requisitions` group by `purchase_requisitions`.`requisition_status` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `vw_request_statistics`
--

/*!50001 DROP VIEW IF EXISTS `vw_request_statistics`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = cp850 */;
/*!50001 SET character_set_results     = cp850 */;
/*!50001 SET collation_connection      = cp850_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 SQL SECURITY DEFINER */
/*!50001 VIEW `vw_request_statistics` AS select `rc`.`category_name` AS `category_name`,`r`.`request_status` AS `request_status`,count(0) AS `total_requests` from (`requests` `r` join `request_categories` `rc` on((`r`.`category_id` = `rc`.`category_id`))) group by `rc`.`category_name`,`r`.`request_status` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `vw_room_utilization`
--

/*!50001 DROP VIEW IF EXISTS `vw_room_utilization`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = cp850 */;
/*!50001 SET character_set_results     = cp850 */;
/*!50001 SET collation_connection      = cp850_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 SQL SECURITY DEFINER */
/*!50001 VIEW `vw_room_utilization` AS select `rm`.`room_id` AS `room_id`,`rm`.`room_number` AS `room_number`,`rm`.`room_name` AS `room_name`,`rm`.`room_type` AS `room_type`,`rm`.`capacity` AS `capacity`,coalesce((sum(timestampdiff(MINUTE,greatest(`b`.`start_time`,(now() - interval 30 day)),least(`b`.`end_time`,now()))) / 60.0),0) AS `booked_hours`,round(((coalesce((sum(timestampdiff(MINUTE,greatest(`b`.`start_time`,(now() - interval 30 day)),least(`b`.`end_time`,now()))) / 60.0),0) / 720.0) * 100),2) AS `utilization_percentage` from (`rooms` `rm` left join `bookings` `b` on(((`rm`.`room_id` = `b`.`room_id`) and (`b`.`booking_status` in ('APPROVED','COMPLETED')) and (`b`.`start_time` < now()) and (`b`.`end_time` > (now() - interval 30 day))))) group by `rm`.`room_id`,`rm`.`room_number`,`rm`.`room_name`,`rm`.`room_type`,`rm`.`capacity` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-26 15:17:55


-- =========================================================
-- DEFAULT SEED DATA: PENDING AUTOMATION
-- =========================================================

-- 1. Request categories
INSERT IGNORE INTO request_categories (category_name, description)
VALUES
('Academic Support', 'Requests related to academic activities'),
('Infrastructure', 'Requests related to campus infrastructure'),
('IT Support', 'Computer, network and software support requests'),
('Administrative', 'Administrative and office-related requests'),
('Maintenance', 'Maintenance and repair requests');


-- 2. Rule-based assignment rules
INSERT INTO assignment_rules (
    rule_name,
    module_code,
    request_category_id,
    department_id,
    assign_to_role_id,
    assign_to_user_id,
    priority,
    is_active
)
SELECT
    seed.rule_name,
    seed.module_code,
    rc.category_id,
    NULL,
    r.role_id,
    NULL,
    seed.priority,
    1
FROM (
    SELECT
        'Seed: Academic Support Assignment' AS rule_name,
        'STAFF_REQUEST' AS module_code,
        'Academic Support' AS category_name,
        'HOD' AS role_code,
        1 AS priority

    UNION ALL

    SELECT
        'Seed: Infrastructure Assignment',
        'MAINTENANCE_COMPLAINT',
        'Infrastructure',
        'STAFF',
        2

    UNION ALL

    SELECT
        'Seed: IT Support Assignment',
        'STAFF_REQUEST',
        'IT Support',
        'HOD',
        3

    UNION ALL

    SELECT
        'Seed: Administrative Assignment',
        'STAFF_REQUEST',
        'Administrative',
        'HOD',
        4

    UNION ALL

    SELECT
        'Seed: Maintenance Assignment',
        'MAINTENANCE_COMPLAINT',
        'Maintenance',
        'STAFF',
        5
) AS seed

JOIN request_categories rc
    ON rc.category_name = seed.category_name

JOIN roles r
    ON r.role_code = seed.role_code

WHERE NOT EXISTS (
    SELECT 1
    FROM assignment_rules existing
    WHERE existing.rule_name = seed.rule_name
      AND existing.module_code = seed.module_code
);


-- 3. Escalation rules
INSERT INTO escalation_rules (
    rule_name,
    module_code,
    threshold_minutes,
    escalation_level,
    notify_role_id,
    notify_user_id,
    escalation_action,
    is_active
)
SELECT
    seed.rule_name,
    seed.module_code,
    seed.threshold_minutes,
    seed.escalation_level,
    r.role_id,
    NULL,
    seed.escalation_action,
    1
FROM (
    SELECT
        'Seed: Staff Request Reminder' AS rule_name,
        'STAFF_REQUEST' AS module_code,
        1440 AS threshold_minutes,
        1 AS escalation_level,
        'HOD' AS role_code,
        'NOTIFY' AS escalation_action

    UNION ALL

    SELECT
        'Seed: Staff Request Admin Escalation',
        'STAFF_REQUEST',
        2880,
        2,
        'ADMIN',
        'NOTIFY_AND_REASSIGN'

    UNION ALL

    SELECT
        'Seed: Complaint Escalation',
        'MAINTENANCE_COMPLAINT',
        1440,
        1,
        'HOD',
        'NOTIFY'

    UNION ALL

    SELECT
        'Seed: Complaint Admin Escalation',
        'MAINTENANCE_COMPLAINT',
        2880,
        2,
        'ADMIN',
        'NOTIFY_AND_REASSIGN'

    UNION ALL

    SELECT
        'Seed: Requisition Escalation',
        'RESOURCE_REQUISITION',
        2880,
        1,
        'ADMIN',
        'NOTIFY'

    UNION ALL

    SELECT
        'Seed: Event Approval Escalation',
        'EVENT_APPROVAL',
        1440,
        1,
        'HOD',
        'NOTIFY'
) AS seed

JOIN roles r
    ON r.role_code = seed.role_code

WHERE NOT EXISTS (
    SELECT 1
    FROM escalation_rules existing
    WHERE existing.module_code = seed.module_code
      AND existing.escalation_level = seed.escalation_level
);
