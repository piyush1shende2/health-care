-- Profile details collected on the one-time administrator setup form (same fields as the user registration form).
ALTER TABLE admin_accounts ADD COLUMN dob TEXT;
ALTER TABLE admin_accounts ADD COLUMN mobile TEXT;
ALTER TABLE admin_accounts ADD COLUMN mobile_verified_at TEXT;
ALTER TABLE admin_accounts ADD COLUMN email_verified_at TEXT;
ALTER TABLE admin_accounts ADD COLUMN preferred_language TEXT;
ALTER TABLE admin_accounts ADD COLUMN country TEXT;
ALTER TABLE admin_accounts ADD COLUMN state TEXT;
ALTER TABLE admin_accounts ADD COLUMN district TEXT;
ALTER TABLE admin_accounts ADD COLUMN city_village TEXT;
ALTER TABLE admin_accounts ADD COLUMN locality TEXT;
ALTER TABLE admin_accounts ADD COLUMN pincode TEXT;
ALTER TABLE admin_accounts ADD COLUMN address_line TEXT;
ALTER TABLE admin_accounts ADD COLUMN latitude REAL;
ALTER TABLE admin_accounts ADD COLUMN longitude REAL;