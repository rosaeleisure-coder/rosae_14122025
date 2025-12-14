CREATE TABLE `activity_logs` (
	`id` varchar(255) NOT NULL,
	`user_id` varchar(255) NOT NULL,
	`action` text NOT NULL,
	`resource_type` text NOT NULL,
	`resource_id` text,
	`details` text,
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `activity_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `ad_spends` (
	`id` varchar(255) NOT NULL,
	`date` text NOT NULL,
	`platform` text NOT NULL DEFAULT ('Meta Ads'),
	`campaign_name` text NOT NULL,
	`ad_set_name` text,
	`ad_name` text,
	`ad_spend` double NOT NULL DEFAULT 0,
	`total_leads` int NOT NULL DEFAULT 0,
	`good_leads` int NOT NULL DEFAULT 0,
	`bad_leads` int NOT NULL DEFAULT 0,
	`sales_count` int,
	`revenue` double,
	`impressions` int,
	`clicks` int,
	`created_by` varchar(255),
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `ad_spends_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `bookings` (
	`id` varchar(255) NOT NULL,
	`theatre_name` text NOT NULL,
	`time_slot` text NOT NULL,
	`guests` int NOT NULL,
	`customer_name` text NOT NULL,
	`phone_number` text,
	`age` int,
	`total_amount` double NOT NULL DEFAULT 0,
	`cash_amount` double NOT NULL DEFAULT 0,
	`upi_amount` double NOT NULL DEFAULT 0,
	`snacks_amount` double NOT NULL DEFAULT 0,
	`snacks_cash` double NOT NULL DEFAULT 0,
	`snacks_upi` double NOT NULL DEFAULT 0,
	`booking_date` text NOT NULL,
	`is_eighteen_plus` boolean NOT NULL DEFAULT true,
	`eighteen_plus_reason` text,
	`eighteen_plus_description` text,
	`visited` boolean NOT NULL DEFAULT true,
	`visited_reason` text,
	`visited_description` text,
	`repeat_count` int NOT NULL DEFAULT 0,
	`created_by` varchar(255),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	`refund_status` text DEFAULT ('none'),
	`refund_amount` double NOT NULL DEFAULT 0,
	`refund_reason` text,
	`refunded_at` text,
	`refund_requested_by` varchar(255),
	`refund_approved_by` varchar(255),
	`review_flag` boolean NOT NULL DEFAULT false,
	`cdl_link_id` text,
	`cdl_completed` boolean NOT NULL DEFAULT false,
	`cdl_submission_id` text,
	`is_locked` boolean NOT NULL DEFAULT false,
	`google_event_id` text,
	`confirmation_sent` boolean NOT NULL DEFAULT false,
	`reminder_day_before_sent` boolean NOT NULL DEFAULT false,
	`reminder_one_hour_sent` boolean NOT NULL DEFAULT false,
	`reminder_half_hour_sent` boolean NOT NULL DEFAULT false,
	`booking_created_at` timestamp DEFAULT (now()),
	`confirmation_attempts` int NOT NULL DEFAULT 0,
	`confirmation_last_attempt` text,
	`confirmation_failure_reason` text,
	`confirmation_next_retry` text,
	`show_date` text,
	`show_start_time` text,
	`show_end_time` text,
	CONSTRAINT `bookings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `calendar_events` (
	`id` varchar(255) NOT NULL,
	`booking_id` varchar(255) NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`start_time` text NOT NULL,
	`end_time` text NOT NULL,
	`location` text,
	`status` text DEFAULT ('confirmed'),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `calendar_events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `calendar_sync_logs` (
	`id` varchar(255) NOT NULL,
	`timestamp` text NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`operation` text NOT NULL,
	`status` text NOT NULL,
	`details` text,
	`event_id` text,
	`booking_id` varchar(255),
	`error_message` text,
	`duration_ms` int,
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `calendar_sync_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `calendar_watch_channels` (
	`id` varchar(255) NOT NULL,
	`channel_id` text NOT NULL,
	`resource_id` text NOT NULL,
	`calendar_id` text NOT NULL DEFAULT ('primary'),
	`expiration` int NOT NULL,
	`sync_token` text,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `calendar_watch_channels_id` PRIMARY KEY(`id`),
	CONSTRAINT `calendar_watch_channels_channel_id_unique` UNIQUE(`channel_id`)
);
--> statement-breakpoint
CREATE TABLE `cash_handin_items` (
	`id` varchar(255) NOT NULL,
	`handin_id` varchar(255) NOT NULL,
	`transaction_id` varchar(255) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `cash_handin_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cash_handins` (
	`id` varchar(255) NOT NULL,
	`employee_id` varchar(255) NOT NULL,
	`handin_date` text NOT NULL,
	`reported_total_cents` int NOT NULL,
	`counted_total_cents` int NOT NULL,
	`variance_cents` int NOT NULL,
	`currency` text NOT NULL DEFAULT ('INR'),
	`status` text NOT NULL DEFAULT ('pending'),
	`variance_reason` text,
	`processed_by` varchar(255),
	`processed_at` text,
	`created_by` varchar(255) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `cash_handins_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cash_transactions` (
	`id` varchar(255) NOT NULL,
	`amount_cents` int NOT NULL,
	`currency` text NOT NULL DEFAULT ('INR'),
	`transaction_type` text NOT NULL,
	`employee_id` varchar(255) NOT NULL,
	`booking_id` varchar(255),
	`payment_source` text,
	`note` text,
	`reconciled` boolean NOT NULL DEFAULT false,
	`reconciled_at` text,
	`handin_id` text,
	`metadata` text,
	`created_by` varchar(255),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `cash_transactions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `commission_rules` (
	`id` varchar(255) NOT NULL,
	`employee_id` varchar(255) NOT NULL,
	`threshold_type` text NOT NULL DEFAULT ('shows'),
	`threshold_value` double NOT NULL DEFAULT 0,
	`percentage` double NOT NULL DEFAULT 0,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `commission_rules_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `commissions` (
	`id` varchar(255) NOT NULL,
	`employee_id` varchar(255) NOT NULL,
	`month` text NOT NULL,
	`amount` double NOT NULL DEFAULT 0,
	`description` text,
	`date` text NOT NULL,
	`type` text NOT NULL DEFAULT ('manual'),
	`rule_id` varchar(255),
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `commissions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `configurations` (
	`key` varchar(255) NOT NULL,
	`value` text NOT NULL,
	`updated_by` varchar(255),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `configurations_key` PRIMARY KEY(`key`)
);
--> statement-breakpoint
CREATE TABLE `customer_tickets` (
	`id` varchar(255) NOT NULL,
	`booking_id` varchar(255) NOT NULL,
	`reason` text NOT NULL,
	`notes` text,
	`time_slot` text,
	`status` text DEFAULT ('open'),
	`created_by` varchar(255),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	`deleted_at` timestamp,
	CONSTRAINT `customer_tickets_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `daily_income` (
	`id` varchar(255) NOT NULL,
	`date` text NOT NULL,
	`number_of_shows` int NOT NULL,
	`cash_received` double NOT NULL DEFAULT 0,
	`upi_received` double NOT NULL DEFAULT 0,
	`other_payments` double NOT NULL DEFAULT 0,
	`notes` text,
	`adjusted_shows` int,
	`adjusted_revenue` double,
	`refund_total` double,
	`created_by` varchar(255),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `daily_income_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `employee_monthly_adjustments` (
	`id` varchar(255) NOT NULL,
	`employee_id` varchar(255) NOT NULL,
	`month` text NOT NULL,
	`overtime_allowance` double NOT NULL DEFAULT 0,
	`leaves_days` double NOT NULL DEFAULT 0,
	`lop_days` double NOT NULL DEFAULT 0,
	`basic_amount` double NOT NULL DEFAULT 0,
	`commission_amount` double NOT NULL DEFAULT 0,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `employee_monthly_adjustments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `employee_payroll_settings` (
	`id` varchar(255) NOT NULL,
	`employee_id` varchar(255) NOT NULL,
	`basic_percent` double NOT NULL DEFAULT 40,
	`basic_amount_monthly` double DEFAULT 0,
	`hra_percent` double NOT NULL DEFAULT 20,
	`allowance_percent` double NOT NULL DEFAULT 35,
	`lta_percent` double NOT NULL DEFAULT 5,
	`pf_percent` double NOT NULL DEFAULT 12,
	`professional_tax_amount` double NOT NULL DEFAULT 200,
	`rounding_mode` text NOT NULL DEFAULT ('nearest'),
	`rounding_to` int NOT NULL DEFAULT 1,
	`ot_rate_per_hour` double NOT NULL DEFAULT 100,
	`ot_rate_per_half_hour` double NOT NULL DEFAULT 60,
	`ot_daily_cap` double DEFAULT 0,
	`ot_monthly_cap` double DEFAULT 0,
	`created_by` varchar(255),
	`updated_by` varchar(255),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `employee_payroll_settings_id` PRIMARY KEY(`id`),
	CONSTRAINT `employee_payroll_settings_employee_id_unique` UNIQUE(`employee_id`)
);
--> statement-breakpoint
CREATE TABLE `employee_profiles` (
	`id` varchar(255) NOT NULL,
	`user_id` varchar(255) NOT NULL,
	`designation` text,
	`role_title` text,
	`doj` text,
	`ctc_annual` double NOT NULL DEFAULT 0,
	`pan` text,
	`uan` text,
	`pf_number` text,
	`bank_account_name` text,
	`bank_account_number` text,
	`ifsc` text,
	`bank_name` text,
	`branch` text,
	`documents_json` text,
	`active` boolean NOT NULL DEFAULT true,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `employee_profiles_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `expenses` (
	`id` varchar(255) NOT NULL,
	`category` text NOT NULL,
	`description` text NOT NULL,
	`amount` double NOT NULL,
	`expense_date` text NOT NULL,
	`paid_cash` double,
	`paid_upi` double,
	`paid_via` text,
	`creator_name` text,
	`created_by` varchar(255),
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `expenses_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `feedbacks` (
	`id` varchar(255) NOT NULL,
	`booking_id` varchar(255) NOT NULL,
	`booking_date` text,
	`time_slot` text,
	`theatre_name` text,
	`customer_name` text,
	`phone_number` text,
	`collected` boolean NOT NULL DEFAULT true,
	`reason` text,
	`created_by` varchar(255),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `feedbacks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `follow_ups` (
	`id` varchar(255) NOT NULL,
	`booking_id` varchar(255),
	`customer_name` text,
	`phone_number` text,
	`reason` text,
	`type` text DEFAULT ('feedback'),
	`status` text DEFAULT ('pending'),
	`due_at` text,
	`completed_at` text,
	`notified_overdue_at` text,
	`created_by` varchar(255),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `follow_ups_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `google_tokens` (
	`id` varchar(255) NOT NULL,
	`access_token` text,
	`refresh_token` text,
	`expiry_date` int,
	`token_type` text DEFAULT ('Bearer'),
	`scope` text,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `google_tokens_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `infrastructure_issue_comments` (
	`id` varchar(255) NOT NULL,
	`issue_id` varchar(255) NOT NULL,
	`comment` text NOT NULL,
	`created_by` varchar(255) NOT NULL,
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `infrastructure_issue_comments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `infrastructure_issues` (
	`id` varchar(255) NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`customer_details` text,
	`assigned_employee` varchar(255),
	`expected_completion_date` text,
	`status` text DEFAULT ('In-progress'),
	`root_cause` text,
	`resolution_steps` text,
	`created_by` varchar(255) NOT NULL,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `infrastructure_issues_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `lead_infos` (
	`id` varchar(255) NOT NULL,
	`date` text NOT NULL,
	`shift` text NOT NULL,
	`source` text NOT NULL,
	`total_leads` int NOT NULL DEFAULT 0,
	`good_leads` int NOT NULL DEFAULT 0,
	`bad_leads` int NOT NULL DEFAULT 0,
	`calls_made` int NOT NULL DEFAULT 0,
	`description` text,
	`created_by` varchar(255),
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `lead_infos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `leave_applications` (
	`id` varchar(255) NOT NULL,
	`user_id` varchar(255) NOT NULL,
	`leave_type` text NOT NULL DEFAULT ('PTO'),
	`start_date` text NOT NULL,
	`end_date` text NOT NULL,
	`partial_day` text,
	`reason` text NOT NULL,
	`keys_holder_id` varchar(255),
	`keys_holder_name` text,
	`coverage_by_id` varchar(255),
	`coverage_by_name` text,
	`attach_document_url` text,
	`comp_off_used` boolean DEFAULT false,
	`status` text DEFAULT ('pending'),
	`override_one_day_rule` boolean DEFAULT false,
	`override_reason` text,
	`reviewed_by` varchar(255),
	`reviewed_at` text,
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `leave_applications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `leave_balances` (
	`id` varchar(255) NOT NULL,
	`user_id` varchar(255) NOT NULL,
	`leave_type_code` text NOT NULL,
	`year` int NOT NULL,
	`allocated` double NOT NULL DEFAULT 0,
	`used` double NOT NULL DEFAULT 0,
	`carried_over` double NOT NULL DEFAULT 0,
	CONSTRAINT `leave_balances_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `leave_types` (
	`id` varchar(255) NOT NULL,
	`code` text NOT NULL,
	`name` text NOT NULL,
	`default_annual` int NOT NULL DEFAULT 0,
	`active` boolean NOT NULL DEFAULT true,
	CONSTRAINT `leave_types_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `login_tracker` (
	`id` varchar(255) NOT NULL,
	`user_id` varchar(255) NOT NULL,
	`email` text,
	`login_time` text NOT NULL,
	`logout_time` text,
	`session_duration_sec` int,
	`device_type` text,
	`user_agent` text,
	`ip_address` text,
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `login_tracker_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notes` (
	`id` varchar(255) NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`reminder_date` text,
	`status` text DEFAULT ('pending'),
	`created_by` varchar(255) NOT NULL,
	`assigned_employees` text,
	`booking_id` varchar(255),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `notes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` varchar(255) NOT NULL,
	`user_id` varchar(255) NOT NULL,
	`title` text NOT NULL,
	`body` text,
	`type` text DEFAULT ('leave'),
	`is_read` boolean NOT NULL DEFAULT false,
	`related_type` text,
	`related_id` text,
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `overtime_requests` (
	`id` varchar(255) NOT NULL,
	`employee_id` varchar(255) NOT NULL,
	`month` text NOT NULL,
	`hours` double NOT NULL DEFAULT 0,
	`reason` text,
	`status` text NOT NULL DEFAULT ('pending'),
	`approved_hours` double,
	`amount` double,
	`approved_by` varchar(255),
	`approved_at` text,
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `overtime_requests_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `payroll_settings` (
	`id` varchar(255) NOT NULL,
	`basic_percent` double NOT NULL DEFAULT 40,
	`basic_amount_monthly` double DEFAULT 0,
	`hra_percent` double NOT NULL DEFAULT 20,
	`allowance_percent` double NOT NULL DEFAULT 35,
	`lta_percent` double NOT NULL DEFAULT 5,
	`pf_percent` double NOT NULL DEFAULT 12,
	`professional_tax_amount` double NOT NULL DEFAULT 200,
	`rounding_mode` text NOT NULL DEFAULT ('nearest'),
	`rounding_to` int NOT NULL DEFAULT 1,
	`ot_rate_per_hour` double NOT NULL DEFAULT 100,
	`ot_rate_per_half_hour` double NOT NULL DEFAULT 60,
	`ot_daily_cap` double DEFAULT 0,
	`ot_monthly_cap` double DEFAULT 0,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_by` varchar(255),
	`updated_by` varchar(255),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `payroll_settings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `payslip_downloads` (
	`id` varchar(255) NOT NULL,
	`payslip_id` varchar(255) NOT NULL,
	`user_id` varchar(255) NOT NULL,
	`downloaded_at` timestamp DEFAULT (now()),
	CONSTRAINT `payslip_downloads_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `payslip_items` (
	`id` varchar(255) NOT NULL,
	`payslip_id` varchar(255) NOT NULL,
	`category` text NOT NULL,
	`label` text NOT NULL,
	`amount` double NOT NULL DEFAULT 0,
	`meta` text,
	CONSTRAINT `payslip_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `payslips` (
	`id` varchar(255) NOT NULL,
	`employee_id` varchar(255) NOT NULL,
	`month` text NOT NULL,
	`version` int NOT NULL DEFAULT 1,
	`gross_earnings` double NOT NULL DEFAULT 0,
	`total_deductions` double NOT NULL DEFAULT 0,
	`net_pay` double NOT NULL DEFAULT 0,
	`net_pay_words` text,
	`rounding_adjustment` double NOT NULL DEFAULT 0,
	`file_path` text,
	`created_by` varchar(255),
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `payslips_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `refund_requests` (
	`id` varchar(255) NOT NULL,
	`booking_id` varchar(255) NOT NULL,
	`amount` double NOT NULL DEFAULT 0,
	`reason` text NOT NULL,
	`status` text NOT NULL DEFAULT ('pending'),
	`requested_by` varchar(255) NOT NULL,
	`approved_by` varchar(255),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `refund_requests_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `reschedules` (
	`id` varchar(255) NOT NULL,
	`booking_id` varchar(255) NOT NULL,
	`old_date` text NOT NULL,
	`old_time_slot` text NOT NULL,
	`new_date` text NOT NULL,
	`new_time_slot` text NOT NULL,
	`reason` text NOT NULL,
	`created_by` varchar(255),
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `reschedules_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `revenue_goals` (
	`id` varchar(255) NOT NULL,
	`month` text NOT NULL,
	`goal_amount` int NOT NULL,
	`created_by` varchar(255),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `revenue_goals_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `reviews` (
	`id` varchar(255) NOT NULL,
	`booking_id` varchar(255) NOT NULL,
	`phone` text,
	`name` text,
	`token` text NOT NULL,
	`status` text DEFAULT ('pending'),
	`requested_at` timestamp DEFAULT (now()),
	`submitted_at` text,
	`verified_at` text,
	`verification_method` text,
	`gmaps_place_id` text,
	`gmaps_review_id` text,
	`note` text,
	CONSTRAINT `reviews_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sales_reports` (
	`id` varchar(255) NOT NULL,
	`report_date` text NOT NULL,
	`total_revenue` double NOT NULL DEFAULT 0,
	`food_sales` double NOT NULL DEFAULT 0,
	`screen_sales` double NOT NULL DEFAULT 0,
	`total_bookings` int NOT NULL DEFAULT 0,
	`total_guests` int NOT NULL DEFAULT 0,
	`avg_booking_value` double NOT NULL DEFAULT 0,
	`created_by` varchar(255),
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `sales_reports_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`sid` varchar(255) NOT NULL,
	`sess` text NOT NULL,
	`expire` timestamp NOT NULL,
	CONSTRAINT `sessions_sid` PRIMARY KEY(`sid`)
);
--> statement-breakpoint
CREATE TABLE `tasks` (
	`id` varchar(255) NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`assigned_users` text,
	`status` text DEFAULT ('pending'),
	`notes` text,
	`date` text NOT NULL,
	`created_by` varchar(255) NOT NULL,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `tasks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` varchar(255) NOT NULL,
	`email` text,
	`first_name` text,
	`last_name` text,
	`profile_image_url` text,
	`password_hash` text,
	`role` text DEFAULT ('employee'),
	`active` boolean NOT NULL DEFAULT true,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `venue_settings` (
	`id` varchar(255) NOT NULL,
	`venue_name` text NOT NULL,
	`timezone` text NOT NULL DEFAULT ('Asia/Kolkata'),
	`currency` text NOT NULL DEFAULT ('INR'),
	`updated_by` varchar(255),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `venue_settings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cdl_cakes` (
	`id` varchar(255) NOT NULL,
	`name` text NOT NULL,
	`category` text NOT NULL DEFAULT ('normal'),
	`description` text,
	`images` text,
	`image_url` text,
	`price` double NOT NULL DEFAULT 0,
	`is_active` boolean NOT NULL DEFAULT true,
	`selection_count` int NOT NULL DEFAULT 0,
	`created_by` varchar(255),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `cdl_cakes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cdl_coupon_usage` (
	`id` varchar(255) NOT NULL,
	`coupon_id` text NOT NULL,
	`submission_id` text NOT NULL,
	`booking_id` text NOT NULL,
	`discount_applied` double NOT NULL,
	`used_at` timestamp DEFAULT (now()),
	CONSTRAINT `cdl_coupon_usage_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cdl_coupons` (
	`id` varchar(255) NOT NULL,
	`code` text NOT NULL,
	`discount_type` text NOT NULL DEFAULT ('percentage'),
	`discount_value` double NOT NULL,
	`min_order_amount` double,
	`max_discount` double,
	`valid_from` text NOT NULL,
	`valid_until` text NOT NULL,
	`usage_limit` int,
	`used_count` int NOT NULL DEFAULT 0,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_by` varchar(255),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `cdl_coupons_id` PRIMARY KEY(`id`),
	CONSTRAINT `cdl_coupons_code_unique` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `cdl_decorations` (
	`id` varchar(255) NOT NULL,
	`name` text NOT NULL,
	`category` text NOT NULL DEFAULT ('other'),
	`description` text,
	`images` text,
	`image_url` text,
	`price` double NOT NULL DEFAULT 0,
	`is_active` boolean NOT NULL DEFAULT true,
	`selection_count` int NOT NULL DEFAULT 0,
	`created_by` varchar(255),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `cdl_decorations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cdl_gallery` (
	`id` varchar(255) NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`theme_id` varchar(255),
	`images` text NOT NULL,
	`tags` text,
	`is_featured` boolean NOT NULL DEFAULT false,
	`view_count` int NOT NULL DEFAULT 0,
	`created_by` varchar(255),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `cdl_gallery_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cdl_links` (
	`id` varchar(255) NOT NULL,
	`token` text NOT NULL,
	`booking_id` text NOT NULL,
	`booking_date` text,
	`cake_points` double NOT NULL DEFAULT 0,
	`theme_points` double NOT NULL DEFAULT 0,
	`decoration_points` double NOT NULL DEFAULT 0,
	`total_points` double NOT NULL DEFAULT 0,
	`status` text NOT NULL DEFAULT ('active'),
	`created_by` varchar(255),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `cdl_links_id` PRIMARY KEY(`id`),
	CONSTRAINT `cdl_links_token_unique` UNIQUE(`token`),
	CONSTRAINT `cdl_links_booking_id_unique` UNIQUE(`booking_id`)
);
--> statement-breakpoint
CREATE TABLE `cdl_submissions` (
	`id` varchar(255) NOT NULL,
	`cdl_link_id` text NOT NULL,
	`booking_id` text NOT NULL,
	`customer_name` text NOT NULL,
	`customer_phone` text NOT NULL,
	`selected_theme_id` varchar(255),
	`selected_theme_price` double NOT NULL DEFAULT 0,
	`theme_points_used` double NOT NULL DEFAULT 0,
	`selected_cakes` text,
	`cakes_subtotal` double NOT NULL DEFAULT 0,
	`cake_points_used` double NOT NULL DEFAULT 0,
	`selected_decorations` text,
	`decorations_subtotal` double NOT NULL DEFAULT 0,
	`decoration_points_used` double NOT NULL DEFAULT 0,
	`custom_requests` text,
	`custom_images` text,
	`total_points_used` double NOT NULL DEFAULT 0,
	`subtotal_amount` double NOT NULL DEFAULT 0,
	`coupon_discount` double NOT NULL DEFAULT 0,
	`final_amount_to_pay` double NOT NULL DEFAULT 0,
	`payment_status` text NOT NULL DEFAULT ('pending'),
	`payment_id` text,
	`payment_method` text,
	`payment_completed_at` text,
	`submitted_at` timestamp DEFAULT (now()),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `cdl_submissions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cdl_testimonials` (
	`id` varchar(255) NOT NULL,
	`submission_id` varchar(255),
	`booking_id` text NOT NULL,
	`customer_name` text NOT NULL,
	`customer_phone` text,
	`rating` int NOT NULL,
	`theme_rating` int,
	`cake_rating` int,
	`decoration_rating` int,
	`review_text` text,
	`images` text,
	`is_approved` boolean NOT NULL DEFAULT false,
	`is_featured` boolean NOT NULL DEFAULT false,
	`approved_by` varchar(255),
	`approved_at` text,
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `cdl_testimonials_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cdl_themes` (
	`id` varchar(255) NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`image_url` text,
	`price` double NOT NULL DEFAULT 0,
	`is_active` boolean NOT NULL DEFAULT true,
	`selection_count` int NOT NULL DEFAULT 0,
	`created_by` varchar(255),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `cdl_themes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `activity_logs` ADD CONSTRAINT `activity_logs_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `ad_spends` ADD CONSTRAINT `ad_spends_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `bookings` ADD CONSTRAINT `bookings_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `bookings` ADD CONSTRAINT `bookings_refund_requested_by_users_id_fk` FOREIGN KEY (`refund_requested_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `bookings` ADD CONSTRAINT `bookings_refund_approved_by_users_id_fk` FOREIGN KEY (`refund_approved_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `calendar_events` ADD CONSTRAINT `calendar_events_booking_id_bookings_id_fk` FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `calendar_sync_logs` ADD CONSTRAINT `calendar_sync_logs_booking_id_bookings_id_fk` FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cash_handin_items` ADD CONSTRAINT `cash_handin_items_handin_id_cash_handins_id_fk` FOREIGN KEY (`handin_id`) REFERENCES `cash_handins`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cash_handin_items` ADD CONSTRAINT `cash_handin_items_transaction_id_cash_transactions_id_fk` FOREIGN KEY (`transaction_id`) REFERENCES `cash_transactions`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cash_handins` ADD CONSTRAINT `cash_handins_employee_id_users_id_fk` FOREIGN KEY (`employee_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cash_handins` ADD CONSTRAINT `cash_handins_processed_by_users_id_fk` FOREIGN KEY (`processed_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cash_handins` ADD CONSTRAINT `cash_handins_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cash_transactions` ADD CONSTRAINT `cash_transactions_employee_id_users_id_fk` FOREIGN KEY (`employee_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cash_transactions` ADD CONSTRAINT `cash_transactions_booking_id_bookings_id_fk` FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cash_transactions` ADD CONSTRAINT `cash_transactions_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `commission_rules` ADD CONSTRAINT `commission_rules_employee_id_users_id_fk` FOREIGN KEY (`employee_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `commissions` ADD CONSTRAINT `commissions_employee_id_users_id_fk` FOREIGN KEY (`employee_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `commissions` ADD CONSTRAINT `commissions_rule_id_commission_rules_id_fk` FOREIGN KEY (`rule_id`) REFERENCES `commission_rules`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `configurations` ADD CONSTRAINT `configurations_updated_by_users_id_fk` FOREIGN KEY (`updated_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `customer_tickets` ADD CONSTRAINT `customer_tickets_booking_id_bookings_id_fk` FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `customer_tickets` ADD CONSTRAINT `customer_tickets_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `daily_income` ADD CONSTRAINT `daily_income_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `employee_monthly_adjustments` ADD CONSTRAINT `employee_monthly_adjustments_employee_id_users_id_fk` FOREIGN KEY (`employee_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `employee_payroll_settings` ADD CONSTRAINT `employee_payroll_settings_employee_id_users_id_fk` FOREIGN KEY (`employee_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `employee_payroll_settings` ADD CONSTRAINT `employee_payroll_settings_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `employee_payroll_settings` ADD CONSTRAINT `employee_payroll_settings_updated_by_users_id_fk` FOREIGN KEY (`updated_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `employee_profiles` ADD CONSTRAINT `employee_profiles_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `expenses` ADD CONSTRAINT `expenses_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `feedbacks` ADD CONSTRAINT `feedbacks_booking_id_bookings_id_fk` FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `feedbacks` ADD CONSTRAINT `feedbacks_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `follow_ups` ADD CONSTRAINT `follow_ups_booking_id_bookings_id_fk` FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `follow_ups` ADD CONSTRAINT `follow_ups_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `infrastructure_issue_comments` ADD CONSTRAINT `infrastructure_issue_comments_issue_id_infrastructure_issues_id_fk` FOREIGN KEY (`issue_id`) REFERENCES `infrastructure_issues`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `infrastructure_issue_comments` ADD CONSTRAINT `infrastructure_issue_comments_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `infrastructure_issues` ADD CONSTRAINT `infrastructure_issues_assigned_employee_users_id_fk` FOREIGN KEY (`assigned_employee`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `infrastructure_issues` ADD CONSTRAINT `infrastructure_issues_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lead_infos` ADD CONSTRAINT `lead_infos_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `leave_applications` ADD CONSTRAINT `leave_applications_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `leave_applications` ADD CONSTRAINT `leave_applications_keys_holder_id_users_id_fk` FOREIGN KEY (`keys_holder_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `leave_applications` ADD CONSTRAINT `leave_applications_coverage_by_id_users_id_fk` FOREIGN KEY (`coverage_by_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `leave_applications` ADD CONSTRAINT `leave_applications_reviewed_by_users_id_fk` FOREIGN KEY (`reviewed_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `leave_balances` ADD CONSTRAINT `leave_balances_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `login_tracker` ADD CONSTRAINT `login_tracker_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notes` ADD CONSTRAINT `notes_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notes` ADD CONSTRAINT `notes_booking_id_bookings_id_fk` FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `overtime_requests` ADD CONSTRAINT `overtime_requests_employee_id_users_id_fk` FOREIGN KEY (`employee_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `overtime_requests` ADD CONSTRAINT `overtime_requests_approved_by_users_id_fk` FOREIGN KEY (`approved_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `payroll_settings` ADD CONSTRAINT `payroll_settings_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `payroll_settings` ADD CONSTRAINT `payroll_settings_updated_by_users_id_fk` FOREIGN KEY (`updated_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `payslip_downloads` ADD CONSTRAINT `payslip_downloads_payslip_id_payslips_id_fk` FOREIGN KEY (`payslip_id`) REFERENCES `payslips`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `payslip_downloads` ADD CONSTRAINT `payslip_downloads_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `payslip_items` ADD CONSTRAINT `payslip_items_payslip_id_payslips_id_fk` FOREIGN KEY (`payslip_id`) REFERENCES `payslips`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `payslips` ADD CONSTRAINT `payslips_employee_id_users_id_fk` FOREIGN KEY (`employee_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `payslips` ADD CONSTRAINT `payslips_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `refund_requests` ADD CONSTRAINT `refund_requests_booking_id_bookings_id_fk` FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `refund_requests` ADD CONSTRAINT `refund_requests_requested_by_users_id_fk` FOREIGN KEY (`requested_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `refund_requests` ADD CONSTRAINT `refund_requests_approved_by_users_id_fk` FOREIGN KEY (`approved_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `reschedules` ADD CONSTRAINT `reschedules_booking_id_bookings_id_fk` FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `reschedules` ADD CONSTRAINT `reschedules_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `revenue_goals` ADD CONSTRAINT `revenue_goals_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `reviews` ADD CONSTRAINT `reviews_booking_id_bookings_id_fk` FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sales_reports` ADD CONSTRAINT `sales_reports_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `tasks` ADD CONSTRAINT `tasks_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `venue_settings` ADD CONSTRAINT `venue_settings_updated_by_users_id_fk` FOREIGN KEY (`updated_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cdl_cakes` ADD CONSTRAINT `cdl_cakes_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cdl_coupon_usage` ADD CONSTRAINT `cdl_coupon_usage_coupon_id_cdl_coupons_id_fk` FOREIGN KEY (`coupon_id`) REFERENCES `cdl_coupons`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cdl_coupon_usage` ADD CONSTRAINT `cdl_coupon_usage_submission_id_cdl_submissions_id_fk` FOREIGN KEY (`submission_id`) REFERENCES `cdl_submissions`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cdl_coupon_usage` ADD CONSTRAINT `cdl_coupon_usage_booking_id_bookings_id_fk` FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cdl_coupons` ADD CONSTRAINT `cdl_coupons_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cdl_decorations` ADD CONSTRAINT `cdl_decorations_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cdl_gallery` ADD CONSTRAINT `cdl_gallery_theme_id_cdl_themes_id_fk` FOREIGN KEY (`theme_id`) REFERENCES `cdl_themes`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cdl_gallery` ADD CONSTRAINT `cdl_gallery_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cdl_links` ADD CONSTRAINT `cdl_links_booking_id_bookings_id_fk` FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cdl_links` ADD CONSTRAINT `cdl_links_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cdl_submissions` ADD CONSTRAINT `cdl_submissions_cdl_link_id_cdl_links_id_fk` FOREIGN KEY (`cdl_link_id`) REFERENCES `cdl_links`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cdl_submissions` ADD CONSTRAINT `cdl_submissions_booking_id_bookings_id_fk` FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cdl_submissions` ADD CONSTRAINT `cdl_submissions_selected_theme_id_cdl_themes_id_fk` FOREIGN KEY (`selected_theme_id`) REFERENCES `cdl_themes`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cdl_testimonials` ADD CONSTRAINT `cdl_testimonials_submission_id_cdl_submissions_id_fk` FOREIGN KEY (`submission_id`) REFERENCES `cdl_submissions`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cdl_testimonials` ADD CONSTRAINT `cdl_testimonials_booking_id_bookings_id_fk` FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cdl_testimonials` ADD CONSTRAINT `cdl_testimonials_approved_by_users_id_fk` FOREIGN KEY (`approved_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cdl_themes` ADD CONSTRAINT `cdl_themes_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;