CREATE DATABASE IF NOT EXISTS face_recognition
    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE face_recognition;

CREATE TABLE IF NOT EXISTS persons (
    person_id      VARCHAR(50) PRIMARY KEY,
    full_name      VARCHAR(200) NOT NULL,
    department     VARCHAR(100),
    role           VARCHAR(100),
    register_date  DATE,
    is_active      BOOLEAN DEFAULT TRUE,
    INDEX idx_department (department)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS recognition_logs (
    log_id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    person_id      VARCHAR(50),
    timestamp      DATETIME DEFAULT CURRENT_TIMESTAMP,
    confidence     FLOAT,
    image_url      VARCHAR(500),
    location       VARCHAR(100),
    FOREIGN KEY (person_id) REFERENCES persons(person_id),
    INDEX idx_timestamp (timestamp),
    INDEX idx_person (person_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS models (
    model_id       INT AUTO_INCREMENT PRIMARY KEY,
    version        VARCHAR(50),
    train_date     DATETIME,
    accuracy       FLOAT,
    checkpoint_url VARCHAR(500)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
