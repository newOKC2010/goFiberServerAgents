# README_SQL — กฎเขียน SQL สำหรับ report

เอกสารนี้อธิบาย "สัญญา" ที่ query ของ report ต้องทำตาม — อ่านไฟล์นี้แล้วแปลง SQL อะไรก็ได้เข้าระบบได้เลย

## Pipeline ที่ query จะผ่าน

```
admin เขียน SQL ลง reports.query / query_mysql / query_mssql
        │  (validate ตอน save)
        ▼
agent ของ รพ. GET /api/queries → server แทนค่า {{key}} ด้วย hospital_params ของ รพ. นั้น
        │  (เลือก dialect ตาม DB_DRIVER ของ agent: pgx→query, mysql→query_mysql, sqlserver→query_mssql)
        ▼
agent เช็ค IsSafeSelect อีกชั้น → รัน SQL บน HIS ของ รพ. (timeout 5 วิ)
        │  ผลลัพธ์แต่ละแถว → JSON object {column_name: value}
        ▼
POST /api/results → เก็บ results + results_daily → dashboard วาดตาม display_type/config
```

## กฎข้อ 1 — ต้องเป็น SELECT เดี่ยว (บังคับทั้งตอน save และตอนรัน)

```
IsSafeSelect(q): TrimSpace(Upper(q)) ต้องขึ้นต้น "SELECT" และห้ามมี ";" ใน string เลย
```

- `SELECT ...` ✅
- `WITH ... SELECT ...` ❌ ขึ้นต้นด้วย WITH → โดนข้าม
  - **แก้:** หุ้มใน subquery — `SELECT * FROM ( WITH ... SELECT ... ) x` (postgres/sqlserver รองรับ, **MySQL ไม่รองรับ** — ต้องแบนเป็น nested subquery)
- `;` ท้าย query หรือแทรกกลาง ❌ โดนข้ามทั้งหมด (กัน multi-statement)
- INSERT/UPDATE/DELETE/DDL ❌ ระบบนี้อ่านอย่างเดียว

## กฎข้อ 2 — ตัวแปร `{{key}}` สำหรับค่าที่ต่างกันราย รพ.

```sql
WHERE main_dep = '{{dep_er}}'
```

- รูปแบบ: `{{key}}` — key เป็น `\w+` (a-z A-Z 0-9 _), เว้นวรรคใน {{ }} ได้
- server แทนค่า **ก่อนส่งให้ agent** — agent เห็น SQL ที่แทนค่าแล้วเท่านั้น
- ค่ามาจาก `hospital_params` ของ รพ. นั้น กรอกในหน้า "ตัวแปร report"
- **`value` ผ่าน `^[A-Za-z0-9_.,-]+$` เท่านั้น** — ห้ามช่องว่าง/quote (กัน SQL injection) ค่าข้อความมี space ทำไม่ได้ ออกแบบ key ให้ใช้ code ไม่ใช่ชื่อ
- **รพ. ไหนตั้งค่าไม่ครบ → ไม่ได้ report นั้นเลย** (server log `ตั้งค่าตัวแปรของ report N ไม่ครบ → ข้าม`) — เช็คทุก dialect: `query_mysql` ใช้ key ที่ รพ. ไม่มี ก็ข้ามแม้ รพ. นั้นจะเป็น postgres
- key ที่ไม่มี report ไหนใช้ = ไม่มีผลอะไร (ขยะใน DB เฉย ๆ)

### หลายค่า (comma-separated) — `IN ({{deps}})` ใช้ไม่ได้เพราะไม่มี quote

| dialect | เขียนแทน |
|---|---|
| postgres | `main_dep = ANY(string_to_array('{{deps}}', ','))` หรือ `UNNEST(string_to_array('{{deps}}', ','))` |
| mysql | `FIND_IN_SET(main_dep, '{{deps}}')` |
| sqlserver | `main_dep IN (SELECT value FROM STRING_SPLIT('{{deps}}', ','))` |

ค่าที่ตั้ง เช่น `011,012,013` — comma ผ่าน regex ได้

## กฎข้อ 3 — SQL 3 dialect

| column | จำเป็นเมื่อ | เลือกโดย |
|---|---|---|
| `query` | **บังคับเสมอ** | `DB_DRIVER=pgx` (postgres) |
| `query_mysql` | บังคับถ้ามี รพ. `db_type=mysql` | `DB_DRIVER=mysql` |
| `query_mssql` | บังคับถ้ามี รพ. `db_type=sqlserver` | `DB_DRIVER=sqlserver` |

- save ตอนนี้เช็คจาก `hospitals.db_type` ทุกรอบ — มี รพ. mysql อยู่แต่ไม่กรอก `query_mysql` → 400
- รพ. ที่ dialect นั้นเป็น NULL → agent log `ไม่มี query สำหรับ driver นี้ → ข้าม`
- ผลลัพธ์ทุก dialect **ต้องคืน column เดียวกัน** ไม่งั้น dashboard เพี้ยนต่อ รพ.

### ฟังก์ชันเทียบ dialect ที่เจอบ่อย

| postgres | mysql | sqlserver |
|---|---|---|
| `CURRENT_DATE` | `CURDATE()` | `CAST(GETDATE() AS date)` |
| `EXTRACT(EPOCH FROM b - a)/60` | `TIMESTAMPDIFF(MINUTE, a, b)` | `DATEDIFF(MINUTE, a, b)` |
| `PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY m)` | ไม่มี — เลียนแบบ `ROW_NUMBER`+`COUNT` window | `PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY m)` |
| `UNNEST(string_to_array(x,','))` | `FIND_IN_SET` / `JSON_TABLE` | `STRING_SPLIT` |
| `date_trunc('month', d)` | `DATE_FORMAT(d,'%Y-%m-01')` | `DATEADD(month, DATEDIFF(month,0,d), 0)` |
| `LIMIT n` | `LIMIT n` | `TOP n` |

## กฎข้อ 4 — สัญญาผลลัพธ์ (dashboard)

- คืน rows — แต่ละแถวกลายเป็น `{column_name: value}` ใน JSON
- ตั้งชื่อ column ด้วย `AS` ให้สวย เพราะชื่อนี้คือ key ใน JSON และชื่อคอลัมน์บน dashboard เช่น `COUNT(*) AS n_use`
- timeout ฝั่ง agent **5 วินาที** — query หนักควรมีเงื่อนไขช่วงเวลาจำกัด ไม่ใช่ทั้งตารางย้อนหลัง 10 ปี

| display_type | ผลที่เหมาะ |
|---|---|
| `number` | 1 แถว 1 ค่า (เช่น `SELECT count(*) AS total ...`) + `config.value` ชี้ column ค่าหลัก + `config.unit` หน่วย |
| `table` | หลายแถวหลายคอลัมน์ โชว์เป็น grid (default) |
| `bar` | แถวละแท่ง — `config.value` ชี้ column ตัวเลข (ไม่ใส่ = เดาเอาตัวเลขตัวแรก) |
| `line` | แสดงกราฟเส้นจาก `results_daily` ย้อนหลัง — `config.value` ชี้ column ตัวเลข |

`config` เป็น JSON object เท่านั้น — field ที่ใช้ได้:

| field | ใช้กับ | ความหมาย |
|---|---|---|
| `value` | ทุกแบบ | ชื่อ column ค่าหลัก/ตัวเลขที่จะโชว์ (ไม่ใส่ = เดาเอาตัวเลขตัวแรก) |
| `unit` | number/bar/line | หน่วย เช่น `"คน"` `"นาที"` |
| `columns` | table | `["seg","n_use","avg_min"]` บังคับลำดับคอลัมน์ — **ควรใส่เสมอ** เพราะลำดับดีฟอลต์ตาม JSON key ไม่ตรงกับลำดับใน SELECT |
| `pivot` | table | ชื่อ column ที่หมุนขึ้นเป็นหัวตาราง → แถว=รพ. คอลัมน์=ค่าใน column นั้น cell=`value` เหมาะเทียบ รพ. ทีละหมวด |

ตัวอย่าง report "เวลารอ OPD 4 ช่วง" ที่คืน `{seg, n_use, avg_min, median_min, p90_min}` หลายแถวต่อ รพ.:

- ตารางทั่วไป: `{"columns":["seg","n_use","avg_min","median_min","p90_min"]}`
- pivot เทียบ รพ.: `{"pivot":"seg","value":"avg_min"}` → แถว=รพ. คอลัมน์=4 ช่วงเวลา cell=avg_min

## เวลาที่เลื่อนเอง — อย่า hardcode

- วันนี้/เดือนนี้ ใช้ฟังก์ชัน SQL (`CURRENT_DATE`, `date_trunc`) — คำนวณใหม่ทุกรอบที่ agent รัน
- **ปีงบไทย (ตค.–กย.) แบบเลื่อนเอง** postgres:

```sql
WHERE d >= date_trunc('year', CURRENT_DATE - INTERVAL '9 months') + INTERVAL '9 months'
  AND d <  date_trunc('year', CURRENT_DATE - INTERVAL '9 months') + INTERVAL '9 months' + INTERVAL '1 year'
```

- ค่าคงที่ที่เหมือนกันทุก รพ. (เช่นรหัสประเภทบริการ) ใส่ลง SQL ได้เลย — แก้ที่ report ที่เดียวมีผลทุก รพ. รอบถัดไป

## ตัวอย่างแปลงจริง (OPD wait time ปีงบ 69)

ต้นฉบับใช้ `WITH`, depcode hardcode, วันที่ปีงบ hardcode → แปลงแล้ว:

```sql
SELECT * FROM (
WITH opd AS (SELECT UNNEST(string_to_array('{{dep_opd}}', ',')) AS depcode),
base AS (
  SELECT vn, ovst_service_time_type_code AS tcode, depcode,
         service_begin_datetime AS b, service_end_datetime AS e
  FROM ovst_service_time
  WHERE service_date >= date_trunc('year', CURRENT_DATE - INTERVAL '9 months') + INTERVAL '9 months'
    AND service_date <  date_trunc('year', CURRENT_DATE - INTERVAL '9 months') + INTERVAL '9 months' + INTERVAL '1 year'
)
-- ... CTE ย่อยตามต้นฉบับ ...
SELECT seg, COUNT(*) AS n_use,
       round(AVG(m)::NUMERIC, 1) AS avg_min,
       round(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY m)::NUMERIC, 1) AS median_min
FROM t WHERE m BETWEEN 0 AND 240 GROUP BY seg ORDER BY seg
) x
```

เปลี่ยน 3 จุด: (1) หุ้ม WITH ใน subquery + ตัด `;` ทิ้ง (2) depcode → `{{dep_opd}}` + `string_to_array` (3) วันที่ → เลื่อนปีงบอัตโนมัติ

แล้วไปตั้ง `dep_opd` = `000,001,...` ต่อ รพ. ในหน้า "ตัวแปร report"

## Checklist ก่อน save

- [ ] ขึ้นต้น `SELECT`, ไม่มี `;` ที่ไหนเลย
- [ ] มี `WITH`? หุ้มด้วย `SELECT * FROM ( ... ) x`
- [ ] ค่าที่ต่างกันราย รพ. → `{{key}}` แล้วไปตั้งค่าที่หน้า "ตัวแปร report"
- [ ] มี รพ. mysql/sqlserver? → แปลง dialect ให้ครบและ**คืน column เดียวกัน**
- [ ] column มี `AS` ชื่อสวย ๆ + `display_type`/`config` ตั้งถูก
