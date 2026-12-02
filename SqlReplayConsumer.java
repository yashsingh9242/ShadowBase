package com.shadowbase.api.replay;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.support.KafkaHeaders;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.stereotype.Component;

/**
 * Receives captured SQL events from Kafka and delegates replay.
 * Configure the listener topic and consumer group in application.yml.
 */
@Component
public class SqlReplayConsumer {

    private static final Logger log =
            LoggerFactory.getLogger(SqlReplayConsumer.class);

    private final SqlReplayService replayService;

    public SqlReplayConsumer(SqlReplayService replayService) {
        this.replayService = replayService;
    }

    @KafkaListener(
            topics = "${shadowbase.replay.topic:shadowbase.sql.captured}",
            groupId = "${spring.kafka.consumer.group-id:shadowbase-replay}")
    public void consume(
            SqlReplayEvent event,
            @Header(KafkaHeaders.RECEIVED_TOPIC) String topic,
            @Header(KafkaHeaders.OFFSET) long offset) {
        log.info("Received SQL replay event eventId={} topic={} offset={}",
                event.eventId(), topic, offset);

        SqlReplayResult result = replayService.replay(event);

        if ("FAILED".equals(result.status())) {
            log.error("Replay status=FAILED eventId={} code={} message={}",
                    result.eventId(), result.errorCode(), result.errorMessage());
            // Throwing lets the configured Kafka error handler retry or route
            // the message to a dead-letter topic after its retry policy.
            throw new IllegalStateException(
                    "Replay failed for event " + result.eventId()
                            + ": " + result.errorCode());
        }

        log.info("Replay status=SUCCESS eventId={} affectedRows={} elapsedMs={}",
                result.eventId(), result.affectedRows(), result.elapsedMillis());
    }
}
