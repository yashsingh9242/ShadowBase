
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

                    event.set("statusHistory",
                            mapper.createArrayNode().add("RECEIVED"));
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
                        consumer.commitSync();
                        updateStatus(event, "COMMITTED");

                        System.out.println("EVENT: " + eventId
                                + " | STATUS: COMMITTED");

                    } catch (Exception e) {
                        event.put("error",
                                e.getMessage() == null
                                        ? "Unknown processing error"
                                        : e.getMessage());
                        event.put("exceptionType",
                                e.getClass().getSimpleName());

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
            exchange.getResponseHeaders().set("Connection", "keep-alive");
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
        <html lang="en">
        <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>ShadowBase | Live CDC Monitor</title>

        <style>
        * { box-sizing: border-box; }

        html {
            scroll-behavior: smooth;
            scroll-padding-top: 20px;
        }

        body {
            margin: 0;
            background: #080f1d;
            color: #e5eaf3;
            font-family: Arial, sans-serif;
        }

        .layout {
            display: flex;
            min-height: 100vh;
        }

        .sidebar {
            width: 225px;
            background: #0c1525;
            border-right: 1px solid #243249;
            padding: 25px 18px;
            flex-shrink: 0;
            position: sticky;
            top: 0;
            height: 100vh;
        }

        .brand {
            font-size: 23px;
            font-weight: bold;
            color: #60a5fa;
            margin-bottom: 8px;
        }

        .subtitle {
            color: #8291a8;
            font-size: 12px;
            margin-bottom: 35px;
        }

        .nav {
            display: block;
            padding: 13px;
            border-radius: 8px;
            background: transparent;
            color: #a9b8cc;
            margin-bottom: 10px;
            font-size: 14px;
            text-decoration: none;
            cursor: pointer;
            transition: background 0.2s, color 0.2s;
        }

        .nav:hover,
        .nav.active {
            background: #172943;
            color: #93c5fd;
        }

        .main {
            flex: 1;
            min-width: 0;
            padding: 28px;
        }

        .topbar {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 15px;
            flex-wrap: wrap;
            margin-bottom: 25px;
            scroll-margin-top: 20px;
        }

        h1 { font-size: 25px; margin: 0 0 7px; }
        .muted { color: #8291a8; font-size: 13px; }

        .connection {
            color: #fbbf24;
            background: #292414;
            border: 1px solid #65501e;
            border-radius: 20px;
            padding: 9px 14px;
            font-size: 12px;
        }

        .pipeline {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 13px;
            margin-bottom: 25px;
            scroll-margin-top: 20px;
        }

        .pipe {
            background: #111d30;
            border: 1px solid #263750;
            border-radius: 11px;
            padding: 17px;
        }

        .pipe strong { display: block; margin-bottom: 9px; }
        .pipe small { color: #8291a8; }

        .stats {
            display: grid;
            grid-template-columns: repeat(5, minmax(0, 1fr));
            gap: 13px;
            margin-bottom: 22px;
        }

        .stat, .panel {
            background: #111d30;
            border: 1px solid #263750;
            border-radius: 11px;
            padding: 18px;
        }

        .stat-label { color: #9aa9bd; font-size: 13px; }
        .number {
            font-size: 29px;
            font-weight: bold;
            margin-top: 10px;
        }

        .blue { color: #60a5fa; }
        .green { color: #4ade80; }
        .yellow { color: #fbbf24; }
        .red { color: #fb7185; }

        .grid-two {
            display: grid;
            grid-template-columns: 1.4fr 1fr;
            gap: 17px;
            margin-bottom: 20px;
        }

        h2 { font-size: 17px; margin: 0 0 18px; }

        canvas {
            width: 100%;
            height: 180px;
            display: block;
        }

        .operations {
            display: flex;
            flex-direction: column;
            gap: 15px;
        }

        .op-row {
            display: flex;
            justify-content: space-between;
            color: #cbd5e1;
            font-size: 13px;
        }

        .bar {
            height: 7px;
            background: #25344b;
            border-radius: 10px;
            margin-top: 7px;
            overflow: hidden;
        }

        .bar-fill {
            height: 100%;
            background: #60a5fa;
            width: 0%;
        }

        .filters {
            display: grid;
            grid-template-columns: 2fr 1fr 1fr;
            gap: 10px;
            margin-bottom: 15px;
        }

        input, select {
            width: 100%;
            background: #0b1627;
            border: 1px solid #34445d;
            color: #e5eaf3;
            border-radius: 7px;
            padding: 11px;
            outline: none;
        }

        .event {
            background: #0c192b;
            border: 1px solid #293c57;
            border-radius: 9px;
            padding: 16px;
            margin-bottom: 11px;
            overflow-wrap: anywhere;
        }

        .event-head {
            display: flex;
            justify-content: space-between;
            gap: 12px;
            flex-wrap: wrap;
        }

        .event-title { font-weight: bold; color: #93c5fd; }

        .tag {
            display: inline-block;
            padding: 5px 9px;
            border-radius: 15px;
            background: #1d3552;
            color: #bfdbfe;
            font-size: 11px;
        }

        .event-meta {
            color: #9aa9bd;
            font-size: 12px;
            line-height: 1.9;
            margin-top: 9px;
        }

        details {
            border-top: 1px solid #293c57;
            margin-top: 12px;
            padding-top: 10px;
            color: #93c5fd;
            cursor: pointer;
        }

        pre {
            white-space: pre-wrap;
            overflow-wrap: anywhere;
            background: #080f1d;
            padding: 12px;
            border-radius: 7px;
            color: #cbd5e1;
            font-size: 12px;
        }

        .error-card {
            border-left: 3px solid #fb7185;
        }

        .empty {
            color: #8291a8;
            text-align: center;
            padding: 25px;
        }

        #eventsPanel,
        #errorsPanel {
            scroll-margin-top: 20px;
        }

        @media(max-width: 1000px) {
            .sidebar { width: 180px; }
            .stats { grid-template-columns: repeat(3, 1fr); }
            .pipeline { grid-template-columns: repeat(2, 1fr); }
        }

        @media(max-width: 700px) {
            .sidebar { display: none; }
            .main { padding: 17px; }
            .stats { grid-template-columns: repeat(2, 1fr); }
            .grid-two { grid-template-columns: 1fr; }
            .filters { grid-template-columns: 1fr; }
        }
        </style>
        </head>

        <body>
        <div class="layout">

        <aside class="sidebar">
            <div class="brand">ShadowBase</div>
            <div class="subtitle">DATABASE CDC PLATFORM</div>

            <a class="nav active" href="#overview">◈ Live CDC Monitor</a>
            <a class="nav" href="#pipeline">⇄ CDC Pipeline</a>
            <a class="nav" href="#eventsPanel">◷ Event History</a>
            <a class="nav" href="#errorsPanel">⚠ Error Monitoring</a>
        </aside>

        <main class="main">

        <div class="topbar" id="overview">
            <div>
                <h1>Live CDC Monitoring</h1>
                <div class="muted">Real-time database change event tracking</div>
            </div>
            <div class="connection" id="connection">● Connecting...</div>
        </div>

        <section class="pipeline" id="pipeline">
            <div class="pipe">
                <strong>PostgreSQL</strong>
                <small>Source Database</small>
            </div>
            <div class="pipe">
                <strong>Debezium</strong>
                <small>CDC Connector</small>
            </div>
            <div class="pipe">
                <strong>Apache Kafka</strong>
                <small>Event Streaming</small>
            </div>
            <div class="pipe">
                <strong>Java Consumer</strong>
                <small id="consumerState">Connecting...</small>
            </div>
        </section>

        <section class="stats">
            <div class="stat">
                <div class="stat-label">Total Events</div>
                <div class="number blue" id="total">0</div>
            </div>
            <div class="stat">
                <div class="stat-label">Processed</div>
                <div class="number" id="processed">0</div>
            </div>
            <div class="stat">
                <div class="stat-label">Committed</div>
                <div class="number green" id="committed">0</div>
            </div>
            <div class="stat">
                <div class="stat-label">Dashboard ACK</div>
                <div class="number yellow" id="acked">0</div>
            </div>
            <div class="stat">
                <div class="stat-label">Failed</div>
                <div class="number red" id="failed">0</div>
            </div>
        </section>

        <section class="grid-two">
            <div class="panel">
                <h2>Recent CDC Activity</h2>
                <canvas id="activityChart"></canvas>
            </div>

            <div class="panel">
                <h2>Operation Distribution</h2>
                <div class="operations" id="operations"></div>
            </div>
        </section>

        <section class="panel" id="eventsPanel" style="margin-bottom:20px">
            <h2>CDC Event Monitor</h2>

            <div class="filters">
                <input id="search" placeholder="Search event ID, table, topic...">

                <select id="operationFilter">
                    <option value="">All Operations</option>
                    <option value="c">INSERT</option>
                    <option value="u">UPDATE</option>
                    <option value="d">DELETE</option>
                    <option value="r">READ</option>
                    <option value="TOMBSTONE">TOMBSTONE</option>
                </select>

                <select id="statusFilter">
                    <option value="">All Statuses</option>
                    <option value="RECEIVED">RECEIVED</option>
                    <option value="PROCESSED">PROCESSED</option>
                    <option value="COMMITTED">COMMITTED</option>
                    <option value="DASHBOARD_ACKNOWLEDGED">ACKNOWLEDGED</option>
                    <option value="FAILED">FAILED</option>
                </select>
            </div>

            <div id="events">
                <div class="empty">Waiting for CDC events...</div>
            </div>
        </section>

        <section class="panel" id="errorsPanel">
            <h2>Error Monitoring</h2>
            <div id="errors" class="muted">No processing errors recorded.</div>
        </section>

        </main>
        </div>

        <script>
        const eventMap = new Map();

        function operationName(op) {
            return ({
                c: "INSERT",
                u: "UPDATE",
                d: "DELETE",
                r: "READ",
                TOMBSTONE: "TOMBSTONE"
            })[op] || op || "UNKNOWN";
        }

        function renderStats(list) {
            document.getElementById("total").textContent = list.length;

            document.getElementById("processed").textContent =
                list.filter(e => (e.statusHistory || []).includes("PROCESSED")).length;

            document.getElementById("committed").textContent =
                list.filter(e => (e.statusHistory || []).includes("COMMITTED")).length;

            document.getElementById("acked").textContent =
                list.filter(e => e.status === "DASHBOARD_ACKNOWLEDGED").length;

            document.getElementById("failed").textContent =
                list.filter(e => e.status === "FAILED").length;
        }

        function renderOperations(list) {
            const container = document.getElementById("operations");
            container.replaceChildren();

            const counts = {
                INSERT: 0,
                UPDATE: 0,
                DELETE: 0,
                READ: 0,
                TOMBSTONE: 0
            };

            list.forEach(e => {
                const name = operationName(e.operation);
                if (counts[name] !== undefined) counts[name]++;
            });

            const total = Math.max(list.length, 1);

            Object.entries(counts).forEach(([name, count]) => {
                const row = document.createElement("div");

                const label = document.createElement("div");
                label.className = "op-row";
                label.textContent = name + " — " + count;

                const bar = document.createElement("div");
                bar.className = "bar";

                const fill = document.createElement("div");
                fill.className = "bar-fill";
                fill.style.width = (count / total * 100) + "%";

                bar.appendChild(fill);
                row.append(label, bar);
                container.appendChild(row);
            });
        }

        function drawChart(list) {
            const canvas = document.getElementById("activityChart");
            const ctx = canvas.getContext("2d");
            const width = canvas.clientWidth;
            const height = 180;
            const ratio = window.devicePixelRatio || 1;

            canvas.width = width * ratio;
            canvas.height = height * ratio;
            ctx.scale(ratio, ratio);
            ctx.clearRect(0, 0, width, height);

            const buckets = Array(10).fill(0);
            const now = Date.now();

            list.forEach(e => {
                const time = new Date(e.receivedAt).getTime();
                if (!Number.isFinite(time)) return;

                const minutes = Math.floor((now - time) / 60000);
                if (minutes >= 0 && minutes < 10) {
                    buckets[9 - minutes]++;
                }
            });

            const max = Math.max(...buckets, 1);
            const barWidth = Math.max(8, (width - 35) / 10 - 5);

            ctx.fillStyle = "#60a5fa";
            buckets.forEach((value, i) => {
                const barHeight = (value / max) * 125;
                const x = 20 + i * ((width - 30) / 10);
                ctx.fillRect(x, 145 - barHeight, barWidth, barHeight);
            });

            ctx.fillStyle = "#8291a8";
            ctx.font = "10px Arial";
            ctx.fillText("10 min ago", 15, 169);
            ctx.fillText("Now", Math.max(20, width - 40), 169);
        }

        function renderEvents(list) {
            const container = document.getElementById("events");
            container.replaceChildren();

            if (!list.length) {
                container.innerHTML =
                    '<div class="empty">No matching CDC events.</div>';
                return;
            }

            list.forEach(e => {
                const card = document.createElement("div");
                card.className = "event";

                if (e.status === "FAILED") card.classList.add("error-card");

                const head = document.createElement("div");
                head.className = "event-head";

                const title = document.createElement("div");
                title.className = "event-title";
                title.textContent =
                    (e.table || "unknown") + " — " + operationName(e.operation);

                const tag = document.createElement("span");
                tag.className = "tag";
                tag.textContent = e.status || "UNKNOWN";

                head.append(title, tag);
                card.appendChild(head);

                const meta = document.createElement("div");
                meta.className = "event-meta";
                meta.textContent =
                    "Event ID: " + e.eventId +
                    " | Database: " + e.database +
                    " | Topic: " + e.topic +
                    " | Partition: " + e.partition +
                    " | Offset: " + e.offset +
                    " | Received: " + e.receivedAt;

                card.appendChild(meta);

                const history = document.createElement("div");
                history.className = "event-meta";
                history.textContent =
                    "Status History: " +
                    (e.statusHistory || []).join(" → ");

                card.appendChild(history);

                const details = document.createElement("details");
                const summary = document.createElement("summary");
                summary.textContent = "View Before / After JSON";
                details.appendChild(summary);

                const beforeTitle = document.createElement("p");
                beforeTitle.textContent = "Before";
                details.appendChild(beforeTitle);

                const before = document.createElement("pre");
                before.textContent = JSON.stringify(e.before, null, 2);
                details.appendChild(before);

                const afterTitle = document.createElement("p");
                afterTitle.textContent = "After";
                details.appendChild(afterTitle);

                const after = document.createElement("pre");
                after.textContent = JSON.stringify(e.after, null, 2);
                details.appendChild(after);

                card.appendChild(details);
                container.appendChild(card);
            });
        }

        function renderErrors(list) {
            const container = document.getElementById("errors");
            container.replaceChildren();

            const failures = list.filter(e => e.status === "FAILED");

            if (!failures.length) {
                container.textContent = "No processing errors recorded.";
                return;
            }

            failures.forEach(e => {
                const card = document.createElement("div");
                card.className = "event error-card";

                const title = document.createElement("strong");
                title.textContent = e.eventId + " — " +
                    (e.exceptionType || "Processing Error");

                const message = document.createElement("p");
                message.textContent = e.error || "Error details unavailable.";

                card.append(title, message);
                container.appendChild(card);
            });
        }

        function render() {
            const list = [...eventMap.values()].reverse();

            renderStats(list);
            renderOperations(list);
            drawChart(list);
            renderErrors(list);

            const search = document.getElementById("search")
                    .value.toLowerCase();

            const operation =
                    document.getElementById("operationFilter").value;

            const status =
                    document.getElementById("statusFilter").value;

            const filtered = list.filter(e => {
                const text = [
                    e.eventId, e.topic, e.table, e.database
                ].join(" ").toLowerCase();

                return text.includes(search) &&
                    (!operation || e.operation === operation) &&
                    (!status || e.status === status);
            });

            renderEvents(filtered);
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
            try {
                const response = await fetch("/api/events");
                const existing = await response.json();

                existing.forEach(e => eventMap.set(e.eventId, e));
                render();

                const stream = new EventSource("/events");

                stream.onopen = () => {
                    document.getElementById("connection").textContent =
                        "● LIVE — Event Stream Connected";

                    document.getElementById("consumerState").textContent =
                        "Event stream connected";
                };

                stream.onerror = () => {
                    document.getElementById("connection").textContent =
                        "● Reconnecting...";

                    document.getElementById("consumerState").textContent =
                        "Reconnecting...";
                };

                stream.addEventListener("cdc", event => {
                    const data = JSON.parse(event.data);
                    eventMap.set(data.eventId, data);
                    render();
                    acknowledge(data);
                });

            } catch (error) {
                document.getElementById("connection").textContent =
                    "● API connection failed";

                document.getElementById("consumerState").textContent =
                    "Connection failed";

                console.error(error);
            }
        }

        // Update active sidebar item when a navigation link is clicked.
        document.querySelectorAll(".sidebar .nav").forEach(link => {
            link.addEventListener("click", () => {
                document.querySelectorAll(".sidebar .nav")
                    .forEach(item => item.classList.remove("active"));

                link.classList.add("active");
            });
        });

        ["search", "operationFilter", "statusFilter"].forEach(id => {
            document.getElementById(id).addEventListener("input", render);
            document.getElementById(id).addEventListener("change", render);
        });

        window.addEventListener("resize", render);

        start();
        </script>
        </body>
        </html>
        """;
    }
}
