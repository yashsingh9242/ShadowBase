
### Database Initialization

The database schema is maintained in:

```text
database/
└── init/
    └── 01_schema.sql
```

The initialization script creates the `customers` and `orders` tables and the `idx_orders_customer_id` index.

**Note:** Docker executes initialization scripts only when PostgreSQL initializes a new, empty data directory. For an existing database volume, run the SQL script manually if needed.

### Debezium Connector Configuration

A safe example connector configuration is available in:

```text
debezium-connector.example.json
```

Before registering the connector:

1. Copy the example configuration to `debezium-connector.json`.
2. Replace `YOUR_POSTGRES_PASSWORD` with your local PostgreSQL password.
3. Register the connector using:

```bash
curl -X POST -H "Content-Type: application/json" --data-binary "@debezium-connector.json" http://localhost:8083/connectors
```

**Security:** Never commit `.env` or `debezium-connector.json`. Only commit the example template with placeholder credentials.
