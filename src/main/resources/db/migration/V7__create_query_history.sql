CREATE TABLE query_history (
    id UUID PRIMARY KEY,
    connection_id UUID NOT NULL,
    query_text TEXT NOT NULL,
    status VARCHAR(20) NOT NULL,
    row_count BIGINT,
    update_count BIGINT,
    execution_time_ms BIGINT,
    error_message TEXT,
    executed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_query_history_connection
        FOREIGN KEY (connection_id)
        REFERENCES database_connections(id)
        ON DELETE CASCADE,

    CONSTRAINT chk_query_history_status
        CHECK (status IN ('SUCCESS', 'FAILED'))
);

CREATE INDEX idx_query_history_connection_id
    ON query_history(connection_id);

CREATE INDEX idx_query_history_executed_at
    ON query_history(executed_at DESC);