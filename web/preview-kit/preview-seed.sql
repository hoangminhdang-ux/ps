-- PREVIEW ONLY: a little activity so every page has something to show (not in the live database)
INSERT INTO listings(id,property_id,claim_id,lister_id,market,state,title,intro,price,starts_at,ends_at,data) VALUES
 ('l_ngt4','p_ngt_4','c_minh_ngt','minh','rent','active','Office floor 110 m² in PlatformY Building','Bright whole floor above GAM Coffee, lift access, 5 minutes to Hàng Xanh. Long lease preferred.',46800000,datetime('now','-3 days'),datetime('now','+57 days'),'{"min_lease_months":60,"deposit_months":2}'),
 ('l_wat','p_wat','c_minh_wat','minh','rent','active','Renovated 2-bedroom with river view, Waterina Suites','High floor, polished concrete, oak joinery and a curved balcony over the river. Furnished, ready to move in.',35000000,datetime('now','-10 days'),datetime('now','+5 days'),'{"min_lease_months":12,"deposit_months":2}');
INSERT INTO tours(id,listing_id,user_id,host_id,at,note,status) VALUES
 ('tr_1','l_ngt4','thao','minh',strftime('%Y-%m-%dT10:00','now','+1 day'),'', 'submitted');
INSERT INTO offers(id,listing_id,user_id,host_id,price,status) VALUES ('o_1','l_wat','linh','minh',32000000,'open');
INSERT INTO threads(id,property_id,listing_id,ref_type,ref_id,user_id,host_id) VALUES
 ('t_1','p_ngt_4','l_ngt4','tour','tr_1','thao','minh'),('t_2','p_wat','l_wat','offer','o_1','linh','minh');
INSERT INTO messages(id,thread_id,sender_id,body,data,created_at) VALUES
 ('m_1','t_1','thao','',json_object('card',json_object('type','tour','id','tr_1','at',strftime('%Y-%m-%dT10:00','now','+1 day'))),datetime('now','-2 hours')),
 ('m_2','t_1','thao','Hi, is parking available for 2 cars?','{}',datetime('now','-110 minutes')),
 ('m_3','t_2','linh','',json_object('card',json_object('type','offer','id','o_1','price',32000000)),datetime('now','-1 day'));
INSERT INTO asks(id,user_id,body,data) VALUES ('k_1','duc','Looking for a 2-bedroom in Thảo Điền or Bình Thạnh, pets allowed, move in March.','{"market":"rent","city":"hcm","kind":"Apartment","budget":25000000}');
