-- ShadowBase Sample Seed Data

INSERT INTO customers (name, email)
VALUES
    ('John Smith', 'john@example.com'),
    ('Alice Brown', 'alice@example.com'),
    ('David Wilson', 'david@example.com')
ON CONFLICT (email) DO NOTHING;

INSERT INTO orders (customer_id, amount, status)
SELECT c.id, v.amount, v.status
FROM (
    VALUES
        ('john@example.com', 1200.50::DECIMAL(10,2), 'PLACED'),
        ('alice@example.com', 2500.00::DECIMAL(10,2), 'SHIPPED'),
        ('david@example.com', 850.75::DECIMAL(10,2), 'PENDING')
) AS v(email, amount, status)
JOIN customers c ON c.email = v.email
WHERE NOT EXISTS (
    SELECT 1
    FROM orders o
    WHERE o.customer_id = c.id
      AND o.amount = v.amount
      AND o.status = v.status
);