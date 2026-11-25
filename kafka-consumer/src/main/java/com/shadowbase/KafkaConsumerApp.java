
package com.shadowbase;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import org.apache.kafka.clients.consumer.*;
import org.apache.kafka.common.serialization.StringDeserializer;

import java.io.*;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;

public class KafkaConsumerApp {

    private static final ObjectMapper mapper = new ObjectMapper();

    private static final Map<String, ObjectNode> events =
            new ConcurrentHashMap<>();

    private static final Set<OutputStream> clients =
            new CopyOnWriteArraySet<>();

    public static void main(String[] args) throws Exception {

        startDashboardServer();

        Properties properties = new Properties();
        properties.put(ConsumerConfig.BOOTSTRAP_SERVERS_CONFIG, "kafka:9092");
        properties.put(ConsumerConfig.GROUP_ID_CONFIG,
                "shadowbase-live-consumer-v1");
        properties.put(ConsumerConfig.KEY_DESERIALIZER_CLASS_CONFIG,
                StringDeserializer.class.getName());
        properties.put(ConsumerConfig.VALUE_DESERIALIZER_CLASS_CONFIG,
                StringDeserializer.class.getName());
        properties.put(ConsumerConfig.ENABLE_AUTO_COMMIT_CONFIG, "false");
        properties.put(ConsumerConfig.AUTO_OFFSET_RESET_CONFIG, "earliest");

        try (KafkaConsumer<String, String> consumer =
                     new KafkaConsumer<>(properties)) {

            consumer.subscribe(Arrays.asList(
                    "shadowbase.public.customers",
                    "shadowbase.public.orders"
            ));

            System.out.println("SHADOWBASE LIVE CDC CONSUMER STARTED");
            System.out.println("Dashboard: http://localhost:8091");
            System.out.println("Listening to customers and orders...");

            while (true) {
                ConsumerRecords<String, String> records =
                        consumer.poll(Duration.ofSeconds(1));

                for (ConsumerRecord<String, String> record : records) {
                    String eventId = record.topic() + "-"
                            + record.partition() + "-"
                            + record.offset();

                    ObjectNode event = mapper.createObjectNode();
                    event.put("eventId", eventId);
                    event.put("receivedAt", Instant.now().toString());
                    event.put("topic", record.topic());
                    event.put("partition", record.partition());
                    event.put("offset", record.offset());

                    ArrayNode history = mapper.createArrayNode();
                    history.add("RECEIVED");
                    event.set("statusHistory", history);
                    event.put("status", "RECEIVED");
                    publish(event);

                    try {
                        if (record.value() == null) {
                            event.put("operation", "TOMBSTONE");
                            event.put("database", "unknown");
                            event.put("table", "unknown");
                            event.putNull("before");
                            event.putNull("after");
                        } else {
                            JsonNode root = mapper.readTree(record.value());
                            JsonNode payload = root.path("payload");

                            if (payload.isMissingNode() || payload.isNull()) {
                                payload = root;
                            }

                            JsonNode source = payload.path("source");

                            event.put("database",
                                    source.path("db").asText("unknown"));
                            event.put("table",
                                    source.path("table").asText("unknown"));
                            event.put("operation",
                                    payload.path("op").asText("unknown"));

                            event.set("before",
                                    payload.path("before").deepCopy());
                            event.set("after",
                                    payload.path("after").deepCopy());
                        }

                        updateStatus(event, "PROCESSED");

                        // Commit only after successful processing.
                        consumer.commitSync();

                        updateStatus(event, "COMMITTED");

                        System.out.println("EVENT: " + eventId
                                + " | STATUS: COMMITTED");

                    } catch (Exception e) {
                        updateStatus(event, "FAILED");
                        System.err.println("FAILED EVENT: " + eventId);
                        e.printStackTrace();
                        throw new RuntimeException(
                                "CDC event processing failed", e);
                    }
                }
            }
        }
    }

    private static void updateStatus(ObjectNode event, String status) {
        event.put("status", status);
        ((ArrayNode) event.path("statusHistory")).add(status);
        publish(event);
    }

    private static void publish(ObjectNode event) {
        String id = event.path("eventId").asText();
        events.put(id, event.deepCopy());

        String message = "event: cdc\n"
                + "data: " + event.toString() + "\n\n";

        byte[] bytes = message.getBytes(StandardCharsets.UTF_8);

        for (OutputStream client : clients) {
            try {
                synchronized (client) {
                    client.write(bytes);
                    client.flush();
                }
            } catch (IOException e) {
                clients.remove(client);
            }
        }
    }

    private static void startDashboardServer() throws IOException {

        HttpServer server = HttpServer.create(
                new InetSocketAddress("0.0.0.0", 8091), 0);

        server.setExecutor(Executors.newCachedThreadPool());

        server.createContext("/health", exchange -> {
            sendJson(exchange, mapper.createObjectNode()
                    .put("status", "UP")
                    .put("service", "ShadowBase Dashboard"));
        });

        server.createContext("/api/events", exchange -> {
            ArrayNode result = mapper.createArrayNode();
            events.values().forEach(e -> result.add(e.deepCopy()));
            sendJson(exchange, result);
        });

        server.createContext("/events", exchange -> {
            exchange.getResponseHeaders().set(
                    "Content-Type", "text/event-stream; charset=UTF-8");
            exchange.getResponseHeaders().set("Cache-Control", "no-cache");
            exchange.sendResponseHeaders(200, 0);

            OutputStream out = exchange.getResponseBody();
            clients.add(out);

            try {
                out.write(": connected\n\n".getBytes(StandardCharsets.UTF_8));
                out.flush();

                while (clients.contains(out)) {
                    Thread.sleep(15000);
                    synchronized (out) {
                        out.write(": heartbeat\n\n".getBytes(StandardCharsets.UTF_8));
                        out.flush();
                    }
                }
            } catch (Exception ignored) {
                clients.remove(out);
            } finally {
                clients.remove(out);
                try {
                    out.close();
                } catch (IOException ignored) {}
            }
        });

        server.createContext("/ack", exchange -> {
            if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
                exchange.sendResponseHeaders(405, -1);
                return;
            }

            JsonNode body = mapper.readTree(exchange.getRequestBody());
            String id = body.path("eventId").asText();
            ObjectNode event = events.get(id);

            if (event == null) {
                sendJson(exchange, mapper.createObjectNode()
                        .put("error", "Event not found"));
                return;
            }

            if ("COMMITTED".equals(event.path("status").asText())) {
                updateStatus(event, "DASHBOARD_ACKNOWLEDGED");
            }

            sendJson(exchange, mapper.createObjectNode()
                    .put("eventId", id)
                    .put("status", event.path("status").asText()));
        });

        server.createContext("/", exchange -> {
            byte[] page = dashboardHtml().getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set(
                    "Content-Type", "text/html; charset=UTF-8");
            exchange.sendResponseHeaders(200, page.length);
            try (OutputStream out = exchange.getResponseBody()) {
                out.write(page);
            }
        });

        server.start();
        System.out.println("HTTP dashboard server started on port 8091");
    }

    private static void sendJson(
            HttpExchange exchange, JsonNode data) throws IOException {

        byte[] bytes = data.toString().getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set(
                "Content-Type", "application/json; charset=UTF-8");
        exchange.sendResponseHeaders(200, bytes.length);

        try (OutputStream out = exchange.getResponseBody()) {
            out.write(bytes);
        }
    }

    private static String dashboardHtml() {
        return """
        <!DOCTYPE html>
        <html>
        <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>ShadowBase Live CDC Dashboard</title>
        <style>
        body {
            margin: 0;
            padding: 25px;
            background: #101827;
            color: #e5e7eb;
            font-family: Arial, sans-serif;
        }
        h1 { color: #60a5fa; }
        .summary {
            display: flex;
            flex-wrap: wrap;
            gap: 12px;
            margin: 20px 0;
        }
        .box {
            background: #1e293b;
            padding: 16px;
            border-radius: 10px;
            min-width: 130px;
        }
        .number {
            font-size: 25px;
            font-weight: bold;
            margin-top: 8px;
        }
        .event {
            background: #1e293b;
            border: 1px solid #334155;
            padding: 16px;
            border-radius: 10px;
            margin-bottom: 12px;
            overflow-wrap: anywhere;
        }
        .status { color: #4ade80; font-weight: bold; }
        pre {
            white-space: pre-wrap;
            overflow-wrap: anywhere;
            color: #cbd5e1;
        }
        </style>
        </head>
        <body>
        <h1>ShadowBase Live CDC Dashboard</h1>
        <p id="connection">Connecting...</p>

        <div class="summary">
            <div class="box">Total Events<div class="number" id="total">0</div></div>
            <div class="box">Processed<div class="number" id="processed">0</div></div>
            <div class="box">Committed<div class="number" id="committed">0</div></div>
            <div class="box">Dashboard ACK<div class="number" id="acked">0</div></div>
            <div class="box">Failed<div class="number" id="failed">0</div></div>
        </div>

        <h2>Live CDC Events</h2>
        <div id="events"></div>

        <script>
        const eventMap = new Map();

        function addText(parent, tag, value) {
            const el = document.createElement(tag);
            el.textContent = value;
            parent.appendChild(el);
            return el;
        }

        function render() {
            const list = [...eventMap.values()].reverse();

            document.getElementById("total").textContent = list.length;
            document.getElementById("processed").textContent =
                list.filter(e => (e.statusHistory || []).includes("PROCESSED")).length;
            document.getElementById("committed").textContent =
                list.filter(e => (e.statusHistory || []).includes("COMMITTED")).length;
            document.getElementById("acked").textContent =
                list.filter(e => e.status === "DASHBOARD_ACKNOWLEDGED").length;
            document.getElementById("failed").textContent =
                list.filter(e => e.status === "FAILED").length;

            const container = document.getElementById("events");
            container.replaceChildren();

            list.forEach(e => {
                const card = document.createElement("div");
                card.className = "event";

                addText(card, "h3",
                    (e.table || "unknown") + " — " + (e.operation || "unknown"));
                addText(card, "p", "Event ID: " + e.eventId);
                addText(card, "p", "Database: " + e.database);
                addText(card, "p", "Topic: " + e.topic);
                addText(card, "p",
                    "Partition: " + e.partition + " | Offset: " + e.offset);

                const status = addText(card, "p", "Status: " + e.status);
                status.className = "status";

                addText(card, "p",
                    "History: " + (e.statusHistory || []).join(" → "));
                addText(card, "p", "Received: " + e.receivedAt);

                const details = document.createElement("details");
                addText(details, "summary", "Before / After data");
                addText(details, "b", "Before");
                addText(details, "pre", JSON.stringify(e.before, null, 2));
                addText(details, "b", "After");
                addText(details, "pre", JSON.stringify(e.after, null, 2));

                card.appendChild(details);
                container.appendChild(card);
            });
        }

        async function acknowledge(e) {
            if (e.status !== "COMMITTED") return;

            try {
                await fetch("/ack", {
                    method: "POST",
                    headers: {"Content-Type": "application/json"},
                    body: JSON.stringify({eventId: e.eventId})
                });
            } catch (error) {
                console.error("ACK failed", error);
            }
        }

        async function start() {
            const response = await fetch("/api/events");
            const existing = await response.json();

            existing.forEach(e => eventMap.set(e.eventId, e));
            render();

            const stream = new EventSource("/events");

            stream.onopen = () => {
                document.getElementById("connection").textContent =
                    "LIVE — Connected to ShadowBase event stream";
            };

            stream.onerror = () => {
                document.getElementById("connection").textContent =
                    "Reconnecting to event stream...";
            };

            stream.addEventListener("cdc", event => {
                const data = JSON.parse(event.data);
                eventMap.set(data.eventId, data);
                render();
                acknowledge(data);
            });
        }

        start();
        </script>
        </body>
        </html>
        """;
    }
}
