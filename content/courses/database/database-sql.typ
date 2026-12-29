#import "/typst/course.typ": *
#show: course.with((
  id: "database-sql",
  title: "数据库编程｜关系代数与 SQL 三组原题",
  courseId: "database",
  date: "2026-12-23",
  summary: "按商城、酒店、人事三组题练建表、连接、分组、视图、授权和存储过程。",
  tags: ("期末复习", "专项练习", "SQL",),
  cover: (type: 2, label: "数据库"),
  attachments: ("database-exercises",),
), editions: (
  drills: (name: "关系代数与 SQL · 练习册", exercises: true),
  notes: (name: "关系代数与 SQL · 一页速记", points: (
    "关系代数　σ 是选择，按条件筛行。π 是投影，只保留指定列并去重。并、差要求对应列相容，笛卡尔积列出所有配对。",
    "提取结果　SELECT 写要看的列，FROM 写从哪张表取，WHERE 写行条件。DISTINCT 按整组输出列去重，同名不一定是同一人。",
    "连接　JOIN 后用 ON 对齐相关列。要保留没有订单的顾客，从顾客出发做 LEFT JOIN，右表未匹配处补空值。",
    "建表　先建被引用的表。PRIMARY KEY 定主码，FOREIGN KEY 指外码，REFERENCES 指向被引用表和列。有前导零的编号用字符型。",
    "分组　GROUP BY 按谁统计就写谁的编号。WHERE 在分组前筛行，HAVING 在分组后筛组。两笔各 6 件，单笔不到 10，合计却够。",
    "计数　COUNT(*) 数行，COUNT(列) 跳过空值，SUM(数量) 把件数相加。左连接后统计订单数要数右表非空的订单标识。",
    "求最多　先按编号汇总，再与汇总结果的最大值比较，能保留全部并列第一。ORDER BY 只改变顺序，单独使用会返回其余名次。",
    "空值与存在　退房时间 IS NULL 表示还没退房。EXISTS 只问子查询能否找到一行。相关子查询要把内外两层编号连起来。",
    "视图与索引　CREATE VIEW 给查询命名。索引能加快适合的查找，但占空间，写入时还要维护它。",
    "改数据　UPDATE 后用 SET 写新值、WHERE 限定目标。DELETE 删除行，DROP TABLE 连表定义一起删。先查目标能避免改错人。",
    "授权　GRANT 写权限、对象和接收者。WITH GRANT OPTION 允许把相应权限转授给别人。REVOKE 用来收回权限。",
    "程序　函数可用 RETURN 返回一个计算值，过程可用输出参数带回结果。游标先声明、打开，再逐行读取，读完关闭。",
  )),
))

《复习题》第五部分有商城、酒店、人事三组编程题。先把题目要求的 #strong[一行结果] 说清楚，再找表和连接条件。章节按操作归类，括号里的组名与小问号可回查原卷。示例沿用题设表名，函数和过程单列方言。示例小表是为了手算结果补的练习数据。

= 关系代数和三表连接 <join>

== 五个基本运算

简答 7，单选 3、4、8、23、56、57。关系代数从括号里面往外读。σ 是选择，按条件保留行，对应 WHERE。π 是投影，只保留指定列，按集合语义去重。SQL 中需去重时加 DISTINCT。

#derive("project", "年龄大于 20 的学生叫什么", diagram: "project",
  ("学生表 3 行", "19 21 22 岁", "先看三条记录，结果只要姓名。"),
  ("σ 年龄＞20", "*21 *22 岁", "先选择，去掉 19 岁那一行。严格大于也会排除 20 岁。"),
  ("π 姓名", "*小周 *小乔", "再投影，只保留两行的姓名列。"),
)

```sql
-- 先按年龄筛行，再只取姓名。
SELECT DISTINCT Sname
FROM Student
WHERE Age > 20;
```

另三个基本运算是并、差、笛卡尔积。R ∪ S 收集两边出现过的行，R − S 保留只在 R 出现的行。并和差要求对应列数及类型匹配。R × S 把左边的每行和右边的每行配对。单选 56 的 5 行配 6 行，得到 #strong[30 行]。

#exercise("要查年龄大于 20 岁的学生姓名，按关系代数应先后做什么？", ("按年龄选择行，再投影出姓名列", "把学生表与自身作差", "先只留姓名，再按年龄筛选"), 1, "选择 σ 按条件筛行，投影 π 只保留需要的列。若先丢掉年龄列，就无法判断年龄。")

== 商城 2，谁订过智能手机

⋈ 表示连接，按对应的键把相关行拼起来。题中的 π姓名(σ商品名为智能手机(顾客 ⋈ 订购 ⋈ 商品))，读作“把三张表接起来，筛出智能手机，再取顾客姓名”。下面小表中手机指智能手机。

#derive("shop-join", "沿两列编号找买手机的顾客", diagram: "join",
  ("顾客 Cno ︱ 商品 Gno", "订购表同时有两列", "顾客表只有姓名，商品表只有商品名。用订购表把两边连起来。"),
  ("小周 *C2 ↔ *C2 G1", "按 Cno 接顾客", "顾客号相同，说明这笔订单属于小周。"),
  ("C2 *G1 ↔ *G1 手机", "按 Gno 接商品", "G1 是手机，留下第二笔订单，去掉买手表的记录。"),
  ("π 顾客姓名", "*小周", "顺着两次连接回到顾客表，只输出需要的姓名。"),
)

```sql
-- c、o、g 是临时别名。点号前标明这一列来自哪张表。
SELECT DISTINCT c.Cname
FROM Customer c
JOIN Orders o ON o.Cno = c.Cno
JOIN Goods g ON g.Gno = o.Gno
WHERE g.Gname = '智能手机';
```

DISTINCT 按输出列去重。若题目要区分同名的两个人，同时输出顾客号和姓名。

#exercise("一位顾客订了两次智能手机，另有同名顾客也订了一次。只查 DISTINCT Cname，得到几行这个姓名？", ("3 行", "2 行", "1 行"), 3, "DISTINCT 只按输出列去重。三行姓名相同，所以只剩一行。若要区分顾客，还要同时输出顾客号。")

== 内连接、左连接与自然连接

单选 39、47，简答 3。INNER JOIN 只保留两边匹配的行。LEFT JOIN 保留左表全部行，右侧没有匹配值时补 NULL。等值连接可以比较不同名的列，使用 ON 时两列都在。自然连接对所有同名列做相等比较，结果里同名连接列只留一份。

#derive("left-join", "保留没下过订单的顾客",
  rows: (("顾客", "订单号"), ("C1", "O1"), ("C2", "NULL")),
  ("顾客 *C1 *C2", "订单 只有 C1", "表中列出了两位顾客可能匹配的订单。C1 有订单 O1，C2 一笔都没有。", (1, 1, 2, 1)),
  ("INNER JOIN", "*C1 有订单", "只保留两边能成功匹配的 C1。", (1, 1, 1, 2)),
  ("LEFT JOIN", "C1 有订单 ︱ *C2 NULL", "以顾客表为左表，C2 也出现，订单字段补空。", (2, 1, 1, 2)),
)

#exercise("要列出所有顾客及各自订单数，未订购者显示 0。左连接后该数哪一列？", ("COUNT(*)", "COUNT(o.Gno)", "SUM(o.Num)"), 2, "COUNT(*) 也数补出的那一行。COUNT(o.Gno) 跳过空值，恰好得到 0。")

= 建表、约束与插入 <definitions>

== 商城 1、3，先主表后子表

CREATE TABLE 建表，PRIMARY KEY 定主键，FOREIGN KEY 是外键，REFERENCES 后写被引用的表和列。CHECK 限制取值。NOT NULL 禁止空值，单写大于零的 CHECK 不能用来禁止 NULL。以下沿用卷面要求，正数列按题意填值。

#derive("create-orders", "Orders 的两列为什么必须合起来",
  rows: (("商品号", "顾客号", "数量"), ("G10001", "C0000001", "6"), ("G10001", "C0000002", "4"), ("G10002", "C0000001", "3")),
  ("Goods *G10001", "Customer *C0000001", "先让商品号和顾客号在各自的表里存在。", (1, 1, 1, 2)),
  ("*G10001 + *C0000001", "Num = 6", "同一顾客能订多个商品，同一商品也可被多人订。", (1, 3, 1, 1)),
  ("G10001 C0000001", "*联合主键", "这对编号只能出现一次。按题设若需重复下单，要另加能区分订单的键。", (1, 1, 3, 2)),
)

```sql
-- 商品与顾客互不依赖，先创建这两张表。
CREATE TABLE Goods (
  Gno CHAR(6) PRIMARY KEY,
  Gname VARCHAR(30),
  Price DECIMAL(8,2) CHECK (Price > 0),
  Stock INT CHECK (Stock >= 0)
);
CREATE TABLE Customer (
  Cno CHAR(8) PRIMARY KEY,
  Cname VARCHAR(20) NOT NULL,
  Tel VARCHAR(15)
);
-- 订购表同时引用商品与顾客。
CREATE TABLE Orders (
  Gno CHAR(6) NOT NULL, Cno CHAR(8) NOT NULL,
  Num INT CHECK (Num > 0), Odate DATE,
  PRIMARY KEY (Gno, Cno),
  FOREIGN KEY (Gno) REFERENCES Goods(Gno),
  FOREIGN KEY (Cno) REFERENCES Customer(Cno)
);
INSERT INTO Goods (Gno, Gname, Price, Stock)
VALUES ('G10001', '智能手表', 1299.00, 50);
```

CHAR(6) 表示固定 6 个字符，VARCHAR(30) 是最多 30 个字符。DECIMAL(8,2) 总共最多 8 位数字，其中小数点后 2 位。INSERT INTO 的列与 VALUES 的值按位置一一对应。

#exercise("数量列必须有值且大于零，哪组约束最完整？", ("同时写 NOT NULL 和 CHECK (Num > 0)", "只写 NOT NULL", "只写 CHECK (Num > 0)"), 1, "NOT NULL 拒绝空值，CHECK 检查正数。空值参与大于零的比较，结果为未知，单靠这个 CHECK 不足以排除空值。")

== 酒店 1、3，同样的编号有不同含义

酒店题中的 Gno 是客人证件号，商城题中的 Gno 是商品号。Rno 是房号。按卷面，入住表以房号和证件号共同标识一行。

#derive("room-key", "把题设改写成建表约束",
  rows: (("表", "主键", "关注列"), ("Room", "Rno", "价格"), ("Guest", "Gno", "姓名"), ("CheckIn", "联合键", "两个编号")),
  ("*R101 标准间 288", "Room 主键 Rno", "先建房间，价格要求大于零，“空闲”是文字值。", (1, 1, 1, 2)),
  ("Guest *Gno", "姓名 必填", "客人表的证件号是主键，姓名用非空约束。", (2, 1, 1, 3)),
  ("*Rno *Gno ︱ 入住 退房", "CheckIn", "两列一起作主键，同时分别引用两张主表。退房日期可为空。", (3, 1, 1, 3)),
)

```sql
-- 房号与证件号都是标识符，用字符型保留前导零。
CREATE TABLE Room (
  Rno CHAR(4) PRIMARY KEY, Rtype VARCHAR(20),
  Price DECIMAL(8,2) CHECK (Price > 0),
  Status VARCHAR(10)
);
CREATE TABLE Guest (
  Gno CHAR(18) PRIMARY KEY,
  Gname VARCHAR(20) NOT NULL, Gtel VARCHAR(15)
);
CREATE TABLE CheckIn (
  Rno CHAR(4) NOT NULL, Gno CHAR(18) NOT NULL,
  Cidate DATE, Codate DATE,
  PRIMARY KEY (Rno, Gno),
  FOREIGN KEY (Rno) REFERENCES Room(Rno),
  FOREIGN KEY (Gno) REFERENCES Guest(Gno)
);
INSERT INTO Room (Rno, Rtype, Price, Status)
VALUES ('R101', '标准间', 288.00, '空闲');
```

如果要求保存同一客人多次住同一房的历史，房号和证件号会重复。实际设计可增加入住流水号。答这道建表题仍按指定的联合主键。

#exercise("酒店入住表的主键是房号和证件号。已有客人甲入住 R101 的记录，下面哪条一定会与该主键冲突？", ("甲换一天再住 R101", "乙住 R101", "甲住 R102"), 1, "主键只看房号和证件号，不看日期。要保存重复入住的历史，需再引入能区分每次入住的键。")

== 人事 1、4，外键与前导零

已给部门表 Department。员工号 EmpNo 是主键，部门号 DeptNo 参照部门表，姓名 Name 不能为空。为了保留员工号开头的 0，写入时加单引号。

#derive("employee", "把员工 01253 放进部门 EFS01",
  rows: (("表名", "员工号", "姓名", "部门号"), ("部门", "—", "—", "EFS01"), ("员工", "01253", "李云", "EFS01")),
  ("Department *EFS01", "检查部门号", "先确认部门表已有 EFS01，外键才能找到对应行。", (1, 4, 1, 1)),
  ("*01253 李云", "检查编号和姓名", "员工号必须唯一，姓名必填，手机号当字符保存。", (2, 2, 1, 2)),
  ("Employee → *EFS01", "插入成功", "列与值按位置对应，把部门号放到最后一列。", (1, 4, 2, 1)),
)

```sql
-- 题设已提供部门表。这里用示例号码代替个人联系方式。
CREATE TABLE Employee (
  EmpNo CHAR(5) PRIMARY KEY,
  Name VARCHAR(20) NOT NULL,
  Gender CHAR(2), Phone CHAR(11), DeptNo CHAR(6),
  FOREIGN KEY (DeptNo) REFERENCES Department(DeptNo)
);
INSERT INTO Employee (EmpNo, Name, Gender, Phone, DeptNo)
VALUES ('01253', '李云', '女', '00000000000', 'EFS01');
```

原卷插入语句开头漏了字母 I，关键字应为 INSERT。作答时把示例手机号换成题面给出的值。

#exercise("单选 7。若要连表的定义一起删除，选择哪句？", ("DELETE FROM Employee", "DROP TABLE Employee", "UPDATE Employee"), 2, "DROP TABLE 删除表对象。DELETE 删行但保留表，UPDATE 修改行中的值。")

= 按组统计，找出并列第一 <maximum>

== 商城 4，总数量最多的商品

甲有两笔各 6 件，乙只有一笔 10 件。MAX(Num) 是最大一笔的数量，结果是 10。题目要按商品分别加总，再比较各组总量。GROUP BY Gno 把同一商品放一起，SUM(Num) 把组内件数相加。

#animation("maximum")

```sql
-- totals 给汇总结果起一个临时名字，qty 是每种商品的总件数。
WITH totals AS (
  SELECT Gno, SUM(Num) AS qty
  FROM Orders
  GROUP BY Gno
)
SELECT g.*
FROM Goods g
JOIN totals t ON t.Gno = g.Gno
WHERE t.qty = (SELECT MAX(qty) FROM totals);
```

先得甲 12、乙 10，最大总量为 12，故保留甲。若丙也是 12，甲、丙一起返回。只写 `ORDER BY SUM(Num) DESC` 是把所有组从大到小排，仍会返回第二名。`g.*` 指商品表的全部列。

#exercise("甲两笔各 6 件，乙一笔 12 件，丙一笔 10 件。按总件数查所有并列第一，返回谁？", ("甲和乙", "甲、乙、丙", "只返回乙"), 1, "先按商品分组求和，得到 12、12、10。与最大总数 12 相等的两组都要留下。")

== 酒店 4，入住次数最多的客人

#derive("guest-count", "退房日期有空，怎样数次数",
  rows: (("客人", "入住次数", "排名"), ("甲", "2", "1"), ("乙", "2", "1"), ("丙", "1", "3")),
  ("甲 甲 乙 乙 丙", "5 条入住记录", "原表每行代表一次登记。图中按客人汇总，五次入住来自三个人。只数非空退房日期会漏掉还在住的人。", (1, 1, 3, 1)),
  ("甲 *2 乙 *2 丙 1", "COUNT(∗)", "按证件号分组，数每组有几行。", (1, 2, 3, 1)),
  ("甲 *2 乙 *2", "最高次数 2", "甲乙并列第一，按等于最大次数取出两人信息。", (1, 1, 2, 3)),
)

```sql
-- 次数用 COUNT(*) 数行，不能对证件号求和。
WITH visits AS (
  SELECT Gno, COUNT(*) AS times
  FROM CheckIn GROUP BY Gno
)
SELECT g.*
FROM Guest g JOIN visits v ON v.Gno = g.Gno
WHERE v.times = (SELECT MAX(times) FROM visits);
```

#exercise("三笔订单分别买 2、4、9 件。要得到总件数 15，用哪个表达式？", ("COUNT(*)", "MAX(Num)", "SUM(Num)"), 3, "数行得到 3，取单笔最大得到 9，把数量加起来才是 15。")

= 行筛选、分组筛选和空值 <conditions>

== 商城 5，视图选行还是选组

WHERE 在分组前筛单行，HAVING 在分组后筛组。普通视图保存一条查询的定义，像表一样供人查询，可以限制可见列、简化复杂查询，但不会自动加速。以下两句返回的对象不同。

#derive("having", "两笔各 6 件，能过 10 件门槛吗",
  rows: (("商品", "单笔件数", "合计"), ("甲", "6+6", "12"), ("乙", "10", "10")),
  ("甲 6 甲 6 乙 10", "三笔订单", "甲有两笔各 6 件的订单，乙有一笔 10 件的订单。先分清比较的是每笔还是每个商品。", (1, 2, 2, 1)),
  ("WHERE Num ≥ 10", "*乙 10", "谁的单笔至少 10 件，只有乙这笔。", (2, 2, 1, 1)),
  ("HAVING SUM ≥ 10", "*甲 12 *乙 10", "先把甲的两笔合计，甲和乙两组都达标。", (1, 3, 2, 1)),
)

```sql
-- 题目要单笔数量至少 10 的订单。
CREATE VIEW Hot_Order AS
SELECT * FROM Orders WHERE Num >= 10;

-- 若改为累计数量至少 10，改用分组条件。
SELECT Gno FROM Orders
GROUP BY Gno HAVING SUM(Num) >= 10;
```

#exercise("同一商品有两笔订单，各 6 件。条件是“单笔大于 10”，哪种写法和结果正确？", ("WHERE Num > 10，保留两笔", "HAVING SUM(Num) > 10，保留一组", "WHERE Num > 10，没有符合的订单"), 3, "单笔条件在分组前逐行判断。两笔 6 都不超过 10，合计 12 是另一个问题。")

== 酒店 2、5，尚未退房

Codate IS NULL 读作“退房日期为空”，用等号比较空值不会得到真。关系代数可写作 π客人名,房型(σ退房日期为空(客人 ⋈ 入住 ⋈ 客房))，先连接三张表，再筛没写退房日期的记录，最后取两列。

#derive("not-checked-out", "检查两条入住记录",
  rows: (("房号", "退房日", "房型"), ("R101", "NULL", "标准间"), ("R102", "6月3日", "单人间")),
  ("R101 空 ︱ R102 6月3日", "看 *Codate", "已退房的日期已经填好，没填的用 NULL 表示。", (1, 2, 2, 1)),
  ("*R101 NULL", "IS NULL", "只留下 R101 这条。视图到这一步即可。", (1, 2, 1, 1)),
  ("R101 ↔ 标准间", "客人姓名 + *房型", "如果要姓名和房型，再用证件号和房号分别查两张表。", (1, 1, 1, 3)),
)

```sql
-- 第 5 问保留整条入住记录。
CREATE VIEW Now_View AS
SELECT * FROM CheckIn WHERE Codate IS NULL;

-- 第 2 问结果只保留姓名和房型。
SELECT DISTINCT g.Gname, r.Rtype
FROM Guest g
JOIN CheckIn c ON c.Gno = g.Gno
JOIN Room r ON r.Rno = c.Rno
WHERE c.Codate IS NULL;
```

#exercise("查询还没有退房的客人，退房日期 Codate 应怎样判断？", ("Codate IS NULL", "Codate = NULL", "Codate IS NOT NULL"), 1, "IS NULL 专门判断空值。用等号与空值作比较，条件得不到真，不能筛出未退房记录。")

== 相关子查询和索引

单选 26、32，商城 6、酒店 6。子查询内部用到外层当前行的列，就叫相关子查询。EXISTS 只问是否至少找到一行。索引帮助定位记录，通常要付出额外存储和更新代价。

#derive("exists", "检查哪些顾客有订单",
  rows: (("顾客", "订单数"), ("C1", "1"), ("C2", "0")),
  ("外层 *C1", "内层查 C1", "把当前顾客号带到订购表查找。", (1, 1, 1, 1)),
  ("C1 → 有记录", "*保留 C1", "存在一条就满足 EXISTS，无须再数总量。", (1, 2, 1, 1)),
  ("C2 → 无记录", "*排除 C2", "换一个顾客号再判断。这就是内层引用外层。", (2, 1, 1, 2)),
)

```sql
-- 订购表中至少有一笔与当前顾客同号。
SELECT c.Cno FROM Customer c
WHERE EXISTS (
  SELECT 1 FROM Orders o WHERE o.Cno = c.Cno
);

-- 商城按价格降序建索引，酒店按房号、证件号的顺序建联合索引。
CREATE INDEX idx_price ON Goods (Price DESC);
CREATE INDEX idx_room_guest ON CheckIn (Rno, Gno);
```

索引的列顺序按题意写。即使已有索引，查询结果要保证顺序仍须显式 ORDER BY。

#exercise("要查累计订购数量超过 50 的商品，哪句放在 GROUP BY 后面？", ("WHERE Num > 50", "HAVING SUM(Num) > 50", "ORDER BY Num"), 2, "条件针对组的总量，要让各笔订单参与加总之后再判断。")

= 部门、员工与考勤 <attendance>

== 人事 2、3，先确定要连几张表

π经理编号(σ部门名为商务部(部门)) 表示只查部门表。π员工号,姓名(σ部门名为市场部(员工 ⋈ 部门)) 表示按部门编号相连，筛市场部，再取员工号和姓名。

#derive("department", "商务部经理编号与市场部员工姓名", diagram: "staff-join",
  ("部门名 → *经理编号", "只查 Department", "示意图用短编号。商务部这一行的经理编号是 01，不必连员工表。"),
  ("部门名 → *部门编号", "市场部", "员工表没有部门名，先找到市场部编号 D2。"),
  ("*部门编号 ↔ 员工", "员工号 姓名", "连上部门号为 D2 的员工，取员工号和姓名，得到 03 张、05 陈。"),
)

```sql
-- 两个关系代数式对应的查询。
SELECT ManagerNo FROM Department WHERE DeptName='商务部';
SELECT e.EmpNo, e.Name
FROM Employee e JOIN Department d ON e.DeptNo=d.DeptNo
WHERE d.DeptName='市场部';

-- 第 3 问按编号降序排，编号本身不用显示。
SELECT Name, Gender, Phone FROM Employee
ORDER BY EmpNo DESC;
```

#exercise("部门表已有部门名和经理编号。只查商务部经理编号，最少要读几张表？", ("只读部门表", "必须读三张表", "必须再连员工表"), 1, "条件列和输出列都在部门表。只有还要查经理姓名等员工属性时，才需要再按编号连接员工表。")

== 人事 5，创建技术部考勤视图

#derive("attendance-view", "从技术部找到每一天的考勤",
  rows: (("部门", "员工号", "日期", "状态"), ("技术部", "01253", "6月1日", "正常"), ("技术部", "01253", "6月2日", "迟到"), ("技术部", "01254", "6月1日", "正常")),
  ("Department *DeptNo", "筛出技术部", "先确认部门号来自哪张表。", (1, 1, 3, 1)),
  ("Employee *EmpNo", "按 DeptNo 连接", "从这个部门拿到员工号和姓名。", (1, 2, 2, 1)),
  ("Attendance 日期 状态", "按 *EmpNo 连接", "同一人可以有多天记录。结果按考勤记录保留行。", (1, 3, 2, 2)),
)

```sql
-- 员工是中间表，分别用部门号和员工号接两边。
CREATE VIEW V_Emp AS
SELECT e.EmpNo, e.Name, a.AttendDate, a.Status
FROM Department d
JOIN Employee e ON e.DeptNo = d.DeptNo
JOIN Attendance a ON a.EmpNo = e.EmpNo
WHERE d.DeptName = '技术部';
```

#exercise("技术部有两名员工，分别有 3 条、4 条考勤。员工表与考勤表按员工号内连接，技术部的视图有几行？", ("2", "4", "7"), 3, "每条考勤与对应员工连接一次，所以是 3 加 4 行。")

= 访问控制与授权 <grants>

== 商城 7、酒店 7，权限能否转交

简答 4、10。身份鉴别确认是谁，存取控制决定能做什么，视图限制可见范围，审计记录操作，加密防止内容被直接读出。自主存取控制 DAC 按用户和对象授权，获准后可以转授。强制存取控制 MAC 按安全标记统一判断。按本卷读规则，主体许可级别不低于数据密级时可读，不能直接据此推出可写。

#derive("grant", "同样是查询，哪句话允许继续授权",
  rows: (("表", "用户", "可转授"), ("顾客", "user4", "是"), ("入住", "user5", "否")),
  ("Customer → *user4", "SELECT", "先找对象和用户，给 user4 顾客表的查询权。", (1, 1, 1, 2)),
  ("user4 → 其他人", "*WITH GRANT OPTION", "末尾这段允许把得到的查询权再授予别人。", (1, 3, 1, 1)),
  ("CheckIn → *user5", "只有 SELECT", "酒店题只给查询权，到 user5 为止。", (2, 1, 1, 3)),
)

```sql
-- 两道题的区别在是否追加转授权选项。
GRANT SELECT ON Customer TO user4 WITH GRANT OPTION;
GRANT SELECT ON CheckIn TO user5;
```

角色是权限的集合。`CREATE ROLE R1` 创建角色，便于批量管理相同权限。GRANT 授予，REVOKE 收回。CREATE、ALTER、DROP 用于定义对象，SELECT 查数据，INSERT、UPDATE、DELETE 分别是插入、修改、删除行。

#exercise("已写 GRANT SELECT ON Customer TO user4。若还要允许 user4 把查询权授予别人，末尾加什么？", ("WITH CHECK OPTION", "WITH GRANT OPTION", "GROUP BY"), 2, "WITH GRANT OPTION 表示允许转授本次获得的权限。只有 SELECT 时，授出的也只是查询权限。")

= 存储函数、过程和触发器 <routines>

== 商城 8，函数返回订购总件数

函数可以在表达式里返回一个值。以下两个例子按 MySQL 风格写例程主体，实际执行时按客户端要求设置语句分隔符。传入顾客号，先筛人再求和。COALESCE 取第一个非空的值，保证无订单时返回 0。

#derive("function", "f_ord 应该返回订单数还是件数",
  rows: (("顾客", "商品", "件数"), ("C1", "G1", "6"), ("C1", "G2", "4"), ("C2", "G1", "9")),
  ("传入 *C1", "C1 6 ︱ C1 4 ︱ C2 9", "只需要 C1 的订购量。", (1, 1, 2, 1)),
  ("C1 6 C1 4", "*SUM 6 + 4", "先筛掉 C2，再将两笔件数相加。", (1, 3, 2, 1)),
  ("RETURN *10", "无记录则 0", "返回的是十件。若数订单行数，结果会误写成二。", (1, 1, 2, 3)),
)

```sql
-- 参数名前加 p_，便于和列名区分。
CREATE FUNCTION f_ord(p_cno CHAR(8))
RETURNS BIGINT
READS SQL DATA
BEGIN
  DECLARE s BIGINT;
  SELECT COALESCE(SUM(Num), 0) INTO s
  FROM Orders WHERE Cno = p_cno;
  RETURN s;
END;
```

#exercise("函数 f_ord 用 COALESCE(SUM(Num), 0) 统计某顾客的订购件数。若他没有订单，返回多少？", ("NULL", "1", "0"), 3, "没有匹配记录时 SUM 得到空值。COALESCE 从左到右取第一个非空值，因此返回备选的 0。")

== 酒店 8，过程用输出参数带回次数

#derive("procedure", "p_cnt 的输入、查询与输出",
  rows: (("证件代号", "入住日", "退房"), ("甲", "5月1日", "已退"), ("甲", "6月1日", "未退"), ("乙", "6月2日", "已退")),
  ("IN *p_gno", "输入证件号", "IN 是调用方给的值。用甲代指传入的证件号，先找出甲的两行。", (1, 1, 2, 1)),
  ("2 条匹配记录", "*COUNT(∗) = 2", "每次入住占一行，不管有没有退房都数一次。", (1, 1, 2, 3)),
  ("OUT *cnt", "输出 2", "已退和未退都算。把查询结果放进输出参数，调用方从 cnt 取回 2。", (1, 3, 2, 1)),
)

```sql
-- SELECT ... INTO 把一个结果写入变量。
CREATE PROCEDURE p_cnt(IN p_gno CHAR(18), OUT cnt INT)
READS SQL DATA
BEGIN
  SELECT COUNT(*) INTO cnt
  FROM CheckIn WHERE Gno = p_gno;
END;
```

#exercise("一位客人有三条入住记录，其中一条还没退房。按证件号筛选，用 COUNT(*) 计数，输出参数 cnt 是多少？", ("1", "3", "2"), 2, "COUNT(*) 统计符合证件号条件的全部行。未退房也有一行，统计退房日期列才会漏掉空值。")

== 人事 6，按员工号改手机号

人事题指定了带 `@` 的参数，下面按 SQL Server 的 T-SQL 写法，和上面的 MySQL 例程分开记。WHERE 必须限定员工编号。普通存储过程由调用者执行，题库里的数据修改触发器由 INSERT、UPDATE 或 DELETE 事件自动触发。

#derive("update", "一条 UPDATE 只想改一个人",
  rows: (("员工号", "原手机号", "更新后"), ("01252", "甲", "甲"), ("01253", "乙", "新值"), ("01254", "丙", "丙")),
  ("输入 员工号 新手机号", "两个参数", "甲、乙、丙代表原有号码。先分清用于定位的员工号和要写入的新号码。", (1, 2, 3, 2)),
  ("WHERE EmpNo = *01253", "锁定目标行", "员工号为主键，匹配行最多一条。", (2, 1, 1, 3)),
  ("SET Phone = *新值", "其他行不变", "用新手机号覆盖目标行的 Phone。漏写条件会修改全表。", (2, 3, 1, 1)),
)

```sql
-- SQL Server 的参数写在过程名后，变量带 @。
CREATE PROCEDURE P_Emp
  @EmpNo CHAR(5), @NewPhone CHAR(11)
AS
BEGIN
  UPDATE Employee SET Phone = @NewPhone
  WHERE EmpNo = @EmpNo;
END;
```

#exercise("只响应表数据修改的触发器不能由哪种操作触发？", ("SELECT", "UPDATE", "DELETE"), 1, "SELECT 只查询。其余两种操作会修改表里的数据。")

= 游标与 JDBC <access>

== 游标逐行读取

简答 5、单选 44、50。一次 SELECT 查询的结果是一张结果表，可能有零行、一行或多行。若要逐行取出并处理，可用游标。按“声明、打开、取行、关闭、释放”写顺序。关闭和释放游标对象可能是两个步骤。

#derive("cursor", "游标里有两行，FETCH 执行几次",
  rows: (("读取动作", "结果"), ("第一次", "A"), ("第二次", "B"), ("第三次", "无数据")),
  ("声明 → 打开", "结果集 A B", "声明指定查询，打开后准备逐行读取。打开本身不算一次取行。", (1, 1, 2, 2)),
  ("FETCH *A", "成功 1 次", "第一次取得 A，处理第一条记录。", (1, 1, 1, 2)),
  ("FETCH *B", "成功 2 次", "第二次取得 B，此时已经处理完两条记录。", (2, 1, 1, 2)),
  ("FETCH 无数据", "共 *3 次", "再取一次才确认已到末尾。最后关闭并释放游标。", (3, 1, 1, 2)),
)

#exercise("游标有 3 行，以第一次取不到记录为停止条件。每次 FETCH 取一行，共调用几次？", ("3 次", "2 次", "4 次"), 3, "前三次各取到一行，第四次发现没有下一行，循环才结束。")

== 程序连接数据库

简答 9、单选 45。JDBC 是 Java 程序访问数据库的接口。考试写注册驱动、建立连接、创建语句对象、执行 SQL、处理结果、释放资源。`DriverManager.getConnection` 建立连接，`executeQuery` 执行查询，`ResultSet.next()` 让结果指针移到下一行。

#derive("jdbc", "从建立连接到释放结果", diagram: "jdbc",
  ("驱动 → *Connection", "连接数据库", "建立连接后才可以创建语句对象。"),
  ("*PreparedStatement → SQL", "代入参数 执行查询", "把查询交给预编译语句对象，绑定参数后执行，得到结果集。"),
  ("*ResultSet → next()", "逐行读取", "每次成功前进就读当前行，结束后依次关闭结果集、语句和连接。"),
)

#exercise("单选 45。在 JDBC 调用流程中，getConnection 对应哪一步？", ("提取下一行", "建立连接", "创建视图"), 2, "连接得到的是 Connection 对象。逐行提取要在查询返回结果集以后。")
