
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

## Database and CDC Infrastructure

### Technology Stack
- PostgreSQL 16
- Apache Kafka 3.9.1
- Debezium 2.7.3
- Docker Compose

### Services and Ports

| Service | Port |
|---|---:|
| PostgreSQL | 5433 |
| Kafka | 9092 |
| Kafka External Listener | 29092 |
| Debezium Connect REST API | 8083 |

### Database Setup

PostgreSQL database: `shadowbase`

Tables:
- customers
- orders

Initialization scripts:
- `database/init/01_schema.sql`
- `database/init/02_seed.sql`

### Start Infrastructure

```bash
docker compose up -d
```

Create a local `.env` file with:

```env
POSTGRES_PASSWORD=YOUR_PASSWORD
```

Create the local connector configuration from the example:

```cmd
copy debezium-connector.example.json debezium-connector.json
```

Update the local connector JSON with the same PostgreSQL password.

### Kafka Connect Internal Topic Configuration

```cmd
docker exec shadowbase-kafka /opt/kafka/bin/kafka-configs.sh --bootstrap-server localhost:9092 --entity-type topics --entity-name connect_configs --alter --add-config cleanup.policy=compact

docker exec shadowbase-kafka /opt/kafka/bin/kafka-configs.sh --bootstrap-server localhost:9092 --entity-type topics --entity-name connect_offsets --alter --add-config cleanup.policy=compact

docker exec shadowbase-kafka /opt/kafka/bin/kafka-configs.sh --bootstrap-server localhost:9092 --entity-type topics --entity-name connect_status --alter --add-config cleanup.policy=compact
```

### Register Debezium Connector

```cmd
curl.exe -i -X POST http://localhost:8083/connectors -H "Content-Type: application/json" --data-binary "@debezium-connector.json"
```

### Check Connector Status

```cmd
curl http://localhost:8083/connectors/shadowbase-postgres-connector/status
```

### List Kafka Topics

```cmd
docker exec shadowbase-kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:9092 --list
```

### CDC Topics

- `shadowbase.public.customers`
- `shadowbase.public.orders`

### Read CDC Events

```cmd
docker exec shadowbase-kafka /opt/kafka/bin/kafka-console-consumer.sh --bootstrap-server localhost:9092 --topic shadowbase.public.customers --from-beginning

docker exec shadowbase-kafka /opt/kafka/bin/kafka-console-consumer.sh --bootstrap-server localhost:9092 --topic shadowbase.public.orders --from-beginning
```

### Kafka Connection Addresses

- Docker services: `kafka:9092`
- Host applications: `localhost:29092`

### CDC Configuration

- PostgreSQL logical replication enabled.
- Debezium PostgreSQL connector.
- Snapshot and change-event capture.
- Decimal values handled as strings.
- Customer and order table change events published to Kafka.
