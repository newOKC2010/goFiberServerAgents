# query-server

Central API สำหรับระบบรวบรวม report จากโรงพยาบาล — agent ฝั่ง รพ. มาขอรายการ query ที่ `/api/queries` รัน SQL บน HIS ของตัวเอง แล้ว POST ผลกลับมาที่ `/api/results`

> **เขียน SQL ให้ report:** อ่าน [README_SQL.md](README_SQL.md) — สเปกกฎทั้งหมด (SELECT เดี่ยว, `{{key}}`, 3 dialect, output contract) พร้อมตัวอย่างแปลงจริง

## ตัวแปรใน query (`{{key}}`)

กรณี SQL เหมือนกันทุก รพ. แต่ค่าในเงื่อนไขต่างกัน (เช่น รหัสแผนก) เขียนตัวแปรแบบ `{{key}}` ไว้ใน query แล้วกำหนดค่าแยกราย รพ. — server แทนค่าให้ตอนส่ง `/api/queries` ฝั่ง agent ไม่ต้องทำอะไร

### วิธีใช้

**1. เขียน query แบบมีตัวแปร** — ในหน้า "จัดการ report" หรือแก้ SQL ตรง ๆ:

```sql
UPDATE reports SET query = 'SELECT COUNT(*) AS total FROM ovst
  WHERE vstdate = CURRENT_DATE AND main_dep = ''{{dep_er}}'''
WHERE id = 1;
```

**2. ใส่ค่าของแต่ละ รพ.** — หน้า "ตัวแปร report" (กรอกทีเดียวทุก รพ.) หรือปุ่ม "ตัวแปร" ในหน้า "จัดการ รพ." หรือ SQL ตรง ๆ ที่ตาราง `hospital_params`:

```sql
INSERT INTO hospital_params (hosp_code, key, value) VALUES
('11301', 'dep_er', '011'),
('11302', 'dep_er', '025');
```

### พฤติกรรม

- **รพ. ที่ยังไม่ได้ตั้งค่าตัวแปร** จะไม่ได้รับ report นั้นเลย server จะ log `รพ. xxx ตั้งค่าตัวแปรของ report N ไม่ครบ → ข้าม`
- **ตรวจทุกช่อง query** ถ้า `query_mysql` ใช้ตัวแปรที่ รพ. ไม่ได้ตั้ง report นั้นถูกข้ามทั้งตัว แม้ รพ. จะเป็น postgres
- **value รับได้แค่ตัวอักษรอังกฤษ ตัวเลข และ `_ . , -`** ทั้งที่ DB (CHECK) และในโค้ด เพื่อกัน SQL injection — ค่าที่มี quote หรือช่องว่าง insert ไม่ผ่าน
- **หลายค่าที่เป็นข้อความ** เช่น `011,012` ใช้ `IN ({{deps}})` ตรง ๆ ไม่ได้เพราะไม่มี quote ให้เขียนแทน:
  - postgres: `main_dep = ANY(string_to_array('{{deps}}', ','))`
  - mysql: `FIND_IN_SET(main_dep, '{{deps}}')`

### ค่าที่เหมือนกันทุก รพ. ไม่ต้องทำเป็นตัวแปร

เขียนลงใน SQL ตรง ๆ ได้เลย — ตัวแปรมีไว้เฉพาะค่าที่ต่างกันราย รพ.

- **วันที่ที่เลื่อนตามเวลา** (วันนี้ เดือนนี้ ปีงบนี้) ใช้ฟังก์ชัน SQL เช่น `CURRENT_DATE` หรือ `date_trunc('month', CURRENT_DATE)` คำนวณเองทุกรอบ
- **ค่าคงที่** เช่น ช่วงวันที่ตายตัว พิมพ์ลงใน query ได้เลย อยากเปลี่ยนก็แก้ที่ `reports` ที่เดียว มีผลกับทุก รพ. ในรอบถัดไป

ถ้ามีค่ากลางที่ใช้ซ้ำในหลาย report และเปลี่ยนบ่อย ค่อยเพิ่มตารางตัวแปรกลางภายหลังได้

## Dashboard API

อ่านได้ทั้ง role `admin` และ `user` — ส่ง header `Authorization: Bearer <token>`

| Route | คืนอะไร |
|---|---|
| `GET /dashboard/reports` | รายการ report ที่เปิดใช้ เรียงตาม `sort_order` (ไม่ส่ง SQL) |
| `GET /dashboard/reports/:id` | ผลล่าสุดของทุก รพ. — รพ. ที่ยังไม่ส่งจะได้ `data: null` |
| `GET /dashboard/reports/:id/history?days=30&hosp_code=` | ค่าสุดท้ายของแต่ละวันย้อนหลัง (`days` 1-366, `hosp_code` ไม่ใส่ = ทุก รพ.) |
| `GET /dashboard/hospitals` | รายชื่อ รพ. พร้อม `last_seen` (agent ติดต่อล่าสุด), `last_result_at`, `report_count` |

### กำหนดวิธีแสดงผลของ report

หน้าเว็บอ่านค่าจากตาราง `reports` — เพิ่ม report ใหม่แล้วขึ้น dashboard เอง ไม่ต้องแก้โค้ด

| column | ความหมาย |
|---|---|
| `category` | หมวด เช่น OPD, IPD, ER |
| `display_type` | `number` \| `table` \| `bar` \| `line` (ค่าเริ่มต้น `table`) |
| `config` | JSON ตัวเลือกการแสดงผล เช่น `{"value":"total","unit":"คน"}` |
| `sort_order` | ลำดับการแสดง |
| `active` | `false` = ไม่ส่งให้ agent และไม่ขึ้น dashboard |

```sql
UPDATE reports SET category = 'OPD', display_type = 'number',
  config = '{"value":"total","unit":"คน"}', sort_order = 1
WHERE id = 1;
```

### ประวัติย้อนหลัง

ทุกครั้งที่ agent ส่งผล server บันทึกลง `results` (ค่าล่าสุด) และ `results_daily` (วันละ 1 แถวต่อ รพ. ต่อ report — ค่าสุดท้ายของวัน) ประวัติเริ่มเก็บตั้งแต่วันที่ deploy เวอร์ชันนี้

## Admin API

จัดการข้อมูลผ่านหน้าเว็บ ไม่ต้องแก้ SQL เอง — ใช้ได้เฉพาะ `role=admin` (ส่ง `Authorization: Bearer <token>`)

### Report — เพิ่ม / แก้ / ลบ

| Route | ทำอะไร |
|---|---|
| `GET /admin/reports` | รายการ report ทั้งหมด + SQL 3 dialect + `param_keys` (ตัวแปร `{{key}}` ที่ query ใช้) |
| `POST /admin/reports` | เพิ่ม report |
| `PATCH /admin/reports/:id` | แก้ทั้ง record |
| `DELETE /admin/reports/:id` | ลบ report + ผลใน `results`/`results_daily` ทุก รพ. (transaction เดียว กู้ไม่ได้) |

กฎตอนบันทึก (ผิด → 400):

- **`query` (postgres) บังคับ** — `query_mysql`/`query_mssql` เว้นได้ → เก็บ NULL
- **ถ้ามี รพ. ใช้ mysql/sqlserver อยู่ → ช่องนั้นห้ามว่าง** เช็คจาก `hospitals.db_type` ทุกครั้งที่ save
- **SQL ทุกช่องต้องเป็น `SELECT` เดี่ยว ห้ามมี `;`** (กฎเดียวกับ `IsSafeSelect` ที่ agent ใช้ดักอีกชั้นตอนรัน)
- `display_type` จำกัด `number|table|bar|line`, `config` ต้องเป็น JSON object

### โรงพยาบาล — เพิ่ม / แก้ / api_key

| Route | ทำอะไร |
|---|---|
| `POST /admin/hospitals` | เพิ่ม รพ. (code ตัวเลข 5 หลัก) + gen `api_key` ส่งกลับ**ครั้งเดียว** — code ซ้ำ → 409 |
| `PATCH /admin/hospitals/:code` | แก้ `db_type` (`postgres`/`mysql`/`sqlserver`) หรือ `active` (ระงับ = agent ส่งไม่ได้ + ไม่ขึ้น dashboard) |
| `POST /admin/hospitals/:code/key` | gen `api_key` ใหม่ทับของเดิม — key เก่าใช้ไม่ได้ทันที |

`api_key` มี UNIQUE index — สอง รพ. ใช้ key เดียวกันไม่ได้

### ตัวแปร `{{key}}` — ตั้งค่าต่อ รพ.

ไม่มี "สร้างตัวแปร" — **key เกิดจาก SQL ของ report เอง** ระบบสแกน `{{key}}` จาก report ที่ `active` แล้วให้กรอกค่าราย รพ.

| Route | ทำอะไร |
|---|---|
| `GET /admin/hospitals/:code/params` | key ที่ report ใช้ + ค่าที่ รพ. นี้ตั้งไว้ + ชื่อ report ที่ใช้แต่ละ key |
| `PUT /admin/hospitals/:code/params` | แทนที่ params ทั้งหมดของ รพ. (key ที่ไม่ส่ง = ลบ) |
| `GET /admin/params` | ตาราง key × รพ. ทั้งระบบ (หน้าเว็บกรอกทีเดียวทุก รพ.) |
| `PUT /admin/params` | แทนที่ params ของทุก รพ. ที่ส่งมา — cell ว่าง = ลบ |

กฎ: `value` ผ่าน `^[A-Za-z0-9_.,-]+$` เท่านั้น (ตรงกับ CHECK ของ `hospital_params`) ค่าว่าง = ไม่มีแถว = report ที่ใช้ key นั้นไม่ถูกส่งให้ รพ. นั้น

### ผู้ใช้ — สร้าง / แก้

| Route | ทำอะไร |
|---|---|
| `GET /users` | รายชื่อ user (`role=user` เท่านั้น — admin ไม่ขึ้น) |
| `POST /users` | สร้าง user — CID หรือ email ซ้ำ → 409; `role=user` บังคับเลือก `hosp_code` |
| `PATCH /users/:id` | แก้ `role`/`is_active`/`hosp_code` — แก้ตัวเองไม่ได้, ปิด user จะลบ token ทิ้ง |

กฎ: `role=user` ต้องมี `hosp_code` เสมอ (สร้างและแก้ก็เช็คสถานะหลัง merge) — user ที่ผูก รพ. เห็นเฉพาะข้อมูล รพ. ตัวเองในทุก dashboard API
