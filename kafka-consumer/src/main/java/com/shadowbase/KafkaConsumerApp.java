
package com.shadowbase;

import org.apache.kafka.clients.consumer.*;
import org.apache.kafka.common.serialization.StringDeserializer;

import java.time.Duration;
import java.util.Collections;
import java.util.Properties;

public class KafkaConsumerApp {

    public static void main(String[] args) {

        Properties properties = new Properties();

        properties.put(ConsumerConfig.BOOTSTRAP_SERVERS_CONFIG, "kafka:9092");
        properties.put(ConsumerConfig.GROUP_ID_CONFIG,
                "shadowbase-java-consumer-debug");
        properties.put(ConsumerConfig.KEY_DESERIALIZER_CLASS_CONFIG,
                StringDeserializer.class.getName());
        properties.put(ConsumerConfig.VALUE_DESERIALIZER_CLASS_CONFIG,
                StringDeserializer.class.getName());
        properties.put(ConsumerConfig.AUTO_OFFSET_RESET_CONFIG, "earliest");

        try (KafkaConsumer<String, String> consumer =
                     new KafkaConsumer<>(properties)) {

            System.out.println("Java consumer created successfully.");

            consumer.subscribe(Collections.singletonList(
                    "shadowbase.public.customers"));

            System.out.println("Subscribed to customers topic.");

            while (true) {

                ConsumerRecords<String, String> records =
                        consumer.poll(Duration.ofSeconds(2));

                System.out.println("Assigned partitions: "
                        + consumer.assignment());

                System.out.println("Records received: "
                        + records.count());

                for (ConsumerRecord<String, String> record : records) {
                    System.out.println("Topic: " + record.topic());
                    System.out.println("Partition: " + record.partition());
                    System.out.println("Offset: " + record.offset());
                    System.out.println("Message: " + record.value());
                    System.out.println("--------------------------------");
                }
            }

        } catch (Exception e) {
            System.err.println("Consumer error:");
            e.printStackTrace();
        }
    }
}
