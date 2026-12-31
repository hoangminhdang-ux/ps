-- TEST ONLY: accounts from the prototype, for picking without OTP (DEV_LOGIN=1)
CREATE TABLE IF NOT EXISTS dev_accounts (account_id TEXT PRIMARY KEY);
INSERT OR IGNORE INTO companies(id,type,name,legal_name,status) VALUES
 ('co_superagent','agency','SuperAgent','Công ty TNHH SuperAgent','verified');
INSERT OR IGNORE INTO accounts(id,email,name,phone,role) VALUES
 ('minh','minhdang@gmail.com','Minh Dang','0903 221 884','manager'),
 ('vule','vule@gmail.com','Vu Le','0912 334 455','manager'),
 ('le','lepham@gmail.com','Le Pham','','manager'),
 ('lmai','linhmai@gmail.com','Linh Mai','','manager'),
 ('duc','ductrinh@gmail.com','Duc Trinh','','user'),
 ('linh','luannguyen@gmail.com','Luan Nguyen','','user'),
 ('thao','thaonguyen@gmail.com','Thao Nguyen','','user'),
 ('nvo','nguyenvo@gmail.com','Nguyen Vo','','user');
INSERT OR IGNORE INTO subscriptions(account_id,plan_id,renews_at) VALUES
 ('minh','pro',datetime('now','+180 days')),('vule','max',datetime('now','+180 days')),
 ('le','pro',datetime('now','+180 days')),('lmai','max',datetime('now','+180 days')),
 ('duc','trial',datetime('now','+180 days')),('linh','trial',datetime('now','+180 days')),
 ('thao','trial',datetime('now','+180 days')),('nvo','trial',datetime('now','+180 days'));
INSERT OR IGNORE INTO agent_profiles(account_id,company_id,cert_no,status) VALUES
 ('vule','co_superagent','CCHN-0001','verified'),('le','co_superagent','CCHN-0002','verified'),
 ('lmai','co_superagent','CCHN-0003','verified');
INSERT OR IGNORE INTO dev_accounts VALUES ('minh'),('vule'),('le'),('lmai'),('duc'),('linh'),('thao'),('nvo');
