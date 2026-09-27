CREATE DATABASE Towalbk;

USE Towalbk;

CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) COLLATE utf8mb4_unicode_520_ci NOT NULL,
  `email` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL UNIQUE,
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
)

INSERT INTO `users` VALUES (1,'Zael Listamzel','zael@glassred.mx','Towalbk'),(2,'Mierv Redofre','mierv@towalbk.mx','Towalbk');
UNLOCK TABLES;

SELECT * FROM users;