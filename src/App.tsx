import { useState, useRef } from "react";

const SECTIONS = [
  {
    id: "foundations",
    title: "0. SQL Foundations & Query Order",
    icon: "🏛️",
    content: [
      {
        type: "prose",
        text: "SQL is the language of relational data. Intuit tests it because their products (QuickBooks, TurboTax, Credit Karma) are fundamentally about financial records — transactions, accounts, users, balances. Understanding SQL means understanding how that data is queried in production. The #1 thing most people get wrong: confusing the ORDER you write a query with the ORDER the database executes it."
      },
      {
        type: "concept",
        label: "Write Order vs Execution Order",
        text: "You WRITE: SELECT → FROM → JOIN → WHERE → GROUP BY → HAVING → ORDER BY → LIMIT\n\nDB EXECUTES: FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT\n\nThis is critical because it explains why you can't use a SELECT alias in a WHERE clause — WHERE runs before SELECT ever assigns the alias."
      },
      {
        type: "code",
        label: "Anatomy of a full query",
        code: `SELECT
    department,
    COUNT(*) AS employee_count,       -- alias created here
    AVG(salary) AS avg_salary
FROM employees                        -- 1. start here
JOIN departments USING (dept_id)      -- 2. join
WHERE hire_date >= '2020-01-01'       -- 3. filter rows BEFORE grouping
GROUP BY department                   -- 4. collapse into groups
HAVING COUNT(*) > 5                   -- 5. filter GROUPS (can't use WHERE here)
ORDER BY avg_salary DESC              -- 6. sort (can use alias here)
LIMIT 10;                             -- 7. cut off output`
      },
      {
        type: "warn",
        text: "⚠️ WHERE filters individual rows BEFORE grouping. HAVING filters groups AFTER grouping. This is the most tested distinction on Intuit's OA. If you need to filter on an aggregate (COUNT, SUM, AVG), you MUST use HAVING."
      },
      {
        type: "code",
        label: "Data types you'll see in Intuit problems",
        code: `-- Numeric
INT, BIGINT          -- whole numbers
DECIMAL(10,2)        -- precise decimals, e.g. money: 1234567890.99
FLOAT, DOUBLE        -- approximate decimals (avoid for money)

-- String
VARCHAR(n)           -- variable length string
CHAR(n)              -- fixed length, padded with spaces
TEXT                 -- large text blobs

-- Date/Time
DATE                 -- '2024-03-15'
DATETIME             -- '2024-03-15 14:30:00'
TIMESTAMP            -- like DATETIME, auto-updates, timezone-aware

-- Other
BOOLEAN              -- TRUE / FALSE (stored as 1/0 in MySQL)
NULL                 -- absence of value — NOT zero, NOT empty string`
      }
    ]
  },
  {
    id: "joins",
    title: "1. JOINs — The Heart of SQL",
    icon: "🔗",
    content: [
      {
        type: "prose",
        text: "JOINs are the most tested SQL concept everywhere, including Intuit. They combine rows from two or more tables based on a related column. Every JOIN type has a specific use case — understanding which to use and why is what separates candidates who pass from those who don't."
      },
      {
        type: "code",
        label: "Sample tables used throughout this section",
        code: `-- employees table
| id | name    | dept_id | salary | manager_id |
|----|---------|---------|--------|------------|
|  1 | Alice   |       1 |  95000 |       NULL |
|  2 | Bob     |       1 |  72000 |          1 |
|  3 | Charlie |       2 | 105000 |          1 |
|  4 | Diana   |    NULL |  68000 |          2 |
|  5 | Eve     |       3 |  85000 |          3 |

-- departments table
| id | name        |
|----|-------------|
|  1 | Engineering |
|  2 | Marketing   |
|  3 | HR          |
|  4 | Legal       |   -- no employees!`
      },
      {
        type: "code",
        label: "INNER JOIN — only matching rows from both sides",
        code: `SELECT e.name, d.name AS department
FROM employees e
INNER JOIN departments d ON e.dept_id = d.id;

-- Result: Alice/Engineering, Bob/Engineering, Charlie/Marketing, Eve/HR
-- Diana is EXCLUDED (dept_id is NULL — no match)
-- Legal is EXCLUDED (no employees in it)
-- INNER JOIN = intersection. Both sides must have a match.`
      },
      {
        type: "code",
        label: "LEFT JOIN — all rows from left, matched or not",
        code: `SELECT e.name, d.name AS department
FROM employees e
LEFT JOIN departments d ON e.dept_id = d.id;

-- Result includes Diana with department = NULL
-- All employees appear, even unmatched ones
-- LEFT JOIN is "give me everything from the left table"

-- Classic pattern: find rows with NO match (orphaned records)
SELECT e.name
FROM employees e
LEFT JOIN departments d ON e.dept_id = d.id
WHERE d.id IS NULL;   -- only Diana (no dept assigned)`
      },
      {
        type: "code",
        label: "RIGHT JOIN and FULL OUTER JOIN",
        code: `-- RIGHT JOIN: all rows from right table
SELECT e.name, d.name AS department
FROM employees e
RIGHT JOIN departments d ON e.dept_id = d.id;
-- Legal appears with e.name = NULL

-- FULL OUTER JOIN: all rows from BOTH sides (MySQL doesn't support this natively)
-- Workaround in MySQL:
SELECT e.name, d.name
FROM employees e LEFT JOIN departments d ON e.dept_id = d.id
UNION
SELECT e.name, d.name
FROM employees e RIGHT JOIN departments d ON e.dept_id = d.id;`
      },
      {
        type: "code",
        label: "Self JOIN — joining a table to itself",
        code: `-- Find each employee and their manager's name
SELECT
    e.name AS employee,
    m.name AS manager
FROM employees e
LEFT JOIN employees m ON e.manager_id = m.id;
-- Alice appears with manager = NULL (she IS the top manager)
-- Bob: manager = Alice
-- Charlie: manager = Alice

-- Self joins are common for: org charts, adjacent records,
-- finding pairs, comparing rows within the same table`
      },
      {
        type: "concept",
        label: "JOIN cheat sheet",
        text: "INNER JOIN → matching rows only\nLEFT JOIN → all left rows + matches from right (NULL if no match)\nRIGHT JOIN → all right rows + matches from left\nFULL OUTER → all rows from both\nSELF JOIN → table joined to itself\nCROSS JOIN → every combination (Cartesian product — rarely used intentionally)"
      }
    ]
  },
  {
    id: "aggregates",
    title: "2. Aggregates, GROUP BY & HAVING",
    icon: "📊",
    content: [
      {
        type: "prose",
        text: "Aggregation is where SQL gets powerful for Intuit's domain — summarizing financial data, counting transactions, averaging scores. GROUP BY + HAVING is tested heavily on the OA because it requires understanding the execution order."
      },
      {
        type: "code",
        label: "The aggregate functions",
        code: `-- Core aggregate functions
COUNT(*)          -- count all rows including NULLs
COUNT(column)     -- count non-NULL values in column
COUNT(DISTINCT c) -- count unique non-NULL values
SUM(column)       -- total (ignores NULLs)
AVG(column)       -- average (ignores NULLs — be careful!)
MIN(column)       -- minimum value
MAX(column)       -- maximum value

-- Example: department statistics
SELECT
    dept_id,
    COUNT(*)            AS headcount,
    COUNT(salary)       AS with_salary,    -- excludes NULLs
    ROUND(AVG(salary), 2) AS avg_salary,
    MIN(salary)         AS min_salary,
    MAX(salary)         AS max_salary,
    SUM(salary)         AS total_payroll
FROM employees
GROUP BY dept_id;`
      },
      {
        type: "code",
        label: "GROUP BY rules and gotchas",
        code: `-- RULE: Every column in SELECT must either be:
-- 1. In the GROUP BY clause, OR
-- 2. Inside an aggregate function

-- WRONG — name is neither grouped nor aggregated:
SELECT dept_id, name, COUNT(*)
FROM employees
GROUP BY dept_id;   -- ERROR in strict SQL

-- CORRECT:
SELECT dept_id, COUNT(*), MAX(name) -- MAX aggregates name
FROM employees
GROUP BY dept_id;

-- GROUP BY multiple columns
SELECT dept_id, job_title, AVG(salary)
FROM employees
GROUP BY dept_id, job_title;  -- one group per unique (dept, title) combo

-- GROUP BY with expression
SELECT YEAR(hire_date) AS hire_year, COUNT(*)
FROM employees
GROUP BY YEAR(hire_date);`
      },
      {
        type: "code",
        label: "HAVING — filtering on aggregates",
        code: `-- Find departments with more than 3 employees
SELECT dept_id, COUNT(*) AS cnt
FROM employees
GROUP BY dept_id
HAVING COUNT(*) > 3;       -- filter on aggregate

-- Can also use the alias in HAVING (database-dependent):
HAVING cnt > 3             -- works in MySQL, not all DBs

-- WHERE vs HAVING side by side:
SELECT dept_id, COUNT(*) AS cnt
FROM employees
WHERE salary > 50000        -- filter ROWS before grouping
GROUP BY dept_id
HAVING COUNT(*) > 2;        -- filter GROUPS after aggregation

-- Real pattern: departments where avg salary exceeds company average
SELECT dept_id, AVG(salary)
FROM employees
GROUP BY dept_id
HAVING AVG(salary) > (SELECT AVG(salary) FROM employees);`
      },
      {
        type: "code",
        label: "NULL behavior in aggregates — a trap",
        code: `-- Table: scores: id, student, score
-- Values: 85, NULL, 90, NULL, 78

SELECT
    COUNT(*)        AS total_rows,    -- 5 (counts NULLs)
    COUNT(score)    AS scored,        -- 3 (ignores NULLs)
    AVG(score)      AS avg_score,     -- 84.33 (avg of 85,90,78 only!)
    SUM(score)      AS total          -- 253 (ignores NULLs)
FROM scores;

-- AVG ignoring NULLs can skew results!
-- To include NULLs as 0:
AVG(COALESCE(score, 0))   -- treats NULL as 0 before averaging`
      }
    ]
  },
  {
    id: "subqueries",
    title: "3. Subqueries & CTEs",
    icon: "🪆",
    content: [
      {
        type: "prose",
        text: "Subqueries let you nest a query inside another — essential for multi-step problems like 'find employees earning more than their department average.' CTEs (Common Table Expressions) do the same thing but with better readability. Intuit OA problems almost always require at least one subquery or CTE."
      },
      {
        type: "code",
        label: "Subquery in WHERE",
        code: `-- Find employees earning above company average
SELECT name, salary
FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees);
-- The subquery returns a single value (scalar subquery)
-- It runs once and its result is used in the outer WHERE

-- Find employees in departments with > 3 people
SELECT name
FROM employees
WHERE dept_id IN (
    SELECT dept_id
    FROM employees
    GROUP BY dept_id
    HAVING COUNT(*) > 3
);
-- IN subquery returns a list of values`
      },
      {
        type: "code",
        label: "Correlated subquery — references outer query",
        code: `-- Find employees earning more than their OWN department's average
SELECT name, salary, dept_id
FROM employees e1
WHERE salary > (
    SELECT AVG(salary)
    FROM employees e2
    WHERE e2.dept_id = e1.dept_id  -- references outer query!
);
-- This runs the subquery ONCE PER ROW of the outer query
-- Slow on large tables — window functions are usually better
-- But critical to understand for interviews

-- EXISTS — check if subquery returns any rows
SELECT name
FROM employees e
WHERE EXISTS (
    SELECT 1
    FROM projects p
    WHERE p.employee_id = e.id    -- correlated
);
-- Employees who have at least one project`
      },
      {
        type: "code",
        label: "CTEs — WITH clause",
        code: `-- CTE: name a subquery and reuse it
WITH dept_stats AS (
    SELECT
        dept_id,
        AVG(salary) AS avg_sal,
        COUNT(*)    AS headcount
    FROM employees
    GROUP BY dept_id
)
SELECT
    e.name,
    e.salary,
    ds.avg_sal,
    e.salary - ds.avg_sal AS diff_from_avg
FROM employees e
JOIN dept_stats ds ON e.dept_id = ds.dept_id
WHERE e.salary > ds.avg_sal;

-- Multiple CTEs
WITH
high_earners AS (
    SELECT id FROM employees WHERE salary > 100000
),
active_projects AS (
    SELECT employee_id FROM projects WHERE status = 'active'
)
SELECT e.name
FROM employees e
JOIN high_earners h ON e.id = h.id
JOIN active_projects p ON e.id = p.employee_id;`
      },
      {
        type: "code",
        label: "Subquery in FROM (derived table)",
        code: `-- Subquery as a table — must be aliased
SELECT dept_id, avg_salary
FROM (
    SELECT dept_id, AVG(salary) AS avg_salary
    FROM employees
    GROUP BY dept_id
) AS dept_averages              -- alias is required
WHERE avg_salary > 80000;

-- Equivalent using CTE (cleaner):
WITH dept_averages AS (
    SELECT dept_id, AVG(salary) AS avg_salary
    FROM employees
    GROUP BY dept_id
)
SELECT dept_id, avg_salary
FROM dept_averages
WHERE avg_salary > 80000;`
      },
      {
        type: "concept",
        label: "When to use what",
        text: "Scalar subquery in WHERE → single-value comparison (salary > avg)\nIN subquery → match against a list\nEXISTS → check for presence (faster than IN for large sets)\nCTE → multi-step logic, readability, reusing a result\nDerived table → same as CTE but inline (less readable)\nCorrelated subquery → per-row computation (use window functions if possible)"
      }
    ]
  },
  {
    id: "window",
    title: "4. Window Functions",
    icon: "🪟",
    content: [
      {
        type: "prose",
        text: "Window functions are the most powerful and most tested advanced SQL concept. They let you compute aggregates or rankings across a set of rows — without collapsing them like GROUP BY does. Think of them as GROUP BY that keeps every row visible. Intuit loves these because financial data always needs rank, running totals, and comparisons to group stats."
      },
      {
        type: "code",
        label: "Syntax template",
        code: `function_name() OVER (
    PARTITION BY column    -- like GROUP BY within the window
    ORDER BY column        -- required for ranking/running functions
    ROWS/RANGE BETWEEN ... -- optional frame definition
)

-- PARTITION BY divides rows into groups (like GROUP BY)
-- ORDER BY within OVER determines row order FOR that window
-- These are SEPARATE from the outer query's ORDER BY`
      },
      {
        type: "code",
        label: "Ranking functions",
        code: `SELECT
    name,
    salary,
    dept_id,
    ROW_NUMBER() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS row_num,
    RANK()       OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rnk,
    DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS dense_rnk
FROM employees;

-- If salaries in dept 1 are: 105000, 95000, 95000, 72000
-- ROW_NUMBER:  1, 2, 3, 4  (always unique, arbitrary tie-break)
-- RANK:        1, 2, 2, 4  (ties share rank, gap after tie)
-- DENSE_RANK:  1, 2, 2, 3  (ties share rank, NO gap)

-- Classic Intuit pattern: get top N per group
SELECT name, salary, dept_id
FROM (
    SELECT
        name, salary, dept_id,
        ROW_NUMBER() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rn
    FROM employees
) ranked
WHERE rn <= 2;   -- top 2 earners per department`
      },
      {
        type: "code",
        label: "Aggregate window functions",
        code: `-- Running total of salary ordered by hire date
SELECT
    name,
    hire_date,
    salary,
    SUM(salary) OVER (ORDER BY hire_date) AS running_total,
    AVG(salary) OVER () AS company_avg,   -- no partition = whole table
    salary - AVG(salary) OVER () AS diff_from_avg
FROM employees;

-- Partition + aggregate: compare to group, not whole table
SELECT
    name,
    salary,
    dept_id,
    AVG(salary) OVER (PARTITION BY dept_id) AS dept_avg,
    salary / SUM(salary) OVER (PARTITION BY dept_id) AS pct_of_dept
FROM employees;

-- Running total PER department
SUM(salary) OVER (PARTITION BY dept_id ORDER BY hire_date)`
      },
      {
        type: "code",
        label: "LAG and LEAD — access adjacent rows",
        code: `-- Month-over-month revenue comparison
SELECT
    month,
    revenue,
    LAG(revenue, 1) OVER (ORDER BY month) AS prev_month,
    revenue - LAG(revenue, 1) OVER (ORDER BY month) AS mom_change,
    LEAD(revenue, 1) OVER (ORDER BY month) AS next_month
FROM monthly_revenue;

-- LAG(col, n, default) — look n rows BEHIND
-- LEAD(col, n, default) — look n rows AHEAD
-- default is returned when no row exists (e.g., first/last row)

-- Find consecutive days with transactions
SELECT
    user_id,
    transaction_date,
    LAG(transaction_date) OVER (PARTITION BY user_id ORDER BY transaction_date) AS prev_date,
    DATEDIFF(transaction_date,
        LAG(transaction_date) OVER (PARTITION BY user_id ORDER BY transaction_date)
    ) AS days_gap
FROM transactions;`
      },
      {
        type: "code",
        label: "NTILE and PERCENT_RANK",
        code: `-- Divide employees into 4 salary quartiles
SELECT
    name,
    salary,
    NTILE(4) OVER (ORDER BY salary) AS quartile
FROM employees;
-- NTILE(n): assigns 1..n bucket numbers evenly

-- What percentile is each salary?
SELECT
    name,
    salary,
    ROUND(PERCENT_RANK() OVER (ORDER BY salary) * 100, 1) AS percentile
FROM employees;
-- PERCENT_RANK: 0.0 to 1.0, (rank-1)/(rows-1)`
      }
    ]
  },
  {
    id: "setops",
    title: "5. Set Operations & String/Date Functions",
    icon: "🔢",
    content: [
      {
        type: "prose",
        text: "Set operations combine result sets from multiple queries. String and date functions are frequently tested in Intuit OA problems that involve formatting, extracting, or transforming data — especially since Intuit deals with dates (tax deadlines, transaction dates) and strings (user names, categories) constantly."
      },
      {
        type: "code",
        label: "UNION, INTERSECT, EXCEPT",
        code: `-- UNION: combine results, remove duplicates
SELECT name FROM employees_us
UNION
SELECT name FROM employees_canada;

-- UNION ALL: combine, keep duplicates (faster)
SELECT name FROM employees_us
UNION ALL
SELECT name FROM employees_canada;

-- INTERSECT: rows in BOTH queries
SELECT user_id FROM mobile_users
INTERSECT
SELECT user_id FROM web_users;
-- Users who use both platforms

-- EXCEPT / MINUS: rows in first but NOT second
SELECT user_id FROM all_users
EXCEPT
SELECT user_id FROM churned_users;
-- Active users only

-- Rules:
-- Same number of columns in both queries
-- Columns must have compatible data types
-- Column names come from the FIRST query`
      },
      {
        type: "code",
        label: "String functions",
        code: `-- LENGTH / CHAR_LENGTH
SELECT LENGTH('hello');          -- 5

-- UPPER / LOWER
SELECT UPPER('alice');           -- ALICE

-- TRIM / LTRIM / RTRIM — remove whitespace
SELECT TRIM('  hello  ');        -- 'hello'

-- SUBSTRING / SUBSTR
SELECT SUBSTRING('Hello World', 1, 5);   -- 'Hello'
SELECT SUBSTRING('Hello World', 7);      -- 'World'

-- CONCAT
SELECT CONCAT(first_name, ' ', last_name) AS full_name FROM users;
SELECT CONCAT_WS(', ', city, state, zip);  -- with separator

-- REPLACE
SELECT REPLACE('foo bar foo', 'foo', 'baz');  -- 'baz bar baz'

-- LIKE patterns
WHERE name LIKE 'A%'          -- starts with A
WHERE name LIKE '%son'        -- ends with son
WHERE name LIKE '%ar%'        -- contains ar
WHERE name LIKE '_at'         -- any single char + at (cat, bat, hat)
WHERE name NOT LIKE '%test%'  -- doesn't contain test

-- REGEXP / RLIKE (MySQL)
WHERE email REGEXP '^[a-z]+@intuit\\.com$'

-- POSITION / INSTR — find position of substring
SELECT INSTR('hello world', 'world');   -- 7`
      },
      {
        type: "code",
        label: "Date and time functions",
        code: `-- Current date/time
NOW()          -- '2024-03-15 14:30:00'
CURDATE()      -- '2024-03-15'
CURTIME()      -- '14:30:00'

-- Extract parts
YEAR('2024-03-15')      -- 2024
MONTH('2024-03-15')     -- 3
DAY('2024-03-15')       -- 15
DAYOFWEEK('2024-03-15') -- 6 (Friday; 1=Sunday)
WEEKDAY('2024-03-15')   -- 4 (Friday; 0=Monday)
QUARTER('2024-03-15')   -- 1

-- Date math
DATE_ADD('2024-01-01', INTERVAL 30 DAY)   -- '2024-01-31'
DATE_SUB('2024-03-15', INTERVAL 1 MONTH)  -- '2024-02-15'
DATEDIFF('2024-03-15', '2024-01-01')      -- 74 (days between)

-- Format dates
DATE_FORMAT(NOW(), '%Y-%m-%d')      -- '2024-03-15'
DATE_FORMAT(NOW(), '%M %d, %Y')     -- 'March 15, 2024'

-- Common OA pattern: group by month
SELECT
    DATE_FORMAT(transaction_date, '%Y-%m') AS month,
    SUM(amount) AS monthly_revenue
FROM transactions
GROUP BY DATE_FORMAT(transaction_date, '%Y-%m')
ORDER BY month;`
      },
      {
        type: "code",
        label: "CASE WHEN — conditional logic in SQL",
        code: `-- CASE is SQL's if/elif/else
SELECT
    name,
    salary,
    CASE
        WHEN salary >= 100000 THEN 'Senior'
        WHEN salary >= 75000  THEN 'Mid'
        WHEN salary >= 50000  THEN 'Junior'
        ELSE 'Entry'
    END AS level,
    -- Use CASE inside aggregates (powerful pattern!)
    SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active_count
FROM employees
GROUP BY dept_id;

-- CASE with conditions on same column (shorthand)
CASE status
    WHEN 'A' THEN 'Active'
    WHEN 'I' THEN 'Inactive'
    ELSE 'Unknown'
END

-- Pivot: turn rows into columns
SELECT
    SUM(CASE WHEN dept = 'Eng'  THEN salary END) AS eng_total,
    SUM(CASE WHEN dept = 'Mktg' THEN salary END) AS mktg_total
FROM employees;`
      },
      {
        type: "code",
        label: "NULL handling functions",
        code: `-- COALESCE: return first non-NULL value
SELECT COALESCE(nickname, first_name, 'Unknown') AS display_name
FROM users;

-- IFNULL: return second arg if first is NULL (MySQL-specific)
SELECT IFNULL(manager_id, 0) FROM employees;

-- NULLIF: return NULL if both args are equal (avoid div by zero!)
SELECT total_sales / NULLIF(total_orders, 0) AS avg_order_value;
-- If total_orders = 0, NULLIF returns NULL → division returns NULL (no error)

-- IS NULL / IS NOT NULL (never use = NULL)
SELECT * FROM employees WHERE manager_id IS NULL;   -- top-level managers
SELECT * FROM employees WHERE manager_id IS NOT NULL;`
      }
    ]
  },
  {
    id: "advanced",
    title: "6. Advanced Patterns",
    icon: "⚗️",
    content: [
      {
        type: "prose",
        text: "These are the query patterns that appear on Intuit's OA as the 'hard' SQL question. They require combining multiple concepts: subqueries + GROUP BY, window functions + filtering, or multi-step aggregations. Mastering these patterns means you'll recognize them instantly under OA time pressure."
      },
      {
        type: "code",
        label: "Pattern 1: Nth highest value",
        code: `-- 2nd highest salary (classic interview question)

-- Method 1: subquery
SELECT MAX(salary)
FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);

-- Method 2: DENSE_RANK (handles ties correctly)
SELECT salary
FROM (
    SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS rnk
    FROM employees
) ranked
WHERE rnk = 2;

-- Method 3: LIMIT + OFFSET (only works if no ties needed)
SELECT DISTINCT salary
FROM employees
ORDER BY salary DESC
LIMIT 1 OFFSET 1;   -- skip 1, take 1 = 2nd highest`
      },
      {
        type: "code",
        label: "Pattern 2: Consecutive / streak detection",
        code: `-- Find users who logged in on 3+ consecutive days
-- transactions(user_id, login_date)

WITH date_groups AS (
    SELECT
        user_id,
        login_date,
        -- Subtract row number (as interval) to get a "group date"
        -- Consecutive dates will map to the same group_date
        DATE_SUB(login_date,
            INTERVAL ROW_NUMBER() OVER (
                PARTITION BY user_id ORDER BY login_date
            ) DAY
        ) AS grp
    FROM (SELECT DISTINCT user_id, login_date FROM logins) t
)
SELECT user_id, MIN(login_date) AS streak_start,
       MAX(login_date) AS streak_end, COUNT(*) AS streak_len
FROM date_groups
GROUP BY user_id, grp
HAVING COUNT(*) >= 3;`
      },
      {
        type: "code",
        label: "Pattern 3: Deduplication",
        code: `-- Keep only the most recent record per user
-- (common for slowly-changing data)

-- Method 1: ROW_NUMBER
SELECT user_id, email, updated_at
FROM (
    SELECT *,
        ROW_NUMBER() OVER (
            PARTITION BY user_id
            ORDER BY updated_at DESC
        ) AS rn
    FROM user_profiles
) t
WHERE rn = 1;

-- Method 2: Self-join to find max date
SELECT u.*
FROM user_profiles u
JOIN (
    SELECT user_id, MAX(updated_at) AS latest
    FROM user_profiles
    GROUP BY user_id
) latest ON u.user_id = latest.user_id AND u.updated_at = latest.latest;

-- Method 3: NOT EXISTS
SELECT u.*
FROM user_profiles u
WHERE NOT EXISTS (
    SELECT 1 FROM user_profiles u2
    WHERE u2.user_id = u.user_id
    AND u2.updated_at > u.updated_at
);`
      },
      {
        type: "code",
        label: "Pattern 4: Running totals & cumulative sums",
        code: `-- Monthly revenue with running total and 3-month moving average
SELECT
    month,
    revenue,
    SUM(revenue) OVER (ORDER BY month) AS cumulative,
    AVG(revenue) OVER (
        ORDER BY month
        ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
    ) AS moving_avg_3m
FROM monthly_revenue;

-- ROWS BETWEEN frame options:
-- UNBOUNDED PRECEDING   -- from the very first row
-- n PRECEDING           -- n rows before current
-- CURRENT ROW           -- the current row
-- n FOLLOWING           -- n rows after current
-- UNBOUNDED FOLLOWING   -- to the very last row`
      },
      {
        type: "code",
        label: "Pattern 5: Finding gaps & missing data",
        code: `-- Find missing IDs in a sequence
SELECT t1.id + 1 AS missing_from,
       MIN(t2.id) - 1 AS missing_to
FROM mytable t1
JOIN mytable t2 ON t2.id > t1.id
GROUP BY t1.id
HAVING missing_from < MIN(t2.id);

-- Find users who made a purchase in Jan but NOT in Feb
SELECT DISTINCT user_id
FROM orders
WHERE DATE_FORMAT(order_date, '%Y-%m') = '2024-01'
  AND user_id NOT IN (
      SELECT DISTINCT user_id
      FROM orders
      WHERE DATE_FORMAT(order_date, '%Y-%m') = '2024-02'
  );

-- Alternative with LEFT JOIN (often faster):
SELECT DISTINCT o1.user_id
FROM orders o1
LEFT JOIN orders o2
    ON o1.user_id = o2.user_id
    AND DATE_FORMAT(o2.order_date, '%Y-%m') = '2024-02'
WHERE DATE_FORMAT(o1.order_date, '%Y-%m') = '2024-01'
  AND o2.user_id IS NULL;`
      },
      {
        type: "code",
        label: "Pattern 6: Pivot / conditional aggregation",
        code: `-- sales(year, quarter, amount)
-- Goal: one row per year, columns for Q1-Q4

SELECT
    year,
    SUM(CASE WHEN quarter = 1 THEN amount ELSE 0 END) AS Q1,
    SUM(CASE WHEN quarter = 2 THEN amount ELSE 0 END) AS Q2,
    SUM(CASE WHEN quarter = 3 THEN amount ELSE 0 END) AS Q3,
    SUM(CASE WHEN quarter = 4 THEN amount ELSE 0 END) AS Q4,
    SUM(amount) AS annual_total
FROM sales
GROUP BY year
ORDER BY year;`
      }
    ]
  },
  {
    id: "problems",
    title: "7. Intuit OA Practice Problems",
    icon: "💯",
    isPractice: true,
    problems: [
      {
        id: "s1",
        title: "Department Salary Analysis",
        difficulty: "Medium",
        tag: "GROUP BY / HAVING / Subquery",
        description: `Given:
employees(id, name, department, salary, hire_date)

Write a query that returns:
- Department name
- Number of employees
- Average salary (rounded to 2 decimal places)
- Highest salary in that department
- Percentage of total company payroll (rounded to 1 decimal place)

Only include departments with at least 3 employees AND average salary above the company-wide average salary.
Sort by average salary descending.`,
        hint: "Compute company average in a subquery or CTE. Use HAVING for both filters. Percentage = dept_total / company_total * 100.",
        solution: `WITH company_stats AS (
    SELECT
        AVG(salary) AS company_avg,
        SUM(salary) AS company_total
    FROM employees
)
SELECT
    department,
    COUNT(*)                             AS employee_count,
    ROUND(AVG(salary), 2)               AS avg_salary,
    MAX(salary)                          AS max_salary,
    ROUND(SUM(salary) /
        (SELECT company_total FROM company_stats) * 100, 1) AS payroll_pct
FROM employees, company_stats
GROUP BY department
HAVING COUNT(*) >= 3
   AND AVG(salary) > (SELECT company_avg FROM company_stats)
ORDER BY avg_salary DESC;`
      },
      {
        id: "s2",
        title: "Top N Per Group",
        difficulty: "Medium",
        tag: "Window Functions / ROW_NUMBER",
        description: `Given:
transactions(id, user_id, amount, category, transaction_date)

Write a query that returns the top 3 transactions by amount for each category. Include:
- category
- transaction rank within category (1 = highest)
- user_id
- amount
- transaction_date

If two transactions have the same amount in the same category, the one with the earlier date should rank higher. Include all ties at rank 3 (i.e., use RANK not ROW_NUMBER if there's a tie at position 3).`,
        hint: "Use RANK() OVER (PARTITION BY category ORDER BY amount DESC, transaction_date ASC). Filter WHERE rank <= 3 in a subquery.",
        solution: `SELECT category, rnk AS rank, user_id, amount, transaction_date
FROM (
    SELECT
        category,
        user_id,
        amount,
        transaction_date,
        RANK() OVER (
            PARTITION BY category
            ORDER BY amount DESC, transaction_date ASC
        ) AS rnk
    FROM transactions
) ranked
WHERE rnk <= 3
ORDER BY category, rnk;`
      },
      {
        id: "s3",
        title: "Month-over-Month Growth",
        difficulty: "Medium",
        tag: "LAG / Date Functions",
        description: `Given:
orders(id, user_id, amount, order_date)

Write a query showing monthly revenue with:
- Year-month (format: 'YYYY-MM')
- Total revenue for that month
- Revenue from the previous month
- Month-over-month change (current - previous)
- Month-over-month percentage change (rounded to 1 decimal, NULL if no previous month)

Sort chronologically.`,
        hint: "GROUP BY month first in a CTE, then use LAG() on the result. Percentage change = (current - prev) / prev * 100.",
        solution: `WITH monthly AS (
    SELECT
        DATE_FORMAT(order_date, '%Y-%m') AS month,
        SUM(amount) AS revenue
    FROM orders
    GROUP BY DATE_FORMAT(order_date, '%Y-%m')
)
SELECT
    month,
    revenue,
    LAG(revenue) OVER (ORDER BY month) AS prev_revenue,
    revenue - LAG(revenue) OVER (ORDER BY month) AS change,
    ROUND(
        (revenue - LAG(revenue) OVER (ORDER BY month))
        / LAG(revenue) OVER (ORDER BY month) * 100
    , 1) AS pct_change
FROM monthly
ORDER BY month;`
      },
      {
        id: "s4",
        title: "Duplicate & Orphan Detection",
        difficulty: "Easy-Medium",
        tag: "GROUP BY / LEFT JOIN / HAVING",
        description: `Given:
users(id, email, created_at)
orders(id, user_id, amount, status)

Write THREE separate queries:
1. Find all email addresses that are registered more than once (duplicates). Return the email and count.
2. Find all users who have never placed an order.
3. Find orders where the user_id does not exist in the users table (orphaned records).

Sort each result set by the most relevant column.`,
        hint: "Q1: GROUP BY email HAVING COUNT > 1. Q2: LEFT JOIN + IS NULL, or NOT IN subquery. Q3: LEFT JOIN users + IS NULL on users.id.",
        solution: `-- 1. Duplicate emails
SELECT email, COUNT(*) AS occurrences
FROM users
GROUP BY email
HAVING COUNT(*) > 1
ORDER BY occurrences DESC;

-- 2. Users with no orders (LEFT JOIN approach)
SELECT u.id, u.email
FROM users u
LEFT JOIN orders o ON u.id = o.user_id
WHERE o.id IS NULL
ORDER BY u.id;

-- Alternative with NOT IN:
SELECT id, email FROM users
WHERE id NOT IN (SELECT DISTINCT user_id FROM orders WHERE user_id IS NOT NULL);

-- 3. Orphaned orders
SELECT o.id, o.user_id, o.amount
FROM orders o
LEFT JOIN users u ON o.user_id = u.id
WHERE u.id IS NULL
ORDER BY o.id;`
      },
      {
        id: "s5",
        title: "Retention & Cohort Analysis",
        difficulty: "Hard",
        tag: "Window Functions / Self JOIN / Date Math",
        description: `Given:
user_events(user_id, event_date)

This is the type of problem Intuit's analytics/data teams work with constantly.

Write a query to compute 30-day retention:
- For each user, find their first event date (acquisition date)
- Determine if they also had an event within 30 days AFTER that first date
- Return: total users acquired, users retained (had event between day 1-30), retention rate as a percentage

Then write a second query that identifies users with a streak of 7+ consecutive days of activity.`,
        hint: "Part 1: CTE to find first_event per user, then LEFT JOIN back to events on user_id AND date between first+1 and first+30. Part 2: Classic gap-and-island — ROW_NUMBER minus date gives a group identifier for consecutive days.",
        solution: `-- Part 1: 30-day retention
WITH first_events AS (
    SELECT user_id, MIN(event_date) AS first_date
    FROM user_events
    GROUP BY user_id
),
retained AS (
    SELECT DISTINCT f.user_id
    FROM first_events f
    JOIN user_events e
        ON e.user_id = f.user_id
        AND e.event_date > f.first_date
        AND e.event_date <= DATE_ADD(f.first_date, INTERVAL 30 DAY)
)
SELECT
    COUNT(DISTINCT f.user_id)    AS total_acquired,
    COUNT(DISTINCT r.user_id)    AS retained_30d,
    ROUND(COUNT(DISTINCT r.user_id) /
          COUNT(DISTINCT f.user_id) * 100, 1) AS retention_rate_pct
FROM first_events f
LEFT JOIN retained r ON f.user_id = r.user_id;

-- Part 2: Users with 7+ consecutive active days
WITH daily AS (
    SELECT DISTINCT user_id, event_date
    FROM user_events
),
gaps AS (
    SELECT
        user_id,
        event_date,
        DATE_SUB(event_date, INTERVAL
            ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY event_date)
        DAY) AS grp
    FROM daily
)
SELECT DISTINCT user_id
FROM gaps
GROUP BY user_id, grp
HAVING COUNT(*) >= 7;`
      },
      {
        id: "s6",
        title: "Financial Aggregation (QuickBooks Style)",
        difficulty: "Hard",
        tag: "CASE WHEN / Conditional Aggregation / CTEs",
        description: `This problem is modeled directly on the type of data Intuit engineers work with.

Given:
transactions(id, account_id, type, amount, transaction_date, category)
-- type is either 'credit' or 'debit'
-- category is one of: 'food', 'travel', 'utilities', 'salary', 'other'

Write a single query that returns per account_id:
1. Total credits and total debits
2. Net balance (credits - debits)
3. Spending breakdown: total amount spent (debits only) on 'food', 'travel', 'utilities' as separate columns
4. The month with the highest spending (debits) — as 'YYYY-MM'
5. Only include accounts with net balance > 0

Sort by net balance descending.`,
        hint: "Use CASE WHEN inside SUM() for conditional aggregation. For highest-spend month per account, use a correlated subquery or a CTE with ROW_NUMBER partitioned by account_id.",
        solution: `WITH account_stats AS (
    SELECT
        account_id,
        SUM(CASE WHEN type = 'credit' THEN amount ELSE 0 END) AS total_credits,
        SUM(CASE WHEN type = 'debit'  THEN amount ELSE 0 END) AS total_debits,
        SUM(CASE WHEN type = 'credit' THEN amount ELSE -amount END) AS net_balance,
        SUM(CASE WHEN type='debit' AND category='food'
                 THEN amount ELSE 0 END) AS food_spend,
        SUM(CASE WHEN type='debit' AND category='travel'
                 THEN amount ELSE 0 END) AS travel_spend,
        SUM(CASE WHEN type='debit' AND category='utilities'
                 THEN amount ELSE 0 END) AS utilities_spend
    FROM transactions
    GROUP BY account_id
),
monthly_spend AS (
    SELECT
        account_id,
        DATE_FORMAT(transaction_date, '%Y-%m') AS month,
        SUM(CASE WHEN type = 'debit' THEN amount ELSE 0 END) AS monthly_debits,
        ROW_NUMBER() OVER (
            PARTITION BY account_id
            ORDER BY SUM(CASE WHEN type = 'debit' THEN amount ELSE 0 END) DESC
        ) AS rn
    FROM transactions
    GROUP BY account_id, DATE_FORMAT(transaction_date, '%Y-%m')
),
top_months AS (
    SELECT account_id, month AS top_spend_month
    FROM monthly_spend
    WHERE rn = 1
)
SELECT
    a.account_id,
    ROUND(a.total_credits, 2) AS total_credits,
    ROUND(a.total_debits, 2)  AS total_debits,
    ROUND(a.net_balance, 2)   AS net_balance,
    ROUND(a.food_spend, 2)    AS food,
    ROUND(a.travel_spend, 2)  AS travel,
    ROUND(a.utilities_spend, 2) AS utilities,
    t.top_spend_month
FROM account_stats a
JOIN top_months t ON a.account_id = t.account_id
WHERE a.net_balance > 0
ORDER BY a.net_balance DESC;`
      }
    ]
  },
  {
    id: "cheatsheet",
    title: "8. OA Cheat Sheet",
    icon: "📋",
    content: [
      {
        type: "table",
        label: "Quick Reference",
        rows: [
          ["Task", "SQL"],
          ["Filter on aggregate", "HAVING COUNT(*) > 3"],
          ["Skip NULLs in avg", "AVG(COALESCE(col, 0))"],
          ["Top N per group", "ROW_NUMBER() OVER (PARTITION BY g ORDER BY x DESC)"],
          ["Nth highest", "DENSE_RANK() OVER (ORDER BY col DESC) = N"],
          ["Running total", "SUM(col) OVER (ORDER BY date)"],
          ["Prev row value", "LAG(col, 1) OVER (ORDER BY date)"],
          ["Next row value", "LEAD(col, 1) OVER (ORDER BY date)"],
          ["Users with no orders", "LEFT JOIN + WHERE o.id IS NULL"],
          ["Duplicate emails", "GROUP BY email HAVING COUNT(*) > 1"],
          ["Month from date", "DATE_FORMAT(date, '%Y-%m')"],
          ["Days between dates", "DATEDIFF(date1, date2)"],
          ["Add N days", "DATE_ADD(date, INTERVAL N DAY)"],
          ["Avoid div by zero", "col / NULLIF(divisor, 0)"],
          ["First non-NULL", "COALESCE(a, b, c)"],
          ["Conditional column", "SUM(CASE WHEN cond THEN col ELSE 0 END)"],
          ["Remove dupes in result", "SELECT DISTINCT ..."],
          ["Combine query results", "UNION (dedup) or UNION ALL (keep dupes)"],
          ["Set intersection", "INTERSECT"],
          ["Set difference", "EXCEPT / MINUS"],
        ]
      },
      {
        type: "code",
        label: "The 5 query skeletons you MUST have memorized",
        code: `-- 1. Department stats with threshold filter
SELECT dept, COUNT(*), AVG(salary)
FROM employees
GROUP BY dept
HAVING COUNT(*) >= 3 AND AVG(salary) > 70000;

-- 2. Top N per group (window function)
SELECT * FROM (
    SELECT *, ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC) rn
    FROM employees
) t WHERE rn <= 3;

-- 3. Month-over-month with LAG
SELECT month, revenue, LAG(revenue) OVER (ORDER BY month) AS prev,
       revenue - LAG(revenue) OVER (ORDER BY month) AS change
FROM monthly_totals;

-- 4. Users never in another table
SELECT u.* FROM users u
LEFT JOIN orders o ON u.id = o.user_id
WHERE o.id IS NULL;

-- 5. Conditional aggregation pivot
SELECT
    SUM(CASE WHEN status='active'   THEN 1 ELSE 0 END) AS active,
    SUM(CASE WHEN status='inactive' THEN 1 ELSE 0 END) AS inactive
FROM users;`
      },
      {
        type: "warn",
        text: "🏁 OA strategy: Always identify what the output rows represent first. One row per user? Per department? Per month? That tells you what goes in GROUP BY. Then figure out what you need to filter before grouping (WHERE) vs after (HAVING). Finally decide if you need a subquery/CTE for multi-step logic or window functions to avoid collapsing rows."
      }
    ]
  }
];

function CodeBlock({ code, label }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div style={{ margin: "14px 0", borderRadius: 10, overflow: "hidden", border: "1px solid #2d1b3d" }}>
      {label && (
        <div style={{
          background: "#1a0d2e", color: "#ce93d8", fontSize: 11, fontFamily: "monospace",
          padding: "6px 14px", borderBottom: "1px solid #2d1b3d",
          display: "flex", justifyContent: "space-between", alignItems: "center"
        }}>
          <span>-- {label}</span>
          <button onClick={handleCopy} style={{
            background: copied ? "#1b3a20" : "#2d1a3e", color: copied ? "#a5d6a7" : "#ce93d8",
            border: "none", borderRadius: 4, padding: "2px 10px", cursor: "pointer", fontSize: 10
          }}>{copied ? "✓ copied" : "copy"}</button>
        </div>
      )}
      <pre style={{
        background: "#0d0618", color: "#f3e5f5", fontFamily: "'Fira Code', 'Cascadia Code', monospace",
        fontSize: 13, lineHeight: 1.75, padding: "16px 18px", margin: 0,
        overflowX: "auto", whiteSpace: "pre-wrap", wordBreak: "break-word"
      }}>
        {code.trim().split('\n').map((line, i) => {
          const trimmed = line.trim();
          const isComment = trimmed.startsWith('--') || trimmed.startsWith('#');
          const isKeyword = /^\s*(SELECT|FROM|WHERE|GROUP|HAVING|ORDER|JOIN|LEFT|RIGHT|INNER|WITH|UNION|CASE|WHEN|THEN|ELSE|END|ON|AND|OR|NOT|IN|EXISTS|AS|BY|LIMIT|OFFSET|DISTINCT|INSERT|UPDATE|DELETE|CREATE|TABLE|INTO|VALUES|SET|PARTITION|OVER|ROW_NUMBER|RANK|DENSE_RANK|LAG|LEAD|SUM|AVG|COUNT|MAX|MIN|COALESCE|NULLIF|DATE_FORMAT|DATE_ADD|DATE_SUB|DATEDIFF|CONCAT|SUBSTRING|TRIM|UPPER|LOWER|REPLACE|ROUND|NTILE|PERCENT_RANK)\b/.test(line);
          return (
            <span key={i} style={{
              display: "block",
              color: isComment ? "#6a4c7a" : "#f3e5f5"
            }}>
              {line.split(/\b(SELECT|FROM|WHERE|GROUP BY|HAVING|ORDER BY|JOIN|LEFT JOIN|RIGHT JOIN|INNER JOIN|WITH|UNION|UNION ALL|CASE|WHEN|THEN|ELSE|END|PARTITION BY|ORDER BY|OVER|ROW_NUMBER|RANK|DENSE_RANK|LAG|LEAD|SUM|AVG|COUNT|MAX|MIN|COALESCE|NULLIF|DATE_FORMAT|DATE_ADD|DATEDIFF|ROUND|DISTINCT|NOT IN|IS NULL|IS NOT NULL)\b/).map((part, j) => {
                const kws = ['SELECT','FROM','WHERE','GROUP BY','HAVING','ORDER BY','JOIN','LEFT JOIN','RIGHT JOIN','INNER JOIN','WITH','UNION','UNION ALL','CASE','WHEN','THEN','ELSE','END','PARTITION BY','OVER','ROW_NUMBER','RANK','DENSE_RANK','LAG','LEAD','SUM','AVG','COUNT','MAX','MIN','COALESCE','NULLIF','DATE_FORMAT','DATE_ADD','DATEDIFF','ROUND','DISTINCT','NOT IN','IS NULL','IS NOT NULL'];
                return kws.includes(part)
                  ? <span key={j} style={{ color: isComment ? "#6a4c7a" : "#ce93d8", fontWeight: 600 }}>{part}</span>
                  : <span key={j}>{part}</span>;
              })}
            </span>
          );
        })}
      </pre>
    </div>
  );
}

function PracticeCard({ problem, idx }) {
  const [showSolution, setShowSolution] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const diffColor = { "Easy": "#4caf50", "Easy-Medium": "#8bc34a", "Medium": "#ff9800", "Hard": "#f44336" };
  return (
    <div style={{
      background: "#0d0618", border: "1px solid #2d1b3d", borderRadius: 12,
      padding: "22px 24px", marginBottom: 20
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
        <span style={{ color: "#9c4dcc", fontFamily: "monospace", fontSize: 12, opacity: 0.6 }}>#{idx + 1}</span>
        <h3 style={{ color: "#f3e5f5", margin: 0, fontSize: 16, fontWeight: 700 }}>{problem.title}</h3>
        <span style={{
          background: (diffColor[problem.difficulty] || "#ff9800") + "22",
          color: diffColor[problem.difficulty] || "#ff9800",
          border: `1px solid ${(diffColor[problem.difficulty] || "#ff9800")}44`,
          borderRadius: 20, padding: "2px 10px", fontSize: 11, fontWeight: 600
        }}>{problem.difficulty}</span>
        <span style={{
          background: "#1e0d2e", color: "#ce93d8", borderRadius: 20,
          padding: "2px 10px", fontSize: 11
        }}>{problem.tag}</span>
      </div>
      <pre style={{
        background: "#080414", color: "#b39ddb", fontFamily: "monospace", fontSize: 13,
        borderRadius: 8, padding: "14px 16px", margin: "0 0 14px", lineHeight: 1.65,
        whiteSpace: "pre-wrap", border: "1px solid #2d1b3d"
      }}>{problem.description}</pre>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button onClick={() => setShowHint(!showHint)} style={{
          background: showHint ? "#1a2e1a" : "#1e0d2e",
          color: showHint ? "#a5d6a7" : "#ce93d8",
          border: `1px solid ${showHint ? "#4caf5044" : "#7b1fa244"}`,
          borderRadius: 6, padding: "7px 16px", cursor: "pointer", fontSize: 13
        }}>
          {showHint ? "🙈 Hide Hint" : "💡 Show Hint"}
        </button>
        <button onClick={() => setShowSolution(!showSolution)} style={{
          background: showSolution ? "#1a0d2e" : "#160d2a",
          color: showSolution ? "#e1bee7" : "#9c4dcc",
          border: `1px solid ${showSolution ? "#9c4dcc44" : "#4a148c44"}`,
          borderRadius: 6, padding: "7px 16px", cursor: "pointer", fontSize: 13
        }}>
          {showSolution ? "🙈 Hide Solution" : "✅ Show Solution"}
        </button>
      </div>
      {showHint && (
        <div style={{
          background: "#1a2e1a", border: "1px solid #2e5f2e", borderRadius: 8,
          padding: "12px 16px", marginTop: 12, color: "#a5d6a7", fontSize: 13
        }}>
          💡 {problem.hint}
        </div>
      )}
      {showSolution && <CodeBlock code={problem.solution} label="Solution" />}
    </div>
  );
}

function TableBlock({ rows, label }) {
  return (
    <div style={{ margin: "16px 0" }}>
      {label && <div style={{ color: "#ce93d8", fontSize: 12, fontFamily: "monospace", marginBottom: 8 }}>-- {label}</div>}
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          {rows.map((row, i) => (
            <tr key={i} style={{ background: i === 0 ? "#1a0d2e" : i % 2 === 0 ? "#0a0614" : "#0d0618" }}>
              {row.map((cell, j) => (
                <td key={j} style={{
                  padding: "9px 14px", border: "1px solid #2d1b3d",
                  color: i === 0 ? "#ce93d8" : j === 0 ? "#b39ddb" : "#9e9e9e",
                  fontWeight: i === 0 ? 700 : 400,
                  fontFamily: j === 1 ? "monospace" : "inherit",
                  fontSize: j === 1 ? 12 : 13
                }}>{cell}</td>
              ))}
            </tr>
          ))}
        </table>
      </div>
    </div>
  );
}

function SectionContent({ section }) {
  if (section.isPractice) {
    return (
      <div>
        <p style={{ color: "#7e57c2", fontSize: 14, marginBottom: 20, lineHeight: 1.7 }}>
          These 6 problems are modeled directly on Intuit OA SQL question types and the kinds of queries
          Intuit engineers write daily. Attempt each one before checking hints or solutions.
        </p>
        {section.problems.map((p, i) => <PracticeCard key={p.id} problem={p} idx={i} />)}
      </div>
    );
  }
  return (
    <div>
      {section.content.map((block, i) => {
        if (block.type === "prose") return (
          <p key={i} style={{ color: "#b39ddb", lineHeight: 1.8, fontSize: 14, margin: "0 0 16px" }}>{block.text}</p>
        );
        if (block.type === "concept") return (
          <div key={i} style={{
            background: "#1a0d2e", border: "1px solid #4a148c",
            borderLeft: "3px solid #ce93d8", borderRadius: 8, padding: "12px 16px", margin: "14px 0"
          }}>
            <div style={{ color: "#ce93d8", fontWeight: 700, fontSize: 12, marginBottom: 6 }}>{block.label}</div>
            <pre style={{ color: "#b39ddb", fontSize: 13, lineHeight: 1.7, margin: 0, whiteSpace: "pre-wrap", fontFamily: "monospace" }}>{block.text}</pre>
          </div>
        );
        if (block.type === "warn") return (
          <div key={i} style={{
            background: "#1a0d00", border: "1px solid #5c2e00",
            borderLeft: "3px solid #ff9800", borderRadius: 8, padding: "12px 16px", margin: "14px 0",
            color: "#ffcc80", fontSize: 13, lineHeight: 1.7
          }}>{block.text}</div>
        );
        if (block.type === "code") return <CodeBlock key={i} code={block.code} label={block.label} />;
        if (block.type === "table") return <TableBlock key={i} rows={block.rows} label={block.label} />;
        return null;
      })}
    </div>
  );
}

export default function App() {
  const [activeSection, setActiveSection] = useState("foundations");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const contentRef = useRef(null);

  const currentSection = SECTIONS.find(s => s.id === activeSection);
  const currentIdx = SECTIONS.findIndex(s => s.id === activeSection);

  const navigate = (id) => {
    setActiveSection(id);
    if (contentRef.current) contentRef.current.scrollTop = 0;
  };

  return (
    <div style={{
      fontFamily: "'Segoe UI', system-ui, sans-serif",
      background: "#060010", minHeight: "100vh", display: "flex",
      color: "#f3e5f5"
    }}>
      {/* Sidebar */}
      <div style={{
        width: sidebarOpen ? 265 : 0, minWidth: sidebarOpen ? 265 : 0,
        background: "#08001a", borderRight: "1px solid #2d1b3d",
        overflow: "hidden", transition: "all 0.2s", flexShrink: 0,
        display: "flex", flexDirection: "column"
      }}>
        <div style={{ padding: "20px 18px 12px", borderBottom: "1px solid #2d1b3d" }}>
          <div style={{ color: "#ce93d8", fontWeight: 800, fontSize: 15, letterSpacing: "0.04em" }}>
            SQL CRASH COURSE
          </div>
          <div style={{ color: "#4a148c", fontSize: 11, marginTop: 3 }}>Intuit OA Edition</div>
        </div>
        <nav style={{ flex: 1, overflowY: "auto", padding: "10px 10px" }}>
          {SECTIONS.map(s => (
            <button key={s.id} onClick={() => navigate(s.id)} style={{
              display: "flex", alignItems: "center", gap: 10, width: "100%", textAlign: "left",
              background: activeSection === s.id ? "#1a0d2e" : "transparent",
              border: activeSection === s.id ? "1px solid #4a148c" : "1px solid transparent",
              borderRadius: 8, padding: "10px 12px", cursor: "pointer", marginBottom: 4,
              color: activeSection === s.id ? "#ce93d8" : "#4a148c",
              transition: "all 0.15s", fontSize: 13
            }}>
              <span style={{ fontSize: 14 }}>{s.icon}</span>
              <span style={{ fontWeight: activeSection === s.id ? 600 : 400, lineHeight: 1.3 }}>
                {s.title}
              </span>
              {s.isPractice && (
                <span style={{
                  marginLeft: "auto", background: "#1a0d2e", color: "#9c4dcc",
                  borderRadius: 10, padding: "1px 7px", fontSize: 10
                }}>6</span>
              )}
            </button>
          ))}
        </nav>
        <div style={{ padding: "12px 16px", borderTop: "1px solid #2d1b3d" }}>
          <div style={{ color: "#2d1b3d", fontSize: 11, textAlign: "center" }}>
            SQL refresher → OA mastery
          </div>
        </div>
      </div>

      {/* Main */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <div style={{
          padding: "16px 24px", borderBottom: "1px solid #2d1b3d",
          display: "flex", alignItems: "center", gap: 14, background: "#08001a"
        }}>
          <button onClick={() => setSidebarOpen(!sidebarOpen)} style={{
            background: "transparent", border: "1px solid #2d1b3d", borderRadius: 6,
            color: "#4a148c", cursor: "pointer", padding: "5px 10px", fontSize: 14
          }}>☰</button>
          <div>
            <span style={{ fontSize: 18, marginRight: 8 }}>{currentSection?.icon}</span>
            <span style={{ color: "#f3e5f5", fontWeight: 700, fontSize: 16 }}>{currentSection?.title}</span>
          </div>
          <div style={{ marginLeft: "auto", color: "#2d1b3d", fontSize: 12 }}>
            {currentIdx + 1} / {SECTIONS.length}
          </div>
        </div>

        <div ref={contentRef} style={{ flex: 1, overflowY: "auto", padding: "28px 32px", maxWidth: 860 }}>
          {currentSection && <SectionContent section={currentSection} />}
          <div style={{
            display: "flex", justifyContent: "space-between", marginTop: 36,
            paddingTop: 20, borderTop: "1px solid #2d1b3d"
          }}>
            <button
              onClick={() => currentIdx > 0 && navigate(SECTIONS[currentIdx - 1].id)}
              disabled={currentIdx === 0}
              style={{
                background: currentIdx === 0 ? "transparent" : "#1a0d2e",
                border: "1px solid #2d1b3d", borderRadius: 8,
                color: currentIdx === 0 ? "#2d1b3d" : "#ce93d8",
                padding: "10px 20px", cursor: currentIdx === 0 ? "default" : "pointer", fontSize: 13
              }}>← Previous</button>
            <span style={{ color: "#2d1b3d", fontSize: 12, alignSelf: "center" }}>
              {currentIdx + 1} of {SECTIONS.length}
            </span>
            <button
              onClick={() => currentIdx < SECTIONS.length - 1 && navigate(SECTIONS[currentIdx + 1].id)}
              disabled={currentIdx === SECTIONS.length - 1}
              style={{
                background: currentIdx === SECTIONS.length - 1 ? "transparent" : "#1a0d2e",
                border: "1px solid #2d1b3d", borderRadius: 8,
                color: currentIdx === SECTIONS.length - 1 ? "#2d1b3d" : "#ce93d8",
                padding: "10px 20px",
                cursor: currentIdx === SECTIONS.length - 1 ? "default" : "pointer", fontSize: 13
              }}>Next →</button>
          </div>
        </div>
      </div>
    </div>
  );
}
