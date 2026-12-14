-- Migration: Add content_tools, material_types, design_packages
CREATE TABLE content_tools (
  id CHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  category VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  url VARCHAR(500) NOT NULL,
  logo_url VARCHAR(500) NULL,
  badge_color VARCHAR(30) NOT NULL DEFAULT 'blue',
  education_levels JSON NOT NULL,
  material_type_ids JSON NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL,
  INDEX content_tools_is_active_sort_order_idx (is_active, sort_order)
);

CREATE TABLE material_types (
  id CHAR(36) NOT NULL PRIMARY KEY,
  code VARCHAR(60) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  description TEXT NOT NULL,
  icon VARCHAR(60) NOT NULL DEFAULT 'sparkles',
  education_levels JSON NOT NULL,
  ai_guidance TEXT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL,
  INDEX material_types_is_active_sort_order_idx (is_active, sort_order)
);

CREATE TABLE design_packages (
  id CHAR(36) NOT NULL PRIMARY KEY,
  owner_id CHAR(36) NOT NULL,
  lesson_info JSON NOT NULL,
  material_type_id CHAR(36) NOT NULL,
  material_type_name VARCHAR(150) NOT NULL,
  package_json JSON NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL,
  INDEX design_packages_owner_id_created_at_idx (owner_id, created_at),
  CONSTRAINT fk_dp_owner FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
);
