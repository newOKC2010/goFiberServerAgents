# query-server

Central API สำหรับระบบรวบรวม report จากโรงพยาบาล — agent ฝั่ง รพ. มาขอรายการ query ที่ `/api/queries` รัน SQL บน HIS ของตัวเอง แล้ว POST ผลกลับมาที่ `/api/results`

## ตัวแปรใน query (`{{key}}`)

กรณี SQL เหมือนกันทุก รพ. แต่ค่าในเงื่อนไขต่างกัน (เช่น รหัสแผนก) เขียนตัวแปรแบบ `{{key}}` ไว้ใน query แล้วกำหนดค่าแยกราย รพ. — server แทนค่าให้ตอนส่ง `/api/queries` ฝั่ง agent ไม่ต้องทำอะไร

### วิธีใช้

**1. เขียน query แบบมีตัวแปร**

```sql
UPDATE reports SET query = 'SELECT COUNT(*) AS total FROM ovst
  WHERE vstdate = CURRENT_DATE AND main_dep = ''{{dep_er}}'''
WHERE id = 1;
```

**2. ใส่ค่าของแต่ละ รพ.** ในตาราง `hospital_params`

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
