-- Migration: Add work_groups, badge_color, summary_json, file_data to policy_documents; add user_policy_checklists & prompt_samples
ALTER TABLE policy_documents
  ADD COLUMN work_groups JSON NULL,
  ADD COLUMN badge_color VARCHAR(30) NOT NULL DEFAULT 'blue',
  ADD COLUMN summary_json JSON NULL,
  ADD COLUMN file_data LONGBLOB NULL;

CREATE TABLE user_policy_checklists (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  policy_id CHAR(36) NOT NULL,
  checked_items JSON NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  UNIQUE KEY user_policy_checklists_user_id_policy_id_key (user_id, policy_id),
  CONSTRAINT fk_upc_policy FOREIGN KEY (policy_id) REFERENCES policy_documents(id) ON DELETE CASCADE
);

CREATE TABLE prompt_samples (
  id CHAR(36) NOT NULL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  category VARCHAR(100) NOT NULL,
  short_desc TEXT NULL,
  prompt_content LONGTEXT NOT NULL,
  example_output LONGTEXT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL,
  INDEX prompt_samples_is_active_sort_order_idx (is_active, sort_order)
);
